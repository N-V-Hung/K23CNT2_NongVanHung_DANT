import React, { useEffect, useState } from "react";
import CustomerSidebar from "../../components/CustomerSidebar";
import api from "../../services/api";
import "../../styles/customer/Orders.css";

function Orders() {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [actionMessage, setActionMessage] = useState("");
    const [actionError, setActionError] = useState("");
    const [processingId, setProcessingId] = useState("");

    // Modal gửi yêu cầu gia hạn
    const [extensionOrder, setExtensionOrder] = useState(null);
    const [extensionDays, setExtensionDays] = useState("1");
    const [extensionReason, setExtensionReason] = useState("");
    const [extensionError, setExtensionError] = useState("");

    // Lấy danh sách phiếu thuê từ Backend
    const loadOrders = async () => {
        try {
            setError("");

            const response = await api.get("/rentals");

            if (response.data.success) {
                setOrders(response.data.data || []);
            } else {
                setOrders([]);
                setError("Không thể tải danh sách đơn thuê.");
            }
        } catch (err) {
            console.error("Lỗi tải đơn thuê:", err);

            setError(
                err.response?.data?.message ||
                "Không thể tải đơn thuê. Vui lòng đăng nhập lại và thử lại."
            );
        } finally {
            setLoading(false);
        }
    };

    const refreshOrderDetail = async (orderId) => {
        if (!orderId) return;

        setDetailLoading(true);

        try {
            const response = await api.get(`/rentals/${orderId}`);
            const fresh = response.data?.data || response.data;

            if (fresh && typeof fresh === "object") {
                setSelectedOrder((prev) =>
                    prev && prev._id === orderId ? fresh : prev
                );
            }
        } catch (err) {
            console.error("Lỗi tải chi tiết đơn thuê:", err);
        } finally {
            setDetailLoading(false);
        }
    };

    useEffect(() => {
        loadOrders();

        const handleUpdate = () => loadOrders();

        window.addEventListener("ordersUpdated", handleUpdate);

        return () => {
            window.removeEventListener("ordersUpdated", handleUpdate);
        };
    }, []);

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("vi-VN") + " VNĐ";
    };

    const formatDate = (date) => {
        if (!date) return "Chưa cập nhật";

        const value = new Date(date);
        if (Number.isNaN(value.getTime())) return "Chưa cập nhật";

        return value.toLocaleDateString("vi-VN");
    };

    const formatDateTime = (date) => {
        if (!date) return "Chưa cập nhật";

        const value = new Date(date);
        if (Number.isNaN(value.getTime())) return "Chưa cập nhật";

        return value.toLocaleString("vi-VN");
    };

    // Hiển thị trạng thái đơn thuê
    const getStatus = (status) => {
        const statuses = {
            Pending: {
                text: "Chờ xác nhận",
                className: "pending"
            },
            Approved: {
                text: "Đã xác nhận",
                className: "confirmed"
            },
            Rejected: {
                text: "Bị từ chối",
                className: "cancelled"
            },
            Rented: {
                text: "Đang thuê",
                className: "renting"
            },
            Returned: {
                text: "Hoàn thành",
                className: "completed"
            },
            Cancelled: {
                text: "Đã hủy",
                className: "cancelled"
            }
        };

        return statuses[status] || {
            text: status || "Không xác định",
            className: "pending"
        };
    };

    // Hiển thị trạng thái gia hạn
    const getExtensionStatusInfo = (extensionStatus) => {
        const map = {
            Pending: {
                text: "Chờ duyệt gia hạn",
                style: {
                    background: "#fef3c7",
                    color: "#b45309",
                    border: "1px solid #fcd34d"
                }
            },
            Approved: {
                text: "Đã duyệt gia hạn",
                style: {
                    background: "#dcfce7",
                    color: "#15803d",
                    border: "1px solid #86efac"
                }
            },
            Rejected: {
                text: "Từ chối gia hạn",
                style: {
                    background: "#fee2e2",
                    color: "#dc2626",
                    border: "1px solid #fca5a5"
                }
            },
            None: {
                text: "Không có",
                style: {
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #e2e8f0"
                }
            }
        };

        return map[extensionStatus] || map.None;
    };

    const getProcessedByName = (userField) => {
        if (!userField) return "--";
        if (typeof userField === "object") {
            return (
                userField.fullName ||
                userField.name ||
                userField.email ||
                "Quản trị viên"
            );
        }
        return "Quản trị viên";
    };

    // Lấy danh sách thiết bị trong một đơn thuê
    // Hỗ trợ cả dữ liệu mới và dữ liệu cũ
    const getOrderItems = (order) => {
        if (Array.isArray(order.items) && order.items.length > 0) {
            return order.items;
        }

        // Tương thích với đơn thuê cũ chỉ có một thiết bị
        if (order.deviceId) {
            return [{
                deviceId: order.deviceId,
                quantity: order.quantity || 0,
                price: order.price || 0,
                totalPrice: order.totalPrice || 0
            }];
        }

        return [];
    };

    // Lấy thông tin thiết bị
    const getDevice = (item) => {
        return item.deviceId && typeof item.deviceId === "object"
            ? item.deviceId
            : null;
    };

    // Tổng số lượng thiết bị trong đơn
    const getTotalQuantity = (order) => {
        return getOrderItems(order).reduce(
            (total, item) => total + Number(item.quantity || 0),
            0
        );
    };

    // Số loại thiết bị trong đơn
    const getDeviceCount = (order) => {
        return getOrderItems(order).length;
    };

    // Danh sách tên thiết bị
    const getDeviceNames = (order) => {
        const items = getOrderItems(order);

        if (items.length === 0) return "Chưa có thiết bị";

        const names = items.map((item) => {
            const device = getDevice(item);
            return device?.name || "Thiết bị";
        });

        if (names.length <= 2) {
            return names.join(", ");
        }

        return `${names[0]}, ${names[1]} và ${names.length - 2} thiết bị khác`;
    };

    const getOrderCode = (order) => {
        const id = order._id || "";
        return `BT${String(id).slice(-6).toUpperCase()}`;
    };

    // Ngày hẹn trả dự kiến (ưu tiên expectedReturnDate từ backend)
    const getExpectedReturnDate = (order) => {
        if (!order) return null;
        if (order.expectedReturnDate) return order.expectedReturnDate;

        if (order.handoverDate && order.rentalDuration) {
            const date = new Date(order.handoverDate);
            if (!Number.isNaN(date.getTime())) {
                date.setDate(date.getDate() + Number(order.rentalDuration));
                return date;
            }
        }

        return null;
    };

    // Ngày hẹn trả mới dự kiến nếu cộng thêm extraDays
    const getProjectedReturnDate = (order, extraDays) => {
        const days = Number(extraDays || 0);
        if (!order || !Number.isInteger(days) || days < 1) return null;

        if (order.handoverDate && order.rentalDuration) {
            const date = new Date(order.handoverDate);
            if (!Number.isNaN(date.getTime())) {
                date.setDate(
                    date.getDate() + Number(order.rentalDuration) + days
                );
                return date;
            }
        }

        const currentExpected = getExpectedReturnDate(order);
        if (currentExpected) {
            const date = new Date(currentExpected);
            if (!Number.isNaN(date.getTime())) {
                date.setDate(date.getDate() + days);
                return date;
            }
        }

        return null;
    };

    // Tổng đơn giá thuê 1 ngày của cả đơn
    const getDailyTotalPrice = (order) => {
        if (!order) return 0;

        return getOrderItems(order).reduce((total, item) => {
            const device = getDevice(item);
            const unitPrice = Number(item.price ?? device?.price ?? 0);
            const quantity = Number(item.quantity || 0);

            return total + unitPrice * quantity;
        }, 0);
    };

    const canRequestExtension = (order) => {
        return (
            order?.status === "Rented" &&
            order?.extensionStatus !== "Pending"
        );
    };

    const canCancelExtension = (order) => {
        return (
            order?.status === "Rented" &&
            order?.extensionStatus === "Pending"
        );
    };

    // =====================================
    // MỞ CHI TIẾT / GIA HẠN
    // =====================================

    const openOrderDetail = (order) => {
        setSelectedOrder(order);
        refreshOrderDetail(order._id);
    };

    const openExtensionModal = (order) => {
        setActionMessage("");
        setActionError("");
        setExtensionError("");
        setExtensionDays("1");
        setExtensionReason("");
        setExtensionOrder(order);
    };

    const closeExtensionModal = () => {
        if (processingId) return;
        setExtensionOrder(null);
        setExtensionDays("1");
        setExtensionReason("");
        setExtensionError("");
    };

    const handleSubmitExtension = async (e) => {
        e.preventDefault();
        if (!extensionOrder) return;

        setExtensionError("");
        setActionMessage("");
        setActionError("");

        const days = Number(extensionDays);
        if (!Number.isInteger(days) || days < 1) {
            setExtensionError("Số ngày gia hạn phải là số nguyên dương.");
            return;
        }

        const reason = extensionReason.trim();
        if (!reason) {
            setExtensionError("Vui lòng nhập lý do gia hạn.");
            return;
        }

        const orderId = extensionOrder._id;
        setProcessingId(orderId);

        try {
            const response = await api.post(
                `/rentals/${orderId}/extension`,
                {
                    extensionDays: days,
                    reason
                }
            );

            if (response.data?.success === false) {
                setExtensionError(
                    response.data?.message || "Không thể gửi yêu cầu gia hạn."
                );
                return;
            }

            setActionMessage(
                `Đã gửi yêu cầu gia hạn +${days} ngày cho đơn ${getOrderCode(extensionOrder)}. Vui lòng chờ quản trị viên duyệt.`
            );

            setExtensionOrder(null);
            setExtensionDays("1");
            setExtensionReason("");

            await loadOrders();

            if (selectedOrder && selectedOrder._id === orderId) {
                await refreshOrderDetail(orderId);
            }
        } catch (err) {
            setExtensionError(
                err.response?.data?.message ||
                "Không thể gửi yêu cầu gia hạn. Vui lòng thử lại."
            );
        } finally {
            setProcessingId("");
        }
    };

    const handleCancelExtension = async (order) => {
        if (!order?._id) return;

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn hủy yêu cầu gia hạn đơn ${getOrderCode(order)}?`
        );
        if (!confirmed) return;

        setActionMessage("");
        setActionError("");
        setProcessingId(order._id);

        try {
            const response = await api.post(
                `/rentals/${order._id}/extension/cancel`
            );

            if (response.data?.success === false) {
                setActionError(
                    response.data?.message || "Không thể hủy yêu cầu gia hạn."
                );
                return;
            }

            setActionMessage(
                `Đã hủy yêu cầu gia hạn đơn ${getOrderCode(order)}.`
            );

            await loadOrders();

            if (selectedOrder && selectedOrder._id === order._id) {
                await refreshOrderDetail(order._id);
            }
        } catch (err) {
            setActionError(
                err.response?.data?.message ||
                "Không thể hủy yêu cầu gia hạn. Vui lòng thử lại."
            );
        } finally {
            setProcessingId("");
        }
    };

    // Lọc đơn thuê theo trạng thái
    const filteredOrders = orders.filter((order) => {
        if (statusFilter === "all") return true;
        if (statusFilter === "extension_pending") {
            return (
                order.status === "Rented" &&
                order.extensionStatus === "Pending"
            );
        }
        return order.status === statusFilter;
    });

    // Thống kê đơn thuê
    const totalOrders = orders.length;

    const pendingOrders = orders.filter(
        (order) => order.status === "Pending"
    ).length;

    const activeOrders = orders.filter(
        (order) =>
            order.status === "Approved" ||
            order.status === "Rented"
    ).length;

    const completedOrders = orders.filter(
        (order) => order.status === "Returned"
    ).length;

    const pendingExtensionCount = orders.filter(
        (order) =>
            order.status === "Rented" &&
            order.extensionStatus === "Pending"
    ).length;

    // Tính trước cho modal gửi gia hạn
    const previewDays = Number(extensionDays);
    const isValidPreviewDays =
        Number.isInteger(previewDays) && previewDays >= 1;
    const extDailyTotal = extensionOrder
        ? getDailyTotalPrice(extensionOrder)
        : 0;
    const extExtraAmount = isValidPreviewDays
        ? extDailyTotal * previewDays
        : 0;
    const extNewDuration =
        extensionOrder && isValidPreviewDays
            ? Number(extensionOrder.rentalDuration || 0) + previewDays
            : Number(extensionOrder?.rentalDuration || 0);
    const extProjectedTotal =
        extensionOrder && isValidPreviewDays
            ? extDailyTotal * extNewDuration
            : Number(extensionOrder?.totalPrice || 0);
    const extProjectedDate =
        extensionOrder && isValidPreviewDays
            ? getProjectedReturnDate(extensionOrder, previewDays)
            : null;

    // Chuẩn bị dữ liệu gia hạn cho modal chi tiết
    const selectedExtStatus = selectedOrder?.extensionStatus || "None";
    const selectedExtInfo = getExtensionStatusInfo(selectedExtStatus);
    const hasSelectedExtInfo =
        selectedOrder &&
        (selectedExtStatus !== "None" ||
            Number(selectedOrder.extensionDays || 0) > 0 ||
            Boolean(selectedOrder.extensionReason) ||
            Boolean(selectedOrder.extensionRejectReason));
    const selectedHistory = Array.isArray(selectedOrder?.extensionHistory)
        ? selectedOrder.extensionHistory
        : [];

    return (
        <div className="bt-customer-layout">
            <CustomerSidebar />

            <main className="bt-main bt-orders-page">
                <div className="bt-orders-heading">
                    <div>
                        <h1>Đơn thuê của tôi</h1>
                        <p>
                            Theo dõi và quản lý các đơn thuê thiết bị
                            của bạn
                        </p>
                    </div>
                </div>

                <div className="bt-orders-banner">
                    <div>
                        <span>BUILDTRACK</span>
                        <h2>Quản lý đơn thuê thiết bị</h2>
                        <p>
                            Theo dõi trạng thái và thông tin các đơn
                            thuê thiết bị xây dựng
                        </p>
                    </div>

                    <div className="bt-orders-banner-icon">
                        📋
                    </div>
                </div>

                <div className="bt-orders-statistics">
                    <div className="bt-order-stat">
                        <div className="bt-order-stat-icon blue">📄</div>
                        <div>
                            <span>Tổng đơn hàng</span>
                            <strong>{totalOrders}</strong>
                        </div>
                    </div>

                    <div className="bt-order-stat">
                        <div className="bt-order-stat-icon orange">⏳</div>
                        <div>
                            <span>Chờ xác nhận</span>
                            <strong>{pendingOrders}</strong>
                        </div>
                    </div>

                    <div className="bt-order-stat">
                        <div className="bt-order-stat-icon green">🚜</div>
                        <div>
                            <span>Đang thuê</span>
                            <strong>{activeOrders}</strong>
                        </div>
                    </div>

                    <div className="bt-order-stat">
                        <div className="bt-order-stat-icon purple">✓</div>
                        <div>
                            <span>Hoàn thành</span>
                            <strong>{completedOrders}</strong>
                        </div>
                    </div>
                </div>

                {/* Thông báo kết quả thao tác */}
                {actionError && (
                    <div
                        style={{
                            padding: "12px 16px",
                            marginBottom: 16,
                            borderRadius: 10,
                            background: "#fee2e2",
                            color: "#dc2626",
                            border: "1px solid #fca5a5",
                            fontSize: 14
                        }}
                    >
                        {actionError}
                    </div>
                )}

                {actionMessage && (
                    <div
                        style={{
                            padding: "12px 16px",
                            marginBottom: 16,
                            borderRadius: 10,
                            background: "#dcfce7",
                            color: "#15803d",
                            border: "1px solid #86efac",
                            fontSize: 14
                        }}
                    >
                        {actionMessage}
                    </div>
                )}

                <div className="bt-orders-content">
                    <div className="bt-orders-title">
                        <div>
                            <h2>Danh sách đơn thuê</h2>
                            <p>
                                Thông tin các đơn thuê thiết bị của bạn
                            </p>
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(e.target.value)
                            }
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="Pending">Chờ xác nhận</option>
                            <option value="Approved">Đã xác nhận</option>
                            <option value="Rejected">Bị từ chối</option>
                            <option value="Rented">Đang thuê</option>
                            <option value="extension_pending">
                                Chờ duyệt gia hạn ({pendingExtensionCount})
                            </option>
                            <option value="Returned">Hoàn thành</option>
                            <option value="Cancelled">Đã hủy</option>
                        </select>
                    </div>

                    {loading ? (
                        <div className="bt-orders-empty">
                            <h3>Đang tải danh sách đơn thuê...</h3>
                        </div>
                    ) : error ? (
                        <div className="bt-orders-empty">
                            <h3>Không thể tải đơn thuê</h3>
                            <p>{error}</p>
                            <button onClick={loadOrders}>
                                Thử lại
                            </button>
                        </div>
                    ) : filteredOrders.length === 0 ? (
                        <div className="bt-orders-empty">
                            <div>📋</div>
                            <h3>
                                {orders.length === 0
                                    ? "Bạn chưa có đơn thuê nào"
                                    : "Không tìm thấy đơn thuê"}
                            </h3>
                            <p>
                                Hãy lựa chọn thiết bị và tạo đơn thuê
                                để theo dõi tại đây.
                            </p>
                        </div>
                    ) : (
                        <div className="bt-orders-list">
                            {filteredOrders.map((order) => {
                                const status = getStatus(order.status);
                                const expectedReturn =
                                    getExpectedReturnDate(order);
                                const extStatus =
                                    order.extensionStatus || "None";
                                const extInfo =
                                    getExtensionStatusInfo(extStatus);
                                const isProcessing =
                                    processingId === order._id;

                                const showExtBadge =
                                    order.status === "Rented" &&
                                    extStatus !== "None";

                                return (
                                    <div
                                        className="bt-order-card"
                                        key={order._id}
                                    >
                                        <div className="bt-order-card-header">
                                            <div>
                                                <span>MÃ ĐƠN THUÊ</span>
                                                <strong>
                                                    {getOrderCode(order)}
                                                </strong>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    alignItems: "flex-end",
                                                    gap: 6
                                                }}
                                            >
                                                <span
                                                    className={`bt-order-status ${status.className}`}
                                                >
                                                    {status.text}
                                                </span>

                                                {showExtBadge && (
                                                    <span
                                                        style={{
                                                            ...extInfo.style,
                                                            padding: "3px 10px",
                                                            borderRadius: 999,
                                                            fontSize: 11,
                                                            fontWeight: 600,
                                                            whiteSpace: "nowrap"
                                                        }}
                                                    >
                                                        {extStatus === "Pending"
                                                            ? `Chờ duyệt gia hạn (+${order.extensionDays || 0} ngày)`
                                                            : extInfo.text}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="bt-order-card-info">
                                            <div>
                                                <span>Ngày đặt</span>
                                                <strong>
                                                    {formatDate(order.createdAt)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Số loại thiết bị</span>
                                                <strong>
                                                    {getDeviceCount(order)} loại
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Tổng số lượng</span>
                                                <strong>
                                                    {getTotalQuantity(order)} thiết bị
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Tổng tiền thuê</span>
                                                <strong className="bt-order-price">
                                                    {formatPrice(order.totalPrice)}
                                                </strong>
                                            </div>
                                        </div>

                                        <div
                                            className="bt-order-card-footer"
                                            style={{
                                                flexWrap: "wrap",
                                                gap: 10
                                            }}
                                        >
                                            <span>
                                                Thời hạn: {order.rentalDuration || 0} ngày
                                                {expectedReturn &&
                                                    ` · Hẹn trả: ${formatDate(expectedReturn)}`}
                                            </span>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: 8,
                                                    flexWrap: "wrap"
                                                }}
                                            >
                                                {canRequestExtension(order) && (
                                                    <button
                                                        type="button"
                                                        disabled={isProcessing}
                                                        onClick={() =>
                                                            openExtensionModal(order)
                                                        }
                                                        style={{
                                                            background: "#fef3c7",
                                                            color: "#b45309",
                                                            border: "1px solid #fcd34d"
                                                        }}
                                                    >
                                                        Xin gia hạn
                                                    </button>
                                                )}

                                                {canCancelExtension(order) && (
                                                    <button
                                                        type="button"
                                                        disabled={isProcessing}
                                                        onClick={() =>
                                                            handleCancelExtension(order)
                                                        }
                                                        style={{
                                                            background: "#fee2e2",
                                                            color: "#dc2626",
                                                            border: "1px solid #fca5a5"
                                                        }}
                                                    >
                                                        {isProcessing
                                                            ? "Đang xử lý..."
                                                            : "Hủy gia hạn"}
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openOrderDetail(order)
                                                    }
                                                >
                                                    Xem chi tiết
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Chi tiết đơn thuê */}
                {selectedOrder && (
                    <div
                        className="bt-order-modal-overlay"
                        onClick={() => setSelectedOrder(null)}
                    >
                        <div
                            className="bt-order-modal"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="bt-order-modal-header">
                                <div>
                                    <h2>Chi tiết đơn thuê</h2>
                                    <p>{getOrderCode(selectedOrder)}</p>
                                </div>

                                <button
                                    onClick={() => setSelectedOrder(null)}
                                >
                                    ×
                                </button>
                            </div>

                            <div className="bt-order-modal-body">
                                <div className="bt-order-detail-row">
                                    <span>Mã đơn thuê:</span>
                                    <strong>
                                        {getOrderCode(selectedOrder)}
                                    </strong>
                                </div>

                                <div className="bt-order-detail-row">
                                    <span>Ngày đặt:</span>
                                    <strong>
                                        {formatDate(selectedOrder.createdAt)}
                                    </strong>
                                </div>

                                <div className="bt-order-detail-row">
                                    <span>Trạng thái:</span>
                                    <strong>
                                        {getStatus(selectedOrder.status).text}
                                    </strong>
                                </div>

                                <div className="bt-order-detail-row">
                                    <span>Ngày bàn giao:</span>
                                    <strong>
                                        {formatDate(selectedOrder.handoverDate)}
                                    </strong>
                                </div>

                                <div className="bt-order-detail-row">
                                    <span>Ngày hẹn trả dự kiến:</span>
                                    <strong>
                                        {formatDate(
                                            getExpectedReturnDate(selectedOrder)
                                        )}
                                    </strong>
                                </div>

                                <div className="bt-order-detail-row">
                                    <span>Ngày hoàn trả thực tế:</span>
                                    <strong>
                                        {formatDate(selectedOrder.actualReturnDate)}
                                    </strong>
                                </div>

                                <div className="bt-order-detail-row">
                                    <span>Thời hạn thuê:</span>
                                    <strong>
                                        {selectedOrder.rentalDuration || 0} ngày
                                    </strong>
                                </div>

                                <h3>Danh sách thiết bị</h3>

                                {getOrderItems(selectedOrder).map((item, index) => {
                                    const device = getDevice(item);

                                    return (
                                        <div
                                            className="bt-order-detail-item"
                                            key={item._id || device?._id || index}
                                        >
                                            <div>
                                                <strong>
                                                    {device?.name || "Thiết bị"}
                                                </strong>

                                                <span>
                                                    Mã thiết bị:{" "}
                                                    {device?.deviceCode || "Chưa cập nhật"}
                                                </span>

                                                <span>
                                                    Số lượng: {item.quantity || 0}
                                                </span>

                                                <span>
                                                    Đơn giá/ngày:{" "}
                                                    {formatPrice(item.price)}
                                                </span>

                                                <span>
                                                    Thành tiền:{" "}
                                                    {formatPrice(item.totalPrice)}
                                                </span>
                                            </div>

                                            <strong>
                                                {formatPrice(item.totalPrice)}
                                            </strong>
                                        </div>
                                    );
                                })}

                                {selectedOrder.note && (
                                    <div className="bt-order-detail-row">
                                        <span>Ghi chú:</span>
                                        <strong>{selectedOrder.note}</strong>
                                    </div>
                                )}

                                {/* Thông tin gia hạn gần nhất */}
                                {hasSelectedExtInfo && (
                                    <div
                                        style={{
                                            ...selectedExtInfo.style,
                                            marginTop: 14,
                                            marginBottom: 14,
                                            padding: 14,
                                            borderRadius: 10,
                                            fontSize: 13,
                                            lineHeight: 1.6
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                gap: 8,
                                                marginBottom: 6
                                            }}
                                        >
                                            <strong>
                                                Thông tin gia hạn gần nhất
                                            </strong>
                                            <span
                                                style={{
                                                    fontWeight: 700
                                                }}
                                            >
                                                {selectedExtInfo.text}
                                                {selectedOrder.extensionDays > 0
                                                    ? ` (+${selectedOrder.extensionDays} ngày)`
                                                    : ""}
                                            </span>
                                        </div>

                                        {selectedOrder.extensionReason && (
                                            <div>
                                                <strong>Lý do bạn gửi:</strong>{" "}
                                                {selectedOrder.extensionReason}
                                            </div>
                                        )}

                                        {selectedExtStatus === "Pending" && (
                                            <>
                                                <div>
                                                    <strong>
                                                        Ngày hẹn trả mới dự kiến:
                                                    </strong>{" "}
                                                    {formatDate(
                                                        getProjectedReturnDate(
                                                            selectedOrder,
                                                            selectedOrder.extensionDays
                                                        )
                                                    )}
                                                </div>
                                                <div>
                                                    <strong>
                                                        Tiền phát sinh dự kiến:
                                                    </strong>{" "}
                                                    +
                                                    {formatPrice(
                                                        getDailyTotalPrice(selectedOrder) *
                                                            Number(
                                                                selectedOrder.extensionDays || 0
                                                            )
                                                    )}
                                                </div>
                                            </>
                                        )}

                                        {selectedExtStatus === "Rejected" && (
                                            <div>
                                                <strong>Lý do từ chối:</strong>{" "}
                                                {selectedOrder.extensionRejectReason ||
                                                    "Không ghi rõ"}
                                            </div>
                                        )}

                                        {(selectedExtStatus === "Approved" ||
                                            selectedExtStatus === "Rejected") && (
                                            <div>
                                                <strong>Xử lý bởi:</strong>{" "}
                                                {getProcessedByName(
                                                    selectedOrder.extensionApprovedBy
                                                )}
                                                {" · "}
                                                {formatDateTime(
                                                    selectedOrder.extensionApprovedAt
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Lịch sử gia hạn */}
                                {selectedHistory.length > 0 && (
                                    <div style={{ marginTop: 14, marginBottom: 14 }}>
                                        <h3>
                                            Lịch sử gia hạn{" "}
                                            {detailLoading && (
                                                <span
                                                    style={{
                                                        fontSize: 12,
                                                        fontWeight: 400,
                                                        color: "#64748b"
                                                    }}
                                                >
                                                    (Đang cập nhật...)
                                                </span>
                                            )}
                                        </h3>

                                        <div
                                            style={{
                                                overflowX: "auto",
                                                border: "1px solid #e2e8f0",
                                                borderRadius: 8
                                            }}
                                        >
                                            <table
                                                style={{
                                                    width: "100%",
                                                    borderCollapse: "collapse",
                                                    fontSize: 13
                                                }}
                                            >
                                                <thead>
                                                    <tr style={{ background: "#f1f5f9" }}>
                                                        <th style={{ padding: 8, textAlign: "center" }}>
                                                            Lần
                                                        </th>
                                                        <th style={{ padding: 8, textAlign: "center" }}>
                                                            Số ngày
                                                        </th>
                                                        <th style={{ padding: 8, textAlign: "right" }}>
                                                            Phát sinh
                                                        </th>
                                                        <th style={{ padding: 8, textAlign: "left" }}>
                                                            Lý do
                                                        </th>
                                                        <th style={{ padding: 8, textAlign: "center" }}>
                                                            Kết quả
                                                        </th>
                                                        <th style={{ padding: 8, textAlign: "left" }}>
                                                            Thời gian
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedHistory.map((entry, idx) => {
                                                        const entryInfo =
                                                            getExtensionStatusInfo(entry.status);
                                                        return (
                                                            <tr
                                                                key={entry._id || idx}
                                                                style={{
                                                                    borderTop: "1px solid #e2e8f0"
                                                                }}
                                                            >
                                                                <td
                                                                    style={{
                                                                        padding: 8,
                                                                        textAlign: "center"
                                                                    }}
                                                                >
                                                                    {idx + 1}
                                                                </td>
                                                                <td
                                                                    style={{
                                                                        padding: 8,
                                                                        textAlign: "center",
                                                                        fontWeight: 600
                                                                    }}
                                                                >
                                                                    +{entry.days || 0} ngày
                                                                </td>
                                                                <td
                                                                    style={{
                                                                        padding: 8,
                                                                        textAlign: "right"
                                                                    }}
                                                                >
                                                                    {entry.status === "Approved"
                                                                        ? `+${formatPrice(entry.extraAmount)}`
                                                                        : "--"}
                                                                </td>
                                                                <td style={{ padding: 8 }}>
                                                                    <div>
                                                                        {entry.reason || "--"}
                                                                    </div>
                                                                    {entry.rejectReason && (
                                                                        <div
                                                                            style={{
                                                                                color: "#dc2626",
                                                                                fontSize: 12,
                                                                                marginTop: 2
                                                                            }}
                                                                        >
                                                                            Từ chối:{" "}
                                                                            {entry.rejectReason}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td
                                                                    style={{
                                                                        padding: 8,
                                                                        textAlign: "center"
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            ...entryInfo.style,
                                                                            padding: "2px 8px",
                                                                            borderRadius: 999,
                                                                            fontSize: 11,
                                                                            fontWeight: 600,
                                                                            whiteSpace: "nowrap"
                                                                        }}
                                                                    >
                                                                        {entry.status === "Approved"
                                                                            ? "Đã duyệt"
                                                                            : "Từ chối"}
                                                                    </span>
                                                                </td>
                                                                <td style={{ padding: 8 }}>
                                                                    <div>
                                                                        {formatDateTime(
                                                                            entry.processedAt
                                                                        )}
                                                                    </div>
                                                                    <div
                                                                        style={{
                                                                            fontSize: 11,
                                                                            color: "#64748b"
                                                                        }}
                                                                    >
                                                                        {getProcessedByName(
                                                                            entry.processedBy
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                <div className="bt-order-detail-total">
                                    <span>Tổng tiền thuê:</span>
                                    <strong>
                                        {formatPrice(selectedOrder.totalPrice)}
                                    </strong>
                                </div>
                            </div>

                            <div
                                className="bt-order-modal-footer"
                                style={{
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    gap: 10,
                                    flexWrap: "wrap"
                                }}
                            >
                                {canRequestExtension(selectedOrder) && (
                                    <button
                                        type="button"
                                        disabled={
                                            processingId === selectedOrder._id
                                        }
                                        onClick={() =>
                                            openExtensionModal(selectedOrder)
                                        }
                                        style={{
                                            background: "#f59e0b",
                                            color: "#ffffff",
                                            border: "none"
                                        }}
                                    >
                                        Xin gia hạn
                                    </button>
                                )}

                                {canCancelExtension(selectedOrder) && (
                                    <button
                                        type="button"
                                        disabled={
                                            processingId === selectedOrder._id
                                        }
                                        onClick={() =>
                                            handleCancelExtension(selectedOrder)
                                        }
                                        style={{
                                            background: "#dc2626",
                                            color: "#ffffff",
                                            border: "none"
                                        }}
                                    >
                                        {processingId === selectedOrder._id
                                            ? "Đang xử lý..."
                                            : "Hủy yêu cầu gia hạn"}
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setSelectedOrder(null)}
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal gửi yêu cầu gia hạn */}
                {extensionOrder && (
                    <div
                        className="bt-order-modal-overlay"
                        style={{ zIndex: 1100 }}
                        onClick={closeExtensionModal}
                    >
                        <div
                            className="bt-order-modal"
                            style={{ maxWidth: 480 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="bt-order-modal-header">
                                <div>
                                    <h2>Yêu cầu gia hạn thuê</h2>
                                    <p>{getOrderCode(extensionOrder)}</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeExtensionModal}
                                >
                                    ×
                                </button>
                            </div>

                            <form onSubmit={handleSubmitExtension}>
                                <div className="bt-order-modal-body">
                                    <div className="bt-order-detail-row">
                                        <span>Thời hạn hiện tại:</span>
                                        <strong>
                                            {extensionOrder.rentalDuration || 0} ngày
                                        </strong>
                                    </div>

                                    <div className="bt-order-detail-row">
                                        <span>Ngày hẹn trả hiện tại:</span>
                                        <strong>
                                            {formatDate(
                                                getExpectedReturnDate(extensionOrder)
                                            )}
                                        </strong>
                                    </div>

                                    <div className="bt-order-detail-row">
                                        <span>Giá thuê/ngày:</span>
                                        <strong>
                                            {formatPrice(extDailyTotal)}
                                        </strong>
                                    </div>

                                    <div style={{ marginTop: 14 }}>
                                        <label
                                            htmlFor="extensionDays"
                                            style={{
                                                display: "block",
                                                fontWeight: 600,
                                                fontSize: 14,
                                                marginBottom: 6
                                            }}
                                        >
                                            Số ngày muốn gia hạn *
                                        </label>
                                        <input
                                            id="extensionDays"
                                            type="number"
                                            min="1"
                                            step="1"
                                            value={extensionDays}
                                            onChange={(e) =>
                                                setExtensionDays(e.target.value)
                                            }
                                            required
                                            style={{
                                                width: "100%",
                                                padding: "10px 12px",
                                                borderRadius: 8,
                                                border: "1px solid #cbd5e1",
                                                fontSize: 14,
                                                boxSizing: "border-box"
                                            }}
                                        />
                                    </div>

                                    <div style={{ marginTop: 14 }}>
                                        <label
                                            htmlFor="extensionReason"
                                            style={{
                                                display: "block",
                                                fontWeight: 600,
                                                fontSize: 14,
                                                marginBottom: 6
                                            }}
                                        >
                                            Lý do gia hạn *
                                        </label>
                                        <textarea
                                            id="extensionReason"
                                            rows="3"
                                            value={extensionReason}
                                            onChange={(e) =>
                                                setExtensionReason(e.target.value)
                                            }
                                            placeholder="Ví dụ: Công trình cần thêm thời gian thi công..."
                                            required
                                            style={{
                                                width: "100%",
                                                padding: "10px 12px",
                                                borderRadius: 8,
                                                border: "1px solid #cbd5e1",
                                                fontSize: 14,
                                                resize: "vertical",
                                                boxSizing: "border-box"
                                            }}
                                        />
                                    </div>

                                    {/* Tạm tính chi phí gia hạn */}
                                    {isValidPreviewDays && (
                                        <div
                                            style={{
                                                marginTop: 14,
                                                padding: 12,
                                                borderRadius: 8,
                                                background: "#f8fafc",
                                                border: "1px solid #e2e8f0",
                                                fontSize: 13,
                                                lineHeight: 1.7
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between"
                                                }}
                                            >
                                                <span>Thời hạn mới:</span>
                                                <strong>
                                                    {extNewDuration} ngày
                                                </strong>
                                            </div>

                                            {extProjectedDate && (
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        justifyContent: "space-between"
                                                    }}
                                                >
                                                    <span>
                                                        Ngày hẹn trả mới dự kiến:
                                                    </span>
                                                    <strong>
                                                        {formatDate(extProjectedDate)}
                                                    </strong>
                                                </div>
                                            )}

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between"
                                                }}
                                            >
                                                <span>Tiền phát sinh dự kiến:</span>
                                                <strong style={{ color: "#b45309" }}>
                                                    +{formatPrice(extExtraAmount)}
                                                </strong>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    marginTop: 4,
                                                    paddingTop: 6,
                                                    borderTop: "1px solid #e2e8f0"
                                                }}
                                            >
                                                <span>
                                                    Tổng tiền sau gia hạn (dự kiến):
                                                </span>
                                                <strong style={{ color: "#2563eb" }}>
                                                    {formatPrice(extProjectedTotal)}
                                                </strong>
                                            </div>

                                            <div
                                                style={{
                                                    marginTop: 6,
                                                    fontSize: 12,
                                                    color: "#64748b"
                                                }}
                                            >
                                                Lưu ý: Tổng tiền chỉ được cập nhật
                                                chính thức sau khi quản trị viên
                                                duyệt yêu cầu.
                                            </div>
                                        </div>
                                    )}

                                    {extensionError && (
                                        <div
                                            style={{
                                                marginTop: 12,
                                                padding: "10px 12px",
                                                borderRadius: 8,
                                                background: "#fee2e2",
                                                color: "#dc2626",
                                                fontSize: 13
                                            }}
                                        >
                                            {extensionError}
                                        </div>
                                    )}
                                </div>

                                <div
                                    className="bt-order-modal-footer"
                                    style={{
                                        display: "flex",
                                        justifyContent: "flex-end",
                                        gap: 10
                                    }}
                                >
                                    <button
                                        type="button"
                                        onClick={closeExtensionModal}
                                        disabled={
                                            processingId === extensionOrder._id
                                        }
                                        style={{
                                            background: "#e2e8f0",
                                            color: "#334155",
                                            border: "none"
                                        }}
                                    >
                                        Hủy
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={
                                            processingId === extensionOrder._id
                                        }
                                        style={{
                                            background: "#2563eb",
                                            color: "#ffffff",
                                            border: "none"
                                        }}
                                    >
                                        {processingId === extensionOrder._id
                                            ? "Đang gửi..."
                                            : "Gửi yêu cầu"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default Orders;
