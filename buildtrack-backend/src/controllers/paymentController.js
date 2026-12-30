const crypto = require("crypto");
const mongoose = require("mongoose");
const { Payment, Rental } = require("../models");
const { createNotification, notifyRoles } = require("../services/notificationService");

const VALID_TYPES = ["Deposit", "RentalFee", "ExtensionFee", "Penalty", "Refund"];
const VALID_METHODS = ["Cash", "BankTransfer", "VNPay", "MoMo"];
const VALID_STATUSES = ["Pending", "Paid", "Failed", "Refunded", "Cancelled"];

// ==============================
// ĐỌC JSON TỪ REQUEST
// ==============================
const getRequestBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk;

            if (body.length > 1024 * 1024) {
                const err = new Error("Request body quá lớn");
                err.statusCode = 400;
                reject(err);
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                const err = new Error("Dữ liệu JSON không hợp lệ");
                err.statusCode = 400;
                reject(err);
            }
        });

        req.on("error", reject);
    });
};

// ==============================
// TRẢ JSON
// ==============================
const sendResponse = (res, statusCode, data) => {
    if (res.writableEnded) return;

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// ==============================
// HELPERS
// ==============================
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const getId = (value) => {
    if (!value) return "";
    return value._id ? value._id.toString() : value.toString();
};

const toValidAmount = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
        return null;
    }

    return amount;
};

const generatePaymentCode = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();

    return `PAY${yyyy}${mm}${dd}-${suffix}`;
};

// ==============================
// GET /api/payments
// LẤY DANH SÁCH GIAO DỊCH
// ==============================
const getAllPayments = async (req, res) => {
    try {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const query = {};

        // Customer chỉ xem giao dịch của mình
        if (req.user.role === "Customer") {
            query.userId = req.user.id;
        }

        const rentalId = url.searchParams.get("rentalId");
        const status = url.searchParams.get("status");
        const paymentType = url.searchParams.get("paymentType");
        const method = url.searchParams.get("method");

        if (rentalId) {
            if (!isValidId(rentalId)) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "ID đơn thuê không hợp lệ"
                });
            }
            query.rentalId = rentalId;
        }

        if (status && VALID_STATUSES.includes(status)) {
            query.status = status;
        }

        if (paymentType && VALID_TYPES.includes(paymentType)) {
            query.paymentType = paymentType;
        }

        if (method && VALID_METHODS.includes(method)) {
            query.method = method;
        }

        const payments = await Payment.find(query)
            .populate("userId", "fullName email")
            .populate("confirmedBy", "fullName")
            .populate({
                path: "rentalId",
                select: "status totalPrice rentalDuration handoverDate expectedReturnDate"
            })
            .sort({ createdAt: -1 });

        sendResponse(res, 200, {
            success: true,
            total: payments.length,
            data: payments
        });
    } catch (error) {
        console.error("Get payments error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy danh sách thanh toán"
        });
    }
};

// ==============================
// GET /api/payments/summary
// THỐNG KÊ DOANH THU / CỌC / HOÀN TIỀN
// ==============================
const getPaymentSummary = async (req, res) => {
    try {
        const result = await Payment.aggregate([
            {
                $group: {
                    _id: {
                        paymentType: "$paymentType",
                        status: "$status"
                    },
                    totalAmount: { $sum: "$amount" },
                    count: { $sum: 1 }
                }
            }
        ]);

        const summary = {
            depositPaid: 0,
            rentalFeePaid: 0,
            extensionFeePaid: 0,
            penaltyPaid: 0,
            refundedTotal: 0,
            pendingTotal: 0,
            netRevenue: 0,
            totalTransactions: 0
        };

        for (const row of result) {
            const { paymentType, status } = row._id;
            const amount = Number(row.totalAmount || 0);
            summary.totalTransactions += row.count;

            if (status === "Pending") {
                summary.pendingTotal += amount;
            } else if (status === "Paid") {
                if (paymentType === "Deposit") summary.depositPaid += amount;
                if (paymentType === "RentalFee") summary.rentalFeePaid += amount;
                if (paymentType === "ExtensionFee") summary.extensionFeePaid += amount;
                if (paymentType === "Penalty") summary.penaltyPaid += amount;
                if (paymentType === "Refund") summary.refundedTotal += amount;
            } else if (status === "Refunded") {
                summary.refundedTotal += amount;
            }
        }

        summary.netRevenue =
            summary.rentalFeePaid +
            summary.extensionFeePaid +
            summary.penaltyPaid;

        sendResponse(res, 200, {
            success: true,
            data: summary
        });
    } catch (error) {
        console.error("Get payment summary error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi thống kê thanh toán"
        });
    }
};

