const crypto = require("crypto");
const mongoose = require("mongoose");
const { Rental, Device, User, Payment } = require("../models");
const { createNotification, notifyRoles } = require("../services/notificationService");

const generatePaymentCode = (prefix = "PAY") => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `${prefix}${yyyy}${mm}${dd}-${suffix}`;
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
// KIỂM TRA ID
// ==============================
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ==============================
// KIỂM TRA SỐ NGUYÊN DƯƠNG
// ==============================
const toPositiveInteger = (value) => {
    const number = Number(value);

    if (!Number.isInteger(number) || number < 1) {
        return null;
    }

    return number;
};

// ==============================
// LẤY ID DẠNG STRING
// ==============================
const getId = (value) => {
    if (!value) return "";

    return value._id
        ? value._id.toString()
        : value.toString();
};

// ==============================
// TÍNH SỐ LƯỢNG ĐÃ ĐƯỢC ĐẶT
// Các đơn Approved đang giữ thiết bị
// ==============================
const getReservedQuantity = async (
    deviceId,
    excludeRentalId = null
) => {
    const match = {
        status: "Approved"
    };

    if (excludeRentalId) {
        match._id = {
            $ne: new mongoose.Types.ObjectId(
                excludeRentalId.toString()
            )
        };
    }

    const result = await Rental.aggregate([
        { $match: match },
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
                total: {
                    $sum: "$items.quantity"
                }
            }
        }
    ]);

    return result.length > 0 ? result[0].total : 0;
};

// ==============================
// LẤY DANH SÁCH PHIẾU THUÊ
// ==============================
const getAllRentals = async (req, res) => {
    try {
        const url = new URL(
            req.url,
            `http://${req.headers.host}`
        );

        const query = {};

        // Customer chỉ xem đơn thuê của mình
        if (req.user.role === "Customer") {
            query.userId = req.user.id;
        }

        // Lọc trạng thái đơn thuê
        const status = url.searchParams.get("status");

        if (status) {
            query.status = status;
        }

        // Lọc trạng thái gia hạn
        const extensionStatus = url.searchParams.get("extensionStatus");

        if (extensionStatus) {
            query.extensionStatus = extensionStatus;
        }

        const rentals = await Rental.find(query)
            .populate("userId", "fullName email")
            .populate({
                path: "items.deviceId",
                select: "deviceCode name price quantity status image"
            })
            .populate("approvedBy", "fullName")
            .populate("extensionApprovedBy", "fullName")
            .sort({ createdAt: -1 });

        sendResponse(res, 200, {
            success: true,
            data: rentals
        });

    } catch (error) {
        console.error("Get rentals error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy danh sách đơn thuê"
        });
    }
};

// ==============================
// LẤY ĐƠN THUÊ THEO ID
// ==============================
const getRentalById = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id)
            .populate("userId", "fullName email")
            .populate({
                path: "items.deviceId"
            })
            .populate("approvedBy", "fullName")
            .populate("extensionApprovedBy", "fullName")
            .populate("extensionHistory.processedBy", "fullName");

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        // Customer chỉ xem đơn thuê của mình
        if (
            req.user.role === "Customer" &&
            getId(rental.userId) !== req.user.id
        ) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền xem đơn thuê này"
            });
        }

        sendResponse(res, 200, {
            success: true,
            data: rental
        });

    } catch (error) {
        console.error("Get rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy thông tin đơn thuê"
        });
    }
};

