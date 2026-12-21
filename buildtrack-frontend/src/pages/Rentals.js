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
    const [detailLoading, setDetailLoading] = useState(false);

    // Modal từ chối gia hạn
    const [rejectExtRental, setRejectExtRental] = useState(null);
    const [rejectExtReason, setRejectExtReason] = useState("");
    const [rejectExtError, setRejectExtError] = useState("");

    const [form, setForm] = useState({
        customerId: "",
        deviceId: "",
        quantity: 1,
        startDate: "",
        endDate: "",
        note: "",
    });

    const [processingId, setProcessingId] = useState("");

    // =====================================
    // LẤY DỮ LIỆU
    // =====================================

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

        try {
            const [rentalRes, deviceRes, userRes] =
                await Promise.allSettled([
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

    const refreshDetailRental = async (rentalId) => {
        if (!rentalId) return;

        setDetailLoading(true);

        try {
            const res = await api.get(`/rentals/${rentalId}`);
            const fresh = res.data?.data || res.data;

            if (fresh && typeof fresh === "object") {
                setDetailRental((prev) =>
                    prev && getId(prev) === rentalId ? fresh : prev
                );
            }
        } catch (err) {
            // Giữ nguyên dữ liệu tạm từ danh sách nếu tải chi tiết lỗi
            console.error("Load rental detail error:", err);
        } finally {
            setDetailLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // =====================================
    // HÀM HỖ TRỢ DỮ LIỆU
    // =====================================

    const getId = (item) => {
        if (!item) return "";

        if (typeof item === "string") return item;

        return String(item._id || item.id || "");
    };

    const getRentalCode = (rental, index = 0) => {
        const id = getId(rental);

        return (
            rental.rentalCode ||
            rental.code ||
            rental.rentalId ||
            (id
                ? `BT${id.slice(-6).toUpperCase()}`
                : `PT${String(index + 1).padStart(3, "0")}`)
        );
    };

    // Lấy danh sách thiết bị trong phiếu thuê
    // Hỗ trợ cả cấu trúc mới và cấu trúc cũ
    const getOrderItems = (rental) => {
        if (Array.isArray(rental?.items) && rental.items.length > 0) {
            return rental.items;
        }

        // Tương thích dữ liệu phiếu thuê cũ
        if (rental?.deviceId) {
            return [
                {
                    deviceId: rental.deviceId,
                    quantity: rental.quantity || 1,
                    price: rental.price || 0,
                    totalPrice: rental.totalPrice || 0,
                },
            ];
        }

        return [];
    };

    // Lấy thông tin thiết bị của một dòng trong items
    const getDevice = (item) => {
        if (!item) return {};

        const deviceValue = item.deviceId || item.device;

        if (deviceValue && typeof deviceValue === "object") {
            return deviceValue;
        }

        const deviceId = getId(deviceValue);

        return devices.find(
            (device) => getId(device) === deviceId
        ) || {};
    };

    // Lấy tên thiết bị trong một dòng
    const getItemDeviceName = (item) => {
        const device = getDevice(item);

        return (
            device.name ||
            device.deviceName ||
            item.deviceName ||
            "Thiết bị"
        );
    };

    // Lấy mã thiết bị trong một dòng
    const getItemDeviceCode = (item) => {
        const device = getDevice(item);

        return (
            device.deviceCode ||
            device.code ||
            item.deviceCode ||
            "Chưa cập nhật"
        );
    };

    // Tổng số lượng thiết bị trong phiếu
    const getQuantity = (rental) => {
        return getOrderItems(rental).reduce(
            (total, item) =>
                total + Number(item.quantity || 0),
            0
        );
    };

    // Số loại thiết bị trong phiếu
    const getDeviceCount = (rental) => {
        return getOrderItems(rental).length;
    };

    // Danh sách tên thiết bị trong phiếu
    const getDeviceName = (rental) => {
        const items = getOrderItems(rental);

        if (items.length === 0) {
            return "Không xác định";
        }

        const names = items.map(getItemDeviceName);

        if (names.length <= 2) {
            return names.join(", ");
        }

        return `${names[0]}, ${names[1]} và ${names.length - 2} thiết bị khác`;
    };

    // Lấy thông tin người thuê
    const getCustomer = (rental) => {
        const customer =
            rental.customer ||
            rental.user ||
            rental.customerId ||
            rental.userId;

        if (customer && typeof customer === "object") {
            return customer;
        }

        const customerId = getId(customer);

        return users.find(
            (user) => getId(user) === customerId
        ) || {};
    };

    const getCustomerName = (rental) => {
        const customer = getCustomer(rental);

        return (
            customer.fullName ||
            customer.name ||
            customer.username ||
            customer.email ||
            rental.customerName ||
            rental.userName ||
            "Không xác định"
        );
    };

    // Lấy tên người xử lý/duyệt (approvedBy, extensionApprovedBy, processedBy)
    const getProcessedByName = (userField) => {
        if (!userField) return "--";

        if (typeof userField === "object") {
            return (
                userField.fullName ||
                userField.name ||
                userField.username ||
                userField.email ||
                "--"
            );
        }

        const found = users.find((u) => getId(u) === String(userField));
        if (found) {
            return found.fullName || found.name || found.email || "--";
        }

        return "--";
    };

    // Ngày bắt đầu thuê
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

    // Ngày trả dự kiến (ưu tiên expectedReturnDate từ backend)
    const getEndDate = (rental) => {
        if (rental.expectedReturnDate) return rental.expectedReturnDate;
        if (rental.endDate) return rental.endDate;
        if (rental.returnDate) return rental.returnDate;

        const startDate = rental.handoverDate || rental.startDate;

        if (startDate && rental.rentalDuration) {
            const date = new Date(startDate);

            date.setDate(
                date.getDate() + Number(rental.rentalDuration)
            );

            return date;
        }

        return "";
    };

    // Ngày trả mới dự kiến nếu duyệt yêu cầu gia hạn hiện tại
    const getProjectedEndDate = (rental) => {
        const extDays = Number(rental?.extensionDays || 0);
        if (extDays < 1) return "";

        if (rental.handoverDate && rental.rentalDuration) {
            const date = new Date(rental.handoverDate);
            if (!Number.isNaN(date.getTime())) {
                date.setDate(
                    date.getDate() +
                        Number(rental.rentalDuration) +
                        extDays
                );
                return date;
            }
        }

        const currentEnd = getEndDate(rental);
        if (currentEnd) {
            const date = new Date(currentEnd);
            if (!Number.isNaN(date.getTime())) {
                date.setDate(date.getDate() + extDays);
                return date;
            }
        }

        return "";
    };

    // Tiền phát sinh dự kiến cho yêu cầu gia hạn hiện tại
    const getExtensionExtraAmount = (rental) => {
        const extDays = Number(rental?.extensionDays || 0);
        if (extDays < 1) return 0;

        return getOrderItems(rental).reduce((total, item) => {
            const unitPrice = Number(
                item.price ?? getDevice(item).price ?? 0
            );
            const quantity = Number(item.quantity || 0);

            return total + unitPrice * quantity * extDays;
        }, 0);
    };

    // =====================================
    // TRẠNG THÁI
    // =====================================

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

    const normalizeExtensionStatus = (status) => {
        const value = String(status || "")
            .trim()
            .toLowerCase();

        if (!value || value === "none" || value.includes("không")) {
            return "none";
        }
        if (value.includes("pending") || value.includes("chờ")) {
            return "pending";
        }
        if (value.includes("approved") || value.includes("duyệt")) {
            return "approved";
        }
        if (value.includes("rejected") || value.includes("từ chối")) {
            return "rejected";
        }

        return value;
    };

    const isPendingExtension = (rental) => {
        const status = normalizeStatus(rental?.status);
        const extStatus = normalizeExtensionStatus(
            rental?.extensionStatus ||
                rental?.extensionRequestStatus ||
                ""
        );

        return (
            status === "active" &&
            (extStatus === "pending" || rental?.extensionRequested === true)
        );
    };

    const getExtensionStatusLabel = (status) => {
        const normalized = normalizeExtensionStatus(status);

        const labels = {
            none: "Không có",
            pending: "Chờ duyệt gia hạn",
            approved: "Đã duyệt gia hạn",
            rejected: "Từ chối gia hạn",
        };

        return labels[normalized] || status || "Không có";
    };

    const getExtensionBadgeStyle = (status) => {
        const normalized = normalizeExtensionStatus(status);

        if (normalized === "pending") {
            return {
                background: "#fef3c7",
                color: "#b45309",
                border: "1px solid #fcd34d",
            };
        }
        if (normalized === "approved") {
            return {
                background: "#dcfce7",
                color: "#15803d",
                border: "1px solid #86efac",
            };
        }
        if (normalized === "rejected") {
            return {
                background: "#fee2e2",
                color: "#dc2626",
                border: "1px solid #fca5a5",
            };
        }

        return {
            background: "#f1f5f9",
            color: "#475569",
            border: "1px solid #e2e8f0",
        };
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

        if (Number.isNaN(value.getTime())) {
            return String(date);
        }

        return value.toLocaleDateString("vi-VN");
    };

    const formatDateTime = (date) => {
        if (!date) return "--";

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) {
            return String(date);
        }

        return value.toLocaleString("vi-VN");
    };

    const formatPrice = (price) => {
        return (
            Number(price || 0).toLocaleString("vi-VN") +
            " VNĐ"
        );
    };

    // =====================================
    // THỐNG KÊ
    // =====================================

    const statistics = useMemo(() => {
        return {
            total: rentals.length,

            active: rentals.filter(
                (rental) =>
                    normalizeStatus(rental.status) === "active"
            ).length,

            returned: rentals.filter(
                (rental) =>
                    normalizeStatus(rental.status) === "returned"
            ).length,

            pending: rentals.filter((rental) => {
                const status = normalizeStatus(rental.status);

                return (
                    status === "pending" ||
                    status === "approved"
                );
            }).length,

            extensionPending: rentals.filter(isPendingExtension).length,
        };
    }, [rentals]);

    // =====================================
    // TÌM KIẾM VÀ LỌC
    // =====================================

    const filteredRentals = useMemo(() => {
        const keyword = search.toLowerCase().trim();

        return rentals.filter((rental) => {
            const code = getRentalCode(rental).toLowerCase();
            const customer = getCustomerName(rental).toLowerCase();

            const deviceNames = getOrderItems(rental)
                .map((item) => getItemDeviceName(item))
                .join(" ")
                .toLowerCase();

            const deviceCodes = getOrderItems(rental)
                .map((item) => getItemDeviceCode(item))
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                code.includes(keyword) ||
                customer.includes(keyword) ||
                deviceNames.includes(keyword) ||
                deviceCodes.includes(keyword);

            const status = normalizeStatus(rental.status);

            const matchesStatus =
                filterStatus === "all"
                    ? true
                    : filterStatus === "extension_pending"
                      ? isPendingExtension(rental)
                      : status === filterStatus;

            return matchesSearch && matchesStatus;
        });
    }, [rentals, search, filterStatus, devices, users]);

    // =====================================
    // MODAL
    // =====================================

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

    const openDetailModal = (rental) => {
        setDetailRental(rental);
        refreshDetailRental(getId(rental));
    };

    const closeDetailModal = () => {
        setDetailRental(null);
    };

    const openRejectExtensionModal = (rental) => {
        setRejectExtError("");
        setRejectExtReason("");
        setRejectExtRental(rental);
    };

    const closeRejectExtensionModal = () => {
        if (processingId) return;
        setRejectExtRental(null);
        setRejectExtReason("");
        setRejectExtError("");
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // =====================================
    // TẠO PHIẾU THUÊ
    // =====================================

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

        const quantity = Number(form.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
            setError("Số lượng thuê phải là số nguyên dương.");
            return;
        }

        const selectedDevice = devices.find(
            (device) => getId(device) === form.deviceId
        );

        if (!selectedDevice) {
            setError("Không tìm thấy thiết bị.");
            return;
        }

        const availableQuantity = Number(
            selectedDevice.quantity || 0
        );

        if (quantity > availableQuantity) {
            setError(
                "Số lượng thuê vượt quá số lượng thiết bị hiện có."
            );
            return;
        }

        const start = new Date(`${form.startDate}T00:00:00`);
        const end = new Date(`${form.endDate}T00:00:00`);

        const rentalDuration =
            Math.floor((end - start) / 86400000) + 1;

        if (
            !Number.isInteger(rentalDuration) ||
            rentalDuration < 1
        ) {
            setError("Thời gian thuê không hợp lệ.");
            return;
        }

        try {
            setLoading(true);

            // Gửi theo cấu trúc mới: một phiếu có items[]
            const payload = {
                customerId: form.customerId,
                userId: form.customerId,

                items: [
                    {
                        deviceId: form.deviceId,
                        quantity,
                    },
                ],

                rentalDuration,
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

    // =====================================
    // XỬ LÝ API
    // =====================================

    const performAction = async (
        rentalId,
        action,
        successMessage,
        payload = null
    ) => {
        if (!rentalId) return false;

        setError("");
        setSuccess("");
        setProcessingId(rentalId);

        try {
            if (payload !== null) {
                await api.post(`/rentals/${rentalId}/${action}`, payload);
            } else {
                await api.post(`/rentals/${rentalId}/${action}`);
            }

            setSuccess(successMessage);

            await loadData();

            if (getId(detailRental) === rentalId) {
                await refreshDetailRental(rentalId);
            }

            return true;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Không thể thực hiện thao tác."
            );
            return false;
        } finally {
            setProcessingId("");
        }
    };

    // =====================================
    // THAO TÁC PHIẾU THUÊ
    // =====================================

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
            "Xác nhận bàn giao toàn bộ thiết bị trong phiếu thuê?"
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
            "Xác nhận người thuê đã trả toàn bộ thiết bị?"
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

    // =====================================
    // XÓA PHIẾU THUÊ
    // =====================================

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

            if (getId(detailRental) === id) {
                closeDetailModal();
            }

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

    // =====================================
    // GIA HẠN
    // =====================================

    const handleApproveExtension = (rental) => {
        const extDays = Number(rental?.extensionDays || 0);
        const projectedEnd = getProjectedEndDate(rental);
        const extraAmount = getExtensionExtraAmount(rental);

        const message =
            `Duyệt gia hạn thêm ${extDays} ngày cho phiếu ${getRentalCode(rental)}?\n` +
            (projectedEnd
                ? `Ngày trả mới dự kiến: ${formatDate(projectedEnd)}\n`
                : "") +
            `Tiền phát sinh dự kiến: +${formatPrice(extraAmount)}`;

        const confirmed = window.confirm(message);

        if (!confirmed) return;

        performAction(
            getId(rental),
            "extension/approve",
            "Đã duyệt yêu cầu gia hạn."
        );
    };

    const handleSubmitRejectExtension = async (e) => {
        e.preventDefault();
        if (!rejectExtRental) return;

        setRejectExtError("");
        const rentalId = getId(rejectExtRental);
        const reason = rejectExtReason.trim();

        const ok = await performAction(
            rentalId,
            "extension/reject",
            "Đã từ chối yêu cầu gia hạn.",
            { reason }
        );

        if (ok) {
            setRejectExtRental(null);
            setRejectExtReason("");
        } else {
            setRejectExtError(
                "Không thể từ chối gia hạn. Vui lòng kiểm tra thông báo lỗi."
            );
        }
    };

    // =====================================
    // HIỂN THỊ NÚT THAO TÁC
    // =====================================

    const renderActions = (rental) => {
        const status = normalizeStatus(rental.status);
        const id = getId(rental);

        const isProcessing = processingId === id;
        const hasPendingExt = isPendingExtension(rental);

        return (
            <div
                style={{
                    display: "flex",
                    gap: 6,
                    flexWrap: "wrap",
                    alignItems: "center",
                }}
            >
                <button
                    className="assignment-return-button"
                    title="Xem chi tiết phiếu thuê"
                    onClick={() => openDetailModal(rental)}
                    style={{
                        background: "#eff6ff",
                        color: "#2563eb",
                    }}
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

                {hasPendingExt && (
                    <>
                        <button
                            className="assignment-return-button"
                            title={`Duyệt gia hạn (+${rental.extensionDays || 0} ngày)`}
                            disabled={isProcessing}
                            onClick={() => handleApproveExtension(rental)}
                            style={{
                                background: "#e8f8ef",
                                color: "#15803d",
                                border: "1px solid #86efac",
                                width: "auto",
                                padding: "0 8px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                fontSize: 12,
                                fontWeight: 600,
                            }}
                        >
                            <Check size={14} />
                            GH
                        </button>

                        <button
                            className="assignment-return-button"
                            title="Từ chối gia hạn"
                            disabled={isProcessing}
                            onClick={() => openRejectExtensionModal(rental)}
                            style={{
                                background: "#fee2e2",
                                color: "#dc2626",
                                border: "1px solid #fca5a5",
                                width: "auto",
                                padding: "0 8px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                fontSize: 12,
                                fontWeight: 600,
                            }}
                        >
                            <X size={14} />
                            GH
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

    // =====================================
    // GIAO DIỆN
    // =====================================

    const detailExtStatus = normalizeExtensionStatus(
        detailRental?.extensionStatus
    );
    const hasExtensionInfo =
        detailRental &&
        (detailExtStatus !== "none" ||
            Number(detailRental.extensionDays || 0) > 0 ||
            Boolean(detailRental.extensionReason) ||
            Boolean(detailRental.extensionRejectReason));
    const detailHistory = Array.isArray(detailRental?.extensionHistory)
        ? detailRental.extensionHistory
        : [];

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

                    {/* THỐNG KÊ */}
                    <div className="assignment-stat-grid">
                        <div className="assignment-stat-card">
                            <div>
                                <span>Tổng phiếu thuê</span>
                                <h2>{statistics.total}</h2>
                            </div>

                            <ClipboardList className="assignment-stat-icon blue" />
                        </div>

                        <div className="assignment-stat-card">
                            <div>
                                <span>Đang thuê</span>
                                <h2>{statistics.active}</h2>

                                {statistics.extensionPending > 0 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFilterStatus("extension_pending")
                                        }
                                        style={{
                                            marginTop: 4,
                                            padding: "2px 8px",
                                            fontSize: 12,
                                            fontWeight: 600,
                                            borderRadius: 999,
                                            border: "1px solid #fcd34d",
                                            background: "#fef3c7",
                                            color: "#b45309",
                                            cursor: "pointer",
                                        }}
                                    >
                                        {statistics.extensionPending} chờ duyệt gia hạn
                                    </button>
                                )}
                            </div>

                            <Clock className="assignment-stat-icon orange" />
                        </div>

                        <div className="assignment-stat-card">
                            <div>
                                <span>Đã trả</span>
                                <h2>{statistics.returned}</h2>
                            </div>

                            <CheckCircle className="assignment-stat-icon green" />
                        </div>

                        <div className="assignment-stat-card">
                            <div>
                                <span>Chờ xác nhận</span>
                                <h2>{statistics.pending}</h2>
                            </div>

                            <ClipboardCheck className="assignment-stat-icon purple" />
                        </div>
                    </div>

                    {/* TÌM KIẾM */}
                    <div className="assignment-filter-panel">
                        <div className="assignment-search">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Tìm mã phiếu, người thuê hoặc thiết bị..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="pending">Chờ xác nhận</option>
                            <option value="approved">Đã duyệt</option>
                            <option value="active">Đang thuê</option>
                            <option value="extension_pending">
                                Chờ duyệt gia hạn ({statistics.extensionPending})
                            </option>
                            <option value="returned">Đã trả</option>
                            <option value="rejected">Từ chối</option>
                            <option value="cancelled">Đã hủy</option>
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

                    {/* DANH SÁCH PHIẾU THUÊ */}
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
                                        filteredRentals.map((rental, index) => {
                                            const status = normalizeStatus(
                                                rental.status
                                            );
                                            const hasPendingExt =
                                                isPendingExtension(rental);

                                            return (
                                                <tr key={getId(rental) || index}>
                                                    <td>{index + 1}</td>

                                                    <td>
                                                        <span className="assignment-code">
                                                            {getRentalCode(rental, index)}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {getCustomerName(rental)}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {getDeviceName(rental)}
                                                        </strong>

                                                        {getDeviceCount(rental) > 1 && (
                                                            <div
                                                                style={{
                                                                    fontSize: 12,
                                                                    color: "#64748b",
                                                                    marginTop: 4,
                                                                }}
                                                            >
                                                                {getDeviceCount(rental)} loại thiết bị
                                                            </div>
                                                        )}
                                                    </td>

                                                    <td>
                                                        {getQuantity(rental)}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            getStartDate(rental)
                                                        )}
                                                    </td>

                                                    <td>
                                                        {formatDate(
                                                            getEndDate(rental)
                                                        )}
                                                    </td>

                                                    <td>
                                                        <div
                                                            style={{
                                                                display: "flex",
                                                                flexDirection: "column",
                                                                alignItems: "flex-start",
                                                                gap: 6,
                                                            }}
                                                        >
                                                            <span
                                                                className={`assignment-status ${getStatusClass(status)}`}
                                                            >
                                                                {getStatusLabel(status)}
                                                            </span>

                                                            {hasPendingExt && (
                                                                <span
                                                                    title={
                                                                        rental.extensionReason ||
                                                                        "Đang chờ duyệt gia hạn"
                                                                    }
                                                                    style={{
                                                                        ...getExtensionBadgeStyle("pending"),
                                                                        padding: "3px 8px",
                                                                        borderRadius: 999,
                                                                        fontSize: 11,
                                                                        fontWeight: 600,
                                                                        whiteSpace: "nowrap",
                                                                    }}
                                                                >
                                                                    Gia hạn +{rental.extensionDays || 0} ngày
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td>
                                                        {renderActions(rental)}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </main>

            {/* =====================================
                MODAL CHI TIẾT PHIẾU THUÊ
            ===================================== */}
            {detailRental && (
                <div
                    className="assignment-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            closeDetailModal();
                        }
                    }}
                >
                    <div
                        className="assignment-modal"
                        style={{ maxWidth: 820 }}
                    >
                        <div className="assignment-modal-header">
                            <div>
                                <h2>Chi tiết phiếu thuê</h2>
                                <p>{getRentalCode(detailRental)}</p>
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
                                    <strong>Mã phiếu:</strong>
                                    <p>{getRentalCode(detailRental)}</p>
                                </div>

                                <div>
                                    <strong>Người thuê:</strong>
                                    <p>{getCustomerName(detailRental)}</p>
                                </div>

                                <div>
                                    <strong>Tổng số loại thiết bị:</strong>
                                    <p>{getDeviceCount(detailRental)} loại</p>
                                </div>

                                <div>
                                    <strong>Tổng số lượng:</strong>
                                    <p>{getQuantity(detailRental)} thiết bị</p>
                                </div>

                                <div>
                                    <strong>Ngày thuê:</strong>
                                    <p>{formatDate(getStartDate(detailRental))}</p>
                                </div>

                                <div>
                                    <strong>Ngày hẹn trả dự kiến:</strong>
                                    <p>{formatDate(getEndDate(detailRental))}</p>
                                </div>

                                <div>
                                    <strong>Thời hạn thuê:</strong>
                                    <p>
                                        {detailRental.rentalDuration || 0} ngày
                                    </p>
                                </div>

                                <div>
                                    <strong>Trạng thái:</strong>
                                    <p>
                                        <span
                                            className={`assignment-status ${getStatusClass(detailRental.status)}`}
                                        >
                                            {getStatusLabel(detailRental.status)}
                                        </span>
                                    </p>
                                </div>

                                <div>
                                    <strong>Ngày bàn giao:</strong>
                                    <p>
                                        {formatDate(detailRental.handoverDate)}
                                    </p>
                                </div>

                                <div>
                                    <strong>Ngày hoàn trả thực tế:</strong>
                                    <p>
                                        {formatDate(detailRental.actualReturnDate)}
                                    </p>
                                </div>

                                <div>
                                    <strong>Ngày tạo phiếu:</strong>
                                    <p>{formatDate(detailRental.createdAt)}</p>
                                </div>

                                <div>
                                    <strong>Trạng thái gia hạn:</strong>
                                    <p style={{ marginTop: 4 }}>
                                        <span
                                            style={{
                                                ...getExtensionBadgeStyle(
                                                    detailRental.extensionStatus
                                                ),
                                                padding: "3px 10px",
                                                borderRadius: 999,
                                                fontSize: 12,
                                                fontWeight: 600,
                                                display: "inline-block",
                                            }}
                                        >
                                            {getExtensionStatusLabel(
                                                detailRental.extensionStatus
                                            )}
                                        </span>
                                    </p>
                                </div>

                                <div>
                                    <strong>Người duyệt phiếu:</strong>
                                    <p>
                                        {getProcessedByName(
                                            detailRental.approvedBy
                                        )}
                                    </p>
                                </div>
                            </div>

                            {/* THÔNG TIN GIA HẠN GẦN NHẤT */}
                            {hasExtensionInfo && (
                                <div
                                    style={{
                                        marginTop: 20,
                                        padding: 16,
                                        borderRadius: 10,
                                        ...getExtensionBadgeStyle(
                                            detailRental.extensionStatus
                                        ),
                                    }}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            flexWrap: "wrap",
                                            gap: 10,
                                            marginBottom: 10,
                                        }}
                                    >
                                        <strong>
                                            {detailExtStatus === "pending"
                                                ? "Yêu cầu gia hạn đang chờ xử lý"
                                                : "Thông tin gia hạn gần nhất"}
                                        </strong>

                                        <span>
                                            <strong>
                                                +{detailRental.extensionDays || 0} ngày
                                            </strong>
                                        </span>
                                    </div>

                                    <div
                                        style={{
                                            display: "grid",
                                            gridTemplateColumns:
                                                "repeat(auto-fit, minmax(220px, 1fr))",
                                            gap: 10,
                                            fontSize: 14,
                                        }}
                                    >
                                        <div>
                                            <strong>Lý do khách gửi:</strong>{" "}
                                            {detailRental.extensionReason ||
                                                "Không có"}
                                        </div>

                                        {detailExtStatus === "pending" && (
                                            <>
                                                <div>
                                                    <strong>
                                                        Ngày trả mới dự kiến:
                                                    </strong>{" "}
                                                    {formatDate(
                                                        getProjectedEndDate(
                                                            detailRental
                                                        )
                                                    )}
                                                </div>

                                                <div>
                                                    <strong>
                                                        Tiền phát sinh dự kiến:
                                                    </strong>{" "}
                                                    +
                                                    {formatPrice(
                                                        getExtensionExtraAmount(
                                                            detailRental
                                                        )
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        {detailExtStatus === "rejected" && (
                                            <div>
                                                <strong>Lý do từ chối:</strong>{" "}
                                                {detailRental.extensionRejectReason ||
                                                    "Không ghi rõ"}
                                            </div>
                                        )}

                                        {(detailExtStatus === "approved" ||
                                            detailExtStatus === "rejected") && (
                                            <>
                                                <div>
                                                    <strong>Người xử lý:</strong>{" "}
                                                    {getProcessedByName(
                                                        detailRental.extensionApprovedBy
                                                    )}
                                                </div>

                                                <div>
                                                    <strong>Thời gian xử lý:</strong>{" "}
                                                    {formatDateTime(
                                                        detailRental.extensionApprovedAt
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {isPendingExtension(detailRental) && (
                                        <div
                                            style={{
                                                display: "flex",
                                                gap: 10,
                                                marginTop: 14,
                                                flexWrap: "wrap",
                                            }}
                                        >
                                            <button
                                                type="button"
                                                disabled={
                                                    processingId ===
                                                    getId(detailRental)
                                                }
                                                onClick={() =>
                                                    handleApproveExtension(
                                                        detailRental
                                                    )
                                                }
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: 6,
                                                    padding: "8px 14px",
                                                    borderRadius: 8,
                                                    border: "none",
                                                    background: "#15803d",
                                                    color: "#ffffff",
                                                    fontWeight: 600,
                                                    cursor: "pointer",
                                                }}
                                            >
                                                <Check size={16} />
                                                Duyệt gia hạn
                                            </button>

                                            <button
                                                type="button"
                                                disabled={
                                                    processingId ===
                                                    getId(detailRental)
                                                }
                                                onClick={() =>
                                                    openRejectExtensionModal(
                                                        detailRental
                                                    )
                                                }
                                                style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: 6,
                                                    padding: "8px 14px",
                                                    borderRadius: 8,
                                                    border: "none",
                                                    background: "#dc2626",
                                                    color: "#ffffff",
                                                    fontWeight: 600,
                                                    cursor: "pointer",
                                                }}
                                            >
                                                <X size={16} />
                                                Từ chối gia hạn
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* DANH SÁCH THIẾT BỊ */}
                            <div style={{ marginTop: 24 }}>
                                <h3 style={{ marginBottom: 12 }}>
                                    Danh sách thiết bị trong phiếu
                                </h3>

                                <div
                                    style={{
                                        overflowX: "auto",
                                        border: "1px solid #e2e8f0",
                                        borderRadius: 8,
                                    }}
                                >
                                    <table
                                        style={{
                                            width: "100%",
                                            borderCollapse: "collapse",
                                            minWidth: 520,
                                        }}
                                    >
                                        <thead>
                                            <tr style={{ background: "#f1f5f9" }}>
                                                <th style={{ padding: 12, textAlign: "left" }}>
                                                    Thiết bị
                                                </th>

                                                <th style={{ padding: 12, textAlign: "left" }}>
                                                    Mã thiết bị
                                                </th>

                                                <th style={{ padding: 12, textAlign: "center" }}>
                                                    Số lượng
                                                </th>

                                                <th style={{ padding: 12, textAlign: "right" }}>
                                                    Đơn giá/ngày
                                                </th>

                                                <th style={{ padding: 12, textAlign: "right" }}>
                                                    Thành tiền
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {getOrderItems(detailRental).map(
                                                (item, index) => (
                                                    <tr
                                                        key={
                                                            item._id ||
                                                            getId(item.deviceId) ||
                                                            index
                                                        }
                                                        style={{
                                                            borderTop: "1px solid #e2e8f0",
                                                        }}
                                                    >
                                                        <td style={{ padding: 12 }}>
                                                            <strong>
                                                                {getItemDeviceName(item)}
                                                            </strong>
                                                        </td>

                                                        <td style={{ padding: 12 }}>
                                                            {getItemDeviceCode(item)}
                                                        </td>

                                                        <td
                                                            style={{
                                                                padding: 12,
                                                                textAlign: "center",
                                                            }}
                                                        >
                                                            {item.quantity || 0}
                                                        </td>

                                                        <td
                                                            style={{
                                                                padding: 12,
                                                                textAlign: "right",
                                                            }}
                                                        >
                                                            {formatPrice(item.price)}
                                                        </td>

                                                        <td
                                                            style={{
                                                                padding: 12,
                                                                textAlign: "right",
                                                            }}
                                                        >
                                                            {formatPrice(item.totalPrice)}
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* LỊCH SỬ GIA HẠN */}
                            <div style={{ marginTop: 24 }}>
                                <h3 style={{ marginBottom: 12 }}>
                                    Lịch sử gia hạn{" "}
                                    {detailLoading && (
                                        <span
                                            style={{
                                                fontSize: 12,
                                                fontWeight: 400,
                                                color: "#64748b",
                                            }}
                                        >
                                            (Đang cập nhật...)
                                        </span>
                                    )}
                                </h3>

                                {detailHistory.length === 0 ? (
                                    <p
                                        style={{
                                            fontSize: 14,
                                            color: "#64748b",
                                        }}
                                    >
                                        Chưa có lịch sử gia hạn.
                                    </p>
                                ) : (
                                    <div
                                        style={{
                                            overflowX: "auto",
                                            border: "1px solid #e2e8f0",
                                            borderRadius: 8,
                                        }}
                                    >
                                        <table
                                            style={{
                                                width: "100%",
                                                borderCollapse: "collapse",
                                                minWidth: 640,
                                            }}
                                        >
                                            <thead>
                                                <tr style={{ background: "#f1f5f9" }}>
                                                    <th style={{ padding: 10, textAlign: "center" }}>
                                                        Lần
                                                    </th>
                                                    <th style={{ padding: 10, textAlign: "center" }}>
                                                        Số ngày
                                                    </th>
                                                    <th style={{ padding: 10, textAlign: "right" }}>
                                                        Phát sinh
                                                    </th>
                                                    <th style={{ padding: 10, textAlign: "left" }}>
                                                        Lý do / Ghi chú
                                                    </th>
                                                    <th style={{ padding: 10, textAlign: "center" }}>
                                                        Kết quả
                                                    </th>
                                                    <th style={{ padding: 10, textAlign: "left" }}>
                                                        Người xử lý
                                                    </th>
                                                    <th style={{ padding: 10, textAlign: "left" }}>
                                                        Thời gian
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {detailHistory.map(
                                                    (entry, idx) => (
                                                        <tr
                                                            key={entry._id || idx}
                                                            style={{
                                                                borderTop:
                                                                    "1px solid #e2e8f0",
                                                                fontSize: 13,
                                                            }}
                                                        >
                                                            <td
                                                                style={{
                                                                    padding: 10,
                                                                    textAlign: "center",
                                                                }}
                                                            >
                                                                {idx + 1}
                                                            </td>
                                                            <td
                                                                style={{
                                                                    padding: 10,
                                                                    textAlign: "center",
                                                                    fontWeight: 600,
                                                                }}
                                                            >
                                                                +{entry.days || 0} ngày
                                                            </td>
                                                            <td
                                                                style={{
                                                                    padding: 10,
                                                                    textAlign: "right",
                                                                }}
                                                            >
                                                                {entry.status === "Approved"
                                                                    ? `+${formatPrice(entry.extraAmount)}`
                                                                    : "--"}
                                                            </td>
                                                            <td style={{ padding: 10 }}>
                                                                <div>
                                                                    {entry.reason || "--"}
                                                                </div>
                                                                {entry.rejectReason && (
                                                                    <div
                                                                        style={{
                                                                            color: "#dc2626",
                                                                            marginTop: 4,
                                                                            fontSize: 12,
                                                                        }}
                                                                    >
                                                                        Từ chối:{" "}
                                                                        {entry.rejectReason}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td
                                                                style={{
                                                                    padding: 10,
                                                                    textAlign: "center",
                                                                }}
                                                            >
                                                                <span
                                                                    style={{
                                                                        ...getExtensionBadgeStyle(
                                                                            entry.status
                                                                        ),
                                                                        padding: "2px 8px",
                                                                        borderRadius: 999,
                                                                        fontSize: 11,
                                                                        fontWeight: 600,
                                                                        whiteSpace: "nowrap",
                                                                    }}
                                                                >
                                                                    {entry.status === "Approved"
                                                                        ? "Đã duyệt"
                                                                        : "Từ chối"}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: 10 }}>
                                                                {getProcessedByName(
                                                                    entry.processedBy
                                                                )}
                                                            </td>
                                                            <td style={{ padding: 10 }}>
                                                                {formatDateTime(
                                                                    entry.processedAt
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            {/* THÔNG TIN GIÁ */}
                            <div
                                style={{
                                    marginTop: 20,
                                    padding: 16,
                                    background: "#f8fafc",
                                    borderRadius: 8,
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        gap: 12,
                                        marginBottom: 8,
                                    }}
                                >
                                    <strong>Thời hạn thuê:</strong>
                                    <span>
                                        {detailRental.rentalDuration || 0} ngày
                                    </span>
                                </div>

                                <div
                                    style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        gap: 12,
                                        fontSize: 17,
                                    }}
                                >
                                    <strong>Tổng tiền thuê:</strong>

                                    <strong style={{ color: "#2563eb" }}>
                                        {formatPrice(detailRental.totalPrice)}
                                    </strong>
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

            {/* =====================================
                MODAL TỪ CHỐI GIA HẠN
            ===================================== */}
            {rejectExtRental && (
                <div
                    className="assignment-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            closeRejectExtensionModal();
                        }
                    }}
                >
                    <div
                        className="assignment-modal"
                        style={{ maxWidth: 480 }}
                    >
                        <div className="assignment-modal-header">
                            <div>
                                <h2>Từ chối gia hạn</h2>
                                <p>
                                    Phiếu {getRentalCode(rejectExtRental)} —{" "}
                                    {getCustomerName(rejectExtRental)}
                                </p>
                            </div>

                            <button
                                className="assignment-modal-close"
                                onClick={closeRejectExtensionModal}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitRejectExtension}>
                            <div
                                style={{
                                    padding: "0 20px 10px",
                                    fontSize: 14,
                                    color: "#334155",
                                    lineHeight: 1.6,
                                }}
                            >
                                <p>
                                    <strong>Số ngày xin gia hạn:</strong>{" "}
                                    +{rejectExtRental.extensionDays || 0} ngày
                                </p>
                                <p>
                                    <strong>Lý do khách gửi:</strong>{" "}
                                    {rejectExtRental.extensionReason ||
                                        "Không có"}
                                </p>
                            </div>

                            <div className="assignment-form-grid">
                                <div className="assignment-form-group full">
                                    <label>
                                        Lý do từ chối gia hạn (không bắt buộc)
                                    </label>
                                    <textarea
                                        rows="3"
                                        value={rejectExtReason}
                                        onChange={(e) =>
                                            setRejectExtReason(e.target.value)
                                        }
                                        placeholder="Ví dụ: Thiết bị đã có lịch đặt thuê tiếp theo..."
                                    />
                                </div>
                            </div>

                            {rejectExtError && (
                                <div
                                    className="assignment-error"
                                    style={{ margin: "12px 20px 0" }}
                                >
                                    {rejectExtError}
                                </div>
                            )}

                            <div className="assignment-form-actions">
                                <button
                                    type="button"
                                    className="assignment-cancel-button"
                                    onClick={closeRejectExtensionModal}
                                    disabled={
                                        processingId === getId(rejectExtRental)
                                    }
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="assignment-submit-button"
                                    disabled={
                                        processingId === getId(rejectExtRental)
                                    }
                                    style={{
                                        background: "#dc2626",
                                    }}
                                >
                                    {processingId === getId(rejectExtRental)
                                        ? "Đang xử lý..."
                                        : "Xác nhận từ chối"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* =====================================
                MODAL TẠO PHIẾU THUÊ
            ===================================== */}
            {showModal && (
                <div
                    className="assignment-modal-overlay"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="assignment-modal">
                        <div className="assignment-modal-header">
                            <div>
                                <h2>Tạo phiếu thuê</h2>
                                <p>Nhập thông tin thuê thiết bị.</p>
                            </div>

                            <button
                                className="assignment-modal-close"
                                onClick={closeModal}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateRental}>
                            <div className="assignment-form-grid">

                                {/* NGƯỜI THUÊ */}
                                <div className="assignment-form-group full">
                                    <label>Người thuê</label>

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
                                                const role = String(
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
                                    <label>Thiết bị</label>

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
                                                const status = String(
                                                    device.status || ""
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
                                                    {device.name ||
                                                        device.deviceName ||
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
                                    <label>Số lượng thuê</label>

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
                                            (device) =>
                                                getId(device) === form.deviceId
                                        );

                                        if (!selected) return null;

                                        const price = Number(
                                            selected.price || 0
                                        );

                                        const quantity = Number(
                                            form.quantity || 0
                                        );

                                        let duration = 0;

                                        if (form.startDate && form.endDate) {
                                            const start = new Date(
                                                `${form.startDate}T00:00:00`
                                            );

                                            const end = new Date(
                                                `${form.endDate}T00:00:00`
                                            );

                                            if (end >= start) {
                                                duration =
                                                    Math.floor(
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
                                                    {formatPrice(price)}
                                                    /ngày/thiết bị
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
                                                    {formatPrice(total)}
                                                </p>
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* NGÀY THUÊ */}
                                <div className="assignment-form-group">
                                    <label>Ngày thuê</label>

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
                                    <label>Ngày trả dự kiến</label>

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
                                    <label>Ghi chú</label>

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
                                    style={{ marginTop: 20 }}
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
