const {
    getMyNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearNotifications
} = require("../controllers/notificationController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const notificationRoutes = async (req, res) => {
    const { method } = req;
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Chỉ xử lý API thông báo
    if (pathname !== "/api/notifications" && !pathname.startsWith("/api/notifications/")) {
        return false;
    }

    if (!await authenticate(req, res)) return true;
    if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

    // GET /api/notifications/unread-count
    if (method === "GET" && pathname === "/api/notifications/unread-count") {
        await getUnreadCount(req, res);
        return true;
    }

    // PUT /api/notifications/read-all (đặt trước route động :id)
    if (method === "PUT" && pathname === "/api/notifications/read-all") {
        await markAllAsRead(req, res);
        return true;
    }

    // GET /api/notifications
    if (method === "GET" && pathname === "/api/notifications") {
        await getMyNotifications(req, res);
        return true;
    }

    // DELETE /api/notifications
    if (method === "DELETE" && pathname === "/api/notifications") {
        await clearNotifications(req, res);
        return true;
    }

    // PUT /api/notifications/:id/read
    const readMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
    if (method === "PUT" && readMatch) {
        req.params = { id: readMatch[1] };
        await markAsRead(req, res);
        return true;
    }

    // DELETE /api/notifications/:id
    const idMatch = pathname.match(/^\/api\/notifications\/([^/]+)$/);
    if (method === "DELETE" && idMatch) {
        req.params = { id: idMatch[1] };
        await deleteNotification(req, res);
        return true;
    }

    return false;
};

module.exports = notificationRoutes;