// ==============================
// TẠO ĐƠN THUÊ NHIỀU THIẾT BỊ
// ==============================
const createRental = async (req, res) => {
    try {
        const data = await getRequestBody(req);

        const items = data.items;
        const rentalDuration = toPositiveInteger(
            data.rentalDuration
        );
        const note = data.note || "";

        // Kiểm tra danh sách thiết bị
        if (!Array.isArray(items) || items.length === 0) {
            return sendResponse(res, 400, {
                success: false,
                message: "Đơn thuê phải có ít nhất một thiết bị"
            });
        }

        if (rentalDuration === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Thời gian thuê phải là số nguyên dương"
            });
        }

        // ==============================
        // XÁC ĐỊNH NGƯỜI THUÊ
        // ==============================
        let customerId;

        if (
            req.user.role === "Admin" ||
            req.user.role === "Manager"
        ) {
            customerId = data.customerId || data.userId;
        } else if (req.user.role === "Customer") {
            customerId = req.user.id;
        } else {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền tạo đơn thuê"
            });
        }

        if (!isValidId(customerId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID khách hàng không hợp lệ"
            });
        }

        const customer = await User.findById(customerId);

        if (!customer) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy khách hàng"
            });
        }

        if (
            (
                req.user.role === "Admin" ||
                req.user.role === "Manager"
            ) &&
            customer.role !== "Customer"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Người được chọn không phải tài khoản khách hàng"
            });
        }

        // ==============================
        // KIỂM TRA TRÙNG THIẾT BỊ
        // ==============================
        const deviceIds = [];

        for (const item of items) {
            if (!item.deviceId || !isValidId(item.deviceId)) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "ID thiết bị không hợp lệ"
                });
            }

            if (deviceIds.includes(item.deviceId.toString())) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Thiết bị bị trùng trong đơn thuê"
                });
            }

            deviceIds.push(item.deviceId.toString());
        }

        // ==============================
        // KIỂM TRA TỪNG THIẾT BỊ
        // ==============================
        const rentalItems = [];
        let totalPrice = 0;

        for (const item of items) {
            const quantity = toPositiveInteger(item.quantity);

            if (quantity === null) {
                return sendResponse(res, 400, {
                    success: false,
                    message: "Số lượng từng thiết bị phải là số nguyên dương"
                });
            }

            const device = await Device.findById(item.deviceId);

            if (!device) {
                return sendResponse(res, 404, {
                    success: false,
                    message: `Không tìm thấy thiết bị có ID ${item.deviceId}`
                });
            }

            if (
                device.status === "Maintenance" ||
                device.status === "Inactive"
            ) {
                return sendResponse(res, 400, {
                    success: false,
                    message: `Thiết bị ${device.name} hiện không thể cho thuê`
                });
            }

            const reservedQuantity = await getReservedQuantity(
                device._id
            );

            const availableQuantity =
                device.quantity - reservedQuantity;

            if (quantity > availableQuantity) {
                return sendResponse(res, 400, {
                    success: false,
                    message:
                        `Thiết bị ${device.name} chỉ còn ` +
                        `${Math.max(availableQuantity, 0)} chiếc khả dụng`
                });
            }

            // Giá lấy từ cơ sở dữ liệu, không lấy từ Frontend
            const price = Number(device.price);

            const itemTotalPrice =
                price * quantity * rentalDuration;

            rentalItems.push({
                deviceId: device._id,
                quantity,
                price,
                totalPrice: itemTotalPrice,
                conditionBeforeRental: "",
                conditionAfterReturn: ""
            });

            totalPrice += itemTotalPrice;
        }

        // ==============================
        // TẠO MỘT ĐƠN THUÊ
        // ==============================
        const rental = await Rental.create({
            userId: customerId,
            items: rentalItems,
            rentalDuration,
            totalPrice,
            note,
            status: "Pending"
        });

        if (req.user.role === "Customer") {
            await notifyRoles(["Manager", "Admin"], {
                title: "Đơn thuê thiết bị mới",
                message: `${customer.fullName || customer.email} vừa tạo đơn thuê ${rentalItems.length} loại thiết bị (${rentalDuration} ngày).`,
                type: "Rental",
                rentalId: rental._id,
                link: "/rentals"
            });
        }

        sendResponse(res, 201, {
            success: true,
            message: "Tạo đơn thuê nhiều thiết bị thành công",
            data: rental
        });

    } catch (error) {
        console.error("Create rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi tạo đơn thuê"
        });
    }
};

