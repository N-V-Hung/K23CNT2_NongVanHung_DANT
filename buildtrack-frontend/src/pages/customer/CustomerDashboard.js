import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    Search,
    ArrowRight,
    Truck,
    ShieldCheck,
    Clock,
    Headphones,
    ChevronRight,
    Settings,
    Package,
    ClipboardList,
    UserRound,
    CheckCircle,
    AlertCircle,
    X,
} from "lucide-react";

import api from "../../services/api";
import CustomerSidebar from "../../components/CustomerSidebar";
import "../../styles/customer/CustomerDashboard.css";

const statusText = {
    Available: "Có sẵn",
    Rented: "Đang cho thuê",
    Maintenance: "Đang bảo trì",
    Inactive: "Ngừng hoạt động",
};

const filterTabs = [
    { key: "Available", label: "Có sẵn" },
    { key: "all", label: "Tất cả" },
    { key: "Rented", label: "Đang cho thuê" },
    { key: "Maintenance", label: "Đang bảo trì" },
];

// ==============================
// HIỂN THỊ ẢNH THIẾT BỊ
// ==============================

function DeviceImage({ device }) {
    const [imageError, setImageError] = useState(false);

    const imagePath = device.image;
    const imageUrl = imagePath
        ? imagePath.startsWith("http://") ||
          imagePath.startsWith("https://")
            ? imagePath
            : `http://localhost:5000${
                  imagePath.startsWith("/") ? imagePath : `/\${imagePath}`
              }`
        : "";

    return (
        <div className="bt-dashboard-device-image">
            {imageUrl && !imageError ? (
                <img
                    src={imageUrl}
                    alt={device.name || "Thiết bị"}
                    onError={() => setImageError(true)}
                />
            ) : (
                <div className="bt-dashboard-device-placeholder">
                    <div className="bt-dashboard-placeholder-icon">
                        <Settings size={30} />
                    </div>
                    <strong>{device.name || "Thiết bị"}</strong>
                </div>
            )}

            <span
                className={`bt-dashboard-device-status ${
                    device.status?.toLowerCase() || ""
                }`}
            >
                <span className="bt-status-dot" />
                {statusText[device.status] || "Không xác định"}
            </span>
        </div>
    );
}

// ==============================
// TRANG CHỦ KHÁCH HÀNG
// ==============================

