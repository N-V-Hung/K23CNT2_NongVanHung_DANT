
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import "../styles/customer/Sidebar.css";

export default function CustomerSidebar() {
    const navigate = useNavigate();

    const handleLogout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        navigate("/login");
    };

    const menuItems = [
        {
            path: "/customer/dashboard",
            icon: "⌂",
            label: "Tổng quan",
        },
        {
            path: "/customer/equipment",
            icon: "▣",
            label: "Danh sách thiết bị",
        },
        {
            path: "/customer/cart",
            icon: "🛒",
            label: "Giỏ hàng",
        },
        {
            path: "/customer/orders",
            icon: "▤",
            label: "Đơn thuê của tôi",
        },
        {
            path: "/customer/profile",
            icon: "◉",
            label: "Thông tin cá nhân",
        },
    ];

    return (
        <aside className="customer-sidebar">
            <div className="customer-sidebar-brand">
                <div className="customer-sidebar-logo">
                    B
                </div>

                <div className="customer-sidebar-brand-text">
                    <h2>BuildTrack</h2>
                    <span>Quản lý thiết bị</span>
                </div>
            </div>

            <div className="customer-sidebar-menu-title">
                MENU
            </div>

            <nav className="customer-sidebar-menu">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            isActive
                                ? "customer-sidebar-link active"
                                : "customer-sidebar-link"
                        }
                    >
                        <span className="customer-sidebar-icon">
                            {item.icon}
                        </span>

                        <span className="customer-sidebar-label">
                            {item.label}
                        </span>
                    </NavLink>
                ))}
            </nav>

            <div className="customer-sidebar-bottom">
                <div className="customer-sidebar-support">
                    <div className="customer-sidebar-support-icon">
                        ?
                    </div>

                    <h4>Cần hỗ trợ?</h4>

                    <p>
                        Liên hệ với chúng tôi nếu bạn cần trợ giúp
                        về việc thuê thiết bị.
                    </p>

                    <a
                        className="customer-sidebar-support-button"
                        href="mailto:support@buildtrack.vn"
                    >
                        Liên hệ hỗ trợ
                    </a>
                </div>

                <button
                    type="button"
                    className="customer-sidebar-logout"
                    onClick={handleLogout}
                >
                    <span className="customer-sidebar-icon">
                        ⇥
                    </span>

                    <span>Đăng xuất</span>
                </button>
            </div>
        </aside>
    );
}
