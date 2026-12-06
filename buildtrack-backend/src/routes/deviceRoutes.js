
const {
    getDevices,
    getDeviceById,
    createDevice,
    updateDevice,
    deleteDevice,
    searchDevices
} = require("../controllers/deviceController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Thư mục lưu ảnh thiết bị
const uploadDir = path.join(__dirname, "../../uploads/devices");

// Tạo thư mục nếu chưa tồn tại
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Cấu hình lưu ảnh
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();

        const filename =
            "device-" +
            Date.now() +
            "-" +
            Math.round(Math.random() * 1e9) +
            ext;

        cb(null, filename);
    }
});

// Chỉ nhận file ảnh
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Chỉ được tải lên file ảnh JPG, PNG, WEBP hoặc GIF"));
    }
};

// Giới hạn kích thước ảnh 5MB
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// Hàm xử lý upload ảnh
const uploadDeviceImage = (req, res) => {
    return new Promise((resolve, reject) => {
        upload.single("image")(req, res, (err) => {
            if (err) {
                reject(err);
                return;
            }

            resolve();
        });
    });
};

const deviceRoutes = async (req, res) => {
    const { method } = req;
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // GET /api/devices
    if (method === "GET" && pathname === "/api/devices") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) {
            return true;
        }

        return await getDevices(req, res);
    }

    // GET /api/devices/search
    if (method === "GET" && pathname === "/api/devices/search") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) {
            return true;
        }

        return await searchDevices(req, res);
    }

    // POST /api/devices
    if (method === "POST" && pathname === "/api/devices") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager"], res)) {
            return true;
        }

        try {
            await uploadDeviceImage(req, res);
        } catch (error) {
            res.writeHead(400, {
                "Content-Type": "application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                success: false,
                message: error.message
            }));

            return true;
        }

        return await createDevice(req, res);
    }

    // GET /api/devices/:id
    const getById = pathname.match(/^\/api\/devices\/([^/]+)$/);

    if (method === "GET" && getById) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) {
            return true;
        }

        return await getDeviceById(req, res, getById[1]);
    }

    // PUT /api/devices/:id
    const updateById = pathname.match(/^\/api\/devices\/([^/]+)$/);

    if (method === "PUT" && updateById) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager"], res)) {
            return true;
        }

        try {
            await uploadDeviceImage(req, res);
        } catch (error) {
            res.writeHead(400, {
                "Content-Type": "application/json; charset=utf-8"
            });

            res.end(JSON.stringify({
                success: false,
                message: error.message
            }));

            return true;
        }

        return await updateDevice(req, res, updateById[1]);
    }

    // DELETE /api/devices/:id
    const deleteById = pathname.match(/^\/api\/devices\/([^/]+)$/);

    if (method === "DELETE" && deleteById) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager"], res)) {
            return true;
        }

        return await deleteDevice(req, res, deleteById[1]);
    }

    return false;
};

module.exports = deviceRoutes;
