const mongoose = require("mongoose");

// Chi tiết từng thiết bị trong giỏ hàng
const cartItemSchema = new mongoose.Schema(
    {
        deviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Device",
            required: true,
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1,
        },

        // Đơn giá tham khảo tại thời điểm thêm vào giỏ (khi đặt đơn vẫn lấy giá từ DB)
        priceSnapshot: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Thời điểm thêm thiết bị vào giỏ
        addedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: true }
);

const cartSchema = new mongoose.Schema(
    {
        // Mỗi người dùng có 1 giỏ hàng đang hoạt động
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        // Danh sách thiết bị đã chọn
        items: {
            type: [cartItemSchema],
            default: [],
        },

        // Số ngày thuê dự kiến (mặc định 1 ngày)
        rentalDuration: {
            type: Number,
            default: 1,
            min: 1,
        },

        // Ghi chú dự kiến cho đơn thuê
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

// Index hỗ trợ tra cứu thiết bị đang nằm trong giỏ hàng
cartSchema.index({ "items.deviceId": 1 });

module.exports = mongoose.model("Cart", cartSchema);
