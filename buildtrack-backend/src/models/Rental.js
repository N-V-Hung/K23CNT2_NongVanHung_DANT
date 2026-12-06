
const mongoose = require("mongoose");

const rentalSchema = new mongoose.Schema(
    {
        // Người thuê thiết bị
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // Thiết bị được thuê
        deviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Device",
            required: true,
        },

        // Số lượng thiết bị thuê
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },

        // Thời gian thuê (ngày)
        rentalDuration: {
            type: Number,
            required: true,
            min: 1,
        },

        // Đơn giá thuê theo ngày
        price: {
            type: Number,
            required: true,
            min: 0,
        },

        // Tổng tiền thuê
        totalPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        // Ngày bàn giao thiết bị
        handoverDate: {
            type: Date,
            default: null,
        },

        // Ngày trả thiết bị thực tế
        actualReturnDate: {
            type: Date,
            default: null,
        },

        // Số ngày yêu cầu gia hạn
        extensionDays: {
            type: Number,
            default: 0,
            min: 0,
        },

        // Lý do gia hạn
        extensionReason: {
            type: String,
            default: "",
            trim: true,
        },

        // Trạng thái gia hạn
        extensionStatus: {
            type: String,
            enum: ["None", "Pending", "Approved", "Rejected"],
            default: "None",
        },

        // Trạng thái phiếu thuê
        status: {
            type: String,
            enum: [
                "Pending",
                "Approved",
                "Rejected",
                "Rented",
                "Returned",
                "Cancelled",
            ],
            default: "Pending",
        },

        // Người duyệt phiếu thuê
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        // Tình trạng thiết bị trước khi bàn giao
        conditionBeforeRental: {
            type: String,
            default: "",
            trim: true,
        },

        // Tình trạng thiết bị sau khi trả
        conditionAfterReturn: {
            type: String,
            default: "",
            trim: true,
        },

        // Ghi chú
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

// Index hỗ trợ tìm kiếm phiếu thuê
rentalSchema.index({ userId: 1, createdAt: -1 });
rentalSchema.index({ deviceId: 1, status: 1 });
rentalSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Rental", rentalSchema);
