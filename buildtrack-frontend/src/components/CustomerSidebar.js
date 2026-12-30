import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
    Home,
    Package,
    ShoppingCart,
    ClipboardList,
    CreditCard,
    Bell,
    UserRound,
    Headphones,
    Mail,
    LogOut,
    ChevronRight,
    Menu,
    X,
} from "lucide-react";
import api from "../services/api";
import "../styles/customer/Sidebar.css";
import "../styles/Notifications.css";

function BuildTrackLogoMark() {
    return (
        <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <defs>
                <linearGradient
                    id="btLogoGrad"
                    x1="0"
                    y1="0"
                    x2="40"
                    y2="40"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0%" stopColor="#60a5fa" />
                    <stop offset="50%" stopColor="#2563eb" />
                    <stop offset="100%" stopColor="#1e40af" />
                </linearGradient>
            </defs>

            <rect width="40" height="40" rx="11" fill="url(#btLogoGrad)" />
            <rect
                x="0.75"
                y="0.75"
                width="38.5"
                height="38.5"
                rx="10.25"
                stroke="rgba(255,255,255,0.24)"
                strokeWidth="1.5"
            />

            {/* Chữ B hình khối kiến trúc */}
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                fill="#FFFFFF"
                d="M12 7.5H21.4C24.8 7.5 26.8 9.6 26.8 12.4C26.8 14.6 25.5 16.2 23.6 16.9C26.4 17.4 28.2 19.4 28.2 22.1C28.2 25.3 25.7 27.5 22 27.5H12V7.5ZM16.1 11H20.4C21.8 11 22.7 11.9 22.7 13.3C22.7 14.7 21.8 15.6 20.4 15.6H16.1V11ZM16.1 18.9H21.4C23 18.9 24 19.95 24 21.45C24 22.95 23 24 21.4 24H16.1V18.9Z"
            />

            {/* Thanh nhấn Track (màu vàng công trình & xanh nhạt) */}
            <rect x="12" y="30" width="10.8" height="2.6" rx="1.3" fill="#fbbf24" />
            <rect x="24.2" y="30" width="4" height="2.6" rx="1.3" fill="#93c5fd" />
        </svg>
    );
}

export default function CustomerSidebar() {
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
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

    const handleLogout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        navigate("/login");
    };

    const menuItems = [
        {
            path: "/customer/dashboard",
            icon: Home,
            label: "Trang chủ",
        },
        {
            path: "/customer/equipment",
            icon: Package,
            label: "Danh sách thiết bị",
        },
        {
            path: "/customer/cart",
            icon: ShoppingCart,
            label: "Giỏ hàng",
        },
        {
            path: "/customer/orders",
            icon: ClipboardList,
            label: "Đơn thuê của tôi",
        },
        {
            path: "/customer/payments",
            icon: CreditCard,
            label: "Lịch sử thanh toán",
        },
        {
            path: "/customer/notifications",
            icon: Bell,
            label: "Thông báo",
            badge: unreadCount,
        },
        {
            path: "/customer/profile",
            icon: UserRound,
            label: "Thông tin cá nhân",
        },
    ];

    return (
        <>
            {/* Nút mở menu trên màn hình nhỏ */}
            <button
                type="button"
                className="customer-sidebar-mobile-toggle"
                onClick={() => setMobileOpen(true)}
                aria-label="Mở menu điều hướng"
            >
                <Menu size={20} />
            </button>

            {/* Lớp nền mờ khi mở drawer trên mobile */}
            {mobileOpen && (
                <div
                    className="customer-sidebar-overlay"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <aside
                className={`customer-sidebar ${mobileOpen ? "open" : ""}`}
            >
                {/* LOGO / BRAND - Ấn vào để về Trang chủ */}
                <div className="customer-sidebar-brand">
                    <Link
                        to="/customer/dashboard"
                        className="customer-sidebar-brand-link"
                        onClick={() => setMobileOpen(false)}
                        title="Về trang chủ BuildTrack"
                        aria-label="BuildTrack - Về trang chủ"
                    >
                        <div className="customer-sidebar-logo">
                            <BuildTrackLogoMark />
                        </div>

                        <div className="customer-sidebar-brand-text">
                            <h2>
                                Build
                                <span className="customer-sidebar-brand-accent">
                                    Track
                                </span>
                            </h2>
                            <span className="customer-sidebar-brand-sub">
                                Quản lý thiết bị
                            </span>
                        </div>
                    </Link>

                    <button
                        type="button"
                        className="customer-sidebar-mobile-close"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Đóng menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="customer-sidebar-divider" />

                {/* MENU TITLE */}
                <div className="customer-sidebar-menu-title">MENU</div>

                {/* DANH SÁCH LIÊN KẾT */}
                <nav className="customer-sidebar-menu">
                    {menuItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/customer/dashboard"}
                                onClick={() => setMobileOpen(false)}
                                className={({ isActive }) =>
                                    isActive
                                        ? "customer-sidebar-link active"
                                        : "customer-sidebar-link"
                                }
                            >
                                <span className="customer-sidebar-icon">
                                    <Icon size={18} strokeWidth={2} />
                                </span>

                                <span className="customer-sidebar-label">
                                    {item.label}
                                </span>

                                {item.badge > 0 && (
                                    <span className="sidebar-unread-badge">
                                        {item.badge > 99 ? "99+" : item.badge}
                                    </span>
                                )}

                                <ChevronRight
                                    size={15}
                                    className="customer-sidebar-active-arrow"
                                />
                            </NavLink>
                        );
                    })}
                </nav>

                {/* KHU VỰC DƯỚI CÙNG */}
                <div className="customer-sidebar-bottom">
                    <div className="customer-sidebar-support">
                        <div className="customer-sidebar-support-glow" />

                        <div className="customer-sidebar-support-icon">
                            <Headphones size={18} />
                        </div>

                        <h4>Cần hỗ trợ?</h4>

                        <p>
                            Liên hệ ngay nếu bạn cần trợ giúp về việc thuê
                            thiết bị.
                        </p>

                        <a
                            className="customer-sidebar-support-button"
                            href="mailto:support@buildtrack.vn"
                        >
                            <Mail size={14} />
                            <span>Liên hệ hỗ trợ</span>
                        </a>
                    </div>

                    <button
                        type="button"
                        className="customer-sidebar-logout"
                        onClick={handleLogout}
                    >
                        <span className="customer-sidebar-icon">
                            <LogOut size={18} strokeWidth={2} />
                        </span>

                        <span>Đăng xuất</span>
                    </button>
                </div>
            </aside>
        </>
    );
}
