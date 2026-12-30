const { Notification, User } = require("../models");

// Tạo 1 thông báo an toàn (không làm hỏng luồng nghiệp vụ chính nếu có lỗi)
const createNotification = async ({
    userId,
    title,
    message,
    type = "System",
    rentalId = null,
    paymentId = null,
    link = ""
}) => {
    try {
        if (!userId || !title || !message) return null;

        return await Notification.create({
            userId,
            title,
            message,
            type,
            rentalId,
            paymentId,
            link
        });
    } catch (error) {
        console.error("Create notification error:", error);
        return null;
    }
};

// Gửi thông báo tới tất cả tài khoản đang hoạt động theo vai trò
const notifyRoles = async (
    roles,
    {
        title,
        message,
        type = "System",
        rentalId = null,
        paymentId = null,
        link = "",
        excludeUserId = null
    }
) => {
    try {
        if (!Array.isArray(roles) || roles.length === 0) return [];

        const query = {
            role: { $in: roles },
            status: true
        };

        const users = await User.find(query).select("_id");

        const docs = users
            .filter((u) => !excludeUserId || u._id.toString() !== excludeUserId.toString())
            .map((u) => ({
                userId: u._id,
                title,
                message,
                type,
                rentalId,
                paymentId,
                link
            }));

        if (docs.length === 0) return [];

        return await Notification.insertMany(docs);
    } catch (error) {
        console.error("Notify roles error:", error);
        return [];
    }
};

module.exports = {
    createNotification,
    notifyRoles
};
