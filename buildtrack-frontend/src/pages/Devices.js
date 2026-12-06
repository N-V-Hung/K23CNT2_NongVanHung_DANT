import React, { useEffect, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    Edit,
    Trash2,
    X,
    Save,
    Package,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Dashboard.css";
import "../styles/Devices.css";

const initialForm = {
    name: "",
    code: "",
    category: "",
    quantity: 1,
    pricePerDay: "",
    status: "Available",
    description: "",
    image: null,
    imagePreview: "",
};

const statusLabels = {
    Available: "Có sẵn",
    Rented: "Đang cho thuê",
    Maintenance: "Đang bảo trì",
    Unavailable: "Không khả dụng",
};

const statusClass = {
    Available: "available",
    Rented: "rented",
    Maintenance: "maintenance",
    Unavailable: "unavailable",
};

function Devices() {
    const [devices, setDevices] = useState([]);
    const [categories, setCategories] = useState([]);

    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState(initialForm);

    const token = sessionStorage.getItem("token");

    const config = {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };

    // ==============================
    // LẤY DANH SÁCH THIẾT BỊ
    // ==============================

    const fetchDevices = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/devices", config);

            const result =
                response.data?.data ??
                response.data?.devices ??
                response.data;

            let list = [];

            if (Array.isArray(result)) {
                list = result;
            } else if (Array.isArray(result?.devices)) {
                list = result.devices;
            }

            setDevices(list);
        } catch (err) {
            console.error("Lỗi tải thiết bị:", err);

            setError(
                err.response?.data?.message ||
                "Không tải được danh sách thiết bị."
            );
        } finally {
            setLoading(false);
        }
    };

    // ==============================
    // LẤY DANH MỤC
    // ==============================

    const fetchCategories = async () => {
        try {
            const response = await api.get("/categories", config);

            const result =
                response.data?.data ??
                response.data?.categories ??
                response.data;

            let list = [];

            if (Array.isArray(result)) {
                list = result;
            } else if (Array.isArray(result?.categories)) {
                list = result.categories;
            }

            setCategories(list);
        } catch (err) {
            console.error("Lỗi tải danh mục:", err);
            setCategories([]);
        }
    };

    // ==============================
    // TẢI DỮ LIỆU
    // ==============================

    useEffect(() => {
        fetchDevices();
        fetchCategories();
    }, []);

    // ==============================
    // LẤY ID DANH MỤC
    // ==============================

    const getCategoryId = (device) => {
        const category =
            device.category ??
            device.categoryId ??
            device.category_id;

        if (typeof category === "object" && category !== null) {
            return category._id || category.id || "";
        }

        return category || "";
    };

    // ==============================
    // LẤY TÊN DANH MỤC
    // ==============================

    const getCategoryName = (device) => {
        const category = device.category;

        if (typeof category === "object" && category !== null) {
            return (
                category.name ||
                category.categoryName ||
                "Chưa phân loại"
            );
        }

        const categoryId = getCategoryId(device);

        const foundCategory = categories.find(
            (item) =>
                String(item._id || item.id) === String(categoryId)
        );

        return (
            foundCategory?.name ||
            foundCategory?.categoryName ||
            device.categoryName ||
            "Chưa phân loại"
        );
    };

    // ==============================
    // MỞ FORM THÊM
    // ==============================

    const openAddForm = () => {
        setEditingId(null);
        setFormData({ ...initialForm });
        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // ==============================
    // MỞ FORM SỬA
    // ==============================

    const openEditForm = (device) => {
        setEditingId(device._id);

        setFormData({
            name: device.name || device.deviceName || "",
            code: device.code || device.deviceCode || "",
            category: getCategoryId(device),
            quantity: device.quantity ?? 1,
            pricePerDay:
                device.pricePerDay ??
                device.rentalPrice ??
                device.price ??
                "",
            status: device.status || "Available",
            description: device.description || "",
            image: null,
            imagePreview: device.image || "",
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // ==============================
    // XỬ LÝ THAY ĐỔI FORM
    // ==============================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // ==============================
    // XỬ LÝ ẢNH THIẾT BỊ
    // ==============================

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Ảnh phải có định dạng JPG, PNG, WEBP hoặc GIF.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Ảnh không được vượt quá 5 MB.");
            e.target.value = "";
            return;
        }

        setError("");

        setFormData((prev) => ({
            ...prev,
            image: file,
            imagePreview: URL.createObjectURL(file),
        }));
    };

    // ==============================
    // ĐƯỜNG DẪN ẢNH
    // ==============================

    const getImageUrl = (imagePath) => {
        if (!imagePath) return "";

        if (
            imagePath.startsWith("http://") ||
            imagePath.startsWith("https://") ||
            imagePath.startsWith("blob:")
        ) {
            return imagePath;
        }

        return `http://localhost:5000${imagePath.startsWith("/") ? imagePath : `/${imagePath}`
            }`;
    };

    // ==============================
    // THÊM / SỬA THIẾT BỊ
    // ==============================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.code.trim()) {
            setError("Vui lòng nhập mã thiết bị.");
            return;
        }

        if (!formData.name.trim()) {
            setError("Vui lòng nhập tên thiết bị.");
            return;
        }

        if (!formData.category) {
            setError("Vui lòng chọn danh mục thiết bị.");
            return;
        }

        if (
            formData.pricePerDay === "" ||
            Number(formData.pricePerDay) < 0 ||
            isNaN(Number(formData.pricePerDay))
        ) {
            setError("Vui lòng nhập giá thuê hợp lệ.");
            return;
        }

        if (
            formData.quantity === "" ||
            Number(formData.quantity) <= 0 ||
            isNaN(Number(formData.quantity))
        ) {
            setError("Số lượng phải lớn hơn 0.");
            return;
        }

        // Gửi dữ liệu dạng multipart/form-data
        const payload = new FormData();

        payload.append("deviceCode", formData.code.trim());
        payload.append("name", formData.name.trim());
        payload.append("categoryId", formData.category);
        payload.append("quantity", String(Number(formData.quantity)));
        payload.append("price", String(Number(formData.pricePerDay)));
        payload.append("status", formData.status);
        payload.append("description", formData.description.trim());

        if (formData.image) {
            payload.append("image", formData.image);
        }

        try {
            setSaving(true);

            console.log(
                "DỮ LIỆU GỬI THIẾT BỊ:",
                Object.fromEntries(payload.entries())
            );

            if (editingId) {
                await api.put(
                    `/devices/${editingId}`,
                    payload,
                    config
                );

                setSuccess("Cập nhật thiết bị thành công.");
            } else {
                await api.post(
                    "/devices",
                    payload,
                    config
                );

                setSuccess("Thêm thiết bị thành công.");
            }

            setShowForm(false);
            setFormData({ ...initialForm });
            setEditingId(null);

            await fetchDevices();
            await fetchCategories();
        } catch (err) {
            console.error("Lỗi lưu thiết bị:", err);
            console.error("Phản hồi Backend:", err.response?.data);

            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Không thể lưu thiết bị. Vui lòng kiểm tra dữ liệu."
            );
        } finally {
            setSaving(false);
        }
    };

    // ==============================
    // XÓA THIẾT BỊ
    // ==============================

    const handleDelete = async (device) => {
        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa thiết bị "${device.name || device.deviceName}" không?`
        );

        if (!confirmed) return;

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await api.delete(
                `/devices/${device._id}`,
                config
            );

            setSuccess("Xóa thiết bị thành công.");

            await fetchDevices();
        } catch (err) {
            console.error("Lỗi xóa thiết bị:", err);

            setError(
                err.response?.data?.message ||
                "Không thể xóa thiết bị."
            );
        }
    };

    // ==============================
    // TÌM KIẾM + LỌC
    // ==============================

    const filteredDevices = devices.filter((device) => {
        const searchValue = keyword.toLowerCase().trim();

        const name = String(
            device.name || device.deviceName || ""
        ).toLowerCase();

        const code = String(
            device.code || device.deviceCode || ""
        ).toLowerCase();

        const categoryName = getCategoryName(device).toLowerCase();

        const matchesKeyword =
            name.includes(searchValue) ||
            code.includes(searchValue) ||
            categoryName.includes(searchValue);

        const matchesStatus =
            statusFilter === "all" ||
            device.status === statusFilter;

        return matchesKeyword && matchesStatus;
    });

    // ==============================
    // ĐỊNH DẠNG TIỀN
    // ==============================

    const formatCurrency = (value) =>
        Number(value || 0).toLocaleString("vi-VN") + " VNĐ";

    // ==============================
    // THỐNG KÊ
    // ==============================

    const totalDevices = devices.length;

    const availableDevices = devices.filter(
        (item) => item.status === "Available"
    ).length;

    const rentedDevices = devices.filter(
        (item) => item.status === "Rented"
    ).length;

    const maintenanceDevices = devices.filter(
        (item) => item.status === "Maintenance"
    ).length;

    // ==============================
    // GIAO DIỆN
    // ==============================

    return (
        <div className="dashboard-container">

            <Sidebar />

            <main className="dashboard-main">

                <div className="devices-page">

                    {/* TIÊU ĐỀ */}

                    <div className="devices-heading">

                        <div>
                            <h1>Quản lý thiết bị</h1>

                            <p>
                                Quản lý thông tin, số lượng và
                                tình trạng thiết bị BuildTrack.
                            </p>
                        </div>

                        <button
                            className="device-add-button"
                            onClick={openAddForm}
                        >
                            <Plus size={18} />
                            Thêm thiết bị
                        </button>

                    </div>

                    {/* THÔNG BÁO */}

                    {error && (
                        <div className="device-alert error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="device-alert success">
                            {success}
                        </div>
                    )}

                    {/* THỐNG KÊ */}

                    <div className="devices-summary">

                        <div className="device-summary-card">
                            <div className="device-summary-icon blue">
                                <Package size={22} />
                            </div>

                            <div>
                                <span>Tổng thiết bị</span>
                                <strong>{totalDevices}</strong>
                            </div>
                        </div>

                        <div className="device-summary-card">
                            <div className="device-summary-icon green">
                                <Package size={22} />
                            </div>

                            <div>
                                <span>Có sẵn</span>
                                <strong>{availableDevices}</strong>
                            </div>
                        </div>

                        <div className="device-summary-card">
                            <div className="device-summary-icon orange">
                                <Package size={22} />
                            </div>

                            <div>
                                <span>Đang cho thuê</span>
                                <strong>{rentedDevices}</strong>
                            </div>
                        </div>

                        <div className="device-summary-card">
                            <div className="device-summary-icon red">
                                <Package size={22} />
                            </div>

                            <div>
                                <span>Đang bảo trì</span>
                                <strong>{maintenanceDevices}</strong>
                            </div>
                        </div>

                    </div>

                    {/* BỘ LỌC */}

                    <section className="devices-toolbar">

                        <div className="devices-search">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Tìm tên, mã hoặc danh mục thiết bị..."
                                value={keyword}
                                onChange={(e) =>
                                    setKeyword(e.target.value)
                                }
                            />
                        </div>

                        <select
                            className="devices-status-filter"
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

                            <option value="Unavailable">
                                Không khả dụng
                            </option>
                        </select>

                        <button
                            className="devices-refresh"
                            onClick={() => {
                                fetchDevices();
                                fetchCategories();
                            }}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            Làm mới
                        </button>

                    </section>

                    {/* DANH SÁCH */}

                    <section className="devices-table-panel">

                        <div className="devices-table-heading">

                            <div>
                                <h3>Danh sách thiết bị</h3>

                                <p>
                                    Hiển thị {filteredDevices.length} thiết bị
                                    {keyword && " phù hợp"}
                                </p>
                            </div>

                        </div>

                        {loading ? (

                            <div className="devices-empty">
                                Đang tải danh sách thiết bị...
                            </div>

                        ) : filteredDevices.length === 0 ? (

                            <div className="devices-empty">
                                <Package size={40} />

                                <p>
                                    Không tìm thấy thiết bị.
                                </p>
                            </div>

                        ) : (

                            <div className="devices-table-wrapper">

                                <table className="devices-table">

                                    <thead>
                                        <tr>
                                            <th>STT</th>
                                            <th>Mã thiết bị</th>
                                            <th>Tên thiết bị</th>
                                            <th>Danh mục</th>
                                            <th>Số lượng</th>
                                            <th>Giá thuê/ngày</th>
                                            <th>Trạng thái</th>
                                            <th>Thao tác</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredDevices.map(
                                            (device, index) => (

                                                <tr key={device._id}>

                                                    <td>
                                                        {index + 1}
                                                    </td>

                                                    <td>
                                                        <span className="device-code">
                                                            {device.code ||
                                                                device.deviceCode ||
                                                                "—"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {device.name ||
                                                                device.deviceName}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {getCategoryName(device)}
                                                    </td>

                                                    <td>
                                                        {device.quantity ?? 0}
                                                    </td>

                                                    <td>
                                                        {formatCurrency(
                                                            device.pricePerDay ??
                                                            device.rentalPrice ??
                                                            device.price ??
                                                            0
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`device-status-badge ${statusClass[device.status] ||
                                                                "unavailable"
                                                                }`}
                                                        >
                                                            {
                                                                statusLabels[
                                                                device.status
                                                                ] ||
                                                                device.status ||
                                                                "Không xác định"
                                                            }
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <div className="device-actions">

                                                            <button
                                                                title="Sửa thiết bị"
                                                                onClick={() =>
                                                                    openEditForm(device)
                                                                }
                                                            >
                                                                <Edit size={17} />
                                                            </button>

                                                            <button
                                                                className="delete"
                                                                title="Xóa thiết bị"
                                                                onClick={() =>
                                                                    handleDelete(device)
                                                                }
                                                            >
                                                                <Trash2 size={17} />
                                                            </button>

                                                        </div>
                                                    </td>

                                                </tr>
                                            )
                                        )}

                                    </tbody>

                                </table>

                            </div>

                        )}

                    </section>

                </div>

            </main>

            {/* FORM THÊM / SỬA */}

            {showForm && (

                <div className="device-modal-overlay">

                    <div className="device-modal">

                        <div className="device-modal-heading">

                            <div>
                                <h2>
                                    {editingId
                                        ? "Cập nhật thiết bị"
                                        : "Thêm thiết bị"}
                                </h2>

                                <p>
                                    Nhập đầy đủ thông tin thiết bị.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="device-close"
                                onClick={() => {
                                    setShowForm(false);
                                    setError("");
                                }}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <form onSubmit={handleSubmit}>

                            <div className="device-form-grid">

                                {/* TÊN */}

                                <div className="device-form-group full">

                                    <label>
                                        Tên thiết bị *
                                    </label>

                                    <input
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Nhập tên thiết bị"
                                        required
                                    />

                                </div>

                                {/* MÃ */}

                                <div className="device-form-group">

                                    <label>
                                        Mã thiết bị *
                                    </label>

                                    <input
                                        name="code"
                                        value={formData.code}
                                        onChange={handleChange}
                                        placeholder="Ví dụ: BT011"
                                        required
                                    />

                                </div>

                                {/* DANH MỤC */}

                                <div className="device-form-group">

                                    <label>
                                        Danh mục *
                                    </label>

                                    <select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                        required
                                    >

                                        <option value="">
                                            Chọn danh mục
                                        </option>

                                        {categories.map((category) => (
                                            <option
                                                key={category._id || category.id}
                                                value={category._id || category.id}
                                            >
                                                {category.name ||
                                                    category.categoryName}
                                            </option>
                                        ))}

                                    </select>

                                </div>

                                {/* SỐ LƯỢNG */}

                                <div className="device-form-group">

                                    <label>
                                        Số lượng *
                                    </label>

                                    <input
                                        type="number"
                                        name="quantity"
                                        min="1"
                                        value={formData.quantity}
                                        onChange={handleChange}
                                        required
                                    />

                                </div>

                                {/* GIÁ */}

                                <div className="device-form-group">

                                    <label>
                                        Giá thuê/ngày (VNĐ) *
                                    </label>

                                    <input
                                        type="number"
                                        name="pricePerDay"
                                        min="0"
                                        value={formData.pricePerDay}
                                        onChange={handleChange}
                                        placeholder="Nhập giá thuê/ngày"
                                        required
                                    />

                                </div>

                                {/* TRẠNG THÁI */}

                                <div className="device-form-group full">

                                    <label>
                                        Trạng thái
                                    </label>

                                    <select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleChange}
                                    >
                                        <option value="Available">
                                            Có sẵn
                                        </option>

                                        <option value="Rented">
                                            Đang cho thuê
                                        </option>

                                        <option value="Maintenance">
                                            Đang bảo trì
                                        </option>

                                        <option value="Unavailable">
                                            Không khả dụng
                                        </option>
                                    </select>

                                </div>

                                {/* ẢNH THIẾT BỊ */}

                                <div className="device-form-group full">

                                    <label>
                                        Ảnh thiết bị (tối đa 5 MB)
                                    </label>

                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp,image/gif"
                                        onChange={handleImageChange}
                                    />

                                    {formData.imagePreview && (
                                        <div className="device-image-preview-wrap">

                                            <img
                                                className="device-image-preview"
                                                src={getImageUrl(
                                                    formData.imagePreview
                                                )}
                                                alt="Ảnh xem trước thiết bị"
                                            />

                                        </div>
                                    )}

                                </div>

                                {/* MÔ TẢ */}

                                <div className="device-form-group full">

                                    <label>
                                        Mô tả
                                    </label>

                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="Mô tả thiết bị"
                                    />

                                </div>

                            </div>

                            {/* NÚT */}

                            <div className="device-modal-actions">

                                <button
                                    type="button"
                                    className="device-cancel"
                                    onClick={() => {
                                        setShowForm(false);
                                        setError("");
                                    }}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="device-save"
                                    disabled={saving}
                                >
                                    <Save size={17} />

                                    {saving
                                        ? "Đang lưu..."
                                        : editingId
                                            ? "Cập nhật thiết bị"
                                            : "Lưu thiết bị"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

        </div>
    );
}

export default Devices;