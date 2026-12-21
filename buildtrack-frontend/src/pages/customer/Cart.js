
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomerSidebar from "../../components/CustomerSidebar";
import {
    getCart,
    updateCartQuantity,
    removeFromCart
} from "../../utils/cart";
import api from "../../services/api";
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
    const [loading, setLoading] = useState(false);

    const loadCart = () => {
        setCart(getCart());
    };

    useEffect(() => {
        loadCart();

        window.addEventListener("cartUpdated", loadCart);

        return () => {
            window.removeEventListener("cartUpdated", loadCart);
        };
    }, []);

    // Cập nhật số lượng thiết bị
    const handleQuantityChange = (id, quantity) => {
        updateCartQuantity(id, quantity);
        loadCart();
    };

    // Xóa thiết bị khỏi giỏ hàng
    const handleRemove = (id) => {
        if (window.confirm("Bạn có chắc muốn xóa thiết bị này?")) {
            removeFromCart(id);
            loadCart();
        }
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
    const estimatedRentalPrice =
        totalPrice * Number(rentalDuration);

    // ==============================
    // GỬI MỘT ĐƠN THUÊ NHIỀU THIẾT BỊ
    // ==============================
    const handleCheckout = async () => {
        if (cart.length === 0) {
            alert("Giỏ hàng của bạn đang trống.");
            return;
        }

        if (
            !Number.isInteger(Number(rentalDuration)) ||
            Number(rentalDuration) < 1
        ) {
            alert("Thời hạn thuê phải là số nguyên lớn hơn hoặc bằng 1 ngày.");
            return;
        }

        // Kiểm tra thiết bị trong giỏ hàng
        const invalidItem = cart.find(
            (item) =>
                !item.deviceId ||
                !Number.isInteger(Number(item.quantity)) ||
                Number(item.quantity) < 1
        );

        if (invalidItem) {
            alert("Có thiết bị không hợp lệ trong giỏ hàng. Vui lòng kiểm tra lại.");
            return;
        }

        // Kiểm tra số lượng khả dụng ở giỏ hàng
        const unavailableItem = cart.find(
            (item) =>
                Number(item.quantity) >
                Number(item.availableQuantity)
        );

        if (unavailableItem) {
            alert(
                `Số lượng thiết bị ${unavailableItem.name} vượt quá số lượng hiện có.`
            );
            return;
        }

        setLoading(true);

        try {
            // Chuyển toàn bộ thiết bị thành danh sách items
            const rentalData = {
                items: cart.map((item) => ({
                    deviceId: item.deviceId,
                    quantity: Number(item.quantity)
                })),
                rentalDuration: Number(rentalDuration),
                note: ""
            };

            // Chỉ gọi API MỘT LẦN để tạo một đơn thuê
            const response = await api.post(
                "/rentals",
                rentalData
            );

            if (response.data.success) {
                // Chỉ xóa giỏ hàng khi tạo đơn thành công
                cart.forEach((item) => {
                    removeFromCart(item.deviceId);
                });

                loadCart();

                alert(
                    "Gửi đơn thuê thành công! Toàn bộ thiết bị đã được thêm vào một đơn thuê. Bạn có thể theo dõi tại mục Đơn thuê của tôi."
                );

                navigate("/customer/orders");
            } else {
                alert(
                    response.data.message ||
                    "Không thể tạo đơn thuê. Vui lòng thử lại."
                );
            }

        } catch (error) {
            console.error("Lỗi tạo đơn thuê:", error);

            alert(
                error.response?.data?.message ||
                "Có lỗi xảy ra khi gửi đơn thuê. Vui lòng thử lại."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bt-customer-layout">
            <CustomerSidebar />

            <main className="bt-main bt-cart-page">
                <div className="bt-cart-header">
                    <div>
                        <h1>Giỏ hàng của tôi</h1>
                        <p>Quản lý các thiết bị bạn muốn thuê</p>
                    </div>

                    <span>{totalQuantity} thiết bị</span>
                </div>

                {cart.length === 0 ? (
                    <div className="bt-cart-empty">
                        <div className="bt-cart-empty-icon">🛒</div>
                        <h2>Giỏ hàng đang trống</h2>
                        <p>Hãy chọn thiết bị bạn muốn thuê.</p>
                    </div>
                ) : (
                    <>
                        <div className="bt-cart-list">
                            {cart.map((item) => (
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
                                        <p>Mã thiết bị: {item.deviceCode}</p>

                                        <strong>
                                            {formatPrice(item.price)} / ngày
                                        </strong>
                                    </div>

                                    <div className="bt-cart-quantity">
                                        <button
                                            onClick={() =>
                                                handleQuantityChange(
                                                    item.deviceId,
                                                    item.quantity - 1
                                                )
                                            }
                                            disabled={
                                                item.quantity <= 1 || loading
                                            }
                                        >
                                            -
                                        </button>

                                        <span>{item.quantity}</span>

                                        <button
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
                                        {formatPrice(
                                            item.price * item.quantity
                                        )}
                                        <small> / ngày</small>
                                    </div>

                                    <button
                                        className="bt-cart-remove"
                                        onClick={() =>
                                            handleRemove(item.deviceId)
                                        }
                                        disabled={loading}
                                    >
                                        Xóa
                                    </button>
                                </div>
                            ))}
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
