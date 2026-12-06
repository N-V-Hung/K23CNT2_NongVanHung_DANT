
const mongoose = require("mongoose");
const { Rental, Device, User } = require("../models");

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
// TÍNH SỐ LƯỢNG ĐÃ ĐƯỢC ĐẶT
// Các phiếu Approved đang giữ thiết bị
// ==============================
const getReservedQuantity = async (deviceId, excludeRentalId = null) => {
    const query = {
        deviceId,
        status: "Approved"
    };

    if (excludeRentalId) {
        query._id = { $ne: excludeRentalId };
    }

    const reservedRentals = await Rental.find(query);

    return reservedRentals.reduce(
        (total, rental) => total + rental.quantity,
        0
    );
};

// ==============================
// LẤY DANH SÁCH PHIẾU THUÊ
// ==============================
const getAllRentals = async (req, res) => {
    try {
        const url = new URL(req.url, `http://${req.headers.host}`);
        let query = {};

        // Customer chỉ xem phiếu của mình
        if (req.user.role === "Customer") {
            query.userId = req.user.id;
        }

        // Lọc trạng thái
        const status = url.searchParams.get("status");

        if (status) {
            query.status = status;
        }

        const rentals = await Rental.find(query)
            .populate("userId", "fullName email")
            .populate("deviceId", "deviceCode name price quantity status")
            .populate("approvedBy", "fullName")
            .sort({ createdAt: -1 });

        sendResponse(res, 200, {
            success: true,
            data: rentals
        });
    } catch (error) {
        console.error("Get rentals error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy danh sách phiếu thuê"
        });
    }
};

// ==============================
// LẤY PHIẾU THUÊ THEO ID
// ==============================
const getRentalById = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id)
            .populate("userId", "fullName email")
            .populate("deviceId")
            .populate("approvedBy", "fullName");

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        // Customer chỉ xem phiếu của mình
        if (
            req.user.role === "Customer" &&
            rental.userId._id.toString() !== req.user.id
        ) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền xem phiếu thuê này"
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
            message: "Lỗi khi lấy thông tin phiếu thuê"
        });
    }
};

// ==============================
// TẠO YÊU CẦU THUÊ
// ==============================
// ==============================
// TẠO YÊU CẦU THUÊ
// ==============================
const createRental = async (req, res) => {
    try {
        const data = await getRequestBody(req);

        const deviceId = data.deviceId;
        const quantity = toPositiveInteger(data.quantity);
        const rentalDuration = toPositiveInteger(data.rentalDuration);
        const note = data.note || "";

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
                message: "Bạn không có quyền tạo phiếu thuê"
            });
        }

        // Kiểm tra ID khách hàng
        if (!isValidId(customerId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID khách hàng không hợp lệ"
            });
        }

        // Tìm khách hàng
        const customer = await User.findById(customerId);

        if (!customer) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy khách hàng"
            });
        }

        // Admin/Manager chỉ được chọn tài khoản Customer
        if (
            (req.user.role === "Admin" ||
                req.user.role === "Manager") &&
            customer.role !== "Customer"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Người được chọn không phải tài khoản khách hàng"
            });
        }

        // ==============================
        // KIỂM TRA THIẾT BỊ
        // ==============================

        if (!isValidId(deviceId)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID thiết bị không hợp lệ"
            });
        }

        if (
            quantity === null ||
            rentalDuration === null
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số lượng và thời gian thuê phải là số nguyên dương"
            });
        }

        const device = await Device.findById(deviceId);

        if (!device) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        if (
            device.status === "Maintenance" ||
            device.status === "Inactive"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Thiết bị hiện không thể cho thuê"
            });
        }

        // ==============================
        // KIỂM TRA SỐ LƯỢNG
        // ==============================

        const reservedQuantity =
            await getReservedQuantity(deviceId);

        const availableQuantity =
            device.quantity - reservedQuantity;

        if (quantity > availableQuantity) {
            return sendResponse(res, 400, {
                success: false,
                message: `Số lượng thiết bị còn khả dụng là ${Math.max(
                    availableQuantity,
                    0
                )}`
            });
        }

        // ==============================
        // TÍNH TIỀN
        // ==============================

        const price = device.price;

        const totalPrice =
            price * quantity * rentalDuration;

        // ==============================
        // TẠO PHIẾU
        // ==============================

        const rental = await Rental.create({
            userId: customerId,
            deviceId,
            quantity,
            rentalDuration,
            price,
            totalPrice,
            note,
            status: "Pending"
        });

        sendResponse(res, 201, {
            success: true,
            message: "Tạo yêu cầu thuê thành công",
            data: rental
        });

    } catch (error) {
        console.error("Create rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi tạo yêu cầu thuê"
        });
    }
};
// ==============================
// DUYỆT YÊU CẦU THUÊ
// ==============================
const approveRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        if (rental.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Phiếu thuê không ở trạng thái chờ duyệt"
            });
        }

        const device = await Device.findById(rental.deviceId);

        if (!device) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        if (
            device.status === "Maintenance" ||
            device.status === "Inactive"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Thiết bị không đủ điều kiện cho thuê"
            });
        }

        const reservedQuantity = await getReservedQuantity(device._id);
        const availableQuantity = device.quantity - reservedQuantity;

        if (rental.quantity > availableQuantity) {
            return sendResponse(res, 400, {
                success: false,
                message: `Số lượng thiết bị còn khả dụng là ${Math.max(availableQuantity, 0)}`
            });
        }

        rental.status = "Approved";
        rental.approvedBy = req.user.id;

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Duyệt yêu cầu thuê thành công",
            data: rental
        });
    } catch (error) {
        console.error("Approve rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi duyệt yêu cầu thuê"
        });
    }
};

