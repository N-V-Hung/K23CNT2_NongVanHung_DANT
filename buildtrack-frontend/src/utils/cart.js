import api from "../services/api";

const emitCartUpdated = () => {
    window.dispatchEvent(new Event("cartUpdated"));
};

const getErrorMessage = (error, fallback) => {
    return error?.response?.data?.message || fallback;
};

// Lấy giỏ hàng từ Backend (MongoDB)
export const getCart = async () => {
    try {
        const response = await api.get("/cart");

        if (response.data?.success) {
            return {
                success: true,
                data: response.data.data
            };
        }

        return {
            success: false,
            message: response.data?.message || "Không thể tải giỏ hàng.",
            data: null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể kết nối đến máy chủ."),
            data: null
        };
    }
};

// Thêm thiết bị vào giỏ hàng trên Backend
export const addToCart = async (device, quantity = 1) => {
    const deviceId = device?._id || device?.id;

    if (!deviceId) {
        return {
            success: false,
            message: "Thiết bị không hợp lệ."
        };
    }

    try {
        const response = await api.post("/cart/items", {
            deviceId,
            quantity: Number(quantity) || 1
        });

        if (response.data?.success) {
            emitCartUpdated();
        }

        return {
            success: Boolean(response.data?.success),
            message: response.data?.message || "Đã thêm thiết bị vào giỏ hàng.",
            data: response.data?.data || null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể thêm thiết bị vào giỏ hàng.")
        };
    }
};

// Cập nhật số ngày thuê / ghi chú của giỏ hàng
export const updateCartMeta = async ({ rentalDuration, note }) => {
    try {
        const payload = {};

        if (rentalDuration !== undefined) {
            payload.rentalDuration = Number(rentalDuration);
        }

        if (note !== undefined) {
            payload.note = note;
        }

        const response = await api.put("/cart", payload);

        if (response.data?.success) {
            emitCartUpdated();
        }

        return {
            success: Boolean(response.data?.success),
            message: response.data?.message || "Đã cập nhật giỏ hàng.",
            data: response.data?.data || null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể cập nhật giỏ hàng.")
        };
    }
};

// Cập nhật số lượng 1 thiết bị trong giỏ
export const updateCartQuantity = async (deviceId, quantity) => {
    try {
        const response = await api.put(`/cart/items/${deviceId}`, {
            quantity: Number(quantity)
        });

        if (response.data?.success) {
            emitCartUpdated();
        }

        return {
            success: Boolean(response.data?.success),
            message: response.data?.message || "Đã cập nhật số lượng.",
            data: response.data?.data || null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể cập nhật số lượng.")
        };
    }
};

// Xóa 1 thiết bị khỏi giỏ
export const removeFromCart = async (deviceId) => {
    try {
        const response = await api.delete(`/cart/items/${deviceId}`);

        if (response.data?.success) {
            emitCartUpdated();
        }

        return {
            success: Boolean(response.data?.success),
            message: response.data?.message || "Đã xóa thiết bị khỏi giỏ hàng.",
            data: response.data?.data || null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể xóa thiết bị khỏi giỏ hàng.")
        };
    }
};

// Xóa toàn bộ giỏ hàng
export const clearCart = async () => {
    try {
        const response = await api.delete("/cart");

        if (response.data?.success) {
            emitCartUpdated();
        }

        return {
            success: Boolean(response.data?.success),
            message: response.data?.message || "Đã xóa toàn bộ giỏ hàng.",
            data: response.data?.data || null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể xóa giỏ hàng.")
        };
    }
};

// Chuyển giỏ hàng thành 1 đơn thuê trên Backend
export const checkoutCart = async ({ rentalDuration, note }) => {
    try {
        const response = await api.post("/cart/checkout", {
            rentalDuration: Number(rentalDuration),
            note: note || ""
        });

        if (response.data?.success) {
            emitCartUpdated();
        }

        return {
            success: Boolean(response.data?.success),
            message: response.data?.message || "Gửi đơn thuê thành công.",
            data: response.data?.data || null
        };
    } catch (error) {
        return {
            success: false,
            message: getErrorMessage(error, "Không thể gửi đơn thuê. Vui lòng thử lại.")
        };
    }
};
