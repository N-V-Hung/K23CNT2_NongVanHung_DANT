
const mongoose = require("mongoose");

const Maintenance = require("../models/Maintenance");
const Device = require("../models/Device");
const Rental = require("../models/Rental");

// ==============================
// TRẢ PHẢN HỒI JSON
// ==============================
const sendJSON = (res, statusCode, data) => {
    if (res.writableEnded) return;

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
    });

    res.end(JSON.stringify(data));
};

// ==============================
// ĐỌC JSON TỪ REQUEST
// ==============================
const getRequestBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = "";
        let finished = false;

        req.on("data", (chunk) => {
            if (finished) return;

            body += chunk.toString();

            if (body.length > 1024 * 1024) {
                finished = true;
                reject(new Error("Request body quá lớn"));
            }
        });

        req.on("end", () => {
            if (finished) return;

            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(new Error("Dữ liệu JSON không hợp lệ"));
            }
        });

        req.on("error", (error) => {
            if (!finished) {
                finished = true;
                reject(error);
            }
        });
    });
};

// ==============================
// KIỂM TRA OBJECT ID
// ==============================
const isValidId = (id) => {
    return (
        typeof id === "string" &&
        mongoose.Types.ObjectId.isValid(id)
    );
};

// ==============================
// KIỂM TRA TRẠNG THÁI BẢO TRÌ
// ==============================
const allowedStatuses = [
    "Pending",
    "InProgress",
    "Completed",
];

const isValidMaintenanceStatus = (status) => {
    return allowedStatuses.includes(status);
};

// ==============================
// LẤY ID TỪ REQUEST
// ==============================
const getId = (req, id) => {
    return id || req.params?.id;
};

// ==============================
// KIỂM TRA THIẾT BỊ ĐANG THUÊ
// ==============================
const isDeviceRented = async (deviceId) => {
    return Boolean(
        await Rental.exists({
            deviceId,
            status: "Rented",
        })
    );
};

// ==============================
// KIỂM TRA PHIẾU BẢO TRÌ ĐANG THỰC HIỆN
// ==============================
const hasActiveMaintenance = async (
    deviceId,
    excludeMaintenanceId = null
) => {
    const query = {
        deviceId,
        status: "InProgress",
    };

    if (excludeMaintenanceId) {
        query._id = {
            $ne: excludeMaintenanceId,
        };
    }

    return Boolean(await Maintenance.exists(query));
};

// ==============================
// ĐỒNG BỘ TRẠNG THÁI THIẾT BỊ
// ==============================
const syncDeviceStatus = async (
    deviceId,
    maintenanceStatus,
    excludeMaintenanceId = null
) => {
    const device = await Device.findById(deviceId);

    if (!device) return;

    // Nếu phiếu đang thực hiện bảo trì
    if (maintenanceStatus === "InProgress") {
        device.status = "Maintenance";
        await device.save();
        return;
    }

    // Kiểm tra phiếu bảo trì khác đang thực hiện
    const activeMaintenance = await hasActiveMaintenance(
        deviceId,
        excludeMaintenanceId
    );

    if (activeMaintenance) {
        device.status = "Maintenance";
        await device.save();
        return;
    }

    // Kiểm tra thiết bị có đang được thuê không
    const activeRental = await isDeviceRented(deviceId);

    if (activeRental) {
        device.status = "Rented";
    } else if (
        typeof device.quantity === "number" &&
        device.quantity > 0
    ) {
        device.status = "Available";
    } else {
        device.status = "Unavailable";
    }

    await device.save();
};

// ==============================
// 1. LẤY DANH SÁCH BẢO TRÌ
// ==============================
const getMaintenances = async (req, res) => {
    try {
        const maintenances = await Maintenance.find()
            .populate("deviceId", "deviceCode name status")
            .sort({ createdAt: -1 });

        return sendJSON(res, 200, {
            success: true,
            message: "Lấy danh sách bảo trì thành công",
            total: maintenances.length,
            data: maintenances,
        });
    } catch (error) {
        console.error("Get maintenances error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể lấy danh sách bảo trì",
        });
    }
};

