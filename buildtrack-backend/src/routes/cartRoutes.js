const {
    getMyCart,
    addItemToCart,
    updateCartMeta,
    updateCartItemQuantity,
    removeItemFromCart,
    clearMyCart,
    checkoutCart
} = require("../controllers/cartController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const cartRoutes = async (req, res) => {
    const { method } = req;
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Chỉ xử lý API giỏ hàng
    if (pathname !== "/api/cart" && !pathname.startsWith("/api/cart/")) {
        return false;
    }

    // Kiểm tra đăng nhập & quyền Customer
    if (!await authenticate(req, res)) return true;
    if (!authorize(req.user, ["Customer"], res)) return true;

    // GET /api/cart
    if (method === "GET" && pathname === "/api/cart") {
        await getMyCart(req, res);
        return true;
    }

    // PUT /api/cart (cập nhật rentalDuration / note)
    if (method === "PUT" && pathname === "/api/cart") {
        await updateCartMeta(req, res);
        return true;
    }

    // DELETE /api/cart (xóa toàn bộ giỏ hàng)
    if (method === "DELETE" && pathname === "/api/cart") {
        await clearMyCart(req, res);
        return true;
    }

    // POST /api/cart/items (thêm thiết bị vào giỏ)
    if (method === "POST" && pathname === "/api/cart/items") {
        await addItemToCart(req, res);
        return true;
    }

    // POST /api/cart/checkout (chuyển giỏ hàng thành đơn thuê)
    if (method === "POST" && pathname === "/api/cart/checkout") {
        await checkoutCart(req, res);
        return true;
    }

    // Match /api/cart/items/:deviceId
    const itemMatch = pathname.match(/^\/api\/cart\/items\/([^/]+)$/);

    if (itemMatch) {
        req.params = { deviceId: itemMatch[1] };

        if (method === "PUT") {
            await updateCartItemQuantity(req, res);
            return true;
        }

        if (method === "DELETE") {
            await removeItemFromCart(req, res);
            return true;
        }
    }

    return false;
};

module.exports = cartRoutes;
