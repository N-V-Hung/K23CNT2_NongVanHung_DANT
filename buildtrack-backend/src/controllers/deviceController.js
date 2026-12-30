
const mongoose = require("mongoose");
const Device = require("../models/Device");
const Category = require("../models/Category");
const Rental = require("../models/Rental");
const Maintenance = require("../models/Maintenance");

// ==============================
// TRẢ PHẢN HỒI JSON
// ==============================
const sendJSON = (res, statusCode, data) => {
    if (res.writableEnded) return;

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// ==============================
// ĐỌC JSON TỪ REQUEST
// ==============================
const getRequestBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk;

            if (body.length > 1024 * 1024) {
                reject(new Error("Request body quá lớn"));
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch (error) {
                reject(new Error("Dữ liệu JSON không hợp lệ"));
            }
        });

        req.on("error", reject);
    });
};

// ==============================
// ĐỌC BODY JSON HOẶC FORM DATA
// ==============================
const readBody = async (req) => {
    const isMultipart = req.headers["content-type"]?.includes(
        "multipart/form-data"
    );

    if (isMultipart) {
        return req.body || {};
    }

    return await getRequestBody(req);
};

// ==============================
// KIỂM TRA OBJECT ID
// ==============================
const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// ==============================
// TÍNH SỐ LƯỢNG KHẢ DỤNG / ĐANG GIỮ / ĐANG THUÊ
// ==============================
const attachAvailability = async (devicesInput) => {
    const isArray = Array.isArray(devicesInput);
    const list = isArray ? devicesInput : [devicesInput];

    if (list.length === 0) {
        return isArray ? [] : null;
    }

    const deviceIds = list.map(
        (d) => new mongoose.Types.ObjectId(d._id.toString())
    );

    const stats = await Rental.aggregate([
        {
            $match: {
                status: { $in: ["Approved", "Rented"] }
            }
        },
        { $unwind: "$items" },
        {
            $match: {
                "items.deviceId": { $in: deviceIds }
            }
        },
        {
            $group: {
                _id: {
                    deviceId: "$items.deviceId",
                    status: "$status"
                },
                total: { $sum: "$items.quantity" }
            }
        }
    ]);

    const reservedMap = {};
    const rentedMap = {};

    for (const row of stats) {
        const key = row._id.deviceId.toString();
        if (row._id.status === "Approved") {
            reservedMap[key] = row.total;
        } else if (row._id.status === "Rented") {
            rentedMap[key] = row.total;
        }
    }

    const enriched = list.map((device) => {
        const obj = typeof device.toObject === "function"
            ? device.toObject()
            : { ...device };
        const key = obj._id.toString();
        const reservedQuantity = reservedMap[key] || 0;
        const rentedQuantity = rentedMap[key] || 0;
        const availableQuantity = Math.max(
            Number(obj.quantity || 0) - reservedQuantity,
            0
        );

        return {
            ...obj,
            reservedQuantity,
            rentedQuantity,
            availableQuantity
        };
    });

    return isArray ? enriched : enriched[0];
};

// ==============================
// 1. LẤY DANH SÁCH THIẾT BỊ
// ==============================
const getDevices = async (req, res) => {
    try {
        const devices = await Device.find()
            .populate("categoryId", "name")
            .sort({ createdAt: -1 });

        const enrichedDevices = await attachAvailability(devices);

        return sendJSON(res, 200, {
            success: true,
            message: "Lấy danh sách thiết bị thành công",
            total: enrichedDevices.length,
            data: enrichedDevices
        });

    } catch (error) {
        console.error("Get devices error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể lấy danh sách thiết bị"
        });
    }
};