// ==============================
// GET /api/payments/rental/:rentalId
// LỊCH SỬ & CÔNG NỢ CỦA 1 ĐƠN THUÊ
// ==============================
const getPaymentsByRental = async (req, res) => {
    try {
        const rentalId = req.params.rentalId;

        if (!isValidId(rentalId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(rentalId).select(
            "userId status totalPrice rentalDuration"
        );

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (
            req.user.role === "Customer" &&
            getId(rental.userId) !== req.user.id
        ) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền xem thanh toán của đơn thuê này"
            });
        }

        const payments = await Payment.find({ rentalId })
            .populate("userId", "fullName email")
            .populate("confirmedBy", "fullName")
            .sort({ createdAt: -1 });

        let totalDepositPaid = 0;
        let totalRentalPaid = 0;
        let totalPenaltyPaid = 0;
        let totalRefunded = 0;
        let totalPending = 0;

        for (const p of payments) {
            if (p.status === "Pending") {
                totalPending += p.amount;
            } else if (p.status === "Paid") {
                if (p.paymentType === "Deposit") totalDepositPaid += p.amount;
                if (p.paymentType === "RentalFee" || p.paymentType === "ExtensionFee") {
                    totalRentalPaid += p.amount;
                }
                if (p.paymentType === "Penalty") totalPenaltyPaid += p.amount;
                if (p.paymentType === "Refund") totalRefunded += p.amount;
            } else if (p.status === "Refunded") {
                totalRefunded += p.amount;
            }
        }

        const remainingAmount = Math.max(
            Number(rental.totalPrice || 0) - totalRentalPaid,
            0
        );

        sendResponse(res, 200, {
            success: true,
            data: {
                rentalId: rental._id,
                rentalStatus: rental.status,
                rentalTotalPrice: Number(rental.totalPrice || 0),
                totalDepositPaid,
                totalRentalPaid,
                totalPenaltyPaid,
                totalRefunded,
                totalPending,
                remainingAmount,
                payments
            }
        });
    } catch (error) {
        console.error("Get payments by rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy lịch sử thanh toán của đơn thuê"
        });
    }
};

// ==============================
// GET /api/payments/:id
// XEM CHI TIẾT 1 PHIẾU THANH TOÁN
// ==============================
const getPaymentById = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const payment = await Payment.findById(id)
            .populate("userId", "fullName email")
            .populate("confirmedBy", "fullName")
            .populate("rentalId");

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (
            req.user.role === "Customer" &&
            getId(payment.userId) !== req.user.id
        ) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền xem phiếu thanh toán này"
            });
        }

        sendResponse(res, 200, {
            success: true,
            data: payment
        });
    } catch (error) {
        console.error("Get payment error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy thông tin phiếu thanh toán"
        });
    }
};

