const {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    deleteUser,
    getCustomers,
    getMyProfile,
    updateMyProfile
} = require("../controllers/userController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const userRoutes = async (req, res) => {
    const { method } = req;

    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // ========================================
    // GET /api/users/me
    // Khách hàng xem thông tin cá nhân
    // ========================================
    if (method === "GET" && pathname === "/api/users/me") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Customer"], res)) {
            return true;
        }

        await getMyProfile(req, res);
        return true;
    }

    // ========================================
    // PUT /api/users/me
    // Khách hàng cập nhật thông tin cá nhân
    // ========================================
    if (method === "PUT" && pathname === "/api/users/me") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Customer"], res)) {
            return true;
        }

        await updateMyProfile(req, res);
        return true;
    }
    // ========================================
    // GET /api/users/customers
    // Lấy danh sách khách hàng cho chức năng thuê
    // ========================================
    if (method === "GET" && pathname === "/api/users/customers") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager"], res)) {
            return true;
        }

        await getCustomers(req, res);
        return true;
    }

    // ========================================
    // GET /api/users
    // Admin xem toàn bộ danh sách tài khoản
    // ========================================
    if (method === "GET" && pathname === "/api/users") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin"], res)) {
            return true;
        }

        await getUsers(req, res);
        return true;
    }

    // ========================================
    // POST /api/users
    // Admin tạo tài khoản
    // ========================================
    if (method === "POST" && pathname === "/api/users") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin"], res)) {
            return true;
        }

        await createUser(req, res);
        return true;
    }

    // ========================================
    // GET /api/users/:id
    // ========================================
    const getById = pathname.match(/^\/api\/users\/([^/]+)$/);

    if (method === "GET" && getById) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin"], res)) {
            return true;
        }

        await getUserById(req, res, getById[1]);
        return true;
    }

    // ========================================
    // PUT /api/users/:id
    // ========================================
    const updateById = pathname.match(/^\/api\/users\/([^/]+)$/);

    if (method === "PUT" && updateById) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin"], res)) {
            return true;
        }

        await updateUser(req, res, updateById[1]);
        return true;
    }

    // ========================================
    // DELETE /api/users/:id
    // ========================================
    const deleteById = pathname.match(/^\/api\/users\/([^/]+)$/);

    if (method === "DELETE" && deleteById) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin"], res)) {
            return true;
        }

        await deleteUser(req, res, deleteById[1]);
        return true;
    }

    return false;
};

module.exports = userRoutes;
