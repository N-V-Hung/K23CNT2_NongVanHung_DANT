const Maintenance = require("../models/Maintenance");
const Device = require("../models/Device");

// LẤY DANH SÁCH BẢO TRÌ
const getAllMaintenance = async (filters = {}) => {
    const query = {};

    if (filters.status) {
        query.status = filters.status;
    }

    if (filters.deviceId) {
        query.deviceId = filters.deviceId;
    }

    return await Maintenance.find(query)
        .populate("deviceId", "deviceCode name")
        .sort({ createdAt: -1 });
};

// LẤY BẢO TRÌ THEO ID
const getMaintenanceById = async (id) => {
    const maintenance = await Maintenance.findById(id)
        .populate("deviceId", "deviceCode name");

    if (!maintenance) {
        throw new Error("Không tìm thấy phiếu bảo trì");
    }

    return maintenance;
};

// TẠO PHIẾU BẢO TRÌ
const createMaintenance = async (data) => {
    const {
        deviceId,
        maintenanceDate,
        maintenanceType,
        content,
        cost,
        note,
    } = data;

    if (
        !deviceId ||
        !maintenanceDate ||
        !maintenanceType ||
        !content
    ) {
        throw new Error("Vui lòng nhập đầy đủ thông tin bảo trì");
    }

    const device = await Device.findById(deviceId);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    if (device.status === "Rented") {
        throw new Error("Thiết bị đang được thuê, không thể bảo trì");
    }

    const maintenance = await Maintenance.create({
        deviceId,
        maintenanceDate,
        maintenanceType,
        content,
        cost: cost || 0,
        note: note || "",
        status: "Pending",
    });

    device.status = "Maintenance";
    await device.save();

    return await maintenance.populate("deviceId", "deviceCode name");
};

// CẬP NHẬT PHIẾU BẢO TRÌ
const updateMaintenance = async (id, data) => {
    const maintenance = await Maintenance.findById(id);

    if (!maintenance) {
        throw new Error("Không tìm thấy phiếu bảo trì");
    }

    const allowedFields = [
        "maintenanceDate",
        "maintenanceType",
        "content",
        "cost",
        "status",
        "note",
    ];

    allowedFields.forEach((field) => {
        if (data[field] !== undefined) {
            maintenance[field] = data[field];
        }
    });

    await maintenance.save();

    // Nếu hoàn thành bảo trì thì cập nhật trạng thái thiết bị
    if (maintenance.status === "Completed") {
        const device = await Device.findById(maintenance.deviceId);

        if (device && device.status === "Maintenance") {
            device.status = device.quantity > 0
                ? "Available"
                : "Inactive";

            await device.save();
        }
    }

    return await maintenance.populate("deviceId", "deviceCode name");
};

// XÓA PHIẾU BẢO TRÌ
const deleteMaintenance = async (id) => {
    const maintenance = await Maintenance.findById(id);

    if (!maintenance) {
        throw new Error("Không tìm thấy phiếu bảo trì");
    }

    await Maintenance.findByIdAndDelete(id);

    return {
        message: "Xóa phiếu bảo trì thành công",
    };
};

module.exports = {
    getAllMaintenance,
    getMaintenanceById,
    createMaintenance,
    updateMaintenance,
    deleteMaintenance,
};