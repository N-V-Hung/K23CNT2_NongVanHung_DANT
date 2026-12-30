import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomerSidebar from "../../components/CustomerSidebar";
import {
    getCart,
    updateCartQuantity,
    updateCartMeta,
    removeFromCart,
    clearCart,
    checkoutCart
} from "../../utils/cart";
import "../../styles/customer/Cart.css";

const getImageUrl = (imagePath) => {
    if (!imagePath) return "";

    if (
        imagePath.startsWith("http://") ||
        imagePath.startsWith("https://")
    ) {
        return imagePath;
    }

    return `http://localhost:5000${imagePath.startsWith("/") ? imagePath : `/${imagePath}`}`;
};

function Cart() {
    const navigate = useNavigate();

    const [cart, setCart] = useState([]);
    const [rentalDuration, setRentalDuration] = useState(1);
    const [note, setNote] = useState("");

    const [fetching, setFetching] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const applyCartData = (data) => {
        if (!data) {
            setCart([]);
            return;
        }

        setCart(data.items || []);
        setRentalDuration(data.rentalDuration || 1);
        setNote(data.note || "");
    };

    const loadCart = useCallback(async (showSpinner = false) => {
        if (showSpinner) setFetching(true);
        setError("");

        const result = await getCart();

        if (result.success) {
            applyCartData(result.data);
        } else {
            setError(result.message || "Không thể tải giỏ hàng.");
        }

        setFetching(false);
    }, []);

    useEffect(() => {
        loadCart(true);
    }, [loadCart]);

    // Cập nhật số lượng thiết bị trên Backend
    const handleQuantityChange = async (deviceId, quantity) => {
        if (quantity < 1) return;

        setLoading(true);
        setError("");

        const result = await updateCartQuantity(deviceId, quantity);

        if (result.success) {
            applyCartData(result.data);
        } else {
            setError(result.message);
        }

        setLoading(false);
    };

    // Lưu thời hạn thuê / ghi chú vào Backend
    const handleSaveMeta = async () => {
        const days = Number(rentalDuration);

        if (!Number.isInteger(days) || days < 1) {
            setError("Thời hạn thuê phải là số nguyên lớn hơn hoặc bằng 1 ngày.");
            return;
        }

        setLoading(true);
        setError("");

        const result = await updateCartMeta({ rentalDuration: days, note });

        if (result.success) {
            applyCartData(result.data);
            alert("Đã lưu thời hạn thuê và ghi chú.");
        } else {
            setError(result.message);
        }

        setLoading(false);
    };

    // Xóa 1 thiết bị khỏi giỏ hàng
    const handleRemove = async (deviceId) => {
        if (!window.confirm("Bạn có chắc muốn xóa thiết bị này khỏi giỏ hàng?")) {
            return;
        }

        setLoading(true);
        setError("");

        const result = await removeFromCart(deviceId);

        if (result.success) {
            applyCartData(result.data);
        } else {
            setError(result.message);
        }

        setLoading(false);
    };

    // Xóa toàn bộ giỏ hàng
    const handleClearCart = async () => {
        if (!window.confirm("Bạn có chắc muốn xóa toàn bộ thiết bị trong giỏ hàng?")) {
            return;
        }

        setLoading(true);
        setError("");

        const result = await clearCart();

        if (result.success) {
            applyCartData(result.data);
        } else {
            setError(result.message);
        }

        setLoading(false);
    };

    // Định dạng tiền
    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("vi-VN") + " VNĐ";
    };

    // Tổng số lượng thiết bị
    const totalQuantity = cart.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    // Tổng tiền thuê mỗi ngày
    const totalPrice = cart.reduce(
        (total, item) =>
            total +
            Number(item.price || 0) *
            Number(item.quantity || 0),
        0
    );

    // Tổng tiền theo thời hạn thuê
    const safeDuration = Math.max(Number(rentalDuration) || 1, 1);
    const estimatedRentalPrice = totalPrice * safeDuration;

    // Gửi đơn thuê từ giỏ hàng trên Backend
    const handleCheckout = async () => {
        if (cart.length === 0) {
            alert("Giỏ hàng của bạn đang trống.");
            return;
        }

        const days = Number(rentalDuration);

        if (!Number.isInteger(days) || days < 1) {
            alert("Thời hạn thuê phải là số nguyên lớn hơn hoặc bằng 1 ngày.");
            return;
        }

        const unavailableItem = cart.find(
            (item) =>
                item.status === "Maintenance" ||
                item.status === "Inactive" ||
                Number(item.quantity) > Number(item.availableQuantity)
        );

        if (unavailableItem) {
            alert(
                `Thiết bị ${unavailableItem.name} hiện không đủ số lượng khả dụng hoặc đang ngừng cho thuê.`
            );
            return;
        }

        setLoading(true);
        setError("");

        const result = await checkoutCart({
            rentalDuration: days,
            note
        });

        setLoading(false);

        if (result.success) {
            setCart([]);
            setRentalDuration(1);
            setNote("");

            alert(
                "Gửi đơn thuê thành công! Toàn bộ thiết bị đã được tạo thành một đơn thuê. Bạn có thể theo dõi tại mục Đơn thuê của tôi."
            );

            navigate("/customer/orders");
        } else {
            setError(result.message);
            alert(result.message);
        }
    };

    return (
        <div className="bt-customer-layout">
            <CustomerSidebar />

            <main className="bt-main bt-cart-page">
                <div className="bt-cart-header">
                    <div>
                        <h1>Giỏ hàng của tôi</h1>
                        <p>Đồng bộ trực tiếp với tài khoản của bạn trên hệ thống</p>
                    </div>

                    <div className="bt-cart-header-actions">
                        <span className="bt-cart-count-badge">
                            {totalQuantity} thiết bị
                        </span>

                        {cart.length > 0 && (
                            <button
                                type="button"
                                className="bt-cart-clear"
                                onClick={handleClearCart}
                                disabled={loading}
                            >
                                Xóa tất cả
                            </button>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="bt-cart-error">
                        {error}
                    </div>
                )}

                {fetching ? (
                    <div className="bt-cart-empty">
                        <p>Đang tải giỏ hàng...</p>
                    </div>
                ) : cart.length === 0 ? (
                    <div className="bt-cart-empty">
                        <div className="bt-cart-empty-icon">🛒</div>
                        <h2>Giỏ hàng đang trống</h2>
                        <p>Hãy chọn thiết bị bạn muốn thuê tại mục Danh sách thiết bị.</p>
                        <button
                            type="button"
                            className="bt-cart-browse"
                            onClick={() => navigate("/customer/equipment")}
                        >
                            Xem danh sách thiết bị
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="bt-cart-list">
                            {cart.map((item) => {
                                const isBlocked =
                                    item.status === "Maintenance" ||
                                    item.status === "Inactive";
                                const isOverStock =
                                    Number(item.quantity) > Number(item.availableQuantity);

                                return (
                                    <div
                                        className="bt-cart-item"
                                        key={item.deviceId}
                                    >
                                        <div className="bt-cart-image">
                                            {item.image ? (
                                                <img
                                                    src={getImageUrl(item.image)}
                                                    alt={item.name}
                                                />
                                            ) : (
                                                <span>🚜</span>
                                            )}
                                        </div>

                                        <div className="bt-cart-info">
                                            <h3>{item.name}</h3>
                                            <p>
                                                Mã thiết bị: {item.deviceCode} • Khả dụng:{" "}
                                                <strong>{item.availableQuantity}</strong>
                                            </p>

                                            <strong>
                                                {formatPrice(item.price)} / ngày
                                            </strong>

                                            {(isBlocked || isOverStock) && (
                                                <div className="bt-cart-warning">
                                                    {isBlocked
                                                        ? "Thiết bị hiện không thể cho thuê."
                                                        : `Vượt quá số lượng khả dụng (còn ${item.availableQuantity}).`}
                                                </div>
                                            )}
                                        </div>

                                        <div className="bt-cart-quantity">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleQuantityChange(
                                                        item.deviceId,
                                                        item.quantity - 1
                                                    )
                                                }
                                                disabled={item.quantity <= 1 || loading}
                                            >
                                                -
                                            </button>

                                            <span>{item.quantity}</span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleQuantityChange(
                                                        item.deviceId,
                                                        item.quantity + 1
                                                    )
                                                }
                                                disabled={
                                                    loading ||
                                                    item.quantity >= item.availableQuantity
                                                }
                                            >
                                                +
                                            </button>
                                        </div>

                                        <div className="bt-cart-subtotal">
                                            {formatPrice(item.price * item.quantity)}
                                            <small> / ngày</small>
                                        </div>

                                        <button
                                            type="button"
                                            className="bt-cart-remove"
                                            onClick={() => handleRemove(item.deviceId)}
                                            disabled={loading}
                                        >
                                            Xóa
                                        </button>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="bt-cart-summary">
                            <h2>Tổng quan đơn thuê</h2>

                            <div>
                                <span>Tổng số lượng:</span>
                                <strong>{totalQuantity}</strong>
                            </div>

                            <div>
                                <span>Số loại thiết bị:</span>
                                <strong>{cart.length}</strong>
                            </div>

                            <div>
                                <span>Thời hạn thuê (ngày):</span>

                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={rentalDuration}
                                    onChange={(e) =>
                                        setRentalDuration(e.target.value)
                                    }
                                    disabled={loading}
                                    className="bt-rental-duration-input"
                                />
                            </div>

                            <div className="bt-cart-note-group">
                                <label htmlFor="cart-note">Ghi chú đơn thuê:</label>
                                <textarea
                                    id="cart-note"
                                    rows="2"
                                    placeholder="Nhập yêu cầu giao nhận hoặc ghi chú..."
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    disabled={loading}
                                />
                            </div>

                            <button
                                type="button"
                                className="bt-cart-save-meta"
                                onClick={handleSaveMeta}
                                disabled={loading}
                            >
                                Lưu số ngày & ghi chú
                            </button>

                            <div>
                                <span>Tạm tính mỗi ngày:</span>
                                <strong>{formatPrice(totalPrice)}</strong>
                            </div>

                            <div className="bt-cart-total">
                                <span>Tổng tiền thuê dự kiến:</span>

                                <strong>
                                    {formatPrice(estimatedRentalPrice)}
                                </strong>
                            </div>

                            <p>
                                Tất cả thiết bị trong giỏ hàng sẽ được gửi
                                thành một đơn thuê duy nhất. Đơn thuê sẽ ở
                                trạng thái chờ xác nhận sau khi gửi.
                            </p>

                            <button
                                type="button"
                                className="bt-cart-checkout"
                                onClick={handleCheckout}
                                disabled={loading}
                            >
                                {loading
                                    ? "Đang gửi đơn thuê..."
                                    : "Gửi đơn thuê thiết bị"}
                            </button>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default Cart;
