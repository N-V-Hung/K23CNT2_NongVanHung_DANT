import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
    Home,
    LayoutDashboard,
    HardHat,
    Boxes,
    Users,
    Search,
    Settings,
    LogOut,
    ClipboardList,
    Wrench,
    CreditCard,
    Bell,
} from "lucide-react";

import api from "../services/api";
import "../styles/Sidebar.css";
import "../styles/Notifications.css";

function Sidebar() {
    const navigate = useNavigate();
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        let active = true;

        const fetchUnread = async () => {
            try {
                const token = sessionStorage.getItem("token");
                if (!token) return;
                const res = await api.get("/notifications/unread-count");
                if (active && res.data?.success) {
                    setUnreadCount(Number(res.data.unreadCount || 0));
                }
            } catch {
                // Bỏ qua lỗi mạng tạm thời
            }
        };

        fetchUnread();
        window.addEventListener("notificationsUpdated", fetchUnread);

        return () => {
            active = false;
            window.removeEventListener("notificationsUpdated", fetchUnread);
        };
    }, []);

    let user = {};

    try {
        user = JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
        user = {};
    }

    const role = String(user.role || "").toLowerCase();
    const isAdmin = role === "admin";
    const isManager = role === "manager";

    const displayName =
        user.fullName || user.username || user.email || "Người dùng";

    const roleName = isAdmin
        ? "Quản trị viên"
        : isManager
            ? "Người quản lý thiết bị"
            : "Người sử dụng";

    const menuItems = [
        {
            title: "Trang chủ",
            path: "/home",
            icon: Home,
            roles: ["admin", "manager"],
        },
        {
            title: "Tổng quan",
            path: "/dashboard",
            icon: LayoutDashboard,
            roles: ["admin", "manager"],
        },
        {
            title: "Quản lý tài khoản",
            path: "/users",
            icon: Users,
            roles: ["admin"],
        },
        {
            title: "Quản lý danh mục",
            path: "/categories",
            icon: Boxes,
            roles: ["admin"],
        },
        {
            title: "Quản lý thiết bị",
            path: "/devices",
            icon: HardHat,
            roles: ["admin", "manager"],
        },
        {
            title: "Quản lý phân công/cho thuê",
            path: "/rentals",
            icon: ClipboardList,
            roles: ["manager"],
        },
        {
            title: "Quản lý bảo trì",
            path: "/maintenance",
            icon: Wrench,
            roles: ["manager"],
        },
        {
            title: "Quản lý thanh toán",
            path: "/payments",
            icon: CreditCard,
            roles: ["admin", "manager"],
        },
        {
            title: "Thông báo",
            path: "/notifications",
            icon: Bell,
            roles: ["admin", "manager"],
            badge: unreadCount,
        },
        {
            title: "Tìm kiếm và tra cứu",
            path: "/search",
            icon: Search,
            roles: ["admin", "manager"],
        },
    ];

    const filteredMenu = menuItems.filter((item) =>
        item.roles.includes(role)
    );

    const handleLogout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        navigate("/login", { replace: true });
    };

    return (
        <aside className="buildtrack-sidebar">
            {/* LOGO */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">
                    <HardHat size={26} />
                </div>

                <div className="sidebar-logo-text">
                    <h2>BuildTrack</h2>
                    <span>Equipment Management</span>
                </div>
            </div>

            {/* MENU CHÍNH */}
            <div className="sidebar-menu-section">
                <p className="sidebar-menu-title">MENU CHÍNH</p>

                <nav className="sidebar-navigation">
                    {filteredMenu.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) =>
                                    isActive
                                        ? "sidebar-menu-item active"
                                        : "sidebar-menu-item"
                                }
                            >
                                <Icon size={20} />
                                <span>{item.title}</span>
                                {item.badge > 0 && (
                                    <span className="sidebar-unread-badge">
                                        {item.badge > 99 ? "99+" : item.badge}
                                    </span>
                                )}
                            </NavLink>
                        );
                    })}
                </nav>
            </div>

            {/* HỆ THỐNG */}
            {isAdmin && (
                <div className="sidebar-menu-section">
                    <p className="sidebar-menu-title">HỆ THỐNG</p>

                    <NavLink
                        to="/settings"
                        className={({ isActive }) =>
                            isActive
                                ? "sidebar-menu-item active"
                                : "sidebar-menu-item"
                        }
                    >
                        <Settings size={20} />
                        <span>Cài đặt</span>
                    </NavLink>
                </div>
            )}

            {/* THÔNG TIN NGƯỜI DÙNG */}
            <div className="sidebar-user-section">
                <div className="sidebar-user-avatar">
                    {displayName.charAt(0).toUpperCase()}
                </div>

                <div className="sidebar-user-info">
                    <p className="sidebar-user-name">{displayName}</p>
                    <span className="sidebar-user-role">{roleName}</span>
                </div>
            </div>

            {/* ĐĂNG XUẤT */}
            <button
                type="button"
                className="sidebar-logout-button"
                onClick={handleLogout}
            >
                <LogOut size={20} />
                <span>Đăng xuất</span>
            </button>
        </aside>
    );
}

export default Sidebar;