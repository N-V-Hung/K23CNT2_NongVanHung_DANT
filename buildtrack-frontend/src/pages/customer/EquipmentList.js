import React, { useEffect, useState } from "react";
import api from "../../services/api";
import CustomerSidebar from "../../components/CustomerSidebar";
import { addToCart } from "../../utils/cart";
import "../../styles/customer/EquipmentList.css";


const statusText = {
    Available: "Có sẵn",
    Rented: "Đang cho thuê",
    Maintenance: "Đang bảo trì",
    Inactive: "Ngừng hoạt động",
};

// ==============================
// LẤY ĐƯỜNG DẪN ẢNH
// ==============================

const getImageUrl = (imagePath) => {
    if (!imagePath) return "";

    if (
        imagePath.startsWith("http://") ||
        imagePath.startsWith("https://")
    ) {
        return imagePath;
    }

    return `http://localhost:5000${imagePath.startsWith("/")
        ? imagePath
        : `/${imagePath}`
        }`;
};

// ==============================
// COMPONENT ẢNH THIẾT BỊ
// ==============================

const getAvailableQuantity = (item) => {
    if (item?.availableQuantity !== undefined) {
        return Math.max(Number(item.availableQuantity || 0), 0);
    }
    return Math.max(Number(item?.quantity || 0), 0);
};

function EquipmentImage({ item }) {
    const [imageError, setImageError] = useState(false);

    const imageUrl = getImageUrl(item.image);
    const availableQty = getAvailableQuantity(item);
    const isBookedOut = item.status === "Available" && availableQty < 1;

    return (
        <div className="bt-equipment-image">

            {imageUrl && !imageError ? (
                <img
                    src={imageUrl}
                    alt={item.name || "Thiết bị"}
                    onError={() => setImageError(true)}
                />
            ) : (
                <div className="bt-equipment-placeholder">
                    <span>⚙</span>
                    <strong>
                        {item.name || "Thiết bị"}
                    </strong>
                </div>
            )}

            <span
                className={`bt-status ${
                    isBookedOut
                        ? "rented"
                        : item.status?.toLowerCase() || ""
                }`}
            >
                {isBookedOut
                    ? "Đã đặt hết"
                    : statusText[item.status] || "Không xác định"}
            </span>

        </div>
    );
}

// ==============================
// COMPONENT EQUIPMENT LIST
// ==============================