// ==============================
// 2. LẤY CHI TIẾT BẢO TRÌ
// ==============================
const getMaintenanceById = async (req, res, id) => {
    try {
        id = getId(req, id);

        if (!isValidId(id)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID bảo trì không hợp lệ",
            });
        }

        const maintenance = await Maintenance.findById(id)
            .populate("deviceId", "deviceCode name status");

        if (!maintenance) {
            return sendJSON(res, 404, {
                success: false,
                message: "Không tìm thấy thông tin bảo trì",
            });
        }

        return sendJSON(res, 200, {
            success: true,
            message: "Lấy thông tin bảo trì thành công",
            data: maintenance,
        });
    } catch (error) {
        console.error("Get maintenance error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể lấy thông tin bảo trì",
        });
    }
};

// ==============================
// 3. THÊM LỊCH BẢO TRÌ
// ==============================
const createMaintenance = async (req, res) => {
    try {
        const body = await getRequestBody(req);

        const {
            deviceId,
            maintenanceDate,
            maintenanceType,
            content,
            description,
            technician,
            cost,
            status,
            note,
        } = body;

        const maintenanceContent = content || description;

        // Kiểm tra thông tin bắt buộc
        if (
            !deviceId ||
            !maintenanceDate ||
            !maintenanceType ||
            !maintenanceContent
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Vui lòng nhập đầy đủ thông tin bảo trì",
            });
        }

        // Kiểm tra ID thiết bị
        if (!isValidId(deviceId)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ",
            });
        }

        // Kiểm tra thiết bị tồn tại
        const device = await Device.findById(deviceId);

        if (!device) {
            return sendJSON(res, 404, {
                success: false,
                message: "Thiết bị không tồn tại",
            });
        }

        // Kiểm tra ngày bảo trì
        const parsedDate = new Date(maintenanceDate);

        if (Number.isNaN(parsedDate.getTime())) {
            return sendJSON(res, 400, {
                success: false,
                message: "Ngày bảo trì không hợp lệ",
            });
        }

        // Kiểm tra loại bảo trì
        if (
            typeof maintenanceType !== "string" ||
            !maintenanceType.trim()
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Loại bảo trì không hợp lệ",
            });
        }

        // Kiểm tra nội dung bảo trì
        if (

            typeof maintenanceContent !== "string" ||
            !maintenanceContent.trim()
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Nội dung bảo trì không hợp lệ",
            });
        }

        // Kiểm tra chi phí
        const parsedCost =
            cost === undefined ? 0 : Number(cost);

        if (
            !Number.isFinite(parsedCost) ||
            parsedCost < 0
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Chi phí bảo trì phải là số không âm",
            });
        }

        // Kiểm tra trạng thái
        const maintenanceStatus = status || "Pending";

        if (!isValidMaintenanceStatus(maintenanceStatus)) {
            return sendJSON(res, 400, {
                success: false,
                message: "Trạng thái bảo trì không hợp lệ",
            });
        }

        // Không cho tạo phiếu bảo trì với thiết bị đang thuê
        if (device.status === "Rented") {
            return sendJSON(res, 409, {
                success: false,
                message: "Thiết bị đang được thuê",
            });
        }

        // Kiểm tra phiếu bảo trì đang thực hiện
        const activeMaintenance = await hasActiveMaintenance(
            deviceId
        );

        if (activeMaintenance) {
            return sendJSON(res, 409, {
                success: false,
                message: "Thiết bị đang có phiếu bảo trì được thực hiện",
            });
        }

        // Không bắt đầu bảo trì nếu thiết bị không khả dụng
        if (
            maintenanceStatus === "InProgress" &&
            device.status !== "Available"
        ) {
            return sendJSON(res, 409, {
                success: false,
                message: "Thiết bị hiện không khả dụng để bắt đầu bảo trì",
            });
        }

        // Tạo phiếu bảo trì
        const maintenance = await Maintenance.create({
            deviceId,
            maintenanceDate: parsedDate,
            maintenanceType: maintenanceType.trim(),
            content: maintenanceContent.trim(),

            technician: typeof technician === "string"
                ? technician.trim()
                : "",

            cost: parsedCost,
            status: maintenanceStatus,
            note: typeof note === "string" ? note : "",
        });

        // Đồng bộ trạng thái thiết bị
        await syncDeviceStatus(
            deviceId,
            maintenanceStatus,
            maintenance._id
        );

        // Lấy thông tin thiết bị
        const populatedMaintenance = await maintenance.populate(
            "deviceId",
            "deviceCode name status"
        );

        return sendJSON(res, 201, {
            success: true,
            message: "Thêm lịch bảo trì thành công",
            data: populatedMaintenance,
        });
    } catch (error) {
        console.error("Create maintenance error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể thêm lịch bảo trì",
        });
    }
};

