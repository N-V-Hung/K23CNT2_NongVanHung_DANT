require("dotenv").config();

const mongoose = require("mongoose");
const { User, Rental, Payment, Notification } = require("../models");

async function seedNotifications() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Đã kết nối MongoDB!");

        const existingCount = await Notification.countDocuments();
        if (existingCount > 0) {
            console.log(`Đã có ${existingCount} thông báo trong database, bỏ qua seed.`);
            return;
        }

        const staffUsers = await User.find({
            role: { $in: ["Admin", "Manager"] },
            status: true
        }).select("_id fullName role");

        const customer = await User.findOne({ role: "Customer", status: true }).select("_id fullName");
        const pendingRental = await Rental.findOne({ status: "Pending" }).sort({ createdAt: -1 });
        const approvedRental = await Rental.findOne({ status: "Approved" }).sort({ createdAt: -1 });
        const rentedRental = await Rental.findOne({ status: "Rented" }).sort({ createdAt: -1 });
        const pendingPayment = await Payment.findOne({ status: "Pending" }).sort({ createdAt: -1 });
        const paidPayment = await Payment.findOne({ status: "Paid" }).sort({ createdAt: -1 });

        const docs = [];

        for (const staff of staffUsers) {
            docs.push({
                userId: staff._id,
                title: "Hệ thống đã cập nhật module Thông báo",
                message: "Bạn sẽ tự động nhận thông báo khi có đơn thuê mới, yêu cầu gia hạn hoặc giao dịch thanh toán cần xử lý.",
                type: "System",
                link: "/dashboard",
                isRead: false
            });

            if (pendingRental) {
                docs.push({
                    userId: staff._id,
                    title: "Có đơn thuê đang chờ duyệt",
                    message: `Đơn thuê #${pendingRental._id.toString().slice(-6).toUpperCase()} (${Number(pendingRental.totalPrice || 0).toLocaleString("vi-VN")} VNĐ) đang chờ bạn kiểm tra và duyệt.`,
                    type: "Rental",
                    rentalId: pendingRental._id,
                    link: "/rentals",
                    isRead: false
                });
            }

            if (pendingPayment) {
                docs.push({
                    userId: staff._id,
                    title: "Phiếu thanh toán chờ xác nhận",
                    message: `Phiếu ${pendingPayment.paymentCode} (${Number(pendingPayment.amount || 0).toLocaleString("vi-VN")} VNĐ) đang ở trạng thái Chờ thanh toán.`,
                    type: "Payment",
                    rentalId: pendingPayment.rentalId,
                    paymentId: pendingPayment._id,
                    link: "/payments",
                    isRead: false
                });
            }
        }

        if (customer) {
            if (approvedRental) {
                docs.push({
                    userId: customer._id,
                    title: "Đơn thuê đã được duyệt",
                    message: `Đơn thuê #${approvedRental._id.toString().slice(-6).toUpperCase()} đã được duyệt. Vui lòng hoàn tất thủ tục nhận thiết bị.`,
                    type: "Rental",
                    rentalId: approvedRental._id,
                    link: "/customer/orders",
                    isRead: false
                });
            }

            if (rentedRental) {
                docs.push({
                    userId: customer._id,
                    title: "Thiết bị đang trong thời gian thuê",
                    message: `Đơn thuê #${rentedRental._id.toString().slice(-6).toUpperCase()} đang hoạt động. Bạn có thể gửi yêu cầu gia hạn nếu cần thêm ngày.`,
                    type: "Extension",
                    rentalId: rentedRental._id,
                    link: "/customer/orders",
                    isRead: false
                });
            }

            if (paidPayment) {
                docs.push({
                    userId: customer._id,
                    title: "Thanh toán đã được xác nhận",
                    message: `Phiếu ${paidPayment.paymentCode} (${Number(paidPayment.amount || 0).toLocaleString("vi-VN")} VNĐ) đã được xác nhận thành công.`,
                    type: "Payment",
                    rentalId: paidPayment.rentalId,
                    paymentId: paidPayment._id,
                    link: "/customer/payments",
                    isRead: true,
                    readAt: new Date()
                });
            }
        }

        if (docs.length > 0) {
            await Notification.insertMany(docs);
        }

        console.log(`Đã tạo ${docs.length} thông báo mẫu!`);
    } catch (error) {
        console.error("Lỗi seed notifications:", error);
    } finally {
        await mongoose.disconnect();
    }
}

seedNotifications();