// ==============================
// DUYỆT ĐƠN THUÊ
// ==============================
const approveRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (rental.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Đơn thuê không ở trạng thái chờ duyệt"
            });
        }

        // Kiểm tra tất cả thiết bị trong đơn
        for (const item of rental.items) {
            const device = await Device.findById(item.deviceId);

            if (!device) {
                return sendResponse(res, 404, {
                    success: false,
                    message: "Không tìm thấy một thiết bị trong đơn thuê"
                });
            }

            if (
                device.status === "Maintenance" ||
                device.status === "Inactive"
            ) {
                return sendResponse(res, 400, {
                    success: false,
                    message: `Thiết bị ${device.name} không đủ điều kiện cho thuê`
                });
            }

            const reservedQuantity = await getReservedQuantity(
                device._id,
                rental._id
            );

            const availableQuantity =
                device.quantity - reservedQuantity;

            if (item.quantity > availableQuantity) {
                return sendResponse(res, 400, {
                    success: false,
                    message:
                        `Thiết bị ${device.name} chỉ còn ` +
                        `${Math.max(availableQuantity, 0)} chiếc khả dụng`
                });
            }
        }

        rental.status = "Approved";
        rental.approvedBy = req.user.id;

        await rental.save();

        // Tự động tạo phiếu đặt cọc 30% chờ thanh toán nếu đơn chưa có phiếu cọc
        const existingDeposit = await Payment.findOne({
            rentalId: rental._id,
            paymentType: "Deposit"
        });

        if (!existingDeposit && Number(rental.totalPrice || 0) > 0) {
            await Payment.create({
                paymentCode: generatePaymentCode("DEP"),
                rentalId: rental._id,
                userId: rental.userId,
                paymentType: "Deposit",
                amount: Math.round(Number(rental.totalPrice) * 0.3),
                method: "BankTransfer",
                status: "Pending",
                note: "Tiền đặt cọc 30% tự động tạo khi duyệt đơn thuê"
            }).catch((err) => console.error("Auto create deposit error:", err));
        }

        await createNotification({
            userId: rental.userId,
            title: "Đơn thuê đã được duyệt",
            message: `Đơn thuê #${rental._id.toString().slice(-6).toUpperCase()} đã được duyệt. Vui lòng hoàn tất tiền đặt cọc 30% trước khi nhận thiết bị.`,
            type: "Rental",
            rentalId: rental._id,
            link: "/customer/orders"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Duyệt đơn thuê thành công",
            data: rental
        });

    } catch (error) {
        console.error("Approve rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi duyệt đơn thuê"
        });
    }
};

// ==============================
// TỪ CHỐI ĐƠN THUÊ
// ==============================
const rejectRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (rental.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ có thể từ chối đơn đang chờ duyệt"
            });
        }

        rental.status = "Rejected";
        rental.approvedBy = req.user.id;

        if (data.reason && data.reason.trim()) {
            rental.note =
                `${rental.note || ""}\nLý do từ chối: ${data.reason.trim()}`;
        }

        await rental.save();

        await createNotification({
            userId: rental.userId,
            title: "Đơn thuê bị từ chối",
            message: `Đơn thuê #${rental._id.toString().slice(-6).toUpperCase()} đã bị từ chối.${data.reason && data.reason.trim() ? ` Lý do: ${data.reason.trim()}` : ""}`,
            type: "Rental",
            rentalId: rental._id,
            link: "/customer/orders"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Từ chối đơn thuê thành công",
            data: rental
        });

    } catch (error) {
        console.error("Reject rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi từ chối đơn thuê"
        });
    }
};

// ==============================
// BÀN GIAO TẤT CẢ THIẾT BỊ
// ==============================
const handoverRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (rental.status !== "Approved") {
            return sendResponse(res, 400, {
                success: false,
                message: "Đơn thuê chưa được duyệt"
            });
        }

        // Kiểm tra toàn bộ thiết bị trước khi trừ kho
        const devicesToUpdate = [];

        for (const item of rental.items) {
            const device = await Device.findById(item.deviceId);

            if (!device) {
                return sendResponse(res, 404, {
                    success: false,
                    message: "Không tìm thấy một thiết bị trong đơn thuê"
                });
            }

            if (
                device.status === "Maintenance" ||
                device.status === "Inactive"
            ) {
                return sendResponse(res, 400, {
                    success: false,
                    message: `Thiết bị ${device.name} không đủ điều kiện bàn giao`
                });
            }

            const otherReservedQuantity =
                await getReservedQuantity(
                    device._id,
                    rental._id
                );

            const availableQuantity =
                device.quantity - otherReservedQuantity;

            if (item.quantity > availableQuantity) {
                return sendResponse(res, 400, {
                    success: false,
                    message: `Không đủ số lượng thiết bị ${device.name} để bàn giao`
                });
            }

            devicesToUpdate.push({
                device,
                item,
                oldQuantity: device.quantity,
                oldStatus: device.status
            });
        }

        // Cập nhật từng thiết bị
        try {
            for (const entry of devicesToUpdate) {
                const { device, item } = entry;

                device.quantity -= item.quantity;

                device.status =
                    device.quantity === 0
                        ? "Rented"
                        : "Available";

                await device.save();

                // Lưu tình trạng trước khi bàn giao
                const condition =
                    data.conditions &&
                    data.conditions[getId(item.deviceId)];

                item.conditionBeforeRental =
                    condition ||
                    data.conditionBeforeRental ||
                    "";
            }

            const handoverDate = new Date();
            const expectedReturnDate = new Date(handoverDate);
            expectedReturnDate.setDate(
                expectedReturnDate.getDate() + rental.rentalDuration
            );

            rental.status = "Rented";
            rental.handoverDate = handoverDate;
            rental.expectedReturnDate = expectedReturnDate;

            await rental.save();

        } catch (updateError) {
            // Khôi phục số lượng nếu cập nhật bị lỗi
            for (const entry of devicesToUpdate) {
                entry.device.quantity = entry.oldQuantity;
                entry.device.status = entry.oldStatus;

                await entry.device.save().catch(console.error);
            }

            throw updateError;
        }

        await createNotification({
            userId: rental.userId,
            title: "Thiết bị đã được bàn giao",
            message: `Đơn thuê #${rental._id.toString().slice(-6).toUpperCase()} đã chuyển sang trạng thái Đang thuê.`,
            type: "Rental",
            rentalId: rental._id,
            link: "/customer/orders"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Bàn giao tất cả thiết bị thành công",
            data: rental
        });

    } catch (error) {
        console.error("Handover rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi bàn giao thiết bị"
        });
    }
};