// ==============================
// POST /api/payments
// TẠO PHIẾU THANH TOÁN (ADMIN / MANAGER)
// ==============================
const createPayment = async (req, res) => {
    try {
        const body = await getRequestBody(req);
        const {
            rentalId,
            paymentType,
            method = "BankTransfer",
            transactionCode = "",
            note = "",
            markAsPaid = false
        } = body;

        const amount = toValidAmount(body.amount);

        if (!rentalId || !isValidId(rentalId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        if (!VALID_TYPES.includes(paymentType)) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    "Loại thanh toán không hợp lệ. Chỉ chấp nhận: " +
                    VALID_TYPES.join(", ")
            });
        }

        if (amount === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số tiền thanh toán phải lớn hơn 0"
            });
        }

        if (!VALID_METHODS.includes(method)) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    "Phương thức thanh toán không hợp lệ. Chỉ chấp nhận: " +
                    VALID_METHODS.join(", ")
            });
        }

        const rental = await Rental.findById(rentalId);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        const now = new Date();
        const isImmediateDone = Boolean(markAsPaid);

        const initialStatus = isImmediateDone
            ? paymentType === "Refund"
                ? "Refunded"
                : "Paid"
            : "Pending";

        const payment = await Payment.create({
            paymentCode: generatePaymentCode(),
            rentalId: rental._id,
            userId: rental.userId,
            paymentType,
            amount,
            method,
            status: initialStatus,
            transactionCode:
                typeof transactionCode === "string" ? transactionCode.trim() : "",
            paidAt: isImmediateDone ? now : null,
            confirmedBy: isImmediateDone ? req.user.id : null,
            note: typeof note === "string" ? note.trim() : ""
        });

        await createNotification({
            userId: payment.userId,
            title: "Có phiếu thanh toán mới",
            message: `Phiếu ${payment.paymentCode} (${Number(payment.amount).toLocaleString("vi-VN")} VNĐ) đã được tạo cho đơn thuê #${rental._id.toString().slice(-6).toUpperCase()}.`,
            type: "Payment",
            rentalId: payment.rentalId,
            paymentId: payment._id,
            link: "/customer/payments"
        });

        sendResponse(res, 201, {
            success: true,
            message: "Tạo phiếu thanh toán thành công",
            data: payment
        });
    } catch (error) {
        console.error("Create payment error:", error);

        if (error.code === 11000) {
            return sendResponse(res, 409, {
                success: false,
                message: "Mã phiếu thanh toán bị trùng, vui lòng thử lại"
            });
        }

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi tạo phiếu thanh toán"
        });
    }
};

// ==============================
// PUT /api/payments/:id
// CẬP NHẬT PHIẾU ĐANG PENDING
// ==============================
const updatePayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const body = await getRequestBody(req);
        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (payment.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ có thể chỉnh sửa phiếu đang chờ thanh toán (Pending)"
            });
        }

        if (body.paymentType !== undefined) {
            if (!VALID_TYPES.includes(body.paymentType)) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Loại thanh toán không hợp lệ"
                });
            }
            payment.paymentType = body.paymentType;
        }

        if (body.amount !== undefined) {
            const amount = toValidAmount(body.amount);
            if (amount === null) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Số tiền thanh toán phải lớn hơn 0"
                });
            }
            payment.amount = amount;
        }

        if (body.method !== undefined) {
            if (!VALID_METHODS.includes(body.method)) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Phương thức thanh toán không hợp lệ"
                });
            }
            payment.method = body.method;
        }

        if (body.transactionCode !== undefined && typeof body.transactionCode === "string") {
            payment.transactionCode = body.transactionCode.trim();
        }

        if (body.note !== undefined && typeof body.note === "string") {
            payment.note = body.note.trim();
        }

        await payment.save();

        sendResponse(res, 200, {
            success: true,
            message: "Cập nhật phiếu thanh toán thành công",
            data: payment
        });
    } catch (error) {
        console.error("Update payment error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi cập nhật phiếu thanh toán"
        });
    }
};

