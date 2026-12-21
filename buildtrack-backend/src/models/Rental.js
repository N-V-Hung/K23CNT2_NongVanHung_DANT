const mongoose = require("mongoose");

// Chi tiết từng thiết bị trong đơn thuê
const rentalItemSchema = new mongoose.Schema(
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
        },

        // Đơn giá thuê theo ngày
        price: {
            type: Number,
            required: true,
            min: 0,
        },

        // Thành tiền của thiết bị
        totalPrice: {
            type: Number,
            required: true,
            min: 0,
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
    },
    { _id: true }
);

const rentalSchema = new mongoose.Schema(
    {
        // Người thuê thiết bị
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // Danh sách thiết bị trong cùng một đơn thuê
        items: {
            type: [rentalItemSchema],
            required: true,
            validate: {
                validator: function (items) {
                    return items && items.length > 0;
                },
                message: "Đơn thuê phải có ít nhất một thiết bị",
            },
        },

        // Thời gian thuê chung (ngày)
        rentalDuration: {
            type: Number,
            required: true,
            min: 1,
        },

        // Tổng tiền của toàn bộ đơn thuê
        totalPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        // Ngày bàn giao
        handoverDate: {
            type: Date,
            default: null,
        },

        // Ngày hẹn trả dự kiến
        expectedReturnDate: {
            type: Date,
            default: null,
        },

        // Ngày hoàn trả thực tế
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

        // Lý do từ chối gia hạn
        extensionRejectReason: {
            type: String,
            default: "",
            trim: true,
        },

        // Người duyệt / từ chối gia hạn gần nhất
        extensionApprovedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        // Thời điểm duyệt / từ chối gia hạn gần nhất
        extensionApprovedAt: {
            type: Date,
            default: null,
        },

        // Lịch sử các lần gia hạn
        extensionHistory: [
            {
                days: {
                    type: Number,
                    required: true,
                    min: 1,
                },
                reason: {
                    type: String,
                    default: "",
                    trim: true,
                },
                extraAmount: {
                    type: Number,
                    default: 0,
                    min: 0,
                },
                status: {
                    type: String,
                    enum: ["Approved", "Rejected"],
                    required: true,
                },
                rejectReason: {
                    type: String,
                    default: "",
                    trim: true,
                },
                processedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                    default: null,
                },
                processedAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],

        // Trạng thái đơn thuê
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

        // Người duyệt đơn
        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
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

// Index
rentalSchema.index({ userId: 1, createdAt: -1 });
rentalSchema.index({ "items.deviceId": 1, status: 1 });
rentalSchema.index({ status: 1, createdAt: -1 });
rentalSchema.index({ extensionStatus: 1, createdAt: -1 });

module.exports = mongoose.model("Rental", rentalSchema);
