const {
    register,
    login,
    logout
} = require("../controllers/authController");

module.exports = async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Chỉ xử lý API Auth
    if (!pathname.startsWith("/api/auth/")) {
        return false;
    }

    // POST /api/auth/register
    if (req.method === "POST" && pathname === "/api/auth/register") {
        await register(req, res);
        return true;
    }

    // POST /api/auth/login
    if (req.method === "POST" && pathname === "/api/auth/login") {
        await login(req, res);
        return true;
    }

    // POST /api/auth/logout
    if (req.method === "POST" && pathname === "/api/auth/logout") {
        await logout(req, res);
        return true;
    }

    res.writeHead(404, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify({
        success: false,
        message: "Auth API not found"
    }));

    return true;
};