// ==============================
// 2. LẤY CHI TIẾT THIẾT BỊ
// ==============================
const getDeviceById = async (req, res, id) => {
    try {
        if (!isValidId(id)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        const device = await Device.findById(id)
            .populate("categoryId", "name");

        if (!device) {
            return sendJSON(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        const enrichedDevice = await attachAvailability(device);

        return sendJSON(res, 200, {
            success: true,
            message: "Lấy thông tin thiết bị thành công",
            data: enrichedDevice
        });

    } catch (error) {
        console.error("Get device error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể lấy thông tin thiết bị"
        });
    }
};

// ==============================
// 3. THÊM THIẾT BỊ
// ==============================
const createDevice = async (req, res) => {
    try {
        const body = await readBody(req);

        const {
            deviceCode,
            name,
            categoryId,
            description
        } = body;

        const price = Number(body.price);
        const quantity = Number(body.quantity);

        // ĐƯỜNG DẪN ẢNH
        const image = req.file
            ? `/uploads/devices/${req.file.filename}`
            : "";

        // KIỂM TRA DỮ LIỆU
        if (
            typeof deviceCode !== "string" ||
            !deviceCode.trim() ||
            typeof name !== "string" ||
            !name.trim() ||
            !categoryId ||
            body.price === undefined ||
            body.quantity === undefined
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Vui lòng nhập đầy đủ mã, tên, danh mục, giá và số lượng"
            });
        }

        // KIỂM TRA GIÁ
        if (
            !Number.isFinite(price) ||
            price < 0
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Giá thuê không hợp lệ"
            });
        }

        // KIỂM TRA SỐ LƯỢNG
        if (
            !Number.isInteger(quantity) ||
            quantity < 0
        ) {
            return sendJSON(res, 400, {
                success: false,
                message: "Số lượng thiết bị phải là số nguyên không âm"
            });
        }

        // KIỂM TRA ID DANH MỤC
        if (!isValidId(categoryId)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID danh mục không hợp lệ"
            });
        }

        // KIỂM TRA DANH MỤC
        const category = await Category.findById(categoryId);

        if (!category) {
            return sendJSON(res, 404, {
                success: false,
                message: "Danh mục không tồn tại"
            });
        }

        if (!category.isActive) {
            return sendJSON(res, 400, {
                success: false,
                message: "Danh mục đang bị khóa"
            });
        }

        // KIỂM TRA MÃ THIẾT BỊ
        const normalizedCode = deviceCode.trim();

        const existingDevice = await Device.findOne({
            deviceCode: normalizedCode
        });

        if (existingDevice) {
            return sendJSON(res, 409, {
                success: false,
                message: "Mã thiết bị đã tồn tại"
            });
        }

        // TẠO THIẾT BỊ
        const device = await Device.create({
            deviceCode: normalizedCode,
            name: name.trim(),
            categoryId,
            description: description || "",
            price,
            quantity,
            image,
            status: quantity > 0 ? "Available" : "Inactive"
        });

        const populatedDevice = await device.populate(
            "categoryId",
            "name"
        );

        return sendJSON(res, 201, {
            success: true,
            message: "Thêm thiết bị thành công",
            data: populatedDevice
        });

    } catch (error) {
        console.error("Create device error:", error);

        if (error.code === 11000) {
            return sendJSON(res, 409, {
                success: false,
                message: "Mã thiết bị đã tồn tại"
            });
        }

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể thêm thiết bị"
        });
    }
};

// ==============================
// 4. CẬP NHẬT THIẾT BỊ
// ==============================
const updateDevice = async (req, res, id) => {
    try {
        if (!isValidId(id)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        const body = await readBody(req);

        // CHUYỂN GIÁ VÀ SỐ LƯỢNG
        if (body.price !== undefined) {
            body.price = Number(body.price);
        }

        if (body.quantity !== undefined) {
            body.quantity = Number(body.quantity);
        }

        const device = await Device.findById(id);

        if (!device) {
            return sendJSON(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        // CẬP NHẬT ẢNH
        // Nếu không chọn ảnh mới thì giữ ảnh cũ
        if (req.file) {
            device.image = `/uploads/devices/${req.file.filename}`;
        }

        // KIỂM TRA MÃ THIẾT BỊ
        if (body.deviceCode !== undefined) {
            if (
                typeof body.deviceCode !== "string" ||
                !body.deviceCode.trim()
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Mã thiết bị không hợp lệ"
                });
            }

            const normalizedCode = body.deviceCode.trim();

            const duplicateDevice = await Device.findOne({
                deviceCode: normalizedCode,
                _id: { $ne: id }
            });

            if (duplicateDevice) {
                return sendJSON(res, 409, {
                    success: false,
                    message: "Mã thiết bị đã được sử dụng"
                });
            }

            device.deviceCode = normalizedCode;
        }

        // CẬP NHẬT TÊN
        if (body.name !== undefined) {
            if (
                typeof body.name !== "string" ||
                !body.name.trim()
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Tên thiết bị không hợp lệ"
                });
            }

            device.name = body.name.trim();
        }

        // CẬP NHẬT DANH MỤC
        if (body.categoryId !== undefined) {
            if (!isValidId(body.categoryId)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "ID danh mục không hợp lệ"
                });
            }

            const category = await Category.findById(body.categoryId);

            if (!category) {
                return sendJSON(res, 404, {
                    success: false,
                    message: "Danh mục không tồn tại"
                });
            }

            if (!category.isActive) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Danh mục đang bị khóa"
                });
            }

            device.categoryId = body.categoryId;
        }

        // CẬP NHẬT MÔ TẢ
        if (body.description !== undefined) {
            if (typeof body.description !== "string") {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Mô tả thiết bị không hợp lệ"
                });
            }

            device.description = body.description;
        }

        // CẬP NHẬT GIÁ
        if (body.price !== undefined) {
            if (
                !Number.isFinite(body.price) ||
                body.price < 0
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Giá thuê không hợp lệ"
                });
            }

            device.price = body.price;
        }

        // CẬP NHẬT SỐ LƯỢNG
        if (body.quantity !== undefined) {
            if (
                !Number.isInteger(body.quantity) ||
                body.quantity < 0
            ) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Số lượng phải là số nguyên không âm"
                });
            }

            device.quantity = body.quantity;
        }

        // CẬP NHẬT TRẠNG THÁI
        if (body.status !== undefined) {
            const allowedStatuses = [
                "Available",
                "Rented",
                "Maintenance",
                "Inactive"
            ];

            if (!allowedStatuses.includes(body.status)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Trạng thái thiết bị không hợp lệ"
                });
            }

            device.status = body.status;
        }

        await device.save();

        const populatedDevice = await device.populate(
            "categoryId",
            "name"
        );

        return sendJSON(res, 200, {
            success: true,
            message: "Cập nhật thiết bị thành công",
            data: populatedDevice
        });

    } catch (error) {
        console.error("Update device error:", error);

        if (error.code === 11000) {
            return sendJSON(res, 409, {
                success: false,
                message: "Mã thiết bị đã được sử dụng"
            });
        }

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể cập nhật thiết bị"
        });
    }
};

