const User = require("../models/User");
const bcrypt = require("bcryptjs");

// LẤY DANH SÁCH TÀI KHOẢN
const getAllUsers = async () => {
    return await User.find().select("-password").sort({ createdAt: -1 });
};

// LẤY TÀI KHOẢN THEO ID
const getUserById = async (id) => {
    const user = await User.findById(id).select("-password");

    if (!user) {
        throw new Error("Không tìm thấy tài khoản");
    }

    return user;
};

// TẠO TÀI KHOẢN
const createUser = async (data) => {
    const { email, password, fullName, role } = data;

    if (!email || !password || !fullName || !role) {
        throw new Error("Vui lòng nhập đầy đủ thông tin");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw new Error("Email đã tồn tại");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
        email,
        password: hashedPassword,
        fullName,
        role,
        status: true,
    });

    return await User.findById(user._id).select("-password");
};

// CẬP NHẬT TÀI KHOẢN
const updateUser = async (id, data) => {
    const user = await User.findById(id);

    if (!user) {
        throw new Error("Không tìm thấy tài khoản");
    }

    if (data.email) {
        const existingUser = await User.findOne({
            email: data.email,
            _id: { $ne: id },
        });

        if (existingUser) {
            throw new Error("Email đã được sử dụng");
        }
    }

    if (data.password) {
        data.password = await bcrypt.hash(data.password, 10);
    }

    const allowedFields = ["email", "fullName", "role", "status", "password"];

    allowedFields.forEach((field) => {
        if (data[field] !== undefined) {
            user[field] = data[field];
        }
    });

    await user.save();

    return await User.findById(user._id).select("-password");
};

// KHÓA / MỞ KHÓA TÀI KHOẢN
const changeUserStatus = async (id, status) => {
    const user = await User.findById(id);

    if (!user) {
        throw new Error("Không tìm thấy tài khoản");
    }

    user.status = status;
    await user.save();

    return await User.findById(user._id).select("-password");
};

// XÓA TÀI KHOẢN
const deleteUser = async (id) => {
    const user = await User.findById(id);

    if (!user) {
        throw new Error("Không tìm thấy tài khoản");
    }

    await User.findByIdAndDelete(id);

    return { message: "Xóa tài khoản thành công" };
};

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    changeUserStatus,
    deleteUser,
};