// ==============================
// HOÀN TRẢ TẤT CẢ THIẾT BỊ
// ==============================
const returnRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (rental.status !== "Rented") {
            return sendResponse(res, 400, {
                success: false,
                message: "Đơn thuê không ở trạng thái đang thuê"
            });
        }

        const devicesToUpdate = [];

        // Kiểm tra thiết bị trước khi nhận trả
        for (const item of rental.items) {
            const device = await Device.findById(item.deviceId);

            if (!device) {
                return sendResponse(res, 404, {
                    success: false,
                    message: "Không tìm thấy một thiết bị trong đơn thuê"
                });
            }

            devicesToUpdate.push({
                device,
                item,
                oldQuantity: device.quantity,
                oldStatus: device.status
            });
        }

        try {
            // Cộng lại số lượng từng thiết bị
            for (const entry of devicesToUpdate) {
                const { device, item } = entry;

                device.quantity += item.quantity;

                if (
                    device.status !== "Maintenance" &&
                    device.status !== "Inactive"
                ) {
                    device.status = "Available";
                }

                await device.save();

                const condition =
                    data.conditions &&
                    data.conditions[getId(item.deviceId)];

                item.conditionAfterReturn =
                    condition ||
                    data.conditionAfterReturn ||
                    "";
            }

            const now = new Date();
            rental.status = "Returned";
            rental.actualReturnDate = now;

            // Đóng yêu cầu gia hạn đang chờ nếu khách trả thiết bị
            if (rental.extensionStatus === "Pending") {
                const rejectReason = "Đơn thuê đã hoàn trả thiết bị";

                rental.extensionStatus = "Rejected";
                rental.extensionRejectReason = rejectReason;
                rental.extensionApprovedBy = req.user.id;
                rental.extensionApprovedAt = now;

                if (rental.extensionDays >= 1) {
                    rental.extensionHistory.push({
                        days: rental.extensionDays,
                        reason: rental.extensionReason,
                        extraAmount: 0,
                        status: "Rejected",
                        rejectReason,
                        processedBy: req.user.id,
                        processedAt: now
                    });
                }
            }

            await rental.save();

        } catch (updateError) {
            // Khôi phục số lượng nếu cập nhật bị lỗi
            for (const entry of devicesToUpdate) {
                entry.device.quantity = entry.oldQuantity;
                entry.device.status = entry.oldStatus;

                await entry.device.save().catch(console.error);
            }

            throw updateError;
        }

        await createNotification({
            userId: rental.userId,
            title: "Đã hoàn trả thiết bị",
            message: `Đơn thuê #${rental._id.toString().slice(-6).toUpperCase()} đã được xác nhận hoàn trả đầy đủ.`,
            type: "Rental",
            rentalId: rental._id,
            link: "/customer/orders"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Nhận trả tất cả thiết bị thành công",
            data: rental
        });

    } catch (error) {
        console.error("Return rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi trả thiết bị"
        });
    }
};

