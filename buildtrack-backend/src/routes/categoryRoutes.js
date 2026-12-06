const {
    getCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory
} = require("../controllers/categoryController");

const { authenticate, authorize } = require("../middleware/authMiddleware");

const categoryRoutes = async (req, res) => {
    const { method } = req;
    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;

    // GET /api/categories
    if (method === "GET" && pathname === "/api/categories") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        return await getCategories(req, res);
    }

    // POST /api/categories
    if (method === "POST" && pathname === "/api/categories") {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin"], res)) return true;

        return await createCategory(req, res);
    }

    // GET /api/categories/:id
    const getById = pathname.match(/^\/api\/categories\/([^/]+)$/);

    if (method === "GET" && getById) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin", "Manager"], res)) return true;

        return await getCategoryById(req, res, getById[1]);
    }

    // PUT /api/categories/:id
    const updateById = pathname.match(/^\/api\/categories\/([^/]+)$/);

    if (method === "PUT" && updateById) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin"], res)) return true;

        return await updateCategory(req, res, updateById[1]);
    }

    // DELETE /api/categories/:id
    const deleteById = pathname.match(/^\/api\/categories\/([^/]+)$/);

    if (method === "DELETE" && deleteById) {
        if (!await authenticate(req, res)) return true;
        if (!authorize(req.user, ["Admin"], res)) return true;

        return await deleteCategory(req, res, deleteById[1]);
    }

    return false;
};

module.exports = categoryRoutes;