// ==============================
// 4. CẬP NHẬT BẢO TRÌ
// ==============================

const updateMaintenance = async (req, res, id) => {
    try {
        id = getId(req, id);

        if (!isValidId(id)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID bảo trì không hợp lệ",
            });
        }

        const maintenance = await Maintenance.findById(id);

        if (!maintenance) {
            return sendJSON(res, 404, {
                success: false,
                message: "Không tìm thấy thông tin bảo trì",
            });
        }

        const body = await getRequestBody(req);

        const oldDeviceId = maintenance.deviceId.toString();
        const oldStatus = maintenance.status;

        // Không cho sửa phiếu đã hoàn thành
        if (oldStatus === "Completed") {
            return sendJSON(res, 400, {
                success: false,
                message: "Lịch bảo trì đã hoàn thành không thể cập nhật",
            });
        }

        // ==============================
        // CẬP NHẬT THIẾT BỊ
        // ==============================
        if (body.deviceId !== undefined) {
            if (!isValidId(body.deviceId)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "ID thiết bị không hợp lệ",
                });
            }

            const device = await Device.findById(body.deviceId);

            if (!device) {
                return sendJSON(res, 404, {
                    success: false,
                    message: "Thiết bị không tồn tại",
                });
            }

            const isChangingDevice =
                body.deviceId.toString() !== oldDeviceId;

            // Chỉ kiểm tra thiết bị đang thuê khi đổi sang thiết bị khác
            if (isChangingDevice && device.status === "Rented") {
                return sendJSON(res, 409, {
                    success: false,
                    message: "Thiết bị đang được thuê",
                });
            }

            // Kiểm tra phiếu bảo trì khác
            const activeMaintenance = await hasActiveMaintenance(
                body.deviceId,
                maintenance._id
            );

            if (activeMaintenance) {
                return sendJSON(res, 409, {
                    success: false,
                    message: "Thiết bị đã có phiếu bảo trì đang thực hiện",
                });
            }

            maintenance.deviceId = body.deviceId;
        }

        // ==============================
        // CẬP NHẬT NGÀY
        // ==============================
        if (body.maintenanceDate !== undefined) {
            const parsedDate = new Date(body.maintenanceDate);

            if (Number.isNaN(parsedDate.getTime())) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Ngày bảo trì không hợp lệ",
                });
            }

            maintenance.maintenanceDate = parsedDate;
        }

        // ==============================
        // CẬP NHẬT LOẠI BẢO TRÌ
        // ==============================
        if (body.maintenanceType !== undefined) {
            if (
                typeof body.maintenanceType !== "string" ||
                !body.maintenanceType.trim()
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Loại bảo trì không hợp lệ",
                });
            }

            maintenance.maintenanceType =
                body.maintenanceType.trim();
        }

        // ==============================
        // CẬP NHẬT NỘI DUNG
        // ==============================
        const newContent = body.content !== undefined
            ? body.content
            : body.description;

        if (newContent !== undefined) {
            if (
                typeof newContent !== "string" ||
                !newContent.trim()
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Nội dung bảo trì không hợp lệ",
                });
            }

            maintenance.content = newContent.trim();
        }

        // ==============================
        // CẬP NHẬT NGƯỜI THỰC HIỆN
        // ==============================
        if (body.technician !== undefined) {
            if (typeof body.technician !== "string") {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Người thực hiện không hợp lệ",
                });
            }

            maintenance.technician = body.technician.trim();
        }

        // ==============================
        // CẬP NHẬT CHI PHÍ
        // ==============================
        if (body.cost !== undefined) {
            const parsedCost = Number(body.cost);

            if (
                !Number.isFinite(parsedCost) ||
                parsedCost < 0
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Chi phí bảo trì phải là số không âm",
                });
            }

            maintenance.cost = parsedCost;
        }

        // ==============================
        // CẬP NHẬT GHI CHÚ
        // ==============================
        if (body.note !== undefined) {
            if (typeof body.note !== "string") {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Ghi chú không hợp lệ",
                });
            }

            maintenance.note = body.note;
        }

        // ==============================
        // CẬP NHẬT TRẠNG THÁI
        // ==============================
        if (body.status !== undefined) {
            if (!isValidMaintenanceStatus(body.status)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Trạng thái bảo trì không hợp lệ",
                });
            }

            maintenance.status = body.status;
        }

        // ==============================
        // KIỂM TRA THIẾT BỊ
        // ==============================
        const newDevice = await Device.findById(
            maintenance.deviceId
        );

        if (!newDevice) {
            return sendJSON(res, 404, {
                success: false,
                message: "Thiết bị không tồn tại",
            });
        }

        // Chỉ chặn khi chuyển phiếu sang InProgress
        // trên thiết bị đang thuê
        if (
            maintenance.status === "InProgress" &&
            oldStatus !== "InProgress" &&
            newDevice.status === "Rented"
        ) {
            return sendJSON(res, 409, {
                success: false,
                message: "Thiết bị đang được thuê, không thể bắt đầu bảo trì",
            });
        }

        // Không bắt đầu bảo trì nếu thiết bị không khả dụng
        if (
            maintenance.status === "InProgress" &&
            oldStatus !== "InProgress" &&
            newDevice.status !== "Available" &&
            newDevice.status !== "Maintenance"
        ) {
            return sendJSON(res, 409, {
                success: false,
                message: "Thiết bị hiện không khả dụng để bắt đầu bảo trì",
            });
        }

        // Kiểm tra phiếu khác đang thực hiện
        if (maintenance.status === "InProgress") {
            const activeMaintenance = await hasActiveMaintenance(
                maintenance.deviceId,
                maintenance._id
            );

            if (activeMaintenance) {
                return sendJSON(res, 409, {
                    success: false,
                    message: "Thiết bị đã có phiếu bảo trì đang thực hiện",
                });
            }
        }

        // ==============================
        // LƯU THÔNG TIN
        // ==============================
        await maintenance.save();

        const newDeviceId = maintenance.deviceId.toString();

        // Đồng bộ thiết bị cũ nếu thay đổi thiết bị
        if (oldDeviceId !== newDeviceId) {
            await syncDeviceStatus(oldDeviceId, "Pending");
        }

        // Đồng bộ thiết bị mới
        await syncDeviceStatus(
            newDeviceId,
            maintenance.status,
            maintenance._id
        );

        // Populate thông tin thiết bị
        const populatedMaintenance = await maintenance.populate(
            "deviceId",
            "deviceCode name status"
        );

        return sendJSON(res, 200, {
            success: true,
            message: "Cập nhật thông tin bảo trì thành công",
            data: populatedMaintenance,
        });
    } catch (error) {
        console.error("Update maintenance error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể cập nhật thông tin bảo trì",
        });
    }
};