// ==============================
// YÊU CẦU GIA HẠN
// ==============================
const requestExtension = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (getId(rental.userId) !== req.user.id) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền gia hạn đơn thuê này"
            });
        }

        if (rental.status !== "Rented") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ đơn đang thuê mới được gia hạn"
            });
        }

        if (rental.extensionStatus === "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Yêu cầu gia hạn đang chờ xử lý"
            });
        }

        const extensionDays = toPositiveInteger(
            data.extensionDays
        );

        const reason =
            data.reason ||
            data.extensionReason ||
            "";

        if (extensionDays === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số ngày gia hạn phải là số nguyên dương"
            });
        }

        if (
            typeof reason !== "string" ||
            !reason.trim()
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Vui lòng nhập lý do gia hạn"
            });
        }

        rental.extensionDays = extensionDays;
        rental.extensionReason = reason.trim();
        rental.extensionStatus = "Pending";
        rental.extensionRejectReason = "";

        await rental.save();

        await notifyRoles(["Manager", "Admin"], {
            title: "Yêu cầu gia hạn mới",
            message: `${req.user.fullName || "Khách hàng"} yêu cầu gia hạn đơn #${rental._id.toString().slice(-6).toUpperCase()} thêm ${extensionDays} ngày.`,
            type: "Extension",
            rentalId: rental._id,
            link: "/rentals"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Gửi yêu cầu gia hạn thành công",
            data: rental
        });

    } catch (error) {
        console.error("Request extension error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi gửi yêu cầu gia hạn"
        });
    }
};

// ==============================
// DUYỆT GIA HẠN
// ==============================
const approveExtension = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (
            rental.status !== "Rented" ||
            rental.extensionStatus !== "Pending"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Không có yêu cầu gia hạn hợp lệ"
            });
        }

        if (
            !rental.extensionDays ||
            rental.extensionDays < 1
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số ngày gia hạn không hợp lệ"
            });
        }

        // Kiểm tra thiết bị có đang bảo trì / ngừng hoạt động không
        for (const item of rental.items) {
            const device = await Device.findById(item.deviceId);

            if (
                !device ||
                device.status === "Maintenance" ||
                device.status === "Inactive"
            ) {
                return sendResponse(res, 400, {
                    success: false,
                    message: `Thiết bị ${device ? device.name : ""} hiện không đủ điều kiện gia hạn`
                });
            }
        }

        const oldTotalPrice = rental.totalPrice;
        const newDuration =
            rental.rentalDuration + rental.extensionDays;

        let newTotalPrice = 0;

        // Tính lại tiền từng thiết bị
        for (const item of rental.items) {
            item.totalPrice =
                item.price *
                item.quantity *
                newDuration;

            newTotalPrice += item.totalPrice;
        }

        const now = new Date();

        rental.rentalDuration = newDuration;
        rental.totalPrice = newTotalPrice;

        if (rental.handoverDate) {
            const expectedReturnDate = new Date(rental.handoverDate);
            expectedReturnDate.setDate(
                expectedReturnDate.getDate() + newDuration
            );
            rental.expectedReturnDate = expectedReturnDate;
        }

        rental.extensionStatus = "Approved";
        rental.extensionApprovedBy = req.user.id;
        rental.extensionApprovedAt = now;
        rental.extensionRejectReason = "";

        const extraAmount = Math.max(newTotalPrice - oldTotalPrice, 0);

        rental.extensionHistory.push({
            days: rental.extensionDays,
            reason: rental.extensionReason,
            extraAmount,
            status: "Approved",
            processedBy: req.user.id,
            processedAt: now
        });

        await rental.save();

        // Tự động tạo phiếu phí gia hạn chờ thanh toán
        if (extraAmount > 0) {
            await Payment.create({
                paymentCode: generatePaymentCode("EXT"),
                rentalId: rental._id,
                userId: rental.userId,
                paymentType: "ExtensionFee",
                amount: extraAmount,
                method: "BankTransfer",
                status: "Pending",
                note: `Phí gia hạn thêm ${rental.extensionDays} ngày${rental.extensionReason ? ` - ${rental.extensionReason}` : ""}`
            }).catch((err) => console.error("Auto create extension fee error:", err));
        }

        await createNotification({
            userId: rental.userId,
            title: "Gia hạn đã được duyệt",
            message: `Yêu cầu gia hạn đơn #${rental._id.toString().slice(-6).toUpperCase()} (+${rental.extensionDays} ngày) đã được duyệt. Phí phát sinh: ${extraAmount.toLocaleString("vi-VN")} VNĐ.`,
            type: "Extension",
            rentalId: rental._id,
            link: "/customer/orders"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Duyệt gia hạn thành công",
            data: rental
        });

    } catch (error) {
        console.error("Approve extension error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi duyệt gia hạn"
        });
    }
};

