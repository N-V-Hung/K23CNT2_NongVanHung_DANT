
const CART_KEY = "buildtrack_cart";

export const getCart = () => {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
        return [];
    }
};

const saveCart = (cart) => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    window.dispatchEvent(new Event("cartUpdated"));
};

export const addToCart = (device) => {
    const cart = getCart();
    const deviceId = device._id || device.id;

    const existing = cart.find(
        (item) => item.deviceId === deviceId
    );

    if (existing) {
        if (existing.quantity >= Number(device.quantity || 0)) {
            return {
                success: false,
                message: "Số lượng thiết bị đã đạt giới hạn."
            };
        }

        existing.quantity += 1;
    } else {
        if (Number(device.quantity || 0) < 1) {
            return {
                success: false,
                message: "Thiết bị hiện không còn hàng."
            };
        }

        cart.push({
            deviceId,
            deviceCode: device.deviceCode,
            name: device.name,
            price: Number(device.price || 0),
            image: device.image || "",
            availableQuantity: Number(device.quantity || 0),
            quantity: 1
        });
    }

    saveCart(cart);

    return {
        success: true,
        message: "Đã thêm thiết bị vào giỏ hàng."
    };
};

export const updateCartQuantity = (deviceId, quantity) => {
    const cart = getCart();
    const item = cart.find(
        (item) => item.deviceId === deviceId
    );

    if (!item) return;

    if (
        quantity < 1 ||
        quantity > item.availableQuantity
    ) return;

    item.quantity = quantity;
    saveCart(cart);
};

export const removeFromCart = (deviceId) => {
    saveCart(
        getCart().filter(item => item.deviceId !== deviceId)
    );
};

export const clearCart = () => {
    saveCart([]);
};
