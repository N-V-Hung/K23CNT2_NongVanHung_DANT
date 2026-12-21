const User = require("../models/User");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

// ==============================
// ĐỌC DỮ LIỆU JSON
// ==============================
const getBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = "";

        req.on("data", (chunk) => {
            body += chunk;

            if (body.length > 1024 * 1024) {
                reject(new Error("Dữ liệu gửi lên quá lớn"));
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
// TRẢ KẾT QUẢ JSON
// ==============================
const response = (res, status, data) => {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// ==============================
// KIỂM TRA ID MONGODB
// ==============================
const validId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// ==============================
// KIỂM TRA EMAIL
// ==============================
const validEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// ==============================
// VAI TRÒ TÀI KHOẢN
// ==============================
const allowedRoles = [
    "Admin",
    "Manager",
    "Customer"
];

// ==============================
// 1. LẤY DANH SÁCH TÀI KHOẢN
// ==============================
const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("-password")
            .sort({ createdAt: -1 });

        return response(res, 200, {
            success: true,
            message: "Lấy danh sách tài khoản thành công",
            total: users.length,
            data: users
        });

    } catch (error) {
        console.error("Get users error:", error);

        return response(res, 500, {
            success: false,
            message: "Không thể lấy danh sách tài khoản"
        });
    }
};

// ==============================
// 2. LẤY CHI TIẾT TÀI KHOẢN
// ==============================
const getUserById = async (req, res, id) => {
    try {
        if (!validId(id)) {
            return response(res, 400, {
                success: false,
                message: "ID tài khoản không hợp lệ"
            });
        }

        const user = await User.findById(id)
            .select("-password");

        if (!user) {
            return response(res, 404, {
                success: false,
                message: "Không tìm thấy tài khoản"
            });
        }

        return response(res, 200, {
            success: true,
            message: "Lấy thông tin tài khoản thành công",
            data: user
        });

    } catch (error) {
        console.error("Get user error:", error);

        return response(res, 500, {
            success: false,
            message: "Không thể lấy thông tin tài khoản"
        });
    }
};

// ==============================
// 3. TẠO TÀI KHOẢN
// ==============================
const createUser = async (req, res) => {
    try {
        const body = await getBody(req);

        const {
            email,
            password,
            fullName,
            role,
            status
        } = body;

        // KIỂM TRA THÔNG TIN
        if (
            !email ||
            !password ||
            !fullName ||
            !role
        ) {
            return response(res, 400, {
                success: false,
                message: "Vui lòng nhập đầy đủ thông tin"
            });
        }

        // KIỂM TRA KIỂU DỮ LIỆU
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            typeof fullName !== "string"
        ) {
            return response(res, 400, {
                success: false,
                message: "Dữ liệu tài khoản không hợp lệ"
            });
        }

        // CHUẨN HÓA EMAIL
        const normalizedEmail = email.trim().toLowerCase();

        if (!validEmail(normalizedEmail)) {
            return response(res, 400, {
                success: false,
                message: "Email không hợp lệ"
            });
        }

        // KIỂM TRA MẬT KHẨU
        if (password.length < 6) {
            return response(res, 400, {
                success: false,
                message: "Mật khẩu phải có ít nhất 6 ký tự"
            });
        }

        // KIỂM TRA HỌ TÊN
        if (!fullName.trim()) {
            return response(res, 400, {
                success: false,
                message: "Họ tên không được để trống"
            });
        }

        // KIỂM TRA VAI TRÒ
        if (!allowedRoles.includes(role)) {
            return response(res, 400, {
                success: false,
                message: "Vai trò tài khoản không hợp lệ"
            });
        }

        // KIỂM TRA STATUS
        if (
            status !== undefined &&
            typeof status !== "boolean"
        ) {
            return response(res, 400, {
                success: false,
                message: "Trạng thái phải là true hoặc false"
            });
        }

        // KIỂM TRA EMAIL TRÙNG
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return response(res, 409, {
                success: false,
                message: "Email đã được sử dụng"
            });
        }

        // MÃ HÓA MẬT KHẨU
        const hashedPassword = await bcrypt.hash(password, 10);

        // TẠO TÀI KHOẢN
        const user = await User.create({
            email: normalizedEmail,
            password: hashedPassword,
            fullName: fullName.trim(),
            role,
            status: status === undefined ? true : status
        });

        return response(res, 201, {
            success: true,
            message: "Tạo tài khoản thành công",
            data: {
                id: user._id,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                status: user.status
            }
        });

    } catch (error) {
        console.error("Create user error:", error);

        if (error.code === 11000) {
            return response(res, 409, {
                success: false,
                message: "Email đã được sử dụng"
            });
        }

        return response(res, 500, {
            success: false,
            message: "Không thể tạo tài khoản"
        });
    }
};

