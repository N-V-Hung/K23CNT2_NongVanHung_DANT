const {
    getStatistics
} = require("../controllers/statisticsController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

module.exports = async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Chỉ xử lý API thống kê
    if (pathname !== "/api/statistics") {
        return false;
    }

    // Chỉ xử lý phương thức GET
    if (req.method !== "GET") {
        res.writeHead(405, {
            "Content-Type": "application/json; charset=utf-8"
        });

        res.end(JSON.stringify({
            success: false,
            message: "Method not allowed"
        }));

        return true;
    }

    // Kiểm tra đăng nhập
    if (!await authenticate(req, res)) {
        return true;
    }

    // UC08: Admin và Manager được xem thống kê
    if (!authorize(req.user, ["Admin", "Manager"], res)) {
        return true;
    }

    // Lấy dữ liệu thống kê
    await getStatistics(req, res);

    return true;
};