const mongoose = require("mongoose");
const { Cart, Device, Rental } = require("../models");
const { notifyRoles } = require("../services/notificationService");

// ==============================
// ĐỌC JSON TỪ REQUEST
// ==============================
const getRequestBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk;

            if (body.length > 1024 * 1024) {
                const err = new Error("Request body quá lớn");
                err.statusCode = 400;
                reject(err);
                req.destroy();
            }
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                const err = new Error("Dữ liệu JSON không hợp lệ");
                err.statusCode = 400;
                reject(err);
            }
        });

        req.on("error", reject);
    });
};

// ==============================
// TRẢ JSON
// ==============================
const sendResponse = (res, statusCode, data) => {
    if (res.writableEnded) return;

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// ==============================
// HELPERS
// ==============================
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const toPositiveInteger = (value) => {
    const number = Number(value);

    if (!Number.isInteger(number) || number < 1) {
        return null;
    }

    return number;
};

// Tính tổng số lượng thiết bị đang được giữ bởi các đơn Approved
const getReservedQuantity = async (deviceId) => {
    const result = await Rental.aggregate([
        { $match: { status: "Approved" } },
        { $unwind: "$items" },
        {
            $match: {
                "items.deviceId": new mongoose.Types.ObjectId(
                    deviceId.toString()
                )
            }
        },
        {
            $group: {
                _id: null,
                total: { $sum: "$items.quantity" }
            }
        }
    ]);

    return result.length > 0 ? result[0].total : 0;
};

// Lấy hoặc tạo giỏ hàng rỗng cho user
const findOrCreateCart = async (userId) => {
    let cart = await Cart.findOne({ userId });

    if (!cart) {
        cart = await Cart.create({
            userId,
            items: [],
            rentalDuration: 1,
            note: ""
        });
    }

    return cart;
};

// Chuẩn hóa dữ liệu giỏ hàng trả về (kèm số lượng khả dụng & tạm tính theo giá DB)
const buildCartResponse = async (userId) => {
    const cart = await findOrCreateCart(userId);

    await cart.populate({
        path: "items.deviceId",
        select: "deviceCode name price quantity status image categoryId"
    });

    const items = [];
    let totalQuantity = 0;
    let dailyTotal = 0;

    for (const item of cart.items) {
        const device = item.deviceId;

        if (!device) {
            continue;
        }

        const reservedQuantity = await getReservedQuantity(device._id);
        const availableQuantity = Math.max(device.quantity - reservedQuantity, 0);
        const price = Number(device.price || 0);
        const lineDailyTotal = price * item.quantity;

        totalQuantity += item.quantity;
        dailyTotal += lineDailyTotal;

        items.push({
            _id: item._id,
            deviceId: device._id,
            deviceCode: device.deviceCode,
            name: device.name,
            image: device.image || "",
            status: device.status,
            price,
            priceSnapshot: Number(item.priceSnapshot || 0),
            stockQuantity: device.quantity,
            reservedQuantity,
            availableQuantity,
            quantity: item.quantity,
            lineDailyTotal,
            lineTotalPrice: lineDailyTotal * cart.rentalDuration,
            addedAt: item.addedAt
        });
    }

    return {
        _id: cart._id,
        userId: cart.userId,
        items,
        rentalDuration: cart.rentalDuration,
        note: cart.note,
        totalItems: items.length,
        totalQuantity,
        dailyTotal,
        estimatedTotal: dailyTotal * cart.rentalDuration,
        updatedAt: cart.updatedAt
    };
};

// ==============================
// GET /api/cart
// LẤY GIỎ HÀNG CỦA NGƯỜI DÙNG
// ==============================
const getMyCart = async (req, res) => {
    try {
        const data = await buildCartResponse(req.user.id);

        sendResponse(res, 200, {
            success: true,
            data
        });
    } catch (error) {
        console.error("Get cart error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi lấy giỏ hàng"
        });
    }
};

