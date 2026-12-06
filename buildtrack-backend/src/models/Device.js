const mongoose = require("mongoose");

const deviceSchema = new mongoose.Schema(
    {
        deviceCode: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        name: {
            type: String,
            required: true,
            trim: true,
        },

        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        description: {
            type: String,
            default: "",
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

        quantity: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        status: {
            type: String,
            enum: ["Available", "Rented", "Maintenance", "Inactive"],
            default: "Available",
        },
        image: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Device", deviceSchema);