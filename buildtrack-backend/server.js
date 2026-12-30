
require("dotenv").config();

const http = require("http");
const fs = require("fs");
const path = require("path");

const connectDB = require("./src/config/database");
const models = require("./src/models");

// Import Routes
const authRoutes = require("./src/routes/authRoutes");
const userRoutes = require("./src/routes/userRoutes");
const categoryRoutes = require("./src/routes/categoryRoutes");
const deviceRoutes = require("./src/routes/deviceRoutes");
const rentalRoutes = require("./src/routes/rentalRoutes");
const maintenanceRoutes = require("./src/routes/maintenanceRoutes");
const statisticsRoutes = require("./src/routes/statisticsRoutes");
const cartRoutes = require("./src/routes/cartRoutes");
const paymentRoutes = require("./src/routes/paymentRoutes");
const notificationRoutes = require("./src/routes/notificationRoutes");

const PORT = process.env.PORT || 5000;

// Thư mục lưu ảnh
const uploadDir = path.join(__dirname, "uploads");

// Cấu hình CORS
const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:5173"
];

// Hàm trả về JSON
const sendJSON = (res, statusCode, data) => {
    if (res.writableEnded) return;

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// Hàm phục vụ file ảnh
const serveImage = (req, res, url) => {
    if (req.method !== "GET") return false;

    if (!url.pathname.startsWith("/uploads/")) {
        return false;
    }

    try {
        const relativePath = decodeURIComponent(
            url.pathname.replace(/^\/uploads\//, "")
        );

        const filePath = path.resolve(uploadDir, relativePath);

        // Ngăn truy cập ra ngoài thư mục uploads
        if (
            filePath !== uploadDir &&
            !filePath.startsWith(uploadDir + path.sep)
        ) {
            sendJSON(res, 403, {
                success: false,
                message: "Access denied"
            });
            return true;
        }

        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            sendJSON(res, 404, {
                success: false,
                message: "Image not found"
            });
            return true;
        }

        const ext = path.extname(filePath).toLowerCase();

        const mimeTypes = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".gif": "image/gif",
            ".webp": "image/webp",
            ".svg": "image/svg+xml"
        };

        res.writeHead(200, {
            "Content-Type": mimeTypes[ext] || "application/octet-stream",
            "Cache-Control": "public, max-age=86400"
        });

        fs.createReadStream(filePath).pipe(res);

        return true;

    } catch (error) {
        console.error("Image error:", error);

        sendJSON(res, 400, {
            success: false,
            message: "Invalid image path"
        });

        return true;
    }
};

// Tạo HTTP Server
const server = http.createServer(async (req, res) => {
    console.log("REQUEST RECEIVED:", req.method, req.url);

    // CORS
    const origin = req.headers.origin;

    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    }

    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    );

    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
    );

    res.setHeader("Access-Control-Allow-Credentials", "true");

    res.setHeader(
        "Content-Type",
        "application/json; charset=utf-8"
    );

    // CORS Preflight
    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    try {
        const url = new URL(req.url, `http://${req.headers.host}`);

        // 1. Phục vụ ảnh
        if (serveImage(req, res, url)) return;

        // 2. Kiểm tra Backend
        if (
            req.method === "GET" &&
            url.pathname === "/api/health"
        ) {
            return sendJSON(res, 200, {
                success: true,
                message: "BuildTrack Backend is running!",
                database: "MongoDB"
            });
        }

        // 3. Auth Routes
        if (await authRoutes(req, res)) return;

        // 4. User Routes
        if (await userRoutes(req, res)) return;

        // 5. Category Routes
        if (await categoryRoutes(req, res)) return;

        // 6. Device Routes
        if (await deviceRoutes(req, res)) return;

        // 7. Rental Routes
        if (await rentalRoutes(req, res)) return;

        // 8. Maintenance Routes
        if (await maintenanceRoutes(req, res)) return;

        // 9. Statistics Routes
        if (await statisticsRoutes(req, res)) return;

        // 10. Cart Routes
        if (await cartRoutes(req, res)) return;

        // 11. Payment Routes
        if (await paymentRoutes(req, res)) return;

        // 12. Notification Routes
        if (await notificationRoutes(req, res)) return;

        // API không tồn tại
        return sendJSON(res, 404, {
            success: false,
            message: "API not found"
        });

    } catch (error) {
        console.error("Server error:", error);

        if (!res.headersSent) {
            return sendJSON(res, 500, {
                success: false,
                message: "Internal Server Error"
            });
        }

        if (!res.writableEnded) {
            res.end();
        }
    }
});

// Khởi động Server
const startServer = async () => {
    try {
        // Kết nối MongoDB
        await connectDB();

        // Kiểm tra Models
        console.log(
            "BuildTrack Models loaded:",
            Object.keys(models)
        );

        // Khởi động HTTP Server
        server.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("BuildTrack Backend is running!");
            console.log(`URL: http://localhost:${PORT}`);
            console.log(`Health: http://localhost:${PORT}/api/health`);
            console.log(`Images: http://localhost:${PORT}/uploads/`);
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};

startServer();