// ==============================
// POST /api/cart/items
// THÊM THIẾT BỊ VÀO GIỎ HÀNG
// ==============================
const addItemToCart = async (req, res) => {
    try {
        const body = await getRequestBody(req);
        const { deviceId } = body;
        const quantity =
            body.quantity === undefined ? 1 : toPositiveInteger(body.quantity);

        if (!deviceId || !isValidId(deviceId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        if (quantity === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số lượng phải là số nguyên dương"
            });
        }

        const device = await Device.findById(deviceId);

        if (!device) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        if (device.status === "Maintenance" || device.status === "Inactive") {
            return sendResponse(res, 400, {
                success: false,
                message: `Thiết bị ${device.name} hiện không thể cho thuê`
            });
        }

        const reservedQuantity = await getReservedQuantity(device._id);
        const availableQuantity = device.quantity - reservedQuantity;

        const cart = await findOrCreateCart(req.user.id);
        const existingIndex = cart.items.findIndex(
            (item) => item.deviceId.toString() === device._id.toString()
        );

        const nextQuantity =
            existingIndex >= 0
                ? cart.items[existingIndex].quantity + quantity
                : quantity;

        if (nextQuantity > availableQuantity) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    `Thiết bị ${device.name} chỉ còn ` +
                    `${Math.max(availableQuantity, 0)} chiếc khả dụng`
            });
        }

        if (existingIndex >= 0) {
            cart.items[existingIndex].quantity = nextQuantity;
            cart.items[existingIndex].priceSnapshot = Number(device.price || 0);
        } else {
            cart.items.push({
                deviceId: device._id,
                quantity: nextQuantity,
                priceSnapshot: Number(device.price || 0)
            });
        }

        await cart.save();

        const data = await buildCartResponse(req.user.id);

        sendResponse(res, 200, {
            success: true,
            message: "Đã thêm thiết bị vào giỏ hàng",
            data
        });
    } catch (error) {
        console.error("Add item to cart error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi thêm vào giỏ hàng"
        });
    }
};

// ==============================
// PUT /api/cart
// CẬP NHẬT SỐ NGÀY THUÊ / GHI CHÚ
// ==============================
const updateCartMeta = async (req, res) => {
    try {
        const body = await getRequestBody(req);
        const cart = await findOrCreateCart(req.user.id);

        if (body.rentalDuration !== undefined) {
            const rentalDuration = toPositiveInteger(body.rentalDuration);

            if (rentalDuration === null) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Thời gian thuê phải là số nguyên dương"
                });
            }

            cart.rentalDuration = rentalDuration;
        }

        if (body.note !== undefined) {
            if (typeof body.note !== "string") {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Ghi chú phải là chuỗi ký tự"
                });
            }

            cart.note = body.note.trim();
        }

        await cart.save();

        const data = await buildCartResponse(req.user.id);

        sendResponse(res, 200, {
            success: true,
            message: "Cập nhật thông tin giỏ hàng thành công",
            data
        });
    } catch (error) {
        console.error("Update cart meta error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi cập nhật giỏ hàng"
        });
    }
};

// ==============================
// PUT /api/cart/items/:deviceId
// CẬP NHẬT SỐ LƯỢNG THIẾT BỊ
// ==============================
const updateCartItemQuantity = async (req, res) => {
    try {
        const deviceId = req.params.deviceId;
        const body = await getRequestBody(req);
        const quantity = toPositiveInteger(body.quantity);

        if (!isValidId(deviceId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        if (quantity === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số lượng phải là số nguyên dương"
            });
        }

        const cart = await findOrCreateCart(req.user.id);
        const item = cart.items.find(
            (entry) => entry.deviceId.toString() === deviceId
        );

        if (!item) {
            return sendResponse(res, 404, {
                success: false,
                message: "Thiết bị không có trong giỏ hàng"
            });
        }

        const device = await Device.findById(deviceId);

        if (!device) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        if (device.status === "Maintenance" || device.status === "Inactive") {
            return sendResponse(res, 400, {
                success: false,
                message: `Thiết bị ${device.name} hiện không thể cho thuê`
            });
        }

        const reservedQuantity = await getReservedQuantity(device._id);
        const availableQuantity = device.quantity - reservedQuantity;

        if (quantity > availableQuantity) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    `Thiết bị ${device.name} chỉ còn ` +
                    `${Math.max(availableQuantity, 0)} chiếc khả dụng`
            });
        }

        item.quantity = quantity;
        item.priceSnapshot = Number(device.price || 0);

        await cart.save();

        const data = await buildCartResponse(req.user.id);

        sendResponse(res, 200, {
            success: true,
            message: "Cập nhật số lượng thiết bị thành công",
            data
        });
    } catch (error) {
        console.error("Update cart item error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi cập nhật số lượng"
        });
    }
};