function CustomerDashboard() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("Available");

    const equipmentRef = useRef(null);

    // ==============================
    // LẤY DANH SÁCH THIẾT BỊ
    // ==============================

    const fetchDevices = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/devices/search");

            if (response.data.success) {
                setDevices(response.data.data || []);
            } else {
                setError("Không thể tải dữ liệu thiết bị.");
            }
        } catch (err) {
            console.error("Lỗi tải thiết bị:", err);
            setError(
                err.response?.data?.message ||
                    "Không thể kết nối đến máy chủ."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDevices();
    }, []);

    // ==============================
    // THỐNG KÊ
    // ==============================

    const totalDevices = devices.length;

    const availableDevices = useMemo(
        () => devices.filter((d) => d.status === "Available").length,
        [devices]
    );

    const rentedDevices = useMemo(
        () => devices.filter((d) => d.status === "Rented").length,
        [devices]
    );

    const maintenanceDevices = useMemo(
        () => devices.filter((d) => d.status === "Maintenance").length,
        [devices]
    );

    const readyPercent =
        totalDevices > 0
            ? Math.round((availableDevices / totalDevices) * 100)
            : 0;

    // ==============================
    // LỌC & TÌM KIẾM THIẾT BỊ
    // ==============================

    const filteredDevices = useMemo(() => {
        const value = keyword.trim().toLowerCase();

        const list = devices.filter((device) => {
            const matchStatus =
                statusFilter === "all"
                    ? true
                    : device.status === statusFilter;

            if (!matchStatus) return false;

            if (!value) return true;

            const name = String(device.name || "").toLowerCase();
            const code = String(device.deviceCode || "").toLowerCase();
            const category = String(
                device.categoryId?.name || ""
            ).toLowerCase();

            return (
                name.includes(value) ||
                code.includes(value) ||
                category.includes(value)
            );
        });

        return value ? list.slice(0, 8) : list.slice(0, 4);
    }, [devices, keyword, statusFilter]);

    const handleStatClick = (targetFilter) => {
        setStatusFilter(targetFilter);
        if (equipmentRef.current) {
            equipmentRef.current.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }
    };

    // ==============================
    // ĐỊNH DẠNG GIÁ
    // ==============================

    const formatNumber = (price) => {
        return new Intl.NumberFormat("vi-VN").format(price || 0);
    };

    // ==============================
    // GIAO DIỆN
    // ==============================

    return (
        <div className="bt-dashboard-layout">
            <CustomerSidebar />

            <main className="bt-dashboard-main">
                {/* HEADER */}
                <header className="bt-dashboard-header">
                    <div className="bt-dashboard-header-title">
                        <h1>Trang chủ</h1>
                        <p>Chào mừng bạn đến với hệ thống BuildTrack</p>
                    </div>

                    <Link
                        to="/customer/profile"
                        className="bt-dashboard-user"
                        title="Xem thông tin cá nhân"
                    >
                        <div className="bt-dashboard-avatar">
                            <UserRound size={20} />
                        </div>

                        <div className="bt-dashboard-user-info">
                            <strong>Khách hàng</strong>
                            <span>Customer</span>
                        </div>

                        <ChevronRight
                            size={16}
                            className="bt-dashboard-user-chevron"
                        />
                    </Link>
                </header>

                {/* HERO BANNER */}
                <section className="bt-dashboard-banner">
                    <div className="bt-dashboard-banner-pattern" />

                    <div className="bt-dashboard-banner-content">
                        <span className="bt-dashboard-banner-tag">
                            <span className="bt-tag-pulse" />
                            BUILDTRACK
                        </span>

                        <h2>
                            Giải pháp thuê thiết bị
                            <br />
                            xây dựng hiệu quả
                        </h2>

                        <p>
                            Khám phá và lựa chọn các thiết bị máy xây dựng
                            phù hợp với tiến độ công trình. Đặt thuê và theo
                            dõi đơn hàng trực tuyến nhanh chóng.
                        </p>

                        <div className="bt-dashboard-hero-actions">
                            <Link
                                to="/customer/equipment"
                                className="bt-dashboard-banner-button"
                            >
                                Khám phá thiết bị
                                <ArrowRight size={17} />
                            </Link>

                            <Link
                                to="/customer/orders"
                                className="bt-dashboard-hero-secondary"
                            >
                                Đơn thuê của tôi
                            </Link>
                        </div>
                    </div>

                    <div className="bt-dashboard-banner-visual">
                        <div className="bt-dashboard-banner-circle">
                            <Truck size={74} strokeWidth={1.6} />
                            <span>BUILDTRACK</span>
                        </div>

                        <div className="bt-dashboard-floating-card">
                            <div className="bt-floating-icon">
                                <CheckCircle size={18} />
                            </div>
                            <div>
                                <strong>
                                    {loading
                                        ? "..."
                                        : `${availableDevices}/${totalDevices} thiết bị`}
                                </strong>
                                <span>
                                    {loading
                                        ? "Đang đồng bộ..."
                                        : `${readyPercent}% sẵn sàng cho thuê`}
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* THANH LỢI ÍCH (GỌN, KHÔNG LẶP THẺ NẶNG) */}
                <section className="bt-dashboard-benefits">
                    <div className="bt-dashboard-benefit">
                        <div className="bt-dashboard-benefit-icon blue">
                            <Package size={20} />
                        </div>
                        <div>
                            <strong>Đa dạng thiết bị</strong>
                            <p>Nhiều dòng máy xây dựng</p>
                        </div>
                    </div>

                    <div className="bt-dashboard-benefit">
                        <div className="bt-dashboard-benefit-icon green">
                            <ShieldCheck size={20} />
                        </div>
                        <div>
                            <strong>Thông tin rõ ràng</strong>
                            <p>Giá & tình trạng minh bạch</p>
                        </div>
                    </div>

                    <div className="bt-dashboard-benefit">
                        <div className="bt-dashboard-benefit-icon orange">
                            <Clock size={20} />
                        </div>
                        <div>
                            <strong>Thuê thuận tiện</strong>
                            <p>Quản lý & gia hạn online</p>
                        </div>
                    </div>

                    <div className="bt-dashboard-benefit">
                        <div className="bt-dashboard-benefit-icon purple">
                            <Headphones size={20} />
                        </div>
                        <div>
                            <strong>Hỗ trợ khách hàng</strong>
                            <p>Đồng hành suốt quá trình thuê</p>
                        </div>
                    </div>
                </section>

                {/* THỐNG KÊ KPI (BẤM VÀO ĐỂ LỌC THIẾT BỊ) */}
                <section className="bt-dashboard-statistics">
                    <button
                        type="button"
                        className={`bt-dashboard-stat-card ${
                            statusFilter === "all" ? "active" : ""
                        }`}
                        onClick={() => handleStatClick("all")}
                    >
                        <div className="bt-dashboard-stat-top">
                            <span>Tổng thiết bị</span>
                            <div className="bt-dashboard-stat-icon blue">
                                <Package size={20} />
                            </div>
                        </div>
                        <h3>{loading ? "..." : totalDevices}</h3>
                        <p>Toàn bộ thiết bị trên hệ thống</p>
                    </button>

                    <button
                        type="button"
                        className={`bt-dashboard-stat-card ${
                            statusFilter === "Available" ? "active" : ""
                        }`}
                        onClick={() => handleStatClick("Available")}
                    >
                        <div className="bt-dashboard-stat-top">
                            <span>Thiết bị có sẵn</span>
                            <div className="bt-dashboard-stat-icon green">
                                <ShieldCheck size={20} />
                            </div>
                        </div>
                        <h3>{loading ? "..." : availableDevices}</h3>
                        <p>Sẵn sàng bàn giao ngay</p>
                    </button>

                    <button
                        type="button"
                        className={`bt-dashboard-stat-card ${
                            statusFilter === "Rented" ? "active" : ""
                        }`}
                        onClick={() => handleStatClick("Rented")}
                    >
                        <div className="bt-dashboard-stat-top">
                            <span>Đang cho thuê</span>
                            <div className="bt-dashboard-stat-icon orange">
                                <Truck size={20} />
                            </div>
                        </div>
                        <h3>{loading ? "..." : rentedDevices}</h3>
                        <p>Đang hoạt động tại công trình</p>
                    </button>

                    <button
                        type="button"
                        className={`bt-dashboard-stat-card ${
                            statusFilter === "Maintenance" ? "active" : ""
                        }`}
                        onClick={() => handleStatClick("Maintenance")}
                    >
                        <div className="bt-dashboard-stat-top">
                            <span>Đang bảo trì</span>
                            <div className="bt-dashboard-stat-icon red">
                                <Settings size={20} />
                            </div>
                        </div>
                        <h3>{loading ? "..." : maintenanceDevices}</h3>
                        <p>Đang kiểm tra & bảo dưỡng</p>
                    </button>
                </section>

                {/* THIẾT BỊ NỔI BẬT */}
                <section
                    ref={equipmentRef}
                    className="bt-dashboard-equipment-section"
                >
                    <div className="bt-dashboard-section-heading">
                        <div>
                            <span className="bt-dashboard-section-label">
                                SẢN PHẨM
                            </span>
                            <h2>Thiết bị dành cho bạn</h2>
                            <p>
                                Lọc nhanh theo trạng thái hoặc tìm thiết bị
                                theo tên, mã và danh mục
                            </p>
                        </div>

                        <Link
                            to="/customer/equipment"
                            className="bt-dashboard-view-all"
                        >
                            Xem tất cả
                            <ChevronRight size={17} />
                        </Link>
                    </div>

                    {/* THANH TÌM KIẾM & BỘ LỌC */}
                    <div className="bt-dashboard-toolbar">
                        <div className="bt-dashboard-search">
                            <Search size={18} className="bt-search-icon" />

                            <input
                                type="text"
                                placeholder="Tìm theo tên, mã thiết bị hoặc danh mục..."
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                            />

                            {keyword && (
                                <button
                                    type="button"
                                    className="bt-search-clear"
                                    onClick={() => setKeyword("")}
                                    aria-label="Xóa từ khóa"
                                >
                                    <X size={16} />
                                </button>
                            )}

                            <Link
                                to="/customer/equipment"
                                className="bt-search-cta"
                            >
                                Danh mục
                            </Link>
                        </div>

                        <div className="bt-dashboard-filter-tabs">
                            {filterTabs.map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    className={`bt-filter-tab ${
                                        statusFilter === tab.key
                                            ? "active"
                                            : ""
                                    }`}
                                    onClick={() => setStatusFilter(tab.key)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* LOADING SKELETON */}
                    {loading && (
                        <div className="bt-dashboard-device-grid">
                            {[1, 2, 3, 4].map((n) => (
                                <div
                                    className="bt-dashboard-skeleton-card"
                                    key={n}
                                >
                                    <div className="bt-skeleton bt-skeleton-img" />
                                    <div className="bt-skeleton-body">
                                        <div className="bt-skeleton bt-skeleton-tag" />
                                        <div className="bt-skeleton bt-skeleton-title" />
                                        <div className="bt-skeleton bt-skeleton-sub" />
                                        <div className="bt-skeleton bt-skeleton-price" />
                                        <div className="bt-skeleton bt-skeleton-btn" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* ERROR */}
                    {!loading && error && (
                        <div className="bt-dashboard-message error">
                            <AlertCircle size={22} />
                            <div>
                                <strong>Đã xảy ra lỗi</strong>
                                <p>{error}</p>
                            </div>
                            <button
                                type="button"
                                className="bt-retry-btn"
                                onClick={fetchDevices}
                            >
                                Thử lại
                            </button>
                        </div>
                    )}

                    {/* EMPTY */}
                    {!loading && !error && filteredDevices.length === 0 && (
                        <div className="bt-dashboard-message empty">
                            <Package size={32} />
                            <strong>Không tìm thấy thiết bị phù hợp</strong>
                            <p>
                                {keyword
                                    ? `Không có kết quả nào cho từ khóa "${keyword}".`
                                    : "Hiện chưa có thiết bị nào ở trạng thái này."}
                            </p>
                            {(keyword || statusFilter !== "all") && (
                                <button
                                    type="button"
                                    className="bt-retry-btn"
                                    onClick={() => {
                                        setKeyword("");
                                        setStatusFilter("all");
                                    }}
                                >
                                    Xem tất cả thiết bị
                                </button>
                            )}
                        </div>
                    )}

                    {/* DEVICE LIST */}
                    {!loading && !error && filteredDevices.length > 0 && (
                        <div className="bt-dashboard-device-grid">
                            {filteredDevices.map((device) => (
                                <div
                                    className="bt-dashboard-device-card"
                                    key={device._id}
                                >
                                    <DeviceImage device={device} />

                                    <div className="bt-dashboard-device-body">
                                        <div className="bt-device-meta">
                                            <span className="bt-dashboard-device-code">
                                                {device.deviceCode ||
                                                    "BUILDTRACK"}
                                            </span>

                                            {device.quantity !==
                                                undefined && (
                                                <span className="bt-device-stock">
                                                    Còn {device.quantity} chiếc
                                                </span>
                                            )}
                                        </div>

                                        <h3 title={device.name}>
                                            {device.name}
                                        </h3>

                                        <p className="bt-dashboard-device-category">
                                            {device.categoryId?.name ||
                                                "Chưa phân loại"}
                                        </p>

                                        <div className="bt-dashboard-device-price">
                                            <strong>
                                                {formatNumber(device.price)} đ
                                            </strong>
                                            <span>/ ngày</span>
                                        </div>

                                        <Link
                                            to="/customer/equipment"
                                            className="bt-dashboard-device-button"
                                        >
                                            Xem thiết bị
                                            <ArrowRight size={15} />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* TRUY CẬP NHANH */}
                <section className="bt-dashboard-quick-section">
                    <div className="bt-dashboard-section-heading">
                        <div>
                            <span className="bt-dashboard-section-label">
                                TIỆN ÍCH
                            </span>
                            <h2>Truy cập nhanh</h2>
                            <p>
                                Các chức năng chính hỗ trợ quản lý hoạt động
                                thuê thiết bị
                            </p>
                        </div>
                    </div>

                    <div className="bt-dashboard-quick-grid">
                        <Link
                            to="/customer/equipment"
                            className="bt-dashboard-quick-card"
                        >
                            <div className="bt-dashboard-quick-icon blue">
                                <Package size={22} />
                            </div>
                            <div className="bt-quick-content">
                                <h3>Danh sách thiết bị</h3>
                                <p>Tìm kiếm, lọc và chọn thiết bị thuê</p>
                            </div>
                            <ArrowRight
                                className="bt-dashboard-arrow"
                                size={18}
                            />
                        </Link>

                        <Link
                            to="/customer/orders"
                            className="bt-dashboard-quick-card"
                        >
                            <div className="bt-dashboard-quick-icon orange">
                                <ClipboardList size={22} />
                            </div>
                            <div className="bt-quick-content">
                                <h3>Đơn thuê của tôi</h3>
                                <p>Theo dõi tiến độ & xin gia hạn đơn thuê</p>
                            </div>
                            <ArrowRight
                                className="bt-dashboard-arrow"
                                size={18}
                            />
                        </Link>

                        <Link
                            to="/customer/profile"
                            className="bt-dashboard-quick-card"
                        >
                            <div className="bt-dashboard-quick-icon purple">
                                <UserRound size={22} />
                            </div>
                            <div className="bt-quick-content">
                                <h3>Thông tin cá nhân</h3>
                                <p>Cập nhật hồ sơ & tài khoản của bạn</p>
                            </div>
                            <ArrowRight
                                className="bt-dashboard-arrow"
                                size={18}
                            />
                        </Link>
                    </div>
                </section>

                {/* FOOTER */}
                <footer className="bt-dashboard-footer">
                    <div className="bt-footer-brand">
                        <strong>BUILDTRACK</strong>
                        <span>Hệ thống quản lý & cho thuê thiết bị xây dựng</span>
                    </div>
                    <span className="bt-footer-copy">
                        © BuildTrack. All rights reserved.
                    </span>
                </footer>
            </main>
        </div>
    );
}

export default CustomerDashboard;
