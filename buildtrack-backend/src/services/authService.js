const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ĐĂNG KÝ
const register = async (data) => {
    const { email, password, fullName } = data;

    if (!email || !password || !fullName) {
        throw new Error("Vui lòng nhập đầy đủ thông tin");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw new Error("Email đã được đăng ký");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
        email,
        password: hashedPassword,
        fullName,
        role: "Customer",
        status: true,
    });

    return {
        id: user._id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
    };
};

// ĐĂNG NHẬP
const login = async (email, password) => {
    if (!email || !password) {
        throw new Error("Vui lòng nhập email và mật khẩu");
    }

    const user = await User.findOne({ email });

    if (!user) {
        throw new Error("Email hoặc mật khẩu không chính xác");
    }

    if (!user.status) {
        throw new Error("Tài khoản đã bị khóa");
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
        throw new Error("Email hoặc mật khẩu không chính xác");
    }

    const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

    return {
        token,
        user: {
            id: user._id,
            email: user.email,
            fullName: user.fullName,
            role: user.role,
        },
    };
};

module.exports = {
    register,
    login,
};