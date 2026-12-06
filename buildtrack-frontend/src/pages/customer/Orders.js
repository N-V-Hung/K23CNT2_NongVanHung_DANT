import React, { useEffect, useState } from "react";
import CustomerSidebar from "../../components/CustomerSidebar";
import api from "../../services/api";
import "../../styles/customer/Orders.css";

function Orders() {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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

        return new Date(date).toLocaleDateString("vi-VN");
    };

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

    // Một Rental tương ứng với một thiết bị
    const getDevice = (order) => {
        return order.deviceId && typeof order.deviceId === "object"
            ? order.deviceId
            : null;
    };

    const getOrderCode = (order) => {
        const id = order._id || "";
        return `BT${String(id).slice(-6).toUpperCase()}`;
    };

    const filteredOrders = orders.filter((order) => {
        if (statusFilter === "all") return true;
        return order.status === statusFilter;
    });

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
                                const device = getDevice(order);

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

                                            <span
                                                className={`bt-order-status ${status.className}`}
                                            >
                                                {status.text}
                                            </span>
                                        </div>

                                        <div className="bt-order-card-info">
                                            <div>
                                                <span>Ngày đặt</span>
                                                <strong>
                                                    {formatDate(order.createdAt)}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Thiết bị</span>
                                                <strong>
                                                    {device?.name || "Thiết bị"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Số lượng</span>
                                                <strong>
                                                    {order.quantity || 0}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Tổng tiền thuê</span>
                                                <strong className="bt-order-price">
                                                    {formatPrice(order.totalPrice)}
                                                </strong>
                                            </div>
                                        </div>

                                        <div className="bt-order-card-footer">
                                            <span>
                                                Thời hạn: {order.rentalDuration || 0} ngày
                                            </span>

                                            <button
                                                onClick={() =>
                                                    setSelectedOrder(order)
                                                }
                                            >
                                                Xem chi tiết
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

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
                                    <span>Ngày hoàn trả thực tế:</span>
                                    <strong>
                                        {formatDate(selectedOrder.actualReturnDate)}
                                    </strong>
                                </div>

                                <h3>Thông tin thiết bị</h3>

                                {(() => {
                                    const device = getDevice(selectedOrder);

                                    return (
                                        <div className="bt-order-detail-item">
                                            <div>
                                                <strong>
                                                    {device?.name || "Thiết bị"}
                                                </strong>
                                                <span>
                                                    Mã thiết bị:{" "}
                                                    {device?.deviceCode || "Chưa cập nhật"}
                                                </span>
                                                <span>
                                                    Số lượng: {selectedOrder.quantity}
                                                </span>
                                                <span>
                                                    Thời hạn thuê:{" "}
                                                    {selectedOrder.rentalDuration} ngày
                                                </span>
                                                <span>
                                                    Đơn giá/ngày:{" "}
                                                    {formatPrice(selectedOrder.price)}
                                                </span>
                                            </div>

                                            <strong>
                                                {formatPrice(selectedOrder.totalPrice)}
                                            </strong>
                                        </div>
                                    );
                                })()}

                                {selectedOrder.note && (
                                    <div className="bt-order-detail-row">
                                        <span>Ghi chú:</span>
                                        <strong>{selectedOrder.note}</strong>
                                    </div>
                                )}

                                {selectedOrder.extensionDays > 0 && (
                                    <div className="bt-order-detail-row">
                                        <span>Số ngày gia hạn:</span>
                                        <strong>
                                            {selectedOrder.extensionDays} ngày
                                            {" - "}
                                            {selectedOrder.extensionStatus}
                                        </strong>
                                    </div>
                                )}

                                <div className="bt-order-detail-total">
                                    <span>Tổng tiền thuê:</span>
                                    <strong>
                                        {formatPrice(selectedOrder.totalPrice)}
                                    </strong>
                                </div>
                            </div>

                            <div className="bt-order-modal-footer">
                                <button
                                    onClick={() => setSelectedOrder(null)}
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default Orders;