// ==============================
// POST /api/payments/:id/confirm
// XÁC NHẬN ĐÃ THANH TOÁN / ĐÃ HOÀN TIỀN
// ==============================
const confirmPayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const body = await getRequestBody(req);
        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (payment.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ có thể xác nhận phiếu đang ở trạng thái Pending"
            });
        }

        payment.status = payment.paymentType === "Refund" ? "Refunded" : "Paid";
        payment.paidAt = new Date();
        payment.confirmedBy = req.user.id;

        if (typeof body.transactionCode === "string" && body.transactionCode.trim()) {
            payment.transactionCode = body.transactionCode.trim();
        }

        if (typeof body.note === "string" && body.note.trim()) {
            payment.note = body.note.trim();
        }

        await payment.save();

        await createNotification({
            userId: payment.userId,
            title: payment.status === "Refunded" ? "Đã xác nhận hoàn tiền" : "Đã xác nhận thanh toán",
            message: `Phiếu ${payment.paymentCode} (${Number(payment.amount).toLocaleString("vi-VN")} VNĐ) đã chuyển sang trạng thái ${payment.status === "Refunded" ? "Đã hoàn tiền" : "Đã thanh toán"}.`,
            type: "Payment",
            rentalId: payment.rentalId,
            paymentId: payment._id,
            link: "/customer/payments"
        });

        sendResponse(res, 200, {
            success: true,
            message:
                payment.status === "Refunded"
                    ? "Xác nhận hoàn tiền thành công"
                    : "Xác nhận thanh toán thành công",
            data: payment
        });
    } catch (error) {
        console.error("Confirm payment error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi xác nhận thanh toán"
        });
    }
};

// ==============================
// POST /api/payments/:id/fail
// ĐÁNH DẤU THANH TOÁN THẤT BẠI
// ==============================
const failPayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const body = await getRequestBody(req);
        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (payment.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ phiếu Pending mới có thể chuyển sang Failed"
            });
        }

        payment.status = "Failed";
        payment.confirmedBy = req.user.id;

        if (typeof body.reason === "string" && body.reason.trim()) {
            payment.note =
                `${payment.note ? payment.note + "\n" : ""}Lý do thất bại: ${body.reason.trim()}`;
        }

        await payment.save();

        sendResponse(res, 200, {
            success: true,
            message: "Đã đánh dấu thanh toán thất bại",
            data: payment
        });
    } catch (error) {
        console.error("Fail payment error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi cập nhật trạng thái thất bại"
        });
    }
};

// ==============================
// POST /api/payments/:id/refund
// HOÀN TIỀN CHO PHIẾU ĐÃ PAID
// ==============================
const refundPayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const body = await getRequestBody(req);
        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (payment.status !== "Paid") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ phiếu đã thanh toán (Paid) mới có thể hoàn tiền"
            });
        }

        payment.status = "Refunded";
        payment.confirmedBy = req.user.id;
        payment.paidAt = new Date();

        if (typeof body.reason === "string" && body.reason.trim()) {
            payment.note =
                `${payment.note ? payment.note + "\n" : ""}Lý do hoàn tiền: ${body.reason.trim()}`;
        }

        await payment.save();

        await createNotification({
            userId: payment.userId,
            title: "Đã hoàn tiền",
            message: `Phiếu ${payment.paymentCode} (${Number(payment.amount).toLocaleString("vi-VN")} VNĐ) đã được hoàn tiền.`,
            type: "Payment",
            rentalId: payment.rentalId,
            paymentId: payment._id,
            link: "/customer/payments"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Hoàn tiền thành công",
            data: payment
        });
    } catch (error) {
        console.error("Refund payment error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi hoàn tiền"
        });
    }
};

// ==============================
// POST /api/payments/:id/cancel
// HỦY PHIẾU ĐANG PENDING
// ==============================
const cancelPayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (payment.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ có thể hủy phiếu đang chờ thanh toán (Pending)"
            });
        }

        payment.status = "Cancelled";
        payment.confirmedBy = req.user.id;
        await payment.save();

        sendResponse(res, 200, {
            success: true,
            message: "Hủy phiếu thanh toán thành công",
            data: payment
        });
    } catch (error) {
        console.error("Cancel payment error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi hủy phiếu thanh toán"
        });
    }
};