// ==============================
// 4. CẬP NHẬT TÀI KHOẢN
// ==============================
const updateUser = async (req, res, id) => {
    try {
        // KIỂM TRA ID
        if (!validId(id)) {
            return response(res, 400, {
                success: false,
                message: "ID tài khoản không hợp lệ"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return response(res, 404, {
                success: false,
                message: "Không tìm thấy tài khoản"
            });
        }

        const body = await getBody(req);

        const {
            email,
            password,
            fullName,
            role,
            status
        } = body;

        // ==============================
        // CẬP NHẬT EMAIL
        // ==============================
        if (email !== undefined) {
            if (typeof email !== "string") {
                return response(res, 400, {
                    success: false,
                    message: "Email không hợp lệ"
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            if (!validEmail(normalizedEmail)) {
                return response(res, 400, {
                    success: false,
                    message: "Email không hợp lệ"
                });
            }

            const existingUser = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: id }
            });

            if (existingUser) {
                return response(res, 409, {
                    success: false,
                    message: "Email đã được sử dụng"
                });
            }

            user.email = normalizedEmail;
        }

        // ==============================
        // CẬP NHẬT HỌ TÊN
        // ==============================
        if (fullName !== undefined) {
            if (
                typeof fullName !== "string" ||
                !fullName.trim()
            ) {
                return response(res, 400, {
                    success: false,
                    message: "Họ tên không hợp lệ"
                });
            }

            user.fullName = fullName.trim();
        }

        // ==============================
        // CẬP NHẬT VAI TRÒ
        // ==============================
        if (role !== undefined) {
            if (!allowedRoles.includes(role)) {
                return response(res, 400, {
                    success: false,
                    message: "Vai trò không hợp lệ"
                });
            }

            // KHÔNG CHO TỰ THAY ĐỔI VAI TRÒ
            if (
                req.user &&
                id === req.user.id &&
                role !== user.role
            ) {
                return response(res, 400, {
                    success: false,
                    message: "Không thể tự thay đổi vai trò của mình"
                });
            }

            user.role = role;
        }

        // ==============================
        // CẬP NHẬT TRẠNG THÁI
        // ==============================
        if (status !== undefined) {
            if (typeof status !== "boolean") {
                return response(res, 400, {
                    success: false,
                    message: "Trạng thái phải là true hoặc false"
                });
            }

            // KHÔNG CHO TỰ KHÓA TÀI KHOẢN
            if (
                req.user &&
                id === req.user.id &&
                status === false
            ) {
                return response(res, 400, {
                    success: false,
                    message: "Không thể tự khóa tài khoản của mình"
                });
            }

            user.status = status;
        }

        // ==============================
        // CẬP NHẬT MẬT KHẨU
        // ==============================
        if (password !== undefined) {
            if (
                typeof password !== "string" ||
                password.length < 6
            ) {
                return response(res, 400, {
                    success: false,
                    message: "Mật khẩu phải có ít nhất 6 ký tự"
                });
            }

            user.password = await bcrypt.hash(password, 10);
        }

        await user.save();

        return response(res, 200, {
            success: true,
            message: "Cập nhật tài khoản thành công",
            data: {
                id: user._id,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                status: user.status
            }
        });

    } catch (error) {
        console.error("Update user error:", error);

        if (error.code === 11000) {
            return response(res, 409, {
                success: false,
                message: "Email đã được sử dụng"
            });
        }

        return response(res, 500, {
            success: false,
            message: "Không thể cập nhật tài khoản"
        });
    }
};

// ==============================
// 5. XÓA TÀI KHOẢN
// ==============================
const deleteUser = async (req, res, id) => {
    try {
        // KIỂM TRA ID
        if (!validId(id)) {
            return response(res, 400, {
                success: false,
                message: "ID tài khoản không hợp lệ"
            });
        }

        // KHÔNG CHO TỰ XÓA
        if (
            req.user &&
            id === req.user.id
        ) {
            return response(res, 400, {
                success: false,
                message: "Không thể tự xóa tài khoản của mình"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return response(res, 404, {
                success: false,
                message: "Không tìm thấy tài khoản"
            });
        }

        // BẢO VỆ ADMIN CUỐI CÙNG
        if (user.role === "Admin" && user.status === true) {
            const adminCount = await User.countDocuments({
                role: "Admin",
                status: true
            });

            if (adminCount <= 1) {
                return response(res, 400, {
                    success: false,
                    message: "Không thể xóa Admin hoạt động cuối cùng"
                });
            }
        }

        await User.findByIdAndDelete(id);

        return response(res, 200, {
            success: true,
            message: "Xóa tài khoản thành công"
        });

    } catch (error) {
        console.error("Delete user error:", error);

        return response(res, 500, {
            success: false,
            message: "Không thể xóa tài khoản"
        });
    }
};

// ==============================
// 6. LẤY DANH SÁCH KHÁCH HÀNG
// ==============================
const getCustomers = async (req, res) => {
    try {
        const customers = await User.find({
            role: "Customer",
            status: true
        })
            .select("-password")
            .sort({ fullName: 1 });

        return response(res, 200, {
            success: true,
            message: "Lấy danh sách khách hàng thành công",
            total: customers.length,
            data: customers
        });

    } catch (error) {
        console.error("Get customers error:", error);

        return response(res, 500, {
            success: false,
            message: "Không thể lấy danh sách khách hàng"
        });
    }
};

// ==============================
// 7. KHÁCH HÀNG XEM THÔNG TIN CÁ NHÂN
// ==============================
const getMyProfile = async (req, res) => {
    try {
        const userId = req.user?.id || req.user?._id || req.user?.userId;

        if (!userId || !validId(userId)) {
            return response(res, 401, {
                success: false,
                message: "Không xác định được tài khoản đăng nhập"
            });
        }

        const user = await User.findById(userId).select("-password");

        if (!user) {
            return response(res, 404, {
                success: false,
                message: "Không tìm thấy tài khoản"
            });
        }

        return response(res, 200, {
            success: true,
            message: "Lấy thông tin cá nhân thành công",
            data: user
        });
    } catch (error) {
        console.error("Get my profile error:", error);

        return response(res, 500, {
            success: false,
            message: "Không thể lấy thông tin cá nhân"
        });
    }
};

// ==============================
// 8. KHÁCH HÀNG CẬP NHẬT THÔNG TIN CÁ NHÂN
// ==============================
const updateMyProfile = async (req, res) => {
    try {
        const userId = req.user?.id || req.user?._id || req.user?.userId;

        if (!userId || !validId(userId)) {
            return response(res, 401, {
                success: false,
                message: "Không xác định được tài khoản đăng nhập"
            });
        }

        const user = await User.findById(userId);

        if (!user) {
            return response(res, 404, {
                success: false,
                message: "Không tìm thấy tài khoản"
            });
        }

        const body = await getBody(req);
        const { fullName, email } = body;

        if (fullName !== undefined) {
            if (
                typeof fullName !== "string" ||
                !fullName.trim()
            ) {
                return response(res, 400, {
                    success: false,
                    message: "Họ tên không được để trống"
                });
            }

            user.fullName = fullName.trim();
        }

        if (email !== undefined) {
            if (typeof email !== "string") {
                return response(res, 400, {
                    success: false,
                    message: "Email không hợp lệ"
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            if (!validEmail(normalizedEmail)) {
                return response(res, 400, {
                    success: false,
                    message: "Email không hợp lệ"
                });
            }

            const existingUser = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: user._id }
            });

            if (existingUser) {
                return response(res, 409, {
                    success: false,
                    message: "Email đã được sử dụng"
                });
            }

            user.email = normalizedEmail;
        }

        await user.save();

        return response(res, 200, {
            success: true,
            message: "Cập nhật thông tin cá nhân thành công",
            data: {
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                status: user.status,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error("Update my profile error:", error);

        if (error.code === 11000) {
            return response(res, 409, {
                success: false,
                message: "Email đã được sử dụng"
            });
        }

        return response(res, 500, {
            success: false,
            message: "Không thể cập nhật thông tin cá nhân"
        });
    }
};

// ==============================
// EXPORT
// ==============================
module.exports = {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    getCustomers,
    getMyProfile,
    updateMyProfile
};