// ==============================
// DELETE /api/cart/items/:deviceId
// XÓA 1 THIẾT BỊ KHỎI GIỎ HÀNG
// ==============================
const removeItemFromCart = async (req, res) => {
    try {
        const deviceId = req.params.deviceId;

        if (!isValidId(deviceId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        const cart = await findOrCreateCart(req.user.id);
        const originalLength = cart.items.length;

        cart.items = cart.items.filter(
            (item) => item.deviceId.toString() !== deviceId
        );

        if (cart.items.length === originalLength) {
            return sendResponse(res, 404, {
                success: false,
                message: "Thiết bị không có trong giỏ hàng"
            });
        }

        await cart.save();

        const data = await buildCartResponse(req.user.id);

        sendResponse(res, 200, {
            success: true,
            message: "Đã xóa thiết bị khỏi giỏ hàng",
            data
        });
    } catch (error) {
        console.error("Remove cart item error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi xóa thiết bị khỏi giỏ hàng"
        });
    }
};

// ==============================
// DELETE /api/cart
// XÓA TOÀN BỘ GIỎ HÀNG
// ==============================
const clearMyCart = async (req, res) => {
    try {
        const cart = await findOrCreateCart(req.user.id);

        cart.items = [];
        cart.rentalDuration = 1;
        cart.note = "";

        await cart.save();

        const data = await buildCartResponse(req.user.id);

        sendResponse(res, 200, {
            success: true,
            message: "Đã xóa toàn bộ giỏ hàng",
            data
        });
    } catch (error) {
        console.error("Clear cart error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi xóa giỏ hàng"
        });
    }
};

// ==============================
// POST /api/cart/checkout
// CHUYỂN GIỎ HÀNG THÀNH ĐƠN THUÊ
// ==============================
const checkoutCart = async (req, res) => {
    try {
        const body = await getRequestBody(req);
        const cart = await findOrCreateCart(req.user.id);

        if (!cart.items || cart.items.length === 0) {
            return sendResponse(res, 400, {
                success: false,
                message: "Giỏ hàng đang trống"
            });
        }

        const rentalDuration =
            body.rentalDuration !== undefined
                ? toPositiveInteger(body.rentalDuration)
                : cart.rentalDuration;

        if (rentalDuration === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Thời gian thuê phải là số nguyên dương"
            });
        }

        const note =
            body.note !== undefined && typeof body.note === "string"
                ? body.note.trim()
                : cart.note || "";

        const rentalItems = [];
        let totalPrice = 0;

        for (const item of cart.items) {
            const device = await Device.findById(item.deviceId);

            if (!device) {
                return sendResponse(res, 404, {
                    success: false,
                    message: "Có thiết bị trong giỏ hàng không còn tồn tại"
                });
            }

            if (device.status === "Maintenance" || device.status === "Inactive") {
                return sendResponse(res, 400, {
                    success: false,
                    message: `Thiết bị ${device.name} hiện không thể cho thuê`
                });
            }

            const reservedQuantity = await getReservedQuantity(device._id);
            const availableQuantity = device.quantity - reservedQuantity;

            if (item.quantity > availableQuantity) {
                return sendResponse(res, 400, {
                    success: false,
                    message:
                        `Thiết bị ${device.name} chỉ còn ` +
                        `${Math.max(availableQuantity, 0)} chiếc khả dụng`
                });
            }

            // Giá luôn lấy từ cơ sở dữ liệu
            const price = Number(device.price || 0);
            const itemTotalPrice = price * item.quantity * rentalDuration;

            rentalItems.push({
                deviceId: device._id,
                quantity: item.quantity,
                price,
                totalPrice: itemTotalPrice,
                conditionBeforeRental: "",
                conditionAfterReturn: ""
            });

            totalPrice += itemTotalPrice;
        }

        const rental = await Rental.create({
            userId: req.user.id,
            items: rentalItems,
            rentalDuration,
            totalPrice,
            note,
            status: "Pending"
        });

        // Xóa giỏ hàng sau khi tạo đơn thành công
        cart.items = [];
        cart.rentalDuration = 1;
        cart.note = "";
        await cart.save();

        // Gửi thông báo tới Manager & Admin
        await notifyRoles(["Manager", "Admin"], {
            title: "Đơn thuê mới từ giỏ hàng",
            message: `${req.user.fullName || req.user.email} vừa gửi đơn thuê ${rentalItems.length} loại thiết bị (${rentalDuration} ngày) — tổng ${totalPrice.toLocaleString("vi-VN")} VNĐ.`,
            type: "Rental",
            rentalId: rental._id,
            link: "/rentals"
        });

        sendResponse(res, 201, {
            success: true,
            message: "Đặt thuê từ giỏ hàng thành công",
            data: rental
        });
    } catch (error) {
        console.error("Checkout cart error:", error);

        sendResponse(res, error.statusCode || 500, {
            success: false,
            message: error.statusCode ? error.message : "Lỗi khi đặt thuê từ giỏ hàng"
        });
    }
};

module.exports = {
    getMyCart,
    addItemToCart,
    updateCartMeta,
    updateCartItemQuantity,
    removeItemFromCart,
    clearMyCart,
    checkoutCart
};