// ==============================
// 5. XÓA BẢO TRÌ
// ==============================
const deleteMaintenance = async (req, res, id) => {
    try {
        id = getId(req, id);

        // Kiểm tra ID
        if (!isValidId(id)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID bảo trì không hợp lệ",
            });
        }

        const maintenance = await Maintenance.findById(id);

        if (!maintenance) {
            return sendJSON(res, 404, {
                success: false,
                message: "Không tìm thấy thông tin bảo trì",
            });
        }

        // Không cho xóa phiếu đang thực hiện
        if (maintenance.status === "InProgress") {
            return sendJSON(res, 409, {
                success: false,
                message: "Không thể xóa lịch bảo trì đang thực hiện",
            });
        }

        const deviceId = maintenance.deviceId.toString();

        // Xóa phiếu
        await Maintenance.findByIdAndDelete(id);

        // Đồng bộ trạng thái thiết bị
        await syncDeviceStatus(
            deviceId,
            "Pending"
        );

        return sendJSON(res, 200, {
            success: true,
            message: "Xóa thông tin bảo trì thành công",
        });
    } catch (error) {
        console.error("Delete maintenance error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể xóa thông tin bảo trì",
        });
    }
};

// ==============================
// EXPORT
// ==============================
module.exports = {
    getMaintenances,
    getMaintenanceById,
    createMaintenance,
    updateMaintenance,
    deleteMaintenance,
};
