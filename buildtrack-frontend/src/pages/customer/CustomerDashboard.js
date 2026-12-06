import React, { useEffect, useState } from "react";
import api from "../../services/api";
import CustomerSidebar from "../../components/CustomerSidebar";
import "../../styles/customer/CustomerDashboard.css";

const statusText = {
    Available: "Có sẵn",
    Rented: "Đang cho thuê",
    Maintenance: "Đang bảo trì",
    Inactive: "Ngừng hoạt động",
};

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
            : `http://localhost:5000${imagePath.startsWith("/")
                ? imagePath
                : `/${imagePath}`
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
                    <span>⚙</span>
                    <strong>
                        {device.name || "Thiết bị"}
                    </strong>
                </div>
            )}

            <span
                className={`bt-dashboard-device-status ${device.status?.toLowerCase() || ""
                    }`}
            >
                {statusText[device.status] || "Không xác định"}
            </span>

        </div>
    );
}

function CustomerDashboard() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // ==============================
    // LẤY DANH SÁCH THIẾT BỊ
    // ==============================

    useEffect(() => {
        const fetchDevices = async () => {
            try {
                const response = await api.get("/devices/search");

                if (response.data.success) {
                    setDevices(response.data.data || []);
                } else {
                    setError("Không thể tải dữ liệu thiết bị.");
                }
            } catch (err) {
                console.error(err);

                setError(
                    err.response?.data?.message ||
                    "Không thể kết nối đến máy chủ."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchDevices();
    }, []);

    // ==============================
    // THỐNG KÊ THIẾT BỊ
    // ==============================

    const totalDevices = devices.length;

    const availableDevices = devices.filter(
        (device) => device.status === "Available"
    ).length;

    const rentedDevices = devices.filter(
        (device) => device.status === "Rented"
    ).length;

    const maintenanceDevices = devices.filter(
        (device) => device.status === "Maintenance"
    ).length;

    // ==============================
    // THIẾT BỊ NỔI BẬT
    // ==============================

    const recentDevices = [...devices].slice(0, 4);

    // ==============================
    // ĐỊNH DẠNG GIÁ
    // ==============================

    const formatPrice = (price) => {
        return (
            new Intl.NumberFormat("vi-VN").format(price || 0) +
            " VNĐ"
        );
    };

    // ==============================
    // GIAO DIỆN
    // ==============================

    return (
        <div className="bt-dashboard-layout">

            {/* SIDEBAR */}

            <CustomerSidebar />

            {/* MAIN CONTENT */}

            <main className="bt-dashboard-main">

                {/* HEADER */}

                <header className="bt-dashboard-header">

                    <div>
                        <h1>Tổng quan</h1>

                        <p>
                            Tổng quan hoạt động và thiết bị tại BuildTrack
                        </p>
                    </div>

                    <div className="bt-dashboard-user">

                        <div className="bt-dashboard-avatar">
                            KH
                        </div>

                        <div>
                            <strong>Khách hàng</strong>
                            <span>Customer</span>
                        </div>

                    </div>

                </header>

                {/* WELCOME BANNER */}

                <section className="bt-dashboard-banner">

                    <div className="bt-dashboard-banner-content">

                        <span className="bt-dashboard-banner-tag">
                            BUILDTRACK
                        </span>

                        <h2>
                            Chào mừng bạn đến với BuildTrack!
                        </h2>

                        <p>
                            Quản lý nhu cầu thuê thiết bị xây dựng
                            một cách nhanh chóng, thuận tiện và hiệu quả.
                        </p>

                        <a
                            href="/customer/equipment"
                            className="bt-dashboard-banner-button"
                        >
                            Khám phá thiết bị
                            <span>→</span>
                        </a>

                    </div>

                    <div className="bt-dashboard-banner-decoration">

                        <div className="bt-dashboard-banner-circle">
                            <span>BT</span>
                        </div>

                    </div>

                </section>

                {/* STATISTICS */}

                <section className="bt-dashboard-statistics">

                    {/* TỔNG THIẾT BỊ */}

                    <div className="bt-dashboard-stat-card">

                        <div className="bt-dashboard-stat-icon blue">
                            ▣
                        </div>

                        <div className="bt-dashboard-stat-content">

                            <span>Tổng thiết bị</span>

                            <h3>
                                {loading ? "..." : totalDevices}
                            </h3>

                            <p>Thiết bị trong hệ thống</p>

                        </div>

                    </div>

                    {/* CÓ SẴN */}

                    <div className="bt-dashboard-stat-card">

                        <div className="bt-dashboard-stat-icon green">
                            ✓
                        </div>

                        <div className="bt-dashboard-stat-content">

                            <span>Thiết bị có sẵn</span>

                            <h3>
                                {loading ? "..." : availableDevices}
                            </h3>

                            <p>Sẵn sàng cho thuê</p>

                        </div>

                    </div>

                    {/* ĐANG CHO THUÊ */}

                    <div className="bt-dashboard-stat-card">

                        <div className="bt-dashboard-stat-icon orange">
                            ▤
                        </div>

                        <div className="bt-dashboard-stat-content">

                            <span>Đang cho thuê</span>

                            <h3>
                                {loading ? "..." : rentedDevices}
                            </h3>

                            <p>Thiết bị đang được thuê</p>

                        </div>

                    </div>

                    {/* ĐANG BẢO TRÌ */}

                    <div className="bt-dashboard-stat-card">

                        <div className="bt-dashboard-stat-icon red">
                            ⚙
                        </div>

                        <div className="bt-dashboard-stat-content">

                            <span>Đang bảo trì</span>

                            <h3>
                                {loading ? "..." : maintenanceDevices}
                            </h3>

                            <p>Thiết bị đang bảo dưỡng</p>

                        </div>

                    </div>

                </section>

                {/* QUICK ACTIONS */}

                <section className="bt-dashboard-quick-section">

                    <div className="bt-dashboard-section-heading">

                        <div>
                            <h2>Truy cập nhanh</h2>
                            <p>Các chức năng thường dùng</p>
                        </div>

                    </div>

                    <div className="bt-dashboard-quick-grid">

                        {/* DANH SÁCH THIẾT BỊ */}

                        <a
                            href="/customer/equipment"
                            className="bt-dashboard-quick-card"
                        >

                            <div className="bt-dashboard-quick-icon blue">
                                ▣
                            </div>

                            <div>
                                <h3>Danh sách thiết bị</h3>
                                <p>Tìm kiếm và xem thiết bị</p>
                            </div>

                            <span className="bt-dashboard-arrow">
                                →
                            </span>

                        </a>

                        {/* ĐƠN THUÊ */}

                        <a
                            href="/customer/rentals"
                            className="bt-dashboard-quick-card"
                        >

                            <div className="bt-dashboard-quick-icon orange">
                                ▤
                            </div>

                            <div>
                                <h3>Đơn thuê của tôi</h3>
                                <p>Theo dõi đơn thuê</p>
                            </div>

                            <span className="bt-dashboard-arrow">
                                →
                            </span>

                        </a>

                        {/* THÔNG TIN CÁ NHÂN */}

                        <a
                            href="/customer/profile"
                            className="bt-dashboard-quick-card"
                        >

                            <div className="bt-dashboard-quick-icon purple">
                                ◉
                            </div>

                            <div>
                                <h3>Thông tin cá nhân</h3>
                                <p>Quản lý tài khoản</p>
                            </div>

                            <span className="bt-dashboard-arrow">
                                →
                            </span>

                        </a>

                    </div>

                </section>

                {/* FEATURED EQUIPMENT */}

                <section className="bt-dashboard-equipment-section">

                    <div className="bt-dashboard-section-heading">

                        <div>
                            <h2>Thiết bị nổi bật</h2>

                            <p>
                                Một số thiết bị hiện có trong hệ thống
                            </p>
                        </div>

                        <a
                            href="/customer/equipment"
                            className="bt-dashboard-view-all"
                        >
                            Xem tất cả →
                        </a>

                    </div>

                    {/* LOADING */}

                    {loading && (
                        <div className="bt-dashboard-message">
                            Đang tải thiết bị...
                        </div>
                    )}

                    {/* ERROR */}

                    {!loading && error && (
                        <div className="bt-dashboard-message error">
                            {error}
                        </div>
                    )}

                    {/* EMPTY */}

                    {!loading &&
                        !error &&
                        recentDevices.length === 0 && (
                            <div className="bt-dashboard-message">
                                Chưa có thiết bị trong hệ thống.
                            </div>
                        )}

                    {/* EQUIPMENT LIST */}

                    {!loading &&
                        !error &&
                        recentDevices.length > 0 && (

                            <div className="bt-dashboard-device-grid">

                                {recentDevices.map((device) => (

                                    <div
                                        className="bt-dashboard-device-card"
                                        key={device._id}
                                    >

                                        {/* ẢNH THIẾT BỊ */}

                                        <DeviceImage
                                            device={device}
                                        />

                                        {/* THÔNG TIN */}

                                        <div className="bt-dashboard-device-body">

                                            <span className="bt-dashboard-device-code">
                                                {device.deviceCode}
                                            </span>

                                            <h3>
                                                {device.name}
                                            </h3>

                                            <p className="bt-dashboard-device-category">
                                                {device.categoryId?.name ||
                                                    "Chưa phân loại"}
                                            </p>

                                            <div className="bt-dashboard-device-price">
                                                {formatPrice(device.price)}
                                            </div>

                                            <a
                                                href="/customer/equipment"
                                                className="bt-dashboard-device-button"
                                            >
                                                Xem thiết bị
                                            </a>

                                        </div>

                                    </div>

                                ))}

                            </div>

                        )}

                </section>

                {/* FOOTER */}

                <footer className="bt-dashboard-footer">
                    BuildTrack - Hệ thống quản lý thiết bị máy xây dựng
                </footer>

            </main>

        </div>
    );
}

export default CustomerDashboard;