// ==============================
// DELETE /api/payments/:id
// XÓA PHIẾU PENDING / FAILED / CANCELLED
// ==============================
const deletePayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (!["Pending", "Failed", "Cancelled"].includes(payment.status)) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    "Không thể xóa phiếu đã thanh toán hoặc đã hoàn tiền để bảo toàn lịch sử."
            });
        }

        await Payment.findByIdAndDelete(id);

        sendResponse(res, 200, {
            success: true,
            message: "Xóa phiếu thanh toán thành công"
        });
    } catch (error) {
        console.error("Delete payment error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi xóa phiếu thanh toán"
        });
    }
};

// ==============================
// POST /api/payments/:id/pay
// KHÁCH HÀNG TỰ THANH TOÁN (TỰ ĐỘNG CẬP NHẬT PAID)
// ==============================
const payMyPayment = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thanh toán không hợp lệ"
            });
        }

        const body = await getRequestBody(req);
        const payment = await Payment.findById(id);

        if (!payment) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thanh toán"
            });
        }

        if (getId(payment.userId) !== req.user.id) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền thanh toán phiếu này"
            });
        }

        if (payment.paymentType === "Refund") {
            return sendResponse(res, 400, {
                success: false,
                message: "Phiếu hoàn tiền do quản lý xử lý, không thể tự thanh toán"
            });
        }

        if (payment.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Phiếu thanh toán không ở trạng thái chờ thanh toán"
            });
        }

        const method = body.method || payment.method || "BankTransfer";
        if (!VALID_METHODS.includes(method)) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    "Phương thức thanh toán không hợp lệ. Chỉ chấp nhận: " +
                    VALID_METHODS.join(", ")
            });
        }

        const rawTx =
            typeof body.transactionCode === "string"
                ? body.transactionCode.trim()
                : "";
        const autoTx = `${method.slice(0, 3).toUpperCase()}${Date.now().toString().slice(-6)}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

        payment.method = method;
        payment.transactionCode = rawTx || autoTx;
        payment.status = "Paid";
        payment.paidAt = new Date();

        const extraNote =
            typeof body.note === "string" ? body.note.trim() : "";
        const methodNote = `Khách hàng đã thanh toán qua ${method}`;
        payment.note = extraNote
            ? `${payment.note ? payment.note + "\n" : ""}${methodNote} (${extraNote})`
            : `${payment.note ? payment.note + "\n" : ""}${methodNote}`;

        await payment.save();

        const formattedAmount = Number(payment.amount || 0).toLocaleString("vi-VN");

        // Thông báo cho Manager & Admin
        await notifyRoles(["Manager", "Admin"], {
            title: "Khách hàng đã thanh toán",
            message: `${req.user.fullName || req.user.email} đã thanh toán phiếu ${payment.paymentCode} (${formattedAmount} VNĐ) qua ${method}.`,
            type: "Payment",
            rentalId: payment.rentalId,
            paymentId: payment._id,
            link: "/payments"
        });

        // Thông báo xác nhận cho Customer
        await createNotification({
            userId: payment.userId,
            title: "Thanh toán thành công",
            message: `Phiếu ${payment.paymentCode} (${formattedAmount} VNĐ) đã được cập nhật trạng thái Đã thanh toán. Mã GD: ${payment.transactionCode}.`,
            type: "Payment",
            rentalId: payment.rentalId,
            paymentId: payment._id,
            link: "/customer/payments"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Thanh toán thành công! Trạng thái phiếu đã được cập nhật.",
            data: payment
        });
    } catch (error) {
        console.error("Pay my payment error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi thực hiện thanh toán"
        });
    }
};

module.exports = {
    getAllPayments,
    getPaymentSummary,
    getPaymentsByRental,
    getPaymentById,
    createPayment,
    updatePayment,
    payMyPayment,
    confirmPayment,
    failPayment,
    refundPayment,
    cancelPayment,
    deletePayment
};
