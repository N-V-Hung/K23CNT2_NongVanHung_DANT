const Device = require("../models/Device");
const Category = require("../models/Category");
const Rental = require("../models/Rental");
const Maintenance = require("../models/Maintenance");

// LẤY DANH SÁCH THIẾT BỊ
const getAllDevices = async (filters = {}) => {
    const query = {};

    if (filters.name) {
        query.name = { $regex: filters.name, $options: "i" };
    }

    if (filters.categoryId) {
        query.categoryId = filters.categoryId;
    }

    if (filters.status) {
        query.status = filters.status;
    }

    return await Device.find(query)
        .populate("categoryId", "name")
        .sort({ createdAt: -1 });
};

// LẤY THIẾT BỊ THEO ID
const getDeviceById = async (id) => {
    const device = await Device.findById(id)
        .populate("categoryId", "name");

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    return device;
};

// TẠO THIẾT BỊ
const createDevice = async (data) => {
    const {
        deviceCode,
        name,
        categoryId,
        description,
        price,
        quantity,
    } = data;

    if (
        !deviceCode ||
        !name ||
        !categoryId ||
        price === undefined ||
        quantity === undefined
    ) {
        throw new Error("Vui lòng nhập đầy đủ thông tin thiết bị");
    }

    const existingDevice = await Device.findOne({ deviceCode });

    if (existingDevice) {
        throw new Error("Mã thiết bị đã tồn tại");
    }

    const category = await Category.findById(categoryId);

    if (!category) {
        throw new Error("Danh mục thiết bị không tồn tại");
    }

    if (!category.isActive) {
        throw new Error("Danh mục thiết bị đang bị khóa");
    }

    const device = await Device.create({
        deviceCode,
        name,
        categoryId,
        description: description || "",
        price,
        quantity,
        status: quantity > 0 ? "Available" : "Inactive",
    });

    return await device.populate("categoryId", "name");
};

// CẬP NHẬT THIẾT BỊ
const updateDevice = async (id, data) => {
    const device = await Device.findById(id);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    if (data.deviceCode) {
        const existingDevice = await Device.findOne({
            deviceCode: data.deviceCode,
            _id: { $ne: id },
        });

        if (existingDevice) {
            throw new Error("Mã thiết bị đã tồn tại");
        }
    }

    if (data.categoryId) {
        const category = await Category.findById(data.categoryId);

        if (!category) {
            throw new Error("Danh mục thiết bị không tồn tại");
        }

        if (!category.isActive) {
            throw new Error("Danh mục thiết bị đang bị khóa");
        }
    }

    const allowedFields = [
        "deviceCode",
        "name",
        "categoryId",
        "description",
        "price",
        "quantity",
        "status",
    ];

    allowedFields.forEach((field) => {
        if (data[field] !== undefined) {
            device[field] = data[field];
        }
    });

    await device.save();

    return await device.populate("categoryId", "name");
};

// XÓA THIẾT BỊ
const deleteDevice = async (id) => {
    const device = await Device.findById(id);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    const existingRental = await Rental.findOne({
        deviceId: id,
    });

    const existingMaintenance = await Maintenance.findOne({
        deviceId: id,
    });

    if (existingRental || existingMaintenance) {
        throw new Error(
            "Thiết bị đã có lịch sử thuê hoặc bảo trì, không thể xóa"
        );
    }

    await Device.findByIdAndDelete(id);

    return {
        message: "Xóa thiết bị thành công",
    };
};

// TÌM KIẾM THIẾT BỊ
const searchDevices = async (keyword) => {
    if (!keyword) {
        return await getAllDevices();
    }

    return await Device.find({
        $or: [
            { name: { $regex: keyword, $options: "i" } },
            { deviceCode: { $regex: keyword, $options: "i" } },
            { description: { $regex: keyword, $options: "i" } },
        ],
    })
        .populate("categoryId", "name")
        .sort({ createdAt: -1 });
};

module.exports = {
    getAllDevices,
    getDeviceById,
    createDevice,
    updateDevice,
    deleteDevice,
    searchDevices,
};