const {
    getAllRentals,
    getRentalById,
    createRental,
    approveRental,
    rejectRental,
    handoverRental,
    returnRental,
    requestExtension,
    approveExtension,
    rejectExtension,
    cancelExtension,
    cancelRental,
    deleteRental
} = require("../controllers/rentalController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const rentalRoutes = async (req, res) => {
    const { method } = req;
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // GET /api/rentals
    if (method === "GET" && pathname === "/api/rentals") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

        await getAllRentals(req, res);
        return true;
    }

    // POST /api/rentals
    if (method === "POST" && pathname === "/api/rentals") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Customer", "Manager", "Admin"], res)) return true;

        await createRental(req, res);
        return true;
    }

    // POST /api/rentals/:id/approve
    const approve = pathname.match(/^\/api\/rentals\/([^/]+)\/approve$/);

    if (method === "POST" && approve) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: approve[1] };

        await approveRental(req, res);
        return true;
    }

    // POST /api/rentals/:id/reject
    const reject = pathname.match(/^\/api\/rentals\/([^/]+)\/reject$/);

    if (method === "POST" && reject) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: reject[1] };

        await rejectRental(req, res);
        return true;
    }

    // POST /api/rentals/:id/handover
    const handover = pathname.match(/^\/api\/rentals\/([^/]+)\/handover$/);

    if (method === "POST" && handover) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: handover[1] };

        await handoverRental(req, res);
        return true;
    }

    // POST /api/rentals/:id/return
    const returnDevice = pathname.match(/^\/api\/rentals\/([^/]+)\/return$/);

    if (method === "POST" && returnDevice) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: returnDevice[1] };

        await returnRental(req, res);
        return true;
    }

    // POST /api/rentals/:id/extension
    const extension = pathname.match(/^\/api\/rentals\/([^/]+)\/extension$/);

    if (method === "POST" && extension) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Customer"], res)) return true;

        req.params = { id: extension[1] };

        await requestExtension(req, res);
        return true;
    }

    // POST /api/rentals/:id/extension/approve
    const approveExtensionMatch = pathname.match(
        /^\/api\/rentals\/([^/]+)\/extension\/approve$/
    );

    if (method === "POST" && approveExtensionMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: approveExtensionMatch[1] };

        await approveExtension(req, res);
        return true;
    }

    // POST /api/rentals/:id/extension/reject
    const rejectExtensionMatch = pathname.match(
        /^\/api\/rentals\/([^/]+)\/extension\/reject$/
    );

    if (method === "POST" && rejectExtensionMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: rejectExtensionMatch[1] };

        await rejectExtension(req, res);
        return true;
    }

    // POST /api/rentals/:id/extension/cancel
    const cancelExtensionMatch = pathname.match(
        /^\/api\/rentals\/([^/]+)\/extension\/cancel$/
    );

    if (method === "POST" && cancelExtensionMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Customer"], res)) return true;

        req.params = { id: cancelExtensionMatch[1] };

        await cancelExtension(req, res);
        return true;
    }

    // POST /api/rentals/:id/cancel
    const cancel = pathname.match(/^\/api\/rentals\/([^/]+)\/cancel$/);

    if (method === "POST" && cancel) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

        req.params = { id: cancel[1] };

        await cancelRental(req, res);
        return true;
    }

    // DELETE /api/rentals/:id
    const deleteMatch = pathname.match(/^\/api\/rentals\/([^/]+)$/);

    if (method === "DELETE" && deleteMatch) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        req.params = { id: deleteMatch[1] };

        await deleteRental(req, res);
        return true;
    }

    // GET /api/rentals/:id
    const getById = pathname.match(/^\/api\/rentals\/([^/]+)$/);

    if (method === "GET" && getById) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager", "Customer"], res)) return true;

        req.params = { id: getById[1] };

        await getRentalById(req, res);
        return true;
    }

    return false;
};

module.exports = rentalRoutes;
