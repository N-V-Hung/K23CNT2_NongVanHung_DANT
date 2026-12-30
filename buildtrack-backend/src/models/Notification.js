const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        // Người nhận thông báo
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // Tiêu đề ngắn gọn
        title: {
            type: String,
            required: true,
            trim: true,
        },

        // Nội dung chi tiết
        message: {
            type: String,
            required: true,
            trim: true,
        },

        // Phân loại thông báo
        type: {
            type: String,
            enum: ["Rental", "Extension", "Payment", "Maintenance", "System"],
            default: "System",
        },

        // Liên kết nghiệp vụ (tùy chọn)
        rentalId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Rental",
            default: null,
        },

        paymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Payment",
            default: null,
        },

        // Đường dẫn điều hướng trên Frontend (VD: /customer/orders, /payments)
        link: {
            type: String,
            default: "",
            trim: true,
        },

        // Trạng thái đã đọc
        isRead: {
            type: Boolean,
            default: false,
        },

        // Thời điểm đọc thông báo
        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Index hỗ trợ lấy danh sách & đếm thông báo chưa đọc nhanh
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ rentalId: 1 });
notificationSchema.index({ paymentId: 1 });

module.exports = mongoose.model("Notification", notificationSchema);
