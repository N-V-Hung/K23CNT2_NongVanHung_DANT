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

    const handleQuantityChange = (id, quantity) => {
        updateCartQuantity(id, quantity);
        loadCart();
    };

    const handleRemove = (id) => {
        if (window.confirm("Bạn có chắc muốn xóa thiết bị này?")) {
            removeFromCart(id);
            loadCart();
        }
    };

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString("vi-VN") + " VNĐ";
    };

    const totalQuantity = cart.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    // Tổng tiền thuê dự kiến = đơn giá/ngày x số lượng x số ngày
    const totalPrice = cart.reduce(
        (total, item) =>
            total + Number(item.price || 0) * Number(item.quantity || 0),
        0
    );

    const estimatedRentalPrice = totalPrice * Number(rentalDuration);

    const handleCheckout = async () => {
        if (cart.length === 0) {
            alert("Giỏ hàng của bạn đang trống.");
            return;
        }

        if (!Number.isInteger(Number(rentalDuration)) || Number(rentalDuration) < 1) {
            alert("Thời hạn thuê phải là số nguyên lớn hơn hoặc bằng 1 ngày.");
            return;
        }

        const invalidItem = cart.find(
            (item) => !item.deviceId || Number(item.quantity) < 1
        );

        if (invalidItem) {
            alert("Có thiết bị không hợp lệ trong giỏ hàng. Vui lòng kiểm tra lại.");
            return;
        }

        setLoading(true);

        const successfulItems = [];
        const failedItems = [];

        try {
            // Tạo từng phiếu thuê riêng cho mỗi thiết bị
            for (const item of cart) {
                try {
                    await api.post("/rentals", {
                        deviceId: item.deviceId,
                        quantity: Number(item.quantity),
                        rentalDuration: Number(rentalDuration),
                        note: ""
                    });

                    successfulItems.push(item);
                } catch (error) {
                    failedItems.push({
                        name: item.name,
                        message:
                            error.response?.data?.message ||
                            "Không thể tạo yêu cầu thuê."
                    });
                }
            }

            // Chỉ xóa những thiết bị đã tạo phiếu thuê thành công
            successfulItems.forEach((item) => {
                removeFromCart(item.deviceId);
            });

            loadCart();

            if (successfulItems.length > 0) {
                window.alert(
                    `Đã gửi thành công ${successfulItems.length} yêu cầu thuê thiết bị. Bạn có thể theo dõi tại mục Đơn thuê của tôi.`
                );

                navigate("/customer/orders");
            }

            if (failedItems.length > 0) {
                const errorDetails = failedItems
                    .map((item) => `- ${item.name}: ${item.message}`)
                    .join("\n");

                window.alert(
                    `Có ${failedItems.length} thiết bị chưa gửi được yêu cầu thuê:\n${errorDetails}\n\nCác thiết bị này vẫn được giữ trong giỏ hàng.`
                );
            }

            if (successfulItems.length === 0 && failedItems.length === 0) {
                alert("Không có yêu cầu thuê nào được gửi.");
            }
        } catch (error) {
            console.error("Lỗi tạo phiếu thuê:", error);
            alert(
                error.response?.data?.message ||
                "Có lỗi xảy ra khi gửi yêu cầu thuê. Vui lòng thử lại."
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
                                            disabled={item.quantity <= 1 || loading}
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
                            <h2>Tổng quan giỏ hàng</h2>

                            <div>
                                <span>Tổng số lượng:</span>
                                <strong>{totalQuantity}</strong>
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
                                Tổng tiền được tính theo đơn giá mỗi ngày,
                                số lượng thiết bị và thời hạn thuê. Yêu cầu
                                sẽ ở trạng thái chờ xác nhận sau khi gửi.
                            </p>

                            <button
                                className="bt-cart-checkout"
                                onClick={handleCheckout}
                                disabled={loading}
                            >
                                {loading
                                    ? "Đang gửi yêu cầu..."
                                    : "Gửi yêu cầu thuê thiết bị"}
                            </button>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default Cart;