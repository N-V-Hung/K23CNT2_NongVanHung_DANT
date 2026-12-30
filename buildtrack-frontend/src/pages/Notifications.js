import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Bell,
    ClipboardList,
    Clock,
    CreditCard,
    Wrench,
    Info,
    CheckCheck,
    Check,
    Trash2,
    RefreshCw,
    ExternalLink
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import CustomerSidebar from "../components/CustomerSidebar";
import api from "../services/api";
import "../styles/Notifications.css";

const TYPE_LABELS = {
    Rental: "Đơn thuê",
    Extension: "Gia hạn",
    Payment: "Thanh toán",
    Maintenance: "Bảo trì",
    System: "Hệ thống"
};

const getTypeIcon = (type) => {
    switch (type) {
        case "Rental":
            return <ClipboardList size={19} />;
        case "Extension":
            return <Clock size={19} />;
        case "Payment":
            return <CreditCard size={19} />;
        case "Maintenance":
            return <Wrench size={19} />;
        default:
            return <Info size={19} />;
    }
};

const formatDateTime = (date) => {
    if (!date) return "—";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("vi-VN");
};

const emitNotificationsUpdated = () => {
    window.dispatchEvent(new Event("notificationsUpdated"));
};

function Notifications() {
    const navigate = useNavigate();

    let user = {};
    try {
        user = JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
        user = {};
    }

    const isCustomer = String(user.role || "").toLowerCase() === "customer";

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [readTab, setReadTab] = useState("all"); // all | unread | read
    const [typeFilter, setTypeFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchNotifications = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams();
            if (readTab === "unread") params.set("isRead", "false");
            if (readTab === "read") params.set("isRead", "true");
            if (typeFilter !== "all") params.set("type", typeFilter);

            const query = params.toString();
            const response = await api.get(
                query ? `/notifications?${query}` : "/notifications"
            );

            if (response.data?.success) {
                setNotifications(response.data.data || []);
                setUnreadCount(Number(response.data.unreadCount || 0));
            } else {
                setError("Không thể tải danh sách thông báo.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể kết nối đến máy chủ."
            );
        } finally {
            setLoading(false);
        }
    }, [readTab, typeFilter]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const handleMarkRead = async (item) => {
        if (item.isRead) return;

        setBusyId(item._id);
        setError("");

        try {
            const response = await api.put(`/notifications/${item._id}/read`);

            if (response.data?.success) {
                emitNotificationsUpdated();
                await fetchNotifications();
            }
        } catch (err) {
            setError(err.response?.data?.message || "Lỗi khi cập nhật thông báo.");
        } finally {
            setBusyId("");
        }
    };

    const handleOpenLink = async (item) => {
        if (!item.isRead) {
            try {
                await api.put(`/notifications/${item._id}/read`);
                emitNotificationsUpdated();
            } catch {
                // Tiếp tục điều hướng
            }
        }

        if (item.link) {
            navigate(item.link);
        }
    };

    const handleMarkAllRead = async () => {
        setError("");
        setMessage("");

        try {
            const response = await api.put("/notifications/read-all");

            if (response.data?.success) {
                setMessage("Đã đánh dấu tất cả thông báo là đã đọc.");
                emitNotificationsUpdated();
                await fetchNotifications();
            }
        } catch (err) {
            setError(err.response?.data?.message || "Lỗi khi cập nhật thông báo.");
        }
    };

    const handleDeleteOne = async (id) => {
        setBusyId(id);
        setError("");

        try {
            const response = await api.delete(`/notifications/${id}`);

            if (response.data?.success) {
                emitNotificationsUpdated();
                await fetchNotifications();
            }
        } catch (err) {
            setError(err.response?.data?.message || "Lỗi khi xóa thông báo.");
        } finally {
            setBusyId("");
        }
    };

    const handleClearRead = async () => {
        if (!window.confirm("Xóa toàn bộ các thông báo đã đọc?")) return;

        setError("");
        setMessage("");

        try {
            const response = await api.delete("/notifications");

            if (response.data?.success) {
                setMessage(response.data.message || "Đã xóa thông báo đã đọc.");
                emitNotificationsUpdated();
                await fetchNotifications();
            }
        } catch (err) {
            setError(err.response?.data?.message || "Lỗi khi xóa thông báo.");
        }
    };

    return (
        <div className={isCustomer ? "bt-customer-layout" : "notif-layout"}>
            {isCustomer ? <CustomerSidebar /> : <Sidebar />}

            <main className={isCustomer ? "bt-main notif-main" : "notif-main"}>
                <div className="notif-header">
                    <div>
                        <h1>
                            <Bell size={26} />
                            <span>Thông báo</span>
                            {unreadCount > 0 && (
                                <span className="notif-unread-pill">
                                    {unreadCount} chưa đọc
                                </span>
                            )}
                        </h1>
                        <p>Cập nhật tự động về đơn thuê, gia hạn, thanh toán và bảo trì</p>
                    </div>

                    <div className="notif-header-actions">
                        <button
                            type="button"
                            className="notif-btn primary"
                            onClick={handleMarkAllRead}
                            disabled={loading || unreadCount === 0}
                        >
                            <CheckCheck size={16} />
                            <span>Đọc tất cả</span>
                        </button>

                        <button
                            type="button"
                            className="notif-btn danger"
                            onClick={handleClearRead}
                            disabled={loading}
                        >
                            <Trash2 size={15} />
                            <span>Xóa đã đọc</span>
                        </button>

                        <button
                            type="button"
                            className="notif-btn"
                            onClick={fetchNotifications}
                            disabled={loading}
                        >
                            <RefreshCw size={15} />
                            <span>Làm mới</span>
                        </button>
                    </div>
                </div>

                {error && <div className="notif-alert error">{error}</div>}
                {message && <div className="notif-alert success">{message}</div>}

                <div className="notif-filters">
                    <div className="notif-tabs">
                        <button
                            type="button"
                            className={`notif-tab ${readTab === "all" ? "active" : ""}`}
                            onClick={() => setReadTab("all")}
                        >
                            Tất cả
                        </button>
                        <button
                            type="button"
                            className={`notif-tab ${readTab === "unread" ? "active" : ""}`}
                            onClick={() => setReadTab("unread")}
                        >
                            Chưa đọc ({unreadCount})
                        </button>
                        <button
                            type="button"
                            className={`notif-tab ${readTab === "read" ? "active" : ""}`}
                            onClick={() => setReadTab("read")}
                        >
                            Đã đọc
                        </button>
                    </div>

                    <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                    >
                        <option value="all">Tất cả loại thông báo</option>
                        {Object.entries(TYPE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                </div>

                {loading ? (
                    <div className="notif-empty">
                        <p>Đang tải thông báo...</p>
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="notif-empty">
                        <Bell size={40} />
                        <h3>Không có thông báo nào</h3>
                        <p>Các thông báo mới về đơn thuê và thanh toán sẽ xuất hiện tại đây.</p>
                    </div>
                ) : (
                    <div className="notif-list">
                        {notifications.map((item) => {
                            const busy = busyId === item._id;
                            const typeKey = String(item.type || "System").toLowerCase();

                            return (
                                <div
                                    key={item._id}
                                    className={`notif-card ${!item.isRead ? "unread" : ""}`}
                                >
                                    <div className={`notif-icon ${typeKey}`}>
                                        {getTypeIcon(item.type)}
                                    </div>

                                    <div className="notif-body">
                                        <div className="notif-title-row">
                                            {!item.isRead && <span className="notif-dot" />}
                                            <h3>{item.title}</h3>
                                            <span className="notif-type-tag">
                                                {TYPE_LABELS[item.type] || item.type}
                                            </span>
                                        </div>

                                        <p>{item.message}</p>

                                        <span className="notif-time">
                                            {formatDateTime(item.createdAt)}
                                        </span>
                                    </div>

                                    <div className="notif-card-actions">
                                        {item.link && (
                                            <button
                                                type="button"
                                                className="notif-icon-btn view"
                                                onClick={() => handleOpenLink(item)}
                                                disabled={busy}
                                            >
                                                <ExternalLink size={14} />
                                                <span>Xem</span>
                                            </button>
                                        )}

                                        {!item.isRead && (
                                            <button
                                                type="button"
                                                className="notif-icon-btn"
                                                title="Đánh dấu đã đọc"
                                                onClick={() => handleMarkRead(item)}
                                                disabled={busy}
                                            >
                                                <Check size={14} />
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            className="notif-icon-btn delete"
                                            title="Xóa thông báo"
                                            onClick={() => handleDeleteOne(item._id)}
                                            disabled={busy}
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}

export default Notifications;
