const Rental = require("../models/Rental");
const Device = require("../models/Device");

// LẤY DANH SÁCH PHIẾU THUÊ
const getAllRentals = async (filters = {}) => {
    const query = {};

    if (filters.status) {
        query.status = filters.status;
    }

    if (filters.userId) {
        query.userId = filters.userId;
    }

    return await Rental.find(query)
        .populate("userId", "fullName email")
        .populate("deviceId", "deviceCode name price quantity")
        .populate("approvedBy", "fullName")
        .sort({ createdAt: -1 });
};

// LẤY PHIẾU THUÊ THEO ID
const getRentalById = async (id) => {
    const rental = await Rental.findById(id)
        .populate("userId", "fullName email")
        .populate("deviceId", "deviceCode name price quantity")
        .populate("approvedBy", "fullName");

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    return rental;
};

// TẠO YÊU CẦU THUÊ
const createRental = async (userId, data) => {
    const { deviceId, quantity, rentalDuration, note } = data;

    if (!deviceId || !quantity || !rentalDuration) {
        throw new Error("Vui lòng nhập đầy đủ thông tin thuê");
    }

    if (quantity < 1 || rentalDuration < 1) {
        throw new Error("Số lượng và thời gian thuê phải lớn hơn 0");
    }

    const device = await Device.findById(deviceId);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    if (device.status !== "Available") {
        throw new Error("Thiết bị hiện không thể cho thuê");
    }

    if (device.quantity < quantity) {
        throw new Error("Số lượng thiết bị không đủ");
    }

    const price = device.price;
    const totalPrice = price * quantity * rentalDuration;

    const rental = await Rental.create({
        userId,
        deviceId,
        quantity,
        rentalDuration,
        price,
        totalPrice,
        status: "Pending",
        extensionStatus: "None",
        note: note || "",
    });

    return await rental.populate([
        { path: "userId", select: "fullName email" },
        { path: "deviceId", select: "deviceCode name price quantity" },
    ]);
};

// DUYỆT YÊU CẦU THUÊ
const approveRental = async (id, managerId) => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.status !== "Pending") {
        throw new Error("Phiếu thuê không ở trạng thái chờ duyệt");
    }

    const device = await Device.findById(rental.deviceId);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    if (device.status !== "Available") {
        throw new Error("Thiết bị hiện không thể cho thuê");
    }

    if (device.quantity < rental.quantity) {
        throw new Error("Số lượng thiết bị không đủ");
    }

    rental.status = "Approved";
    rental.approvedBy = managerId;

    await rental.save();

    return rental;
};

// TỪ CHỐI YÊU CẦU THUÊ
const rejectRental = async (id, managerId, reason = "") => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.status !== "Pending") {
        throw new Error("Phiếu thuê không ở trạng thái chờ duyệt");
    }

    rental.status = "Rejected";
    rental.approvedBy = managerId;
    rental.note = reason || rental.note;

    await rental.save();

    return rental;
};

// GIAO THIẾT BỊ
const handoverRental = async (id, conditionBeforeRental = "") => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.status !== "Approved") {
        throw new Error("Phiếu thuê chưa được duyệt");
    }

    const device = await Device.findById(rental.deviceId);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    if (device.quantity < rental.quantity) {
        throw new Error("Số lượng thiết bị không đủ để giao");
    }

    device.quantity -= rental.quantity;

    if (device.quantity === 0) {
        device.status = "Rented";
    }

    rental.status = "Rented";
    rental.handoverDate = new Date();
    rental.conditionBeforeRental = conditionBeforeRental;

    await device.save();
    await rental.save();

    return rental;
};

// XÁC NHẬN TRẢ THIẾT BỊ
const returnRental = async (id, conditionAfterReturn = "") => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.status !== "Rented") {
        throw new Error("Phiếu thuê không ở trạng thái đang thuê");
    }

    const device = await Device.findById(rental.deviceId);

    if (!device) {
        throw new Error("Không tìm thấy thiết bị");
    }

    device.quantity += rental.quantity;

    if (device.status === "Rented" && device.quantity > 0) {
        device.status = "Available";
    }

    rental.status = "Returned";
    rental.actualReturnDate = new Date();
    rental.conditionAfterReturn = conditionAfterReturn;

    await device.save();
    await rental.save();

    return rental;
};

// YÊU CẦU GIA HẠN
const requestExtension = async (id, reason) => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.status !== "Rented") {
        throw new Error("Chỉ có thể gia hạn phiếu đang thuê");
    }

    if (!reason || !reason.trim()) {
        throw new Error("Vui lòng nhập lý do gia hạn");
    }

    if (rental.extensionStatus === "Pending") {
        throw new Error("Yêu cầu gia hạn đang chờ xử lý");
    }

    rental.extensionReason = reason;
    rental.extensionStatus = "Pending";

    await rental.save();

    return rental;
};

// DUYỆT GIA HẠN
const approveExtension = async (id) => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.extensionStatus !== "Pending") {
        throw new Error("Không có yêu cầu gia hạn đang chờ xử lý");
    }

    rental.extensionStatus = "Approved";

    await rental.save();

    return rental;
};

// TỪ CHỐI GIA HẠN
const rejectExtension = async (id) => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.extensionStatus !== "Pending") {
        throw new Error("Không có yêu cầu gia hạn đang chờ xử lý");
    }

    rental.extensionStatus = "Rejected";

    await rental.save();

    return rental;
};

// HỦY YÊU CẦU THUÊ
const cancelRental = async (id, userId) => {
    const rental = await Rental.findById(id);

    if (!rental) {
        throw new Error("Không tìm thấy phiếu thuê");
    }

    if (rental.userId.toString() !== userId.toString()) {
        throw new Error("Bạn không có quyền hủy phiếu thuê này");
    }

    if (rental.status !== "Pending") {
        throw new Error("Chỉ có thể hủy yêu cầu thuê đang chờ duyệt");
    }

    rental.status = "Cancelled";

    await rental.save();

    return rental;
};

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
};