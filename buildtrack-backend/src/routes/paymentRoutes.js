const {
    getAllPayments,
    getPaymentSummary,
    getPaymentsByRental,
    getPaymentById,
    createPayment,
    updatePayment,
    payMyPayment,
    confirmPayment,
    failPayment,
    refundPayment,
    cancelPayment,
    deletePayment
} = require("../controllers/paymentController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const paymentRoutes = async (req, res) => {
    const { method } = req;
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // Chỉ xử lý API thanh toán
    if (pathname !== "/api/payments" && !pathname.startsWith("/api/payments/")) {
        return false;
    }

    // GET /api/payments/summary (đặt trước route động :id)
    if (method === "GET" && pathname === "/api/payments/summary") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        await getPaymentSummary(req, res);
        return true;
    }

    // GET /api/payments/rental/:rentalId
    const byRental = pathname.match(/^\/api\/payments\/rental\/([^/]+)$/);
    if (method === "GET" && byRental) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

        req.params = { rentalId: byRental[1] };
        await getPaymentsByRental(req, res);
        return true;
    }

    // GET /api/payments
    if (method === "GET" && pathname === "/api/payments") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

        await getAllPayments(req, res);
        return true;
    }

    // POST /api/payments
    if (method === "POST" && pathname === "/api/payments") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        await createPayment(req, res);
        return true;
    }

    // POST /api/payments/:id/pay (Customer tự thanh toán)
    const payMatch = pathname.match(/^\/api\/payments\/([^/]+)\/pay$/);
    if (method === "POST" && payMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Customer"], res)) return true;

        req.params = { id: payMatch[1] };
        await payMyPayment(req, res);
        return true;
    }

    // POST /api/payments/:id/confirm
    const confirmMatch = pathname.match(/^\/api\/payments\/([^/]+)\/confirm$/);
    if (method === "POST" && confirmMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: confirmMatch[1] };
        await confirmPayment(req, res);
        return true;
    }

    // POST /api/payments/:id/fail
    const failMatch = pathname.match(/^\/api\/payments\/([^/]+)\/fail$/);
    if (method === "POST" && failMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: failMatch[1] };
        await failPayment(req, res);
        return true;
    }

    // POST /api/payments/:id/refund
    const refundMatch = pathname.match(/^\/api\/payments\/([^/]+)\/refund$/);
    if (method === "POST" && refundMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: refundMatch[1] };
        await refundPayment(req, res);
        return true;
    }

    // POST /api/payments/:id/cancel
    const cancelMatch = pathname.match(/^\/api\/payments\/([^/]+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: cancelMatch[1] };
        await cancelPayment(req, res);
        return true;
    }

    // Dynamic /api/payments/:id
    const idMatch = pathname.match(/^\/api\/payments\/([^/]+)$/);
    if (idMatch) {
        req.params = { id: idMatch[1] };

        if (method === "GET") {
            if (!await authenticate(req, res)) return true;
            if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

            await getPaymentById(req, res);
            return true;
        }

        if (method === "PUT") {
            if (!await authenticate(req, res)) return true;
            if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

            await updatePayment(req, res);
            return true;
        }

        if (method === "DELETE") {
            if (!await authenticate(req, res)) return true;
            if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

            await deletePayment(req, res);
            return true;
        }
    }

    return false;
};

module.exports = paymentRoutes;
