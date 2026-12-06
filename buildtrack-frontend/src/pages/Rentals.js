import React, { useEffect, useMemo, useState } from "react";
import {
    Plus,
    RefreshCw,
    ClipboardList,
    Clock,
    CheckCircle,
    ClipboardCheck,
    Search,
    X,
    RotateCcw,
    Ban,
    Check,
    AlertCircle,
    Eye,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Rentals.css";

const Rentals = () => {
    const [rentals, setRentals] = useState([]);
    const [devices, setDevices] = useState([]);
    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");

    const [showModal, setShowModal] = useState(false);
    const [detailRental, setDetailRental] = useState(null);

    const [form, setForm] = useState({
        customerId: "",
        deviceId: "",
        quantity: 1,
        startDate: "",
        endDate: "",
        note: "",
    });

    const [processingId, setProcessingId] = useState("");

    // ==============================
    // LẤY DỮ LIỆU
    // ==============================

    const getArray = (data) => {
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.data)) return data.data;
        if (Array.isArray(data?.rentals)) return data.rentals;
        if (Array.isArray(data?.devices)) return data.devices;
        if (Array.isArray(data?.users)) return data.users;
        if (Array.isArray(data?.results)) return data.results;

        return [];
    };

    const loadData = async () => {
        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const [rentalRes, deviceRes, userRes] = await Promise.allSettled([
                api.get("/rentals"),
                api.get("/devices"),
                api.get("/users/customers"),
            ]);

            if (rentalRes.status === "fulfilled") {
                setRentals(getArray(rentalRes.value.data));
            } else {
                throw rentalRes.reason;
            }

            if (deviceRes.status === "fulfilled") {
                setDevices(getArray(deviceRes.value.data));
            } else {
                setDevices([]);
            }

            if (userRes.status === "fulfilled") {
                setUsers(getArray(userRes.value.data));
            } else {
                setUsers([]);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Không thể tải dữ liệu phiếu thuê."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // ==============================
    // HỖ TRỢ DỮ LIỆU
    // ==============================

    const getId = (item) => {
        if (!item) return "";
        return item._id || item.id || "";
    };

    const getRentalCode = (rental, index) => {
        return (
            rental.rentalCode ||
            rental.code ||
            rental.rentalId ||
            rental._id ||
            `PT${String(index + 1).padStart(3, "0")}`
        );
    };

    const getDevice = (rental) => {
        const device =
            rental.device ||
            rental.equipment ||
            rental.deviceId ||
            rental.equipmentId;

        if (device && typeof device === "object") {
            return device;
        }

        return devices.find((d) => getId(d) === device) || {};
    };

    const getCustomer = (rental) => {
        const customer =
            rental.customer ||
            rental.user ||
            rental.customerId ||
            rental.userId;

        if (customer && typeof customer === "object") {
            return customer;
        }

        return users.find((u) => getId(u) === customer) || {};
    };

    const getDeviceName = (rental) => {
        const device = getDevice(rental);

        return (
            device.name ||
            device.deviceName ||
            rental.deviceName ||
            rental.equipmentName ||
            "Không xác định"
        );
    };

    const getCustomerName = (rental) => {
        const customer = getCustomer(rental);

        return (
            customer.fullName ||
            customer.name ||
            customer.username ||
            rental.customerName ||
            rental.userName ||
            "Không xác định"
        );
    };

    const getQuantity = (rental) => {
        return Number(rental.quantity || rental.rentalQuantity || 1);
    };

    const getStartDate = (rental) => {
        return (
            rental.startDate ||
            rental.rentalDate ||
            rental.rentDate ||
            rental.handoverDate ||
            rental.createdAt ||
            ""
        );
    };

    const getEndDate = (rental) => {
        return (
            rental.endDate ||
            rental.returnDate ||
            rental.expectedReturnDate ||
            (rental.handoverDate && rental.rentalDuration
                ? new Date(
                    new Date(rental.handoverDate).getTime() +
                    (Number(rental.rentalDuration) - 1) * 86400000
                ).toISOString()
                : "") ||
            ""
        );
    };

    const normalizeStatus = (status) => {
        const value = String(status || "")
            .trim()
            .toLowerCase();

        if (
            value.includes("pending") ||
            value.includes("chờ") ||
            value.includes("request")
        ) {
            return "pending";
        }

        if (
            value.includes("approved") ||
            value.includes("approve") ||
            value.includes("đã duyệt")
        ) {
            return "approved";
        }

        if (
            value === "rented" ||
            value.includes("active") ||
            value.includes("renting") ||
            value.includes("đang thuê") ||
            value.includes("đang cho thuê") ||
            value.includes("handed")
        ) {
            return "active";
        }

        if (
            value.includes("returned") ||
            value.includes("đã trả") ||
            value.includes("return")
        ) {
            return "returned";
        }

        if (
            value.includes("rejected") ||
            value.includes("reject") ||
            value.includes("từ chối")
        ) {
            return "rejected";
        }

        if (
            value.includes("cancelled") ||
            value.includes("canceled") ||
            value.includes("hủy")
        ) {
            return "cancelled";
        }

        return value;
    };

    const getStatusLabel = (status) => {
        const normalized = normalizeStatus(status);

        const labels = {
            pending: "Chờ xác nhận",
            approved: "Đã duyệt",
            active: "Đang thuê",
            returned: "Đã trả",
            rejected: "Từ chối",
            cancelled: "Đã hủy",
        };

        return labels[normalized] || status || "Không xác định";
    };

    const getStatusClass = (status) => {
        const normalized = normalizeStatus(status);

        if (normalized === "active") return "active";
        if (normalized === "returned") return "returned";
        if (normalized === "pending") return "pending";
        if (normalized === "approved") return "pending";

        return "pending";
    };

    const formatDate = (date) => {
        if (!date) return "--";

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) return date;

        return value.toLocaleDateString("vi-VN");
    };

    // ==============================
    // THỐNG KÊ
    // ==============================

    const statistics = useMemo(() => {
        return {
            total: rentals.length,

            active: rentals.filter((r) => {
                const status = normalizeStatus(r.status);
                return status === "active";
            }).length,

            returned: rentals.filter((r) => {
                return normalizeStatus(r.status) === "returned";
            }).length,

            pending: rentals.filter((r) => {
                const status = normalizeStatus(r.status);
                return status === "pending" || status === "approved";
            }).length,
        };
    }, [rentals]);

    // ==============================
    // LỌC DỮ LIỆU
    // ==============================

    const filteredRentals = useMemo(() => {
        return rentals.filter((rental) => {
            const code = getRentalCode(rental, 0).toLowerCase();
            const customer = getCustomerName(rental).toLowerCase();
            const device = getDeviceName(rental).toLowerCase();

            const keyword = search.toLowerCase().trim();

            const matchesSearch =
                code.includes(keyword) ||
                customer.includes(keyword) ||
                device.includes(keyword);

            const status = normalizeStatus(rental.status);

            const matchesStatus =
                filterStatus === "all" ||
                status === filterStatus;

            return matchesSearch && matchesStatus;
        });
    }, [rentals, search, filterStatus, devices, users]);
    // ==============================
    // MỞ MODAL
    // ==============================

    const openCreateModal = () => {
        setError("");
        setSuccess("");

        setForm({
            customerId: "",
            deviceId: "",
            quantity: 1,
            startDate: "",
            endDate: "",
            note: "",
        });

        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
    };

    const openDetailModal = (rental) => setDetailRental(rental);
    const closeDetailModal = () => setDetailRental(null);

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // ==============================
    // TẠO PHIẾU THUÊ
    // ==============================

    const handleCreateRental = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!form.deviceId) {
            setError("Vui lòng chọn thiết bị.");
            return;
        }

        if (!form.customerId) {
            setError("Vui lòng chọn người thuê.");
            return;
        }

        if (!form.startDate || !form.endDate) {
            setError("Vui lòng chọn ngày thuê và ngày trả.");
            return;
        }

        if (new Date(form.endDate) < new Date(form.startDate)) {
            setError("Ngày trả phải lớn hơn hoặc bằng ngày thuê.");
            return;
        }

        if (Number(form.quantity) < 1) {
            setError("Số lượng thuê phải lớn hơn 0.");
            return;
        }

        const selectedDevice = devices.find(
            (d) => getId(d) === form.deviceId
        );

        if (!selectedDevice) {
            setError("Không tìm thấy thiết bị.");
            return;
        }

        const availableQuantity = Number(selectedDevice.quantity || 0);
        const quantity = Number(form.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
            setError("Số lượng thuê phải là số nguyên dương.");
            return;
        }

        if (quantity > availableQuantity) {
            setError("Số lượng thuê vượt quá số lượng thiết bị hiện có.");
            return;
        }

        // Tính số ngày thuê (tính cả ngày bắt đầu và ngày kết thúc).
        const start = new Date(`${form.startDate}T00:00:00`);
        const end = new Date(`${form.endDate}T00:00:00`);
        const rentalDuration = Math.floor((end - start) / 86400000) + 1;

        if (!Number.isInteger(rentalDuration) || rentalDuration < 1) {
            setError("Thời gian thuê không hợp lệ.");
            return;
        }

        try {
            setLoading(true);

            const payload = {
                customerId: form.customerId,
                userId: form.customerId,
                deviceId: form.deviceId,
                quantity,
                rentalDuration,
                startDate: form.startDate,
                endDate: form.endDate,
                note: form.note,
            };

            await api.post("/rentals", payload);

            setShowModal(false);
            setSuccess("Tạo phiếu thuê thành công.");

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Không thể tạo phiếu thuê."
            );
        } finally {
            setLoading(false);
        }
    };

    // ==============================
    // XỬ LÝ API
    // ==============================

    const performAction = async (
        rentalId,
        action,
        successMessage
    ) => {
        if (!rentalId) return;

        setError("");
        setSuccess("");
        setProcessingId(rentalId);

        try {
            await api.post(`/rentals/${rentalId}/${action}`);

            setSuccess(successMessage);

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Không thể thực hiện thao tác."
            );
        } finally {
            setProcessingId("");
        }
    };

    // ==============================
    // THAO TÁC PHIẾU THUÊ
    // ==============================

    const handleApprove = (rental) => {
        performAction(
            getId(rental),
            "approve",
            "Đã xác nhận phiếu thuê."
        );
    };

    const handleReject = (rental) => {
        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn từ chối phiếu thuê này?"
        );

        if (!confirmed) return;

        performAction(
            getId(rental),
            "reject",
            "Đã từ chối phiếu thuê."
        );
    };

    const handleHandover = (rental) => {
        const confirmed = window.confirm(
            "Xác nhận bàn giao thiết bị cho người thuê?"
        );

        if (!confirmed) return;

        performAction(
            getId(rental),
            "handover",
            "Đã bàn giao thiết bị."
        );
    };

    const handleReturn = (rental) => {
        const confirmed = window.confirm(
            "Xác nhận người thuê đã trả thiết bị?"
        );

        if (!confirmed) return;

        performAction(
            getId(rental),
            "return",
            "Đã xác nhận trả thiết bị."
        );
    };

    const handleCancel = (rental) => {
        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn hủy phiếu thuê này?"
        );

        if (!confirmed) return;

        performAction(
            getId(rental),
            "cancel",
            "Đã hủy phiếu thuê."
        );
    };
    // ==============================
    // XÓA PHIẾU THUÊ
    // ==============================

    const handleDelete = async (rental) => {
        const id = getId(rental);

        if (!id) return;

        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn xóa phiếu thuê này? " +
            "Dữ liệu sẽ bị xóa khỏi hệ thống."
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");
        setProcessingId(id);

        try {
            await api.delete(`/rentals/${id}`);

            setSuccess("Xóa phiếu thuê thành công.");

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                "Không thể xóa phiếu thuê."
            );
        } finally {
            setProcessingId("");
        }
    };

    // ==============================
    // GIA HẠN
    // ==============================

    const handleApproveExtension = (rental) => {
        performAction(
            getId(rental),
            "extension/approve",
            "Đã duyệt yêu cầu gia hạn."
        );
    };

    const handleRejectExtension = (rental) => {
        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn từ chối gia hạn?"
        );

        if (!confirmed) return;

        performAction(
            getId(rental),
            "extension/reject",
            "Đã từ chối yêu cầu gia hạn."
        );
    };

    // ==============================
    // HIỂN THỊ NÚT
    // ==============================

    const renderActions = (rental) => {
        const status = normalizeStatus(rental.status);
        const id = getId(rental);

        const isProcessing = processingId === id;

        const extensionStatus = normalizeStatus(
            rental.extensionStatus ||
            rental.extensionRequestStatus ||
            ""
        );

        return (
            <div
                style={{
                    display: "flex",
                    gap: 6,
                    flexWrap: "wrap",
                }}
            >
                <button
                    className="assignment-return-button"
                    title="Xem chi tiết phiếu thuê"
                    onClick={() => openDetailModal(rental)}
                    style={{ background: "#eff6ff", color: "#2563eb" }}
                >
                    <Eye size={16} />
                </button>

                {status === "pending" && (
                    <>
                        <button
                            className="assignment-return-button"
                            title="Duyệt phiếu"
                            disabled={isProcessing}
                            onClick={() => handleApprove(rental)}
                        >
                            <Check size={16} />
                        </button>

                        <button
                            className="assignment-return-button"
                            title="Từ chối"
                            disabled={isProcessing}
                            onClick={() => handleReject(rental)}
                            style={{
                                background: "#fee2e2",
                                color: "#dc2626",
                            }}
                        >
                            <Ban size={16} />
                        </button>
                    </>
                )}

                {status === "approved" && (
                    <button
                        className="assignment-return-button"
                        title="Bàn giao thiết bị"
                        disabled={isProcessing}
                        onClick={() => handleHandover(rental)}
                    >
                        <ClipboardCheck size={16} />
                    </button>
                )}

                {status === "active" && (
                    <button
                        className="assignment-return-button"
                        title="Xác nhận trả"
                        disabled={isProcessing}
                        onClick={() => handleReturn(rental)}
                    >
                        <RotateCcw size={16} />
                    </button>
                )}

                {status === "active" &&
                    (extensionStatus === "pending" ||
                        rental.extensionRequested === true) && (
                        <>
                            <button
                                className="assignment-return-button"
                                title="Duyệt gia hạn"
                                disabled={isProcessing}
                                onClick={() =>
                                    handleApproveExtension(rental)
                                }
                                style={{
                                    background: "#e8f8ef",
                                    color: "#15803d",
                                }}
                            >
                                <Check size={16} />
                            </button>

                            <button
                                className="assignment-return-button"
                                title="Từ chối gia hạn"
                                disabled={isProcessing}
                                onClick={() =>
                                    handleRejectExtension(rental)
                                }
                                style={{
                                    background: "#fee2e2",
                                    color: "#dc2626",
                                }}
                            >
                                <X size={16} />
                            </button>
                        </>
                    )}

                {(status === "pending" ||
                    status === "approved") && (
                        <button
                            className="assignment-return-button"
                            title="Hủy phiếu"
                            disabled={isProcessing}
                            onClick={() => handleCancel(rental)}
                            style={{
                                background: "#fff1f2",
                                color: "#e11d48",
                            }}
                        >
                            <Ban size={16} />
                        </button>
                    )}
                {/* NÚT XÓA PHIẾU */}

                {["pending", "rejected", "cancelled"].includes(status) && (
                    <button
                        className="assignment-return-button"
                        title="Xóa phiếu thuê"
                        disabled={isProcessing}
                        onClick={() => handleDelete(rental)}
                        style={{
                            background: "#fee2e2",
                            color: "#dc2626",
                        }}
                    >
                        <X size={16} />
                    </button>
                )}
                {isProcessing && (
                    <span style={{ fontSize: 12 }}>
                        Đang xử lý...
                    </span>
                )}
            </div>
        );
    };
    // ==============================
    // GIAO DIỆN
    // ==============================

    return (
        <div className="assignments-layout">
            <Sidebar />

            <main className="assignments-main">
                <div className="assignments-page">

                    {/* HEADER */}

                    <div className="assignments-header">
                        <div>
                            <h1>Quản lý phân công/cho thuê</h1>

                            <p>
                                Quản lý hoạt động cho thuê và theo dõi
                                thiết bị BuildTrack.
                            </p>
                        </div>

                        <button
                            className="assignment-add-button"
                            onClick={openCreateModal}
                        >
                            <Plus size={18} />
                            Tạo phiếu thuê
                        </button>
                    </div>

                    {/* THÔNG BÁO */}

                    {error && (
                        <div className="assignment-error">
                            <AlertCircle
                                size={18}
                                style={{
                                    marginRight: 8,
                                    verticalAlign: "middle",
                                }}
                            />
                            {error}
                        </div>
                    )}

                    {success && (
                        <div
                            style={{
                                padding: 14,
                                marginBottom: 20,
                                borderRadius: 10,
                                background: "#dcfce7",
                                color: "#15803d",
                            }}
                        >
                            {success}
                        </div>
                    )}

                    {/* STATISTICS */}

                    <div className="assignment-stat-grid">

                        <div className="assignment-stat-card">
                            <div>
                                <span>Tổng phiếu thuê</span>
                                <h2>{statistics.total}</h2>
                            </div>

                            <ClipboardList
                                className="assignment-stat-icon blue"
                            />
                        </div>

                        <div className="assignment-stat-card">
                            <div>
                                <span>Đang thuê</span>
                                <h2>{statistics.active}</h2>
                            </div>

                            <Clock
                                className="assignment-stat-icon orange"
                            />
                        </div>

                        <div className="assignment-stat-card">
                            <div>
                                <span>Đã trả</span>
                                <h2>{statistics.returned}</h2>
                            </div>

                            <CheckCircle
                                className="assignment-stat-icon green"
                            />
                        </div>

                        <div className="assignment-stat-card">
                            <div>
                                <span>Chờ xác nhận</span>
                                <h2>{statistics.pending}</h2>
                            </div>

                            <ClipboardCheck
                                className="assignment-stat-icon purple"
                            />
                        </div>
                    </div>

                    {/* SEARCH */}

                    <div className="assignment-filter-panel">
                        <div className="assignment-search">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Tìm mã phiếu, người thuê hoặc thiết bị..."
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
                                Chờ xác nhận
                            </option>

                            <option value="approved">
                                Đã duyệt
                            </option>

                            <option value="active">
                                Đang thuê
                            </option>

                            <option value="returned">
                                Đã trả
                            </option>

                            <option value="rejected">
                                Từ chối
                            </option>

                            <option value="cancelled">
                                Đã hủy
                            </option>
                        </select>

                        <button
                            className="assignment-refresh-button"
                            onClick={loadData}
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            Làm mới
                        </button>
                    </div>

                    {/* TABLE */}

                    <div className="assignment-table-panel">

                        <div className="assignment-table-heading">
                            <h3>Danh sách phiếu thuê</h3>

                            <p>
                                {filteredRentals.length} phiếu thuê
                            </p>
                        </div>

                        <div className="assignment-table-wrapper">
                            <table className="assignment-table">

                                <thead>
                                    <tr>
                                        <th>STT</th>
                                        <th>Mã phiếu</th>
                                        <th>Người thuê</th>
                                        <th>Thiết bị</th>
                                        <th>Số lượng</th>
                                        <th>Ngày thuê</th>
                                        <th>Ngày trả</th>
                                        <th>Trạng thái</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading && rentals.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="9"
                                                className="assignment-empty"
                                            >
                                                Đang tải dữ liệu...
                                            </td>
                                        </tr>
                                    ) : filteredRentals.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="9"
                                                className="assignment-empty"
                                            >
                                                Không có phiếu thuê nào.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredRentals.map(
                                            (rental, index) => {
                                                const status =
                                                    normalizeStatus(
                                                        rental.status
                                                    );

                                                return (
                                                    <tr
                                                        key={
                                                            getId(rental) ||
                                                            index
                                                        }
                                                    >
                                                        <td>
                                                            {index + 1}
                                                        </td>

                                                        <td>
                                                            <span className="assignment-code">
                                                                {getRentalCode(
                                                                    rental,
                                                                    index
                                                                )}
                                                            </span>
                                                        </td>

                                                        <td>
                                                            <strong>
                                                                {getCustomerName(
                                                                    rental
                                                                )}
                                                            </strong>
                                                        </td>

                                                        <td>
                                                            <strong>
                                                                {getDeviceName(
                                                                    rental
                                                                )}
                                                            </strong>
                                                        </td>

                                                        <td>
                                                            {getQuantity(
                                                                rental
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                getStartDate(
                                                                    rental
                                                                )
                                                            )}
                                                        </td>

                                                        <td>
                                                            {formatDate(
                                                                getEndDate(
                                                                    rental
                                                                )
                                                            )}
                                                        </td>

                                                        <td>
                                                            <span
                                                                className={`assignment-status ${getStatusClass(
                                                                    status
                                                                )}`}
                                                            >
                                                                {getStatusLabel(
                                                                    status
                                                                )}
                                                            </span>
                                                        </td>

                                                        <td>
                                                            {renderActions(
                                                                rental
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            }
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>

            {/* MODAL XEM CHI TIẾT PHIẾU THUÊ */}

            {detailRental && (
                <div
                    className="assignment-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) closeDetailModal();
                    }}
                >
                    <div
                        className="assignment-modal"
                        style={{ maxWidth: 760 }}
                    >
                        <div className="assignment-modal-header">
                            <div>
                                <h2>Chi tiết phiếu thuê</h2>
                                <p>{getRentalCode(detailRental, 0)}</p>
                            </div>

                            <button
                                className="assignment-modal-close"
                                onClick={closeDetailModal}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ padding: 20 }}>
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns:
                                        "repeat(auto-fit, minmax(220px, 1fr))",
                                    gap: 16,
                                }}
                            >
                                <div>
                                    <label><strong>Mã phiếu:</strong></label>
                                    <p>{getRentalCode(detailRental, 0)}</p>
                                </div>

                                <div>
                                    <label><strong>Người thuê:</strong></label>
                                    <p>{getCustomerName(detailRental)}</p>
                                </div>

                                <div>
                                    <label><strong>Thiết bị:</strong></label>
                                    <p>{getDeviceName(detailRental)}</p>
                                </div>

                                <div>
                                    <label><strong>Số lượng:</strong></label>
                                    <p>{getQuantity(detailRental)}</p>
                                </div>

                                <div>
                                    <label><strong>Ngày thuê:</strong></label>
                                    <p>{formatDate(getStartDate(detailRental))}</p>
                                </div>

                                <div>
                                    <label><strong>Ngày trả dự kiến:</strong></label>
                                    <p>{formatDate(getEndDate(detailRental))}</p>
                                </div>

                                <div>
                                    <label><strong>Trạng thái:</strong></label>
                                    <p>
                                        <span
                                            className={`assignment-status ${getStatusClass(detailRental.status)}`}
                                        >
                                            {getStatusLabel(detailRental.status)}
                                        </span>
                                    </p>
                                </div>

                                <div>
                                    <label><strong>Ngày tạo phiếu:</strong></label>
                                    <p>{formatDate(detailRental.createdAt)}</p>
                                </div>

                                <div>
                                    <label><strong>Yêu cầu gia hạn:</strong></label>
                                    <p>
                                        {Number(detailRental.extensionDays || 0) > 0 ||
                                            (detailRental.extensionStatus &&
                                                detailRental.extensionStatus !== "None")
                                            ? "Có"
                                            : "Không"}
                                    </p>
                                </div>

                                <div>
                                    <label><strong>Trạng thái gia hạn:</strong></label>
                                    <p>
                                        {detailRental.extensionStatus ||
                                            detailRental.extensionRequestStatus ||
                                            "Không có"}
                                    </p>
                                </div>

                                <div>
                                    <label><strong>Số ngày gia hạn:</strong></label>
                                    <p>{detailRental.extensionDays || 0}</p>
                                </div>

                                <div>
                                    <label><strong>Giá thuê/ngày:</strong></label>
                                    <p>
                                        {Number(detailRental.price || 0).toLocaleString("vi-VN")} VNĐ
                                    </p>
                                </div>

                                <div>
                                    <label><strong>Tổng tiền:</strong></label>
                                    <p>
                                        {Number(detailRental.totalPrice || 0).toLocaleString("vi-VN")} VNĐ
                                    </p>
                                </div>
                            </div>

                            <div style={{ marginTop: 16 }}>
                                <strong>Ghi chú:</strong>

                                <p
                                    style={{
                                        whiteSpace: "pre-wrap",
                                        marginTop: 8,
                                    }}
                                >
                                    {detailRental.note ||
                                        detailRental.description ||
                                        "Không có ghi chú."}
                                </p>
                            </div>
                        </div>

                        <div
                            className="assignment-form-actions"
                            style={{ padding: "0 20px 20px" }}
                        >
                            <button
                                className="assignment-cancel-button"
                                onClick={closeDetailModal}
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* MODAL TẠO PHIẾU */}

            {showModal && (
                <div
                    className="assignment-modal-overlay"
                    onClick={(e) => {
                        if (
                            e.target ===
                            e.currentTarget
                        ) {
                            closeModal();
                        }
                    }}
                >
                    <div className="assignment-modal">

                        <div className="assignment-modal-header">
                            <div>
                                <h2>Tạo phiếu thuê</h2>

                                <p>
                                    Nhập thông tin thuê thiết bị.
                                </p>
                            </div>

                            <button
                                className="assignment-modal-close"
                                onClick={closeModal}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleCreateRental}
                        >
                            <div className="assignment-form-grid">

                                {/* NGƯỜI THUÊ */}

                                <div className="assignment-form-group full">
                                    <label>
                                        Người thuê
                                    </label>

                                    <select
                                        name="customerId"
                                        value={form.customerId}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">
                                            -- Chọn người thuê --
                                        </option>

                                        {users
                                            .filter((user) => {
                                                const role =
                                                    String(
                                                        user.role ||
                                                        user.userRole ||
                                                        ""
                                                    ).toLowerCase();

                                                return (
                                                    role === "customer" ||
                                                    role === "user" ||
                                                    role === "người dùng" ||
                                                    role === ""
                                                );
                                            })
                                            .map((user) => (
                                                <option
                                                    key={getId(user)}
                                                    value={getId(user)}
                                                >
                                                    {user.fullName ||
                                                        user.name ||
                                                        user.username ||
                                                        user.email}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                {/* THIẾT BỊ */}

                                <div className="assignment-form-group full">
                                    <label>
                                        Thiết bị
                                    </label>

                                    <select
                                        name="deviceId"
                                        value={form.deviceId}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">
                                            -- Chọn thiết bị --
                                        </option>

                                        {devices
                                            .filter((device) => {
                                                const status =
                                                    String(
                                                        device.status ||
                                                        ""
                                                    ).toLowerCase();

                                                return (
                                                    Number(device.quantity || 0) > 0 &&
                                                    status !== "maintenance" &&
                                                    status !== "inactive" &&
                                                    status !== "ngừng hoạt động"
                                                );
                                            })
                                            .map((device) => (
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
                                                    {" (Số lượng: "}
                                                    {device.quantity || 0}
                                                    {")"}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                {/* SỐ LƯỢNG */}

                                <div className="assignment-form-group">
                                    <label>
                                        Số lượng thuê
                                    </label>

                                    <input
                                        type="number"
                                        name="quantity"
                                        min="1"
                                        value={form.quantity}
                                        onChange={handleFormChange}
                                        required
                                    />

                                    {form.deviceId && (() => {
                                        const selected = devices.find(
                                            (d) => getId(d) === form.deviceId
                                        );

                                        if (!selected) return null;

                                        const price = Number(selected.price || 0);
                                        const quantity = Number(form.quantity || 0);
                                        let duration = 0;

                                        if (form.startDate && form.endDate) {
                                            const start = new Date(
                                                `${form.startDate}T00:00:00`
                                            );

                                            const end = new Date(
                                                `${form.endDate}T00:00:00`
                                            );

                                            if (end >= start) {
                                                duration = Math.floor(
                                                    (end - start) / 86400000
                                                ) + 1;
                                            }
                                        }

                                        const total =
                                            price * quantity * duration;

                                        return (
                                            <div
                                                style={{
                                                    fontSize: 13,
                                                    color: "#64748b",
                                                    marginTop: 6,
                                                    lineHeight: 1.8,
                                                }}
                                            >
                                                <p>
                                                    Giá thuê:{" "}
                                                    {price.toLocaleString("vi-VN")}{" "}
                                                    VNĐ/ngày/thiết bị
                                                </p>

                                                <p>
                                                    Thời gian thuê: {duration} ngày
                                                </p>

                                                <p>
                                                    Số lượng: {quantity} thiết bị
                                                </p>

                                                <p
                                                    style={{
                                                        fontWeight: 700,
                                                        color: "#2563eb",
                                                        fontSize: 15,
                                                    }}
                                                >
                                                    Tổng tiền dự kiến:{" "}
                                                    {total.toLocaleString("vi-VN")} VNĐ
                                                </p>
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* NGÀY THUÊ */}

                                <div className="assignment-form-group">
                                    <label>
                                        Ngày thuê
                                    </label>

                                    <input
                                        type="date"
                                        name="startDate"
                                        value={form.startDate}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                {/* NGÀY TRẢ */}

                                <div className="assignment-form-group full">
                                    <label>
                                        Ngày trả dự kiến
                                    </label>

                                    <input
                                        type="date"
                                        name="endDate"
                                        value={form.endDate}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                {/* GHI CHÚ */}

                                <div className="assignment-form-group full">
                                    <label>
                                        Ghi chú
                                    </label>

                                    <textarea
                                        name="note"
                                        rows="3"
                                        value={form.note}
                                        onChange={handleFormChange}
                                        placeholder="Nhập ghi chú..."
                                    />
                                </div>
                            </div>

                            {error && (
                                <div
                                    className="assignment-error"
                                    style={{
                                        marginTop: 20,
                                    }}
                                >
                                    {error}
                                </div>
                            )}

                            <div className="assignment-form-actions">

                                <button
                                    type="button"
                                    className="assignment-cancel-button"
                                    onClick={closeModal}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="assignment-submit-button"
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Đang xử lý..."
                                        : "Tạo phiếu thuê"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Rentals;