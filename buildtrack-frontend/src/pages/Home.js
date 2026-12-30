import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Search,
    Package,
    CheckCircle,
    Truck,
    Wrench,
    LayoutDashboard,
    CreditCard,
    ClipboardList,
    Settings,
    RefreshCw,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import api from "../services/api";
import "../styles/Home.css";

const statusText = {
    Available: "Có sẵn",
    Rented: "Đang cho thuê",
    Maintenance: "Đang bảo trì",
    Inactive: "Ngừng hoạt động",
};

const getImageUrl = (imagePath) => {
    if (!imagePath) return "";
    if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
        return imagePath;
    }
    return `http://localhost:5000${imagePath.startsWith("/") ? imagePath : `/${imagePath}`}`;
};

function DeviceCardImage({ device }) {
    const [imageError, setImageError] = useState(false);
    const imageUrl = getImageUrl(device.image);
    const statusClass = String(device.status || "inactive").toLowerCase();

    return (
        <div className="staff-home-device-image">
            {imageUrl && !imageError ? (
                <img
                    src={imageUrl}
                    alt={device.name || "Thiết bị"}
                    onError={() => setImageError(true)}
                />
            ) : (
                <div className="staff-home-device-placeholder">
                    <Settings size={30} />
                    <strong>{device.name || "Thiết bị"}</strong>
                </div>
            )}

            <span className={`staff-home-status-badge ${statusClass}`}>
                <span className="staff-home-status-dot" />
                {statusText[device.status] || "Không xác định"}
            </span>
        </div>
    );
}

