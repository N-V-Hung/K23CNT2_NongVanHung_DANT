import React, { useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    Eye,
    Pencil,
    CheckCircle,
    Clock,
    Wrench,
    X,
    AlertCircle,
    ClipboardList,
    Trash2,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Maintenance.css";

const Maintenance = () => {
    const [records, setRecords] = useState([]);
    const [devices, setDevices] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");

    const [showModal, setShowModal] = useState(false);
    const [detailRecord, setDetailRecord] = useState(null);
    const [editingRecord, setEditingRecord] = useState(null);

    const [form, setForm] = useState({
        deviceId: "",
        maintenanceType: "Bảo dưỡng",
        description: "",
        maintenanceDate: "",
        technician: "",
        cost: 0,
        note: "",
    });

    const [processingId, setProcessingId] = useState("");

    const handleDeleteMaintenance = async (id) => {
        const confirmDelete = window.confirm(
            "Bạn có chắc chắn muốn xóa phiếu bảo trì này không?"
        );

        if (!confirmDelete) return;

        try {
            await api.delete(`/maintenances/${id}`);

            alert("Xóa phiếu bảo trì thành công!");

            await loadData();
        } catch (error) {
            console.error("Lỗi xóa phiếu bảo trì:", error);

            alert(
                error.response?.data?.message ||
                "Không thể xóa phiếu bảo trì"
            );
        }
    };

    // =========================
    // HỖ TRỢ DỮ LIỆU
    // =========================

    const getId = (item) => {
        if (!item) return "";
        return item._id || item.id || "";
    };

    const getArray = (data) => {
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.data)) return data.data;
        if (Array.isArray(data?.maintenance)) return data.maintenance;
        if (Array.isArray(data?.records)) return data.records;
        if (Array.isArray(data?.devices)) return data.devices;
        return [];
    };

    const getDevice = (record) => {
        const value =
            record.device ||
            record.deviceId ||
            record.equipment ||
            record.equipmentId;

        if (value && typeof value === "object") {
            return value;
        }

        return devices.find((d) => getId(d) === value) || {};
    };

    const getDeviceName = (record) => {
        const device = getDevice(record);

        return (
            device.deviceName ||
            device.name ||
            record.deviceName ||
            record.equipmentName ||
            "Không xác định"
        );
    };

    const getDeviceCode = (record) => {
        const device = getDevice(record);

        return (
            device.deviceCode ||
            device.code ||
            record.deviceCode ||
            "Không có mã"
        );
    };

    const normalizeStatus = (status) => {
        const value = String(status || "")
            .trim()
            .toLowerCase();

        if (
            value.includes("pending") ||
            value.includes("chờ")
        ) {
            return "pending";
        }

        if (
            value.includes("progress") ||
            value.includes("đang") ||
            value.includes("in progress")
        ) {
            return "inprogress";
        }

        if (
            value.includes("completed") ||
            value.includes("complete") ||
            value.includes("hoàn thành")
        ) {
            return "completed";
        }

        if (
            value.includes("cancel") ||
            value.includes("hủy")
        ) {
            return "cancelled";
        }

        return value;
    };

    const getStatusLabel = (status) => {
        const labels = {
            pending: "Chờ bảo trì",
            inprogress: "Đang bảo trì",
            completed: "Đã hoàn thành",
            cancelled: "Đã hủy",
        };

        return labels[normalizeStatus(status)] ||
            status ||
            "Không xác định";
    };

    const getStatusClass = (status) => {
        const normalized = normalizeStatus(status);

        if (normalized === "completed") return "completed";
        if (normalized === "inprogress") return "inprogress";
        if (normalized === "cancelled") return "cancelled";

        return "pending";
    };

    const formatDate = (date) => {
        if (!date) return "--";

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) {
            return String(date);
        }

        return value.toLocaleDateString("vi-VN");
    };

    const formatMoney = (value) => {
        return Number(value || 0).toLocaleString("vi-VN") + " VNĐ";
    };

    // =========================
    // TẢI DỮ LIỆU
    // =========================

    const loadData = async () => {
        setLoading(true);
        setError("");

        try {
            const [maintenanceRes, deviceRes] =
                await Promise.allSettled([
                    api.get("/maintenances"),
                    api.get("/devices"),
                ]);

            if (maintenanceRes.status === "fulfilled") {
                setRecords(
                    getArray(maintenanceRes.value.data)
                );
            } else {
                throw maintenanceRes.reason;
            }

            if (deviceRes.status === "fulfilled") {
                setDevices(
                    getArray(deviceRes.value.data)
                );
            } else {
                setDevices([]);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Không thể tải dữ liệu bảo trì."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // =========================
    // THỐNG KÊ
    // =========================

    const statistics = useMemo(() => {
        return {
            total: records.length,

            pending: records.filter(
                (r) => normalizeStatus(r.status) === "pending"
            ).length,

            inprogress: records.filter(
                (r) => normalizeStatus(r.status) === "inprogress"
            ).length,

            completed: records.filter(
                (r) => normalizeStatus(r.status) === "completed"
            ).length,
        };
    }, [records]);

    // =========================
    // TÌM KIẾM VÀ LỌC
    // =========================

    const filteredRecords = useMemo(() => {
        const keyword = search.toLowerCase().trim();

        return records.filter((record) => {
            const deviceName = getDeviceName(record).toLowerCase();
            const deviceCode = getDeviceCode(record).toLowerCase();
            const description = String(
                record.description || ""
            ).toLowerCase();
            const id = String(
                record._id || record.id || ""
            ).toLowerCase();

            const matchesSearch =
                deviceName.includes(keyword) ||
                deviceCode.includes(keyword) ||
                description.includes(keyword) ||
                id.includes(keyword);

            const status = normalizeStatus(record.status);

            const matchesStatus =
                filterStatus === "all" ||
                status === filterStatus;

            return matchesSearch && matchesStatus;
        });
    }, [records, search, filterStatus, devices]);

    // =========================
    // FORM
    // =========================

    const resetForm = () => {
        setForm({
            deviceId: "",
            maintenanceType: "Bảo dưỡng",
            description: "",
            maintenanceDate: "",
            technician: "",
            cost: 0,
            note: "",
        });

        setEditingRecord(null);
    };

    const openCreateModal = () => {
        setError("");
        setSuccess("");
        resetForm();
        setShowModal(true);
    };

    const openEditModal = (record) => {
        setError("");
        setSuccess("");
        setEditingRecord(record);

        const device = getDevice(record);

        setForm({
            deviceId:
                record.deviceId?._id ||
                record.deviceId ||
                record.equipmentId?._id ||
                record.equipmentId ||
                getId(device),

            maintenanceType:
                record.maintenanceType ||
                record.type ||
                "Bảo dưỡng",

            description: record.description || "",

            maintenanceDate: record.maintenanceDate
                ? new Date(record.maintenanceDate)
                    .toISOString()
                    .slice(0, 10)
                : "",

            technician: record.technician || "",

            cost: record.cost || 0,

            note: record.note || "",
        });

        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        resetForm();
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // =========================
    // TẠO / CẬP NHẬT PHIẾU
    // =========================

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.deviceId) {
            setError("Vui lòng chọn thiết bị.");
            return;
        }

        if (!form.description.trim()) {
            setError("Vui lòng nhập nội dung bảo trì.");
            return;
        }

        if (!form.maintenanceDate) {
            setError("Vui lòng chọn ngày bảo trì.");
            return;
        }

        const payload = {
            deviceId: form.deviceId,
            maintenanceType: form.maintenanceType,
            content: form.description,
            maintenanceDate: form.maintenanceDate,
            technician: form.technician,
            cost: Number(form.cost || 0),
            note: form.note,
        };

        try {
            setLoading(true);

            if (editingRecord) {
                await api.put(
                    `/maintenances/${getId(editingRecord)}`,
                    payload
                );

                setSuccess("Cập nhật phiếu bảo trì thành công.");
            } else {
                await api.post("/maintenances", payload);

                setSuccess("Tạo phiếu bảo trì thành công.");
            }

            closeModal();
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Không thể lưu phiếu bảo trì."
            );
        } finally {
            setLoading(false);
        }
    };

    // =========================
    // CẬP NHẬT TRẠNG THÁI
    // =========================

    const updateStatus = async (record, status) => {
        const id = getId(record);

        if (!id) return;

        const messages = {
            inprogress: "Xác nhận bắt đầu bảo trì thiết bị?",
            completed: "Xác nhận hoàn thành bảo trì?",
        };

        if (
            messages[status] &&
            !window.confirm(messages[status])
        ) {
            return;
        }

        setProcessingId(id);
        setError("");
        setSuccess("");

        try {
            await api.put(`/maintenances/${id}`, {
                status:
                    status === "inprogress"
                        ? "InProgress"
                        : status === "completed"
                            ? "Completed"
                            : "Pending",
            });

            setSuccess("Cập nhật trạng thái thành công.");

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Không thể cập nhật trạng thái."
            );
        } finally {
            setProcessingId("");
        }
    };

    // =========================
    // XEM CHI TIẾT
    // =========================

    const openDetail = (record) => {
        setDetailRecord(record);
    };

    const closeDetail = () => {
        setDetailRecord(null);
    };

    // =========================
    // NÚT THAO TÁC
    // =========================

    const renderActions = (record) => {
        const status = normalizeStatus(record.status);
        const id = getId(record);
        const processing = processingId === id;

        return (
            <div className="maintenance-actions">

                <button
                    className="maintenance-icon-button detail"
                    title="Xem chi tiết"
                    onClick={() => openDetail(record)}
                >
                    <Eye size={16} />
                </button>

                {status !== "completed" &&
                    status !== "cancelled" && (
                        <button
                            className="maintenance-icon-button edit"
                            title="Cập nhật phiếu"
                            onClick={() => openEditModal(record)}
                        >
                            <Pencil size={16} />
                        </button>
                    )}

                {status === "pending" && (
                    <button
                        className="maintenance-icon-button start"
                        title="Bắt đầu bảo trì"
                        disabled={processing}
                        onClick={() =>
                            updateStatus(record, "inprogress")
                        }
                    >
                        <Wrench size={16} />
                    </button>
                )}

                {status === "inprogress" && (
                    <button
                        className="maintenance-icon-button complete"
                        title="Hoàn thành bảo trì"
                        disabled={processing}
                        onClick={() =>
                            updateStatus(record, "completed")
                        }
                    >
                        <CheckCircle size={16} />
                    </button>
                )}
                {/* NÚT XÓA PHIẾU */}
                {status !== "inprogress" && (
                    <button
                        className="maintenance-icon-button delete"
                        title="Xóa phiếu bảo trì"
                        disabled={processing}
                        onClick={() => handleDeleteMaintenance(id)}
                    >
                        <Trash2 size={16} />
                    </button>
                )}

            </div>
        );
    };
    // =========================
    // GIAO DIỆN
    // =========================

    return (
        <div className="maintenance-layout">
            <Sidebar />

            <main className="maintenance-main">
                <div className="maintenance-page">

                    {/* HEADER */}

                    <div className="maintenance-header">
                        <div>
                            <h1>Quản lý bảo trì</h1>

                            <p>
                                Theo dõi, quản lý và cập nhật
                                quá trình bảo trì thiết bị.
                            </p>
                        </div>

                        <button
                            className="maintenance-add-button"
                            onClick={openCreateModal}
                        >
                            <Plus size={18} />
                            Tạo phiếu bảo trì
                        </button>
                    </div>

                    {/* THÔNG BÁO */}

                    {error && (
                        <div className="maintenance-alert error">
                            <AlertCircle size={18} />
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="maintenance-alert success">
                            <CheckCircle size={18} />
                            {success}
                        </div>
                    )}

                    {/* THỐNG KÊ */}

                    <div className="maintenance-stat-grid">

                        <div className="maintenance-stat-card">
                            <div>
                                <span>Tổng phiếu</span>
                                <h2>{statistics.total}</h2>
                            </div>

                            <ClipboardList
                                className="maintenance-stat-icon blue"
                            />
                        </div>

                        <div className="maintenance-stat-card">
                            <div>
                                <span>Chờ bảo trì</span>
                                <h2>{statistics.pending}</h2>
                            </div>

                            <Clock
                                className="maintenance-stat-icon orange"
                            />
                        </div>

                        <div className="maintenance-stat-card">
                            <div>
                                <span>Đang bảo trì</span>
                                <h2>{statistics.inprogress}</h2>
                            </div>

                            <Wrench
                                className="maintenance-stat-icon blue"
                            />
                        </div>

                        <div className="maintenance-stat-card">
                            <div>
                                <span>Đã hoàn thành</span>
                                <h2>{statistics.completed}</h2>
                            </div>

                            <CheckCircle
                                className="maintenance-stat-icon green"
                            />
                        </div>
                    </div>

                    {/* TÌM KIẾM */}

                    <div className="maintenance-filter-panel">

                        <div className="maintenance-search">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Tìm thiết bị, mã thiết bị hoặc nội dung..."
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                            />
                        </div>

                        <select
                            value={filterStatus}
                            onChange={(e) =>
                                setFilterStatus(e.target.value)
                            }
                        >
                            <option value="all">
                                Tất cả trạng thái
                            </option>

                            <option value="pending">
                                Chờ bảo trì
                            </option>

                            <option value="inprogress">
                                Đang bảo trì
                            </option>

                            <option value="completed">
                                Đã hoàn thành
                            </option>

                            <option value="cancelled">
                                Đã hủy
                            </option>
                        </select>

                        <button
                            className="maintenance-refresh-button"
                            onClick={loadData}
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            Làm mới
                        </button>
                    </div>

                    {/* BẢNG */}

                    <div className="maintenance-table-panel">

                        <div className="maintenance-table-heading">
                            <h3>Danh sách phiếu bảo trì</h3>

                            <span>
                                {filteredRecords.length} phiếu
                            </span>
                        </div>

                        <div className="maintenance-table-wrapper">
                            <table className="maintenance-table">

                                <thead>
                                    <tr>
                                        <th>STT</th>
                                        <th>Mã thiết bị</th>
                                        <th>Tên thiết bị</th>
                                        <th>Loại bảo trì</th>
                                        <th>Ngày bảo trì</th>
                                        <th>Người thực hiện</th>
                                        <th>Chi phí</th>
                                        <th>Trạng thái</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading &&
                                        records.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="9"
                                                className="maintenance-empty"
                                            >
                                                Đang tải dữ liệu...
                                            </td>
                                        </tr>
                                    ) : filteredRecords.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="9"
                                                className="maintenance-empty"
                                            >
                                                Không có phiếu bảo trì.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredRecords.map(
                                            (record, index) => (
                                                <tr
                                                    key={
                                                        getId(record) ||
                                                        index
                                                    }
                                                >
                                                    <td>
                                                        {index + 1}
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {getDeviceCode(
                                                                record
                                                            )}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {getDeviceName(
                                                            record
                                                        )}
                                                    </td>

                                                    <td>
                                                        {record.maintenanceType ||
                                                            record.type ||
                                                            "Bảo dưỡng"}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            record.maintenanceDate
                                                        )}
                                                    </td>

                                                    <td>
                                                        {record.technician ||
                                                            "--"}
                                                    </td>

                                                    <td>
                                                        {formatMoney(
                                                            record.cost
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`maintenance-status ${getStatusClass(
                                                                record.status
                                                            )}`}
                                                        >
                                                            {getStatusLabel(
                                                                record.status
                                                            )}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {renderActions(
                                                            record
                                                        )}
                                                    </td>
                                                </tr>
                                            )
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>
            {/* MODAL TẠO / CẬP NHẬT */}

            {showModal && (
                <div
                    className="maintenance-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="maintenance-modal">

                        <div className="maintenance-modal-header">
                            <div>
                                <h2>
                                    {editingRecord
                                        ? "Cập nhật phiếu bảo trì"
                                        : "Tạo phiếu bảo trì"}
                                </h2>

                                <p>
                                    Nhập thông tin bảo trì thiết bị.
                                </p>
                            </div>

                            <button
                                className="maintenance-close-button"
                                onClick={closeModal}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="maintenance-form-grid">

                                {/* THIẾT BỊ */}

                                <div className="maintenance-form-group full">
                                    <label>Thiết bị</label>

                                    <select
                                        name="deviceId"
                                        value={form.deviceId}
                                        onChange={handleChange}
                                        required
                                        disabled={!!editingRecord}
                                    >
                                        <option value="">
                                            -- Chọn thiết bị --
                                        </option>

                                        {devices.map((device) => (
                                            <option
                                                key={getId(device)}
                                                value={getId(device)}
                                            >
                                                {device.deviceCode ||
                                                    device.code ||
                                                    ""}
                                                {" - "}
                                                {device.deviceName ||
                                                    device.name ||
                                                    "Thiết bị"}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* LOẠI BẢO TRÌ */}

                                <div className="maintenance-form-group">
                                    <label>Loại bảo trì</label>

                                    <select
                                        name="maintenanceType"
                                        value={form.maintenanceType}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="Bảo dưỡng">
                                            Bảo dưỡng
                                        </option>

                                        <option value="Sửa chữa">
                                            Sửa chữa
                                        </option>

                                        <option value="Kiểm tra">
                                            Kiểm tra
                                        </option>
                                    </select>
                                </div>

                                {/* NGÀY */}

                                <div className="maintenance-form-group">
                                    <label>Ngày bảo trì</label>

                                    <input
                                        type="date"
                                        name="maintenanceDate"
                                        value={form.maintenanceDate}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                {/* NGƯỜI THỰC HIỆN */}

                                <div className="maintenance-form-group">
                                    <label>Người thực hiện</label>

                                    <input
                                        type="text"
                                        name="technician"
                                        value={form.technician}
                                        onChange={handleChange}
                                        placeholder="Nhập tên người thực hiện"
                                    />
                                </div>

                                {/* CHI PHÍ */}

                                <div className="maintenance-form-group">
                                    <label>Chi phí (VNĐ)</label>

                                    <input
                                        type="number"
                                        name="cost"
                                        min="0"
                                        value={form.cost}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* NỘI DUNG */}

                                <div className="maintenance-form-group full">
                                    <label>Nội dung bảo trì</label>

                                    <textarea
                                        name="description"
                                        rows="4"
                                        value={form.description}
                                        onChange={handleChange}
                                        placeholder="Mô tả tình trạng thiết bị và nội dung bảo trì..."
                                        required
                                    />
                                </div>

                                {/* GHI CHÚ */}

                                <div className="maintenance-form-group full">
                                    <label>Ghi chú</label>

                                    <textarea
                                        name="note"
                                        rows="3"
                                        value={form.note}
                                        onChange={handleChange}
                                        placeholder="Nhập ghi chú..."
                                    />
                                </div>
                            </div>

                            <div className="maintenance-form-actions">
                                <button
                                    type="button"
                                    className="maintenance-cancel-button"
                                    onClick={closeModal}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="maintenance-submit-button"
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Đang xử lý..."
                                        : editingRecord
                                            ? "Lưu cập nhật"
                                            : "Tạo phiếu"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* MODAL CHI TIẾT */}

            {detailRecord && (
                <div
                    className="maintenance-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            closeDetail();
                        }
                    }}
                >
                    <div className="maintenance-modal">

                        <div className="maintenance-modal-header">
                            <div>
                                <h2>Chi tiết phiếu bảo trì</h2>

                                <p>
                                    {getDeviceCode(detailRecord)}
                                </p>
                            </div>

                            <button
                                className="maintenance-close-button"
                                onClick={closeDetail}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="maintenance-detail-content">

                            <div className="maintenance-detail-grid">

                                <div>
                                    <label>Mã thiết bị</label>

                                    <p>
                                        {getDeviceCode(detailRecord)}
                                    </p>
                                </div>

                                <div>
                                    <label>Tên thiết bị</label>

                                    <p>
                                        {getDeviceName(detailRecord)}
                                    </p>
                                </div>

                                <div>
                                    <label>Loại bảo trì</label>

                                    <p>
                                        {detailRecord.maintenanceType ||
                                            detailRecord.type ||
                                            "Bảo dưỡng"}
                                    </p>
                                </div>

                                <div>
                                    <label>Ngày bảo trì</label>

                                    <p>
                                        {formatDate(
                                            detailRecord.maintenanceDate
                                        )}
                                    </p>
                                </div>

                                <div>
                                    <label>Người thực hiện</label>

                                    <p>
                                        {detailRecord.technician ||
                                            "Chưa xác định"}
                                    </p>
                                </div>

                                <div>
                                    <label>Chi phí</label>

                                    <p>
                                        {formatMoney(
                                            detailRecord.cost
                                        )}
                                    </p>
                                </div>

                                <div>
                                    <label>Trạng thái</label>

                                    <p>
                                        <span
                                            className={`maintenance-status ${getStatusClass(
                                                detailRecord.status
                                            )}`}
                                        >
                                            {getStatusLabel(
                                                detailRecord.status
                                            )}
                                        </span>
                                    </p>
                                </div>

                                <div>
                                    <label>Ngày tạo</label>

                                    <p>
                                        {formatDate(
                                            detailRecord.createdAt
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className="maintenance-detail-section">
                                <label>Nội dung bảo trì</label>

                                <p>
                                    {detailRecord.description ||
                                        "Không có nội dung"}
                                </p>
                            </div>

                            <div className="maintenance-detail-section">
                                <label>Ghi chú</label>

                                <p>
                                    {detailRecord.note ||
                                        "Không có ghi chú"}
                                </p>
                            </div>
                        </div>

                        <div className="maintenance-form-actions">
                            <button
                                className="maintenance-cancel-button"
                                onClick={closeDetail}
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Maintenance;