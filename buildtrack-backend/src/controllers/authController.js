const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ĐỌC DỮ LIỆU JSON TỪ REQUEST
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

// TRẢ DỮ LIỆU JSON
const sendResponse = (res, statusCode, data) => {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// ==============================
// ĐĂNG KÝ
// ==============================
const register = async (req, res) => {
    try {
        const { email, password, fullName } = await getRequestBody(req);

        // KIỂM TRA DỮ LIỆU
        if (!email || !password || !fullName) {
            return sendResponse(res, 400, {
                success: false,
                message: "Vui lòng nhập đầy đủ thông tin"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // KIỂM TRA EMAIL
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return sendResponse(res, 409, {
                success: false,
                message: "Email đã được đăng ký"
            });
        }

        // MÃ HÓA MẬT KHẨU
        const hashedPassword = await bcrypt.hash(password, 10);

        // TẠO TÀI KHOẢN
        const user = await User.create({
            email: normalizedEmail,
            password: hashedPassword,
            fullName: fullName.trim(),
            role: "Customer",
            status: true
        });

        // TRẢ KẾT QUẢ
        return sendResponse(res, 201, {
            success: true,
            message: "Đăng ký tài khoản thành công",
            user: {
                id: user._id,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                status: user.status
            }
        });

    } catch (error) {
        console.error("Register error:", error.message);

        return sendResponse(res, 500, {
            success: false,
            message: "Lỗi máy chủ khi đăng ký"
        });
    }
};

// ==============================
// ĐĂNG NHẬP
// ==============================
const login = async (req, res) => {
    try {
        const { email, password } = await getRequestBody(req);

        // KIỂM TRA DỮ LIỆU
        if (!email || !password) {
            return sendResponse(res, 400, {
                success: false,
                message: "Vui lòng nhập email và mật khẩu"
            });
        }

        // TÌM TÀI KHOẢN
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return sendResponse(res, 401, {
                success: false,
                message: "Email hoặc mật khẩu không chính xác"
            });
        }

        // KIỂM TRA TRẠNG THÁI
        if (!user.status) {
            return sendResponse(res, 403, {
                success: false,
                message: "Tài khoản đã bị khóa"
            });
        }

        // KIỂM TRA MẬT KHẨU
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return sendResponse(res, 401, {
                success: false,
                message: "Email hoặc mật khẩu không chính xác"
            });
        }

        // TẠO JWT TOKEN
        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        // TRẢ KẾT QUẢ ĐĂNG NHẬP
        return sendResponse(res, 200, {
            success: true,
            message: "Đăng nhập thành công",
            token,
            user: {
                id: user._id,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                status: user.status
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return sendResponse(res, 500, {
            success: false,
            message: "Lỗi máy chủ khi đăng nhập"
        });
    }
};

// ==============================
// ĐĂNG XUẤT
// ==============================
const logout = (req, res) => {
    return sendResponse(res, 200, {
        success: true,
        message: "Đăng xuất thành công. Vui lòng xóa token ở phía Client."
    });
};

module.exports = {
    register,
    login,
    logout
};