function EquipmentList() {
    const [equipmentData, setEquipmentData] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // THIẾT BỊ ĐANG XEM CHI TIẾT
    const [selectedEquipment, setSelectedEquipment] = useState(null);

    // ==============================
    // LẤY DANH SÁCH THIẾT BỊ
    // ==============================

    useEffect(() => {
        const fetchDevices = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/devices/search");

                if (response.data.success) {
                    setEquipmentData(response.data.data || []);
                } else {
                    setError("Không thể lấy danh sách thiết bị.");
                }
            } catch (err) {
                console.error("Lỗi lấy thiết bị:", err);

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
    // LẤY DANH SÁCH DANH MỤC
    // ==============================

    const categories = [
        ...new Set(
            equipmentData
                .map((item) => item.categoryId?.name)
                .filter(Boolean)
        ),
    ];

    // ==============================
    // TÌM KIẾM VÀ LỌC
    // ==============================

    const filteredEquipment = equipmentData.filter((item) => {
        const keyword = searchTerm.toLowerCase().trim();

        const name = String(item.name || "").toLowerCase();
        const code = String(item.deviceCode || "").toLowerCase();

        const matchesSearch =
            name.includes(keyword) ||
            code.includes(keyword);

        const categoryName = item.categoryId?.name || "";

        const matchesCategory =
            categoryFilter === "all" ||
            categoryName === categoryFilter;

        const matchesStatus =
            statusFilter === "all" ||
            item.status === statusFilter;

        return matchesSearch && matchesCategory && matchesStatus;
    });

    // ==============================
    // THỐNG KÊ
    // ==============================

    const totalEquipment = equipmentData.length;

    const availableEquipment = equipmentData.filter(
        (item) => item.status === "Available"
    ).length;

    const rentedEquipment = equipmentData.filter(
        (item) => item.status === "Rented"
    ).length;

    const maintenanceEquipment = equipmentData.filter(
        (item) => item.status === "Maintenance"
    ).length;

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
    // XEM CHI TIẾT
    // ==============================

    const handleViewDetail = (item) => {
        setSelectedEquipment(item);
    };

    // ==============================
    // THUÊ THIẾT BỊ
    // ==============================

    const handleAddToCart = async (item) => {
        const result = await addToCart(item, 1);

        alert(result.message);
    };

    // ==============================
    // GIAO DIỆN
    // ==============================

    return (
        <div className="bt-customer-layout">

            {/* SIDEBAR */}

            <CustomerSidebar />

            {/* MAIN */}

            <main className="bt-main">

                {/* HEADER */}

                <header className="bt-header">

                    <div className="bt-header-left">

                        <h1>Danh sách thiết bị</h1>

                        <p>
                            Tra cứu và lựa chọn thiết bị
                            phục vụ công trình
                        </p>

                    </div>

                    <div className="bt-header-right">

                        <div className="bt-user">

                            <div className="bt-avatar">
                                KH
                            </div>

                            <div className="bt-user-info">
                                <strong>Khách hàng</strong>
                                <span>Customer</span>
                            </div>

                        </div>

                    </div>

                </header>

                {/* BANNER */}

                <section className="bt-banner">

                    <div className="bt-banner-content">

                        <span className="bt-banner-label">
                            BUILDTRACK
                        </span>

                        <h2>
                            Thiết bị phù hợp cho mọi công trình
                        </h2>

                        <p>
                            Khám phá, tìm kiếm và lựa chọn
                            thiết bị xây dựng phù hợp với
                            nhu cầu của bạn.
                        </p>

                    </div>

                </section>

                {/* THỐNG KÊ */}

                <section className="bt-statistics">

                    <div className="bt-stat-card">

                        <div className="bt-stat-icon blue">
                            ▣
                        </div>

                        <div className="bt-stat-info">

                            <span>Tổng thiết bị</span>

                            <h3>
                                {loading ? "..." : totalEquipment}
                            </h3>

                        </div>

                    </div>

                    <div className="bt-stat-card">

                        <div className="bt-stat-icon green">
                            ✓
                        </div>

                        <div className="bt-stat-info">

                            <span>Thiết bị có sẵn</span>

                            <h3>
                                {loading ? "..." : availableEquipment}
                            </h3>

                        </div>

                    </div>

                    <div className="bt-stat-card">

                        <div className="bt-stat-icon orange">
                            ▤
                        </div>

                        <div className="bt-stat-info">

                            <span>Đang cho thuê</span>

                            <h3>
                                {loading ? "..." : rentedEquipment}
                            </h3>

                        </div>

                    </div>

                    <div className="bt-stat-card">

                        <div className="bt-stat-icon red">
                            ⚙
                        </div>

                        <div className="bt-stat-info">

                            <span>Đang bảo trì</span>

                            <h3>
                                {loading ? "..." : maintenanceEquipment}
                            </h3>

                        </div>

                    </div>

                </section>

                {/* DANH SÁCH THIẾT BỊ */}

                <section className="bt-equipment-section">

                    <div className="bt-section-heading">

                        <div>

                            <h2>Danh sách thiết bị</h2>

                            <p>
                                Tìm kiếm thiết bị theo
                                tên, mã hoặc danh mục
                            </p>

                        </div>

                        <span className="bt-equipment-count">
                            {filteredEquipment.length} thiết bị
                        </span>

                    </div>

                    {/* BỘ LỌC */}

                    <div className="bt-filter-bar">

                        {/* TÌM KIẾM */}

                        <div className="bt-search-box">

                            <span className="bt-search-icon">
                                ⌕
                            </span>

                            <input
                                type="text"
                                placeholder="Tìm theo tên hoặc mã thiết bị..."
                                value={searchTerm}
                                onChange={(e) =>
                                    setSearchTerm(e.target.value)
                                }
                            />

                            {searchTerm && (
                                <button
                                    type="button"
                                    className="bt-clear-search"
                                    onClick={() => setSearchTerm("")}
                                >
                                    ×
                                </button>
                            )}

                        </div>

                        {/* LỌC DANH MỤC */}

                        <select
                            value={categoryFilter}
                            onChange={(e) =>
                                setCategoryFilter(e.target.value)
                            }
                        >

                            <option value="all">
                                Tất cả danh mục
                            </option>

                            {categories.map((category) => (
                                <option
                                    key={category}
                                    value={category}
                                >
                                    {category}
                                </option>
                            ))}

                        </select>

                        {/* LỌC TRẠNG THÁI */}

                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(e.target.value)
                            }
                        >

                            <option value="all">
                                Tất cả trạng thái
                            </option>

                            <option value="Available">
                                Có sẵn
                            </option>

                            <option value="Rented">
                                Đang cho thuê
                            </option>

                            <option value="Maintenance">
                                Đang bảo trì
                            </option>

                            <option value="Inactive">
                                Ngừng hoạt động
                            </option>

                        </select>

                    </div>

                    {/* LOADING */}

                    {loading && (
                        <div className="bt-empty">

                            <div className="bt-empty-icon">
                                ⟳
                            </div>

                            <h3>Đang tải thiết bị...</h3>

                            <p>
                                Vui lòng chờ trong giây lát.
                            </p>

                        </div>
                    )}

                    {/* ERROR */}

                    {!loading && error && (
                        <div className="bt-empty">

                            <div className="bt-empty-icon">
                                !
                            </div>

                            <h3>Không thể tải thiết bị</h3>

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={() =>
                                    window.location.reload()
                                }
                            >
                                Thử lại
                            </button>

                        </div>
                    )}

                    {/* DANH SÁCH CARD */}

                    {!loading &&
                        !error &&
                        filteredEquipment.length > 0 && (

                            <div className="bt-equipment-grid">

                                {filteredEquipment.map((item) => (

                                    <div
                                        className="bt-equipment-card"
                                        key={item._id}
                                    >

                                        {/* ẢNH */}

                                        <EquipmentImage
                                            item={item}
                                        />

                                        {/* THÔNG TIN CARD */}

                                        <div className="bt-equipment-body">

                                            <div className="bt-device-code">
                                                {item.deviceCode}
                                            </div>

                                            <h3>
                                                {item.name}
                                            </h3>

                                            <div className="bt-device-category">

                                                <span>
                                                    Danh mục:
                                                </span>

                                                <strong>
                                                    {item.categoryId?.name ||
                                                        "Chưa phân loại"}
                                                </strong>

                                            </div>

                                            <p className="bt-device-description">
                                                {item.description ||
                                                    "Chưa có mô tả thiết bị."}
                                            </p>

                                            <div className="bt-device-price">

                                                <span>
                                                    Giá thuê
                                                </span>

                                                <strong>
                                                    {formatPrice(item.price)}
                                                </strong>

                                            </div>

                                            <div
                                                style={{
                                                    marginTop: "12px",
                                                    fontSize: "13px",
                                                    color: "#64748b",
                                                }}
                                            >
                                                Khả dụng:{" "}
                                                <strong
                                                    style={{
                                                        color:
                                                            getAvailableQuantity(item) > 0
                                                                ? "#15803d"
                                                                : "#b91c1c",
                                                    }}
                                                >
                                                    {getAvailableQuantity(item)}
                                                </strong>
                                                {item.reservedQuantity > 0 && (
                                                    <span
                                                        style={{
                                                            marginLeft: "6px",
                                                            color: "#b45309",
                                                            fontSize: "12px",
                                                        }}
                                                    >
                                                        (kho: {item.quantity}, đã duyệt giữ: {item.reservedQuantity})
                                                    </span>
                                                )}
                                            </div>

                                            {/* NÚT */}

                                            <div className="bt-card-actions">

                                                <button
                                                    type="button"
                                                    className="bt-detail-button"
                                                    onClick={() =>
                                                        handleViewDetail(item)
                                                    }
                                                >
                                                    Xem chi tiết
                                                </button>

                                                {item.status === "Available" &&
                                                    getAvailableQuantity(item) > 0 ? (

                                                    <button
                                                        className="bt-btn-rent"
                                                        onClick={() => handleAddToCart(item)}
                                                        disabled={
                                                            item.status !== "Available" ||
                                                            getAvailableQuantity(item) < 1
                                                        }
                                                    >
                                                        Thêm vào giỏ hàng
                                                    </button>
                                                ) : (

                                                    <button
                                                        type="button"
                                                        className="bt-disabled-button"
                                                        disabled
                                                    >
                                                        {item.status === "Available" && getAvailableQuantity(item) < 1
                                                            ? "Đã đặt hết"
                                                            : "Không khả dụng"}
                                                    </button>

                                                )}

                                            </div>

                                        </div>

                                    </div>

                                ))}

                            </div>

                        )}

                    {/* KHÔNG CÓ KẾT QUẢ */}

                    {!loading &&
                        !error &&
                        filteredEquipment.length === 0 && (

                            <div className="bt-empty">

                                <div className="bt-empty-icon">
                                    ⌕
                                </div>

                                <h3>
                                    Không tìm thấy thiết bị
                                </h3>

                                <p>
                                    Vui lòng thử lại với từ khóa
                                    hoặc bộ lọc khác.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchTerm("");
                                        setCategoryFilter("all");
                                        setStatusFilter("all");
                                    }}
                                >
                                    Xóa bộ lọc
                                </button>

                            </div>

                        )}

                </section>

                {/* FOOTER */}

                <footer className="bt-footer">
                    BuildTrack - Hệ thống quản lý thiết bị máy xây dựng
                </footer>

            </main>

            {/* ==============================
                MODAL CHI TIẾT THIẾT BỊ
            ============================== */}

            {selectedEquipment && (

                <div
                    className="bt-detail-modal-overlay"
                    onClick={() => setSelectedEquipment(null)}
                >

                    <div
                        className="bt-detail-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* HEADER MODAL */}

                        <div className="bt-detail-modal-header">

                            <div>

                                <h2>Chi tiết thiết bị</h2>

                                <p>
                                    Thông tin chi tiết về thiết bị
                                </p>

                            </div>

                            <button
                                type="button"
                                className="bt-detail-close"
                                onClick={() =>
                                    setSelectedEquipment(null)
                                }
                            >
                                ×
                            </button>

                        </div>

                        {/* NỘI DUNG MODAL */}

                        <div className="bt-detail-modal-content">

                            {/* ẢNH CHI TIẾT */}

                            <div className="bt-detail-image">

                                {selectedEquipment.image ? (

                                    <img
                                        src={getImageUrl(
                                            selectedEquipment.image
                                        )}
                                        alt={selectedEquipment.name}
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                        }}
                                    />

                                ) : (

                                    <div className="bt-detail-image-placeholder">

                                        <span>⚙</span>

                                        <p>
                                            Chưa có ảnh thiết bị
                                        </p>

                                    </div>

                                )}

                            </div>

                            {/* THÔNG TIN */}

                            <div className="bt-detail-information">

                                <div className="bt-detail-title">

                                    <div>

                                        <span className="bt-detail-code">
                                            {selectedEquipment.deviceCode ||
                                                "Chưa có mã"}
                                        </span>

                                        <h3>
                                            {selectedEquipment.name ||
                                                "Chưa có tên"}
                                        </h3>

                                    </div>

                                    <span
                                        className={`bt-status ${selectedEquipment.status?.toLowerCase() ||
                                            ""
                                            }`}
                                    >
                                        {statusText[
                                            selectedEquipment.status
                                        ] || "Không xác định"}
                                    </span>

                                </div>

                                {/* THÔNG TIN CƠ BẢN */}

                                <div className="bt-detail-info-grid">

                                    <div className="bt-detail-info-item">

                                        <span>
                                            Danh mục
                                        </span>

                                        <strong>
                                            {selectedEquipment.categoryId?.name ||
                                                "Chưa phân loại"}
                                        </strong>

                                    </div>

                                    <div className="bt-detail-info-item">

                                        <span>
                                            Mã thiết bị
                                        </span>

                                        <strong>
                                            {selectedEquipment.deviceCode ||
                                                "—"}
                                        </strong>

                                    </div>

                                    <div className="bt-detail-info-item">

                                        <span>
                                            Khả dụng / Tồn kho
                                        </span>

                                        <strong>
                                            {getAvailableQuantity(selectedEquipment)} / {selectedEquipment.quantity ?? 0}
                                            {selectedEquipment.reservedQuantity > 0
                                                ? ` (giữ chỗ: ${selectedEquipment.reservedQuantity})`
                                                : ""}
                                        </strong>

                                    </div>

                                    <div className="bt-detail-info-item">

                                        <span>
                                            Trạng thái
                                        </span>

                                        <strong>
                                            {statusText[
                                                selectedEquipment.status
                                            ] || "Không xác định"}
                                        </strong>

                                    </div>

                                </div>

                                {/* GIÁ THUÊ */}

                                <div className="bt-detail-price-box">

                                    <span>
                                        Giá thuê
                                    </span>

                                    <strong>
                                        {formatPrice(
                                            selectedEquipment.price
                                        )}
                                    </strong>

                                    <small>
                                        / ngày
                                    </small>

                                </div>

                                {/* MÔ TẢ */}

                                <div className="bt-detail-description">

                                    <h4>
                                        Mô tả thiết bị
                                    </h4>

                                    <p>
                                        {selectedEquipment.description ||
                                            "Thiết bị chưa có mô tả."}
                                    </p>

                                </div>

                            </div>

                        </div>

                        {/* FOOTER MODAL */}

                        <div className="bt-detail-modal-footer">

                            <button
                                type="button"
                                className="bt-detail-modal-cancel"
                                onClick={() =>
                                    setSelectedEquipment(null)
                                }
                            >
                                Đóng
                            </button>

                            {selectedEquipment.status === "Available" &&
                                getAvailableQuantity(selectedEquipment) > 0 && (

                                    <button
                                        type="button"
                                        className="bt-detail-modal-rent"
                                        onClick={() => {
                                            const item =
                                                selectedEquipment;

                                            setSelectedEquipment(null);

                                            handleAddToCart(item);
                                        }}
                                    >
                                        Thuê thiết bị
                                    </button>

                                )}

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default EquipmentList;