// ==============================
// 5. XÓA THIẾT BỊ
// ==============================
const deleteDevice = async (req, res, id) => {
    try {
        if (!isValidId(id)) {
            return sendJSON(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        const device = await Device.findById(id);

        if (!device) {
            return sendJSON(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        // KIỂM TRA LỊCH SỬ THUÊ
        const existingRental = await Rental.findOne({
            deviceId: id
        });

        // KIỂM TRA LỊCH SỬ BẢO TRÌ
        const existingMaintenance = await Maintenance.findOne({
            deviceId: id
        });

        if (existingRental || existingMaintenance) {
            return sendJSON(res, 409, {
                success: false,
                message: "Thiết bị đã có lịch sử thuê hoặc bảo trì, không thể xóa"
            });
        }

        await Device.findByIdAndDelete(id);

        return sendJSON(res, 200, {
            success: true,
            message: "Xóa thiết bị thành công"
        });

    } catch (error) {
        console.error("Delete device error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể xóa thiết bị"
        });
    }
};

// ==============================
// 6. TÌM KIẾM VÀ TRA CỨU THIẾT BỊ - UC07
// ==============================
const searchDevices = async (req, res) => {
    try {
        const url = new URL(req.url, "http://localhost");

        const keyword = url.searchParams.get("keyword") || "";
        const categoryId = url.searchParams.get("categoryId") || "";
        const status = url.searchParams.get("status") || "";

        const filter = {};

        // TÌM THEO MÃ HOẶC TÊN
        if (keyword.trim()) {
            const escapedKeyword = keyword.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.$or = [
                {
                    deviceCode: {
                        $regex: escapedKeyword,
                        $options: "i"
                    }
                },
                {
                    name: {
                        $regex: escapedKeyword,
                        $options: "i"
                    }
                }
            ];
        }

        // LỌC THEO DANH MỤC
        if (categoryId) {
            if (!isValidId(categoryId)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "ID danh mục không hợp lệ"
                });
            }

            filter.categoryId = categoryId;
        }

        // LỌC THEO TRẠNG THÁI
        if (status) {
            const allowedStatuses = [
                "Available",
                "Rented",
                "Maintenance",
                "Inactive"
            ];

            if (!allowedStatuses.includes(status)) {
                return sendJSON(res, 400, {
                    success: false,
                    message: "Trạng thái thiết bị không hợp lệ"
                });
            }

            filter.status = status;
        }

        const devices = await Device.find(filter)
            .populate("categoryId", "name")
            .sort({ createdAt: -1 });

        const enrichedDevices = await attachAvailability(devices);

        return sendJSON(res, 200, {
            success: true,
            message: "Tìm kiếm thiết bị thành công",
            total: enrichedDevices.length,
            data: enrichedDevices
        });

    } catch (error) {
        console.error("Search devices error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể tìm kiếm thiết bị"
        });
    }
};

// ==============================
// EXPORT
// ==============================
module.exports = {
    getDevices,
    getDeviceById,
    createDevice,
    updateDevice,
    deleteDevice,
    searchDevices
};
