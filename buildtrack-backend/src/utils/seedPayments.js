require("dotenv").config();

const mongoose = require("mongoose");
const { Rental, Payment, User } = require("../models");

const buildCode = (rentalId, tag) => {
    const short = rentalId.toString().slice(-6).toUpperCase();
    return `PAY-${short}-${tag}`;
};

async function createIfMissing(doc) {
    const existing = await Payment.findOne({ paymentCode: doc.paymentCode });
    if (existing) {
        return false;
    }

    await Payment.create(doc);
    return true;
}

async function seedPayments() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Đã kết nối MongoDB!");

        const staff = await User.findOne({
            role: { $in: ["Manager", "Admin"] }
        }).select("_id fullName role");

        const rentals = await Rental.find().sort({ createdAt: 1 });

        if (rentals.length === 0) {
            console.log("Chưa có đơn thuê nào trong database.");
            return;
        }

        let createdCount = 0;

        for (const rental of rentals) {
            const total = Math.max(Number(rental.totalPrice || 0), 0);
            if (total <= 0) continue;

            const depositAmount = Math.round(total * 0.3);
            const remainderAmount = Math.max(total - depositAmount, 0);
            const confirmedBy = rental.approvedBy || (staff ? staff._id : null);
            const baseDate = rental.handoverDate || rental.createdAt || new Date();

            if (rental.status === "Pending") {
                const ok = await createIfMissing({
                    paymentCode: buildCode(rental._id, "DEP"),
                    rentalId: rental._id,
                    userId: rental.userId,
                    paymentType: "Deposit",
                    amount: depositAmount,
                    method: "BankTransfer",
                    status: "Pending",
                    paidAt: null,
                    confirmedBy: null,
                    note: "Tiền đặt cọc 30% chờ thanh toán"
                });
                if (ok) createdCount++;
            } else if (rental.status === "Approved") {
                if (
                    await createIfMissing({
                        paymentCode: buildCode(rental._id, "DEP"),
                        rentalId: rental._id,
                        userId: rental.userId,
                        paymentType: "Deposit",
                        amount: depositAmount,
                        method: "BankTransfer",
                        status: "Paid",
                        transactionCode: `FT${rental._id.toString().slice(-8).toUpperCase()}D`,
                        paidAt: baseDate,
                        confirmedBy,
                        note: "Đã nhận tiền đặt cọc 30%"
                    })
                ) createdCount++;

                if (
                    remainderAmount > 0 &&
                    (await createIfMissing({
                        paymentCode: buildCode(rental._id, "RENT"),
                        rentalId: rental._id,
                        userId: rental.userId,
                        paymentType: "RentalFee",
                        amount: remainderAmount,
                        method: "BankTransfer",
                        status: "Pending",
                        paidAt: null,
                        confirmedBy: null,
                        note: "Phần tiền thuê còn lại (70%) thanh toán khi bàn giao"
                    }))
                ) createdCount++;
            } else if (rental.status === "Rented") {
                if (
                    await createIfMissing({
                        paymentCode: buildCode(rental._id, "DEP"),
                        rentalId: rental._id,
                        userId: rental.userId,
                        paymentType: "Deposit",
                        amount: depositAmount,
                        method: "MoMo",
                        status: "Paid",
                        transactionCode: `MM${rental._id.toString().slice(-8).toUpperCase()}D`,
                        paidAt: baseDate,
                        confirmedBy,
                        note: "Tiền cọc 30% đang giữ trong thời gian thuê"
                    })
                ) createdCount++;

                if (
                    remainderAmount > 0 &&
                    (await createIfMissing({
                        paymentCode: buildCode(rental._id, "RENT"),
                        rentalId: rental._id,
                        userId: rental.userId,
                        paymentType: "RentalFee",
                        amount: remainderAmount,
                        method: "BankTransfer",
                        status: "Paid",
                        transactionCode: `FT${rental._id.toString().slice(-8).toUpperCase()}R`,
                        paidAt: baseDate,
                        confirmedBy,
                        note: "Thanh toán phần tiền thuê còn lại (70%)"
                    }))
                ) createdCount++;
            } else if (rental.status === "Returned") {
                if (
                    await createIfMissing({
                        paymentCode: buildCode(rental._id, "DEP"),
                        rentalId: rental._id,
                        userId: rental.userId,
                        paymentType: "Deposit",
                        amount: depositAmount,
                        method: "BankTransfer",
                        status: "Refunded",
                        transactionCode: `FT${rental._id.toString().slice(-8).toUpperCase()}RF`,
                        paidAt: rental.actualReturnDate || new Date(),
                        confirmedBy,
                        note: "Đã hoàn cọc 30% sau khi nhận trả thiết bị"
                    })
                ) createdCount++;

                if (
                    await createIfMissing({
                        paymentCode: buildCode(rental._id, "RENT"),
                        rentalId: rental._id,
                        userId: rental.userId,
                        paymentType: "RentalFee",
                        amount: total,
                        method: "VNPay",
                        status: "Paid",
                        transactionCode: `VNP${rental._id.toString().slice(-7).toUpperCase()}`,
                        paidAt: rental.actualReturnDate || baseDate,
                        confirmedBy,
                        note: "Thanh toán đủ 100% tiền thuê thiết bị"
                    })
                ) createdCount++;
            }

            // Tạo phiếu phí gia hạn cho các lần gia hạn đã được duyệt
            const extList = Array.isArray(rental.extensionHistory)
                ? rental.extensionHistory
                : [];

            for (let i = 0; i < extList.length; i++) {
                const ext = extList[i];
                if (ext.status === "Approved" && Number(ext.extraAmount || 0) > 0) {
                    if (
                        await createIfMissing({
                            paymentCode: buildCode(rental._id, `EXT${i + 1}`),
                            rentalId: rental._id,
                            userId: rental.userId,
                            paymentType: "ExtensionFee",
                            amount: Number(ext.extraAmount),
                            method: "BankTransfer",
                            status: "Paid",
                            transactionCode: `EXT${rental._id.toString().slice(-6).toUpperCase()}${i + 1}`,
                            paidAt: ext.processedAt || new Date(),
                            confirmedBy: ext.processedBy || confirmedBy,
                            note: `Phí gia hạn thêm ${ext.days} ngày${ext.reason ? ` - ${ext.reason}` : ""}`
                        })
                    ) createdCount++;
                }
            }
        }

        const totalPayments = await Payment.countDocuments();
        console.log(`Đã tạo mới ${createdCount} phiếu thanh toán. Tổng hiện có: ${totalPayments}`);
    } catch (error) {
        console.error("Lỗi tạo dữ liệu thanh toán mẫu:", error);
    } finally {
        await mongoose.disconnect();
    }
}

seedPayments();
