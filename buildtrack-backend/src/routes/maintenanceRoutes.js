
const {
    getMaintenances,
    getMaintenanceById,
    createMaintenance,
    updateMaintenance,
    deleteMaintenance,
} = require("../controllers/maintenanceController");

const {
    authenticate,
    authorize,
} = require("../middleware/authMiddleware");

// ==============================
// MAINTENANCE ROUTES
// ==============================
const maintenanceRoutes = async (req, res) => {
    const { method } = req;

    const url = new URL(
        req.url,
        `http://${req.headers.host || "localhost"}`
    );

    const pathname = url.pathname;
    const basePath = "/api/maintenances";

    // ==============================
    // GET /api/maintenances
    // LẤY DANH SÁCH BẢO TRÌ
    // ==============================
    if (method === "GET" && pathname === basePath) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Manager"], res)) {
            return true;
        }

        await getMaintenances(req, res);
        return true;
    }

    // ==============================
    // POST /api/maintenances
    // THÊM PHIẾU BẢO TRÌ
    // ==============================
    if (method === "POST" && pathname === basePath) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Manager"], res)) {
            return true;
        }

        await createMaintenance(req, res);
        return true;
    }

    // ==============================
    // KIỂM TRA ID
    // ==============================
    const matchId = pathname.match(
        /^\/api\/maintenances\/([^/]+)$/
    );

    if (!matchId) {
        return false;
    }

    const id = matchId[1];

    // ==============================
    // GET /api/maintenances/:id
    // LẤY CHI TIẾT BẢO TRÌ
    // ==============================
    if (method === "GET") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Manager"], res)) {
            return true;
        }

        await getMaintenanceById(req, res, id);
        return true;
    }

    // ==============================
    // PUT /api/maintenances/:id
    // CẬP NHẬT BẢO TRÌ
    // ==============================
    if (method === "PUT") {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Manager"], res)) {
            return true;
        }

        await updateMaintenance(req, res, id);
        return true;
    }

    // ==============================
    // DELETE /api/maintenances/:id
    // XÓA PHIẾU BẢO TRÌ
    const deleteMatch = pathname.match(
        /^\/api\/maintenances\/([^/]+)$/
    );

    if (method === "DELETE" && deleteMatch) {
        if (!await authenticate(req, res)) return true;

        if (!authorize(req.user, ["Admin", "Manager"], res)) {
            return true;
        }

        req.params = { id: deleteMatch[1] };

        await deleteMaintenance(req, res);
        return true;
    }

    return false;
};

module.exports = maintenanceRoutes;
