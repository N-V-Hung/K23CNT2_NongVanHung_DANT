const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        // Mã phiếu thanh toán duy nhất (VD: PAY20261228001)
        paymentCode: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        // Đơn thuê liên quan
        rentalId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Rental",
            required: true,
        },

        // Khách hàng thực hiện thanh toán / nhận hoàn tiền
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // Loại khoản thu/chi:
        // Deposit: Tiền đặt cọc | RentalFee: Tiền thuê | ExtensionFee: Phí gia hạn
        // Penalty: Phí phạt / hư hỏng / trả muộn | Refund: Hoàn cọc
        paymentType: {
            type: String,
            enum: ["Deposit", "RentalFee", "ExtensionFee", "Penalty", "Refund"],
            required: true,
        },

        // Số tiền giao dịch (VNĐ)
        amount: {
            type: Number,
            required: true,
            min: 0,
        },

        // Phương thức thanh toán
        method: {
            type: String,
            enum: ["Cash", "BankTransfer", "VNPay", "MoMo"],
            default: "BankTransfer",
        },

        // Trạng thái thanh toán
        status: {
            type: String,
            enum: ["Pending", "Paid", "Failed", "Refunded", "Cancelled"],
            default: "Pending",
        },

        // Mã giao dịch ngân hàng / cổng thanh toán (nếu có)
        transactionCode: {
            type: String,
            default: "",
            trim: true,
        },

        // Thời điểm thanh toán / hoàn tiền thành công
        paidAt: {
            type: Date,
            default: null,
        },

        // Admin hoặc Manager xác nhận giao dịch
        confirmedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        // Ghi chú thêm (VD: lý do phạt, đợt gia hạn lần mấy)
        note: {
            type: String,
            default: "",
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

// Index phục vụ tra cứu lịch sử thanh toán và thống kê doanh thu
paymentSchema.index({ rentalId: 1, createdAt: -1 });
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, paymentType: 1 });
paymentSchema.index({ paidAt: -1 });

module.exports = mongoose.model("Payment", paymentSchema);
