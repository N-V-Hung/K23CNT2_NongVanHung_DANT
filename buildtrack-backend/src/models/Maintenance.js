const mongoose = require("mongoose");

const maintenanceSchema = new mongoose.Schema(
    {
        deviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Device",
            required: true,
        },

        maintenanceDate: {
            type: Date,
            required: true,
        },

        maintenanceType: {
            type: String,
            required: true,
        },

        content: {
            type: String,
            required: true,
        },


        technician: {
            type: String,
            default: "",
        },

        cost: {
            type: Number,
            default: 0,
            min: 0,
        },

        status: {
            type: String,
            enum: ["Pending", "InProgress", "Completed"],
            default: "Pending",
        },

        note: {
            type: String,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Maintenance", maintenanceSchema);