// ==============================
// TỪ CHỐI YÊU CẦU THUÊ
// ==============================
const rejectRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        if (rental.status !== "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ có thể từ chối phiếu đang chờ duyệt"
            });
        }

        rental.status = "Rejected";
        rental.approvedBy = req.user.id;

        if (data.reason && data.reason.trim()) {
            rental.note = `${rental.note || ""}\nLý do từ chối: ${data.reason.trim()}`;
        }

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Từ chối yêu cầu thuê thành công",
            data: rental
        });
    } catch (error) {
        console.error("Reject rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi từ chối yêu cầu thuê"
        });
    }
};

// ==============================
// BÀN GIAO THIẾT BỊ
// ==============================
const handoverRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        if (rental.status !== "Approved") {
            return sendResponse(res, 400, {
                success: false,
                message: "Phiếu thuê chưa được duyệt"
            });
        }

        const device = await Device.findById(rental.deviceId);

        if (!device) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        if (
            device.status === "Maintenance" ||
            device.status === "Inactive"
        ) {
            return sendResponse(res, 400, {
                success: false,
                message: "Thiết bị không đủ điều kiện bàn giao"
            });
        }

        // Các phiếu Approved khác đang giữ thiết bị
        const otherReservedQuantity = await getReservedQuantity(
            device._id,
            rental._id
        );

        const availableQuantity = device.quantity - otherReservedQuantity;

        if (rental.quantity > availableQuantity) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số lượng thiết bị không đủ để bàn giao"
            });
        }

        // Trừ số lượng khi bàn giao
        device.quantity -= rental.quantity;

        if (device.quantity === 0) {
            device.status = "Rented";
        } else {
            device.status = "Available";
        }

        await device.save();

        rental.status = "Rented";
        rental.handoverDate = new Date();
        rental.conditionBeforeRental = data.conditionBeforeRental || "";

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Bàn giao thiết bị thành công",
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
// TRẢ THIẾT BỊ
// ==============================
const returnRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        if (rental.status !== "Rented") {
            return sendResponse(res, 400, {
                success: false,
                message: "Phiếu thuê không ở trạng thái đang thuê"
            });
        }

        const device = await Device.findById(rental.deviceId);

        if (!device) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thiết bị"
            });
        }

        // Cộng lại số lượng thiết bị khi nhận trả
        device.quantity += rental.quantity;

        if (
            device.status !== "Maintenance" &&
            device.status !== "Inactive"
        ) {
            device.status = "Available";
        }

        await device.save();

        rental.status = "Returned";
        rental.actualReturnDate = new Date();
        rental.conditionAfterReturn = data.conditionAfterReturn || "";

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Nhận trả thiết bị thành công",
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
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const data = await getRequestBody(req);
        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        // Kiểm tra quyền sở hữu
        if (rental.userId.toString() !== req.user.id) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền gia hạn phiếu thuê này"
            });
        }

        if (rental.status !== "Rented") {
            return sendResponse(res, 400, {
                success: false,
                message: "Chỉ phiếu đang thuê mới được gia hạn"
            });
        }

        if (rental.extensionStatus === "Pending") {
            return sendResponse(res, 400, {
                success: false,
                message: "Yêu cầu gia hạn đang chờ xử lý"
            });
        }

        const extensionDays = toPositiveInteger(data.extensionDays);
        const reason = data.reason || data.extensionReason || "";

        if (extensionDays === null) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số ngày gia hạn phải là số nguyên dương"
            });
        }

        if (typeof reason !== "string" || !reason.trim()) {
            return sendResponse(res, 400, {
                success: false,
                message: "Vui lòng nhập lý do gia hạn"
            });
        }

        rental.extensionDays = extensionDays;
        rental.extensionReason = reason.trim();
        rental.extensionStatus = "Pending";

        await rental.save();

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
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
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

        if (!rental.extensionDays || rental.extensionDays < 1) {
            return sendResponse(res, 400, {
                success: false,
                message: "Số ngày gia hạn không hợp lệ"
            });
        }

        rental.rentalDuration += rental.extensionDays;
        rental.totalPrice =
            rental.price * rental.quantity * rental.rentalDuration;

        rental.extensionStatus = "Approved";

        await rental.save();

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
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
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

        rental.extensionStatus = "Rejected";

        await rental.save();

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
// HỦY PHIẾU THUÊ
// ==============================
const cancelRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        // Customer chỉ hủy đơn của mình
        if (
            req.user.role === "Customer" &&
            rental.userId.toString() !== req.user.id
        ) {
            return sendResponse(res, 403, {
                success: false,
                message: "Bạn không có quyền hủy phiếu thuê này"
            });
        }

        if (!["Pending", "Approved"].includes(rental.status)) {
            return sendResponse(res, 400, {
                success: false,
                message: "Không thể hủy phiếu thuê ở trạng thái hiện tại"
            });
        }

        rental.status = "Cancelled";

        await rental.save();

        sendResponse(res, 200, {
            success: true,
            message: "Hủy phiếu thuê thành công",
            data: rental
        });
    } catch (error) {
        console.error("Cancel rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi hủy phiếu thuê"
        });
    }
};
// ==============================
// XÓA PHIẾU THUÊ
// ==============================
const deleteRental = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID phiếu thuê không hợp lệ"
            });
        }

        const rental = await Rental.findById(id);

        if (!rental) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy phiếu thuê"
            });
        }

        // Chỉ cho phép xóa một số trạng thái
        const allowedStatuses = [
            "Pending",
            "Rejected",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(rental.status)) {
            return sendResponse(res, 400, {
                success: false,
                message:
                    "Không thể xóa phiếu ở trạng thái hiện tại. " +
                    "Chỉ được xóa phiếu chờ xác nhận, từ chối hoặc đã hủy."
            });
        }

        await Rental.findByIdAndDelete(id);

        sendResponse(res, 200, {
            success: true,
            message: "Xóa phiếu thuê thành công"
        });

    } catch (error) {
        console.error("Delete rental error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi xóa phiếu thuê"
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
    cancelRental,
    deleteRental
};
