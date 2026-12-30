const mongoose = require("mongoose");
const { Notification } = require("../models");

const VALID_TYPES = ["Rental", "Extension", "Payment", "Maintenance", "System"];

const sendResponse = (res, statusCode, data) => {
    if (res.writableEnded) return;

    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ==============================
// GET /api/notifications
// LẤY DANH SÁCH THÔNG BÁO CỦA TÔI
// ==============================
const getMyNotifications = async (req, res) => {
    try {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const query = { userId: req.user.id };

        const isReadParam = url.searchParams.get("isRead");
        if (isReadParam === "true") query.isRead = true;
        if (isReadParam === "false") query.isRead = false;

        const type = url.searchParams.get("type");
        if (type && VALID_TYPES.includes(type)) {
            query.type = type;
        }

        const rawLimit = Number(url.searchParams.get("limit"));
        const limit = Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 200
            ? rawLimit
            : 100;

        const [notifications, unreadCount] = await Promise.all([
            Notification.find(query)
                .sort({ createdAt: -1 })
                .limit(limit),
            Notification.countDocuments({
                userId: req.user.id,
                isRead: false
            })
        ]);

        sendResponse(res, 200, {
            success: true,
            unreadCount,
            total: notifications.length,
            data: notifications
        });
    } catch (error) {
        console.error("Get notifications error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi lấy danh sách thông báo"
        });
    }
};

// ==============================
// GET /api/notifications/unread-count
// ĐẾM SỐ THÔNG BÁO CHƯA ĐỌC
// ==============================
const getUnreadCount = async (req, res) => {
    try {
        const unreadCount = await Notification.countDocuments({
            userId: req.user.id,
            isRead: false
        });

        sendResponse(res, 200, {
            success: true,
            unreadCount
        });
    } catch (error) {
        console.error("Get unread count error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi đếm thông báo chưa đọc"
        });
    }
};

// ==============================
// PUT /api/notifications/:id/read
// ĐÁNH DẤU 1 THÔNG BÁO ĐÃ ĐỌC
// ==============================
const markAsRead = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID thông báo không hợp lệ"
            });
        }

        const notification = await Notification.findOne({
            _id: id,
            userId: req.user.id
        });

        if (!notification) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thông báo"
            });
        }

        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();
            await notification.save();
        }

        const unreadCount = await Notification.countDocuments({
            userId: req.user.id,
            isRead: false
        });

        sendResponse(res, 200, {
            success: true,
            message: "Đã đánh dấu đã đọc",
            unreadCount,
            data: notification
        });
    } catch (error) {
        console.error("Mark notification read error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi cập nhật thông báo"
        });
    }
};

// ==============================
// PUT /api/notifications/read-all
// ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC
// ==============================
const markAllAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            { userId: req.user.id, isRead: false },
            { $set: { isRead: true, readAt: new Date() } }
        );

        sendResponse(res, 200, {
            success: true,
            message: "Đã đánh dấu tất cả thông báo là đã đọc",
            updatedCount: result.modifiedCount || 0,
            unreadCount: 0
        });
    } catch (error) {
        console.error("Mark all read error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi cập nhật thông báo"
        });
    }
};

// ==============================
// DELETE /api/notifications/:id
// XÓA 1 THÔNG BÁO
// ==============================
const deleteNotification = async (req, res) => {
    try {
        const id = req.params.id;

        if (!isValidId(id)) {
            return sendResponse(res, 400, {
                success: false,
                message: "ID thông báo không hợp lệ"
            });
        }

        const deleted = await Notification.findOneAndDelete({
            _id: id,
            userId: req.user.id
        });

        if (!deleted) {
            return sendResponse(res, 404, {
                success: false,
                message: "Không tìm thấy thông báo"
            });
        }

        const unreadCount = await Notification.countDocuments({
            userId: req.user.id,
            isRead: false
        });

        sendResponse(res, 200, {
            success: true,
            message: "Đã xóa thông báo",
            unreadCount
        });
    } catch (error) {
        console.error("Delete notification error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi xóa thông báo"
        });
    }
};

// ==============================
// DELETE /api/notifications
// XÓA THÔNG BÁO ĐÃ ĐỌC (HOẶC ?all=true)
// ==============================
const clearNotifications = async (req, res) => {
    try {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const clearAll = url.searchParams.get("all") === "true";

        const query = { userId: req.user.id };
        if (!clearAll) {
            query.isRead = true;
        }

        const result = await Notification.deleteMany(query);

        const unreadCount = await Notification.countDocuments({
            userId: req.user.id,
            isRead: false
        });

        sendResponse(res, 200, {
            success: true,
            message: clearAll
                ? "Đã xóa toàn bộ thông báo"
                : "Đã xóa các thông báo đã đọc",
            deletedCount: result.deletedCount || 0,
            unreadCount
        });
    } catch (error) {
        console.error("Clear notifications error:", error);

        sendResponse(res, 500, {
            success: false,
            message: "Lỗi khi xóa thông báo"
        });
    }
};

module.exports = {
    getMyNotifications,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearNotifications
};