function Home() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    let currentUser = {};
    try {
        currentUser = JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
        currentUser = {};
    }

    const role = String(currentUser.role || "").toLowerCase();
    const isAdmin = role === "admin";
    const isManager = role === "manager";
    const displayName = currentUser.fullName || currentUser.email || "Người dùng";
    const roleLabel = isAdmin ? "Quản trị viên" : isManager ? "Người quản lý thiết bị" : "Người dùng";

    const fetchDevices = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await api.get("/devices/search");
            if (response.data?.success) {
                setDevices(response.data.data || []);
            } else {
                setError("Không thể tải danh sách thiết bị.");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Không thể kết nối đến máy chủ.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDevices();
    }, []);

    const stats = useMemo(() => {
        const total = devices.length;
        const available = devices.filter((d) => d.status === "Available").length;
        const rented = devices.filter((d) => d.status === "Rented").length;
        const maintenance = devices.filter((d) => d.status === "Maintenance").length;
        return { total, available, rented, maintenance };
    }, [devices]);

    const filteredDevices = useMemo(() => {
        const q = keyword.trim().toLowerCase();
        return devices.filter((d) => {
            const matchStatus = statusFilter === "all" || d.status === statusFilter;
            const hay = `${d.name || ""} ${d.deviceCode || ""} ${d.categoryId?.name || ""}`.toLowerCase();
            return matchStatus && (!q || hay.includes(q));
        });
    }, [devices, keyword, statusFilter]);

    const readyPercent = stats.total > 0 ? Math.round((stats.available / stats.total) * 100) : 0;

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main staff-home-main">
                {/* HEADER */}
                <div className="staff-home-header">
                    <div>
                        <h1>Trang chủ</h1>
                        <p>
                            Xin chào <strong>{displayName}</strong> — {roleLabel} BuildTrack
                        </p>
                    </div>

                    <div className="staff-home-header-actions">
                        <Link to="/dashboard" className="staff-home-stats-btn">
                            <LayoutDashboard size={16} />
                            <span>Xem thống kê & doanh thu</span>
                        </Link>

                        <button
                            type="button"
                            className="staff-home-refresh-btn"
                            onClick={fetchDevices}
                            disabled={loading}
                        >
                            <RefreshCw size={15} />
                            <span>Làm mới</span>
                        </button>
                    </div>
                </div>

                {/* HERO BANNER */}
                <section className="staff-home-hero">
                    <div className="staff-home-hero-content">
                        <span className="staff-home-hero-badge">
                            <span className="staff-home-hero-badge-dot" />
                            BUILDTRACK • {roleLabel.toUpperCase()}
                        </span>

                        <h2>Hệ thống quản lý & cho thuê thiết bị xây dựng</h2>

                        <p>
                            Theo dõi nhanh danh mục thiết bị sẵn sàng, chuyển tới quản lý đơn thuê,
                            phiếu thanh toán và bảo trì ngay từ trung tâm điều hành.
                        </p>

                        <div className="staff-home-hero-actions">
                            <Link to="/devices" className="staff-home-btn-primary">
                                <span>Quản lý thiết bị</span>
                                <ArrowRight size={16} />
                            </Link>

                            {isManager ? (
                                <Link to="/rentals" className="staff-home-btn-secondary">
                                    <ClipboardList size={15} />
                                    <span>Đơn thuê thiết bị</span>
                                </Link>
                            ) : (
                                <Link to="/users" className="staff-home-btn-secondary">
                                    <span>Quản lý tài khoản</span>
                                </Link>
                            )}

                            <Link to="/payments" className="staff-home-btn-secondary">
                                <CreditCard size={15} />
                                <span>Thanh toán</span>
                            </Link>
                        </div>
                    </div>

                    <div className="staff-home-hero-visual">
                        <div className="staff-home-hero-circle">
                            <Truck size={48} />
                            <strong>BUILDTRACK</strong>
                        </div>

                        <div className="staff-home-ready-pill">
                            <div className="staff-home-ready-icon">
                                <CheckCircle size={20} />
                            </div>
                            <div>
                                <strong>{stats.available}/{stats.total} thiết bị</strong>
                                <span>{readyPercent}% sẵn sàng cho thuê</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4 KPI CARDS */}
                <div className="staff-home-stats">
                    <div className="staff-home-stat-card">
                        <div>
                            <span>Tổng thiết bị</span>
                            <h3>{loading ? "..." : stats.total}</h3>
                            <p>Toàn bộ mã thiết bị</p>
                        </div>
                        <div className="staff-home-stat-icon blue">
                            <Package size={22} />
                        </div>
                    </div>

                    <div className="staff-home-stat-card">
                        <div>
                            <span>Thiết bị có sẵn</span>
                            <h3>{loading ? "..." : stats.available}</h3>
                            <p>Sẵn sàng bàn giao ngay</p>
                        </div>
                        <div className="staff-home-stat-icon green">
                            <CheckCircle size={22} />
                        </div>
                    </div>

                    <div className="staff-home-stat-card">
                        <div>
                            <span>Đang cho thuê</span>
                            <h3>{loading ? "..." : stats.rented}</h3>
                            <p>Đang hoạt động tại công trình</p>
                        </div>
                        <div className="staff-home-stat-icon orange">
                            <ClipboardList size={22} />
                        </div>
                    </div>

                    <div className="staff-home-stat-card">
                        <div>
                            <span>Đang bảo trì</span>
                            <h3>{loading ? "..." : stats.maintenance}</h3>
                            <p>Đang kiểm tra & bảo dưỡng</p>
                        </div>
                        <div className="staff-home-stat-icon red">
                            <Wrench size={22} />
                        </div>
                    </div>
                </div>

                {error && <div className="staff-home-error">{error}</div>}

                {/* DANH SÁCH THIẾT BỊ */}
                <section className="staff-home-panel">
                    <div className="staff-home-panel-header">
                        <div>
                            <h2>Thiết bị hiện có</h2>
                            <p>Hiển thị {filteredDevices.length} / {devices.length} mã thiết bị</p>
                        </div>

                        <div className="staff-home-filters">
                            <div className="staff-home-search">
                                <Search size={16} />
                                <input
                                    type="text"
                                    placeholder="Tìm tên, mã thiết bị..."
                                    value={keyword}
                                    onChange={(e) => setKeyword(e.target.value)}
                                />
                            </div>

                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">Tất cả trạng thái</option>
                                <option value="Available">Có sẵn</option>
                                <option value="Rented">Đang cho thuê</option>
                                <option value="Maintenance">Đang bảo trì</option>
                                <option value="Inactive">Ngừng hoạt động</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div className="staff-home-empty">Đang tải danh sách thiết bị...</div>
                    ) : filteredDevices.length === 0 ? (
                        <div className="staff-home-empty">Không tìm thấy thiết bị phù hợp.</div>
                    ) : (
                        <div className="staff-home-device-grid">
                            {filteredDevices.map((device) => (
                                <article className="staff-home-device-card" key={device._id}>
                                    <DeviceCardImage device={device} />
                                    <div className="staff-home-device-body">
                                        <span className="staff-home-device-code">
                                            {device.deviceCode} • {device.categoryId?.name || "Thiết bị"}
                                        </span>
                                        <h3>{device.name}</h3>
                                        <p className="staff-home-device-price">
                                            <strong>{Number(device.price || 0).toLocaleString("vi-VN")} VNĐ</strong>
                                            <span> / ngày</span>
                                        </p>
                                        <div className="staff-home-device-footer">
                                            <span>
                                                Khả dụng:{" "}
                                                <strong>
                                                    {device.availableQuantity ?? device.quantity}/{device.quantity}
                                                </strong>
                                                {device.reservedQuantity > 0
                                                    ? ` (giữ: ${device.reservedQuantity})`
                                                    : ""}
                                            </span>
                                            <Link to="/devices">Quản lý →</Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

export default Home;