// ==============================
// TỪ CHỐI GIA HẠN
// ==============================
const rejectExtension = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (
            rental.status !== "Rented" ||
            rental.extensionStatus !== "Pending"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Không có yêu cầu gia hạn đang chờ"
            });
        }

        const rejectReason =
            typeof data.reason === "string"
                ? data.reason.trim()
                : "";

        const now = new Date();

        rental.extensionStatus = "Rejected";
        rental.extensionRejectReason = rejectReason;
        rental.extensionApprovedBy = req.user.id;
        rental.extensionApprovedAt = now;

        if (rental.extensionDays >= 1) {
            rental.extensionHistory.push({
                days: rental.extensionDays,
                reason: rental.extensionReason,
                extraAmount: 0,
                status: "Rejected",
                rejectReason,
                processedBy: req.user.id,
                processedAt: now
            });
        }

        await rental.save();

        await createNotification({
            userId: rental.userId,
            title: "Yêu cầu gia hạn bị từ chối",
            message: `Yêu cầu gia hạn đơn #${rental._id.toString().slice(-6).toUpperCase()} đã bị từ chối.${rejectReason ? ` Lý do: ${rejectReason}` : ""}`,
            type: "Extension",
            rentalId: rental._id,
            link: "/customer/orders"
        });

        sendResponse(res, 200, {
            success: true,
            message: "Từ chối gia hạn thành công",
            data: rental
        });

    } catch (error) {
        console.error("Reject extension error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi từ chối gia hạn"
        });
    }
};

// ==============================
// HỦY YÊU CẦU GIA HẠN
// ==============================
const cancelExtension = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        if (getId(rental.userId) !== req.user.id) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền hủy yêu cầu gia hạn này"
            });
        }

        if (
            rental.status !== "Rented" ||
            rental.extensionStatus !== "Pending"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Không có yêu cầu gia hạn đang chờ xử lý"
            });
        }

        rental.extensionStatus = "None";
        rental.extensionDays = 0;
        rental.extensionReason = "";
        rental.extensionRejectReason = "";

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Hủy yêu cầu gia hạn thành công",
            data: rental
        });

    } catch (error) {
        console.error("Cancel extension error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi hủy yêu cầu gia hạn"
        });
    }
};

// ==============================
// HỦY ĐƠN THUÊ
// ==============================
const cancelRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        // Customer chỉ hủy đơn của mình
        if (
            req.user.role === "Customer" &&
            getId(rental.userId) !== req.user.id
        ) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền hủy đơn thuê này"
            });
        }

        if (
            !["Pending", "Approved"].includes(rental.status)
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Không thể hủy đơn thuê ở trạng thái hiện tại"
            });
        }

        rental.status = "Cancelled";

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Hủy đơn thuê thành công",
            data: rental
        });

    } catch (error) {
        console.error("Cancel rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi hủy đơn thuê"
        });
    }
};

// ==============================
// XÓA ĐƠN THUÊ
// ==============================
const deleteRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID đơn thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy đơn thuê"
            });
        }

        const allowedStatuses = [
            "Pending",
            "Rejected",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(rental.status)) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    "Không thể xóa đơn ở trạng thái hiện tại. " +
                    "Chỉ được xóa đơn chờ duyệt, từ chối hoặc đã hủy."
            });
        }

        await Rental.findByIdAndDelete(id);

        sendResponse(res, 200, {
            success: true,
            message: "Xóa đơn thuê thành công"
        });

    } catch (error) {
        console.error("Delete rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi xóa đơn thuê"
        });
    }
};

// ==============================
// EXPORT
// ==============================
module.exports = {
    getAllRentals,
    getRentalById,
    createRental,
    approveRental,
    rejectRental,
    handoverRental,
    returnRental,
    requestExtension,
    approveExtension,
    rejectExtension,
    cancelExtension,
    cancelRental,
    deleteRental
};
