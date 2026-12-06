import api from "./api";

// Đăng nhập
export const login = async (data) => {
    const response = await api.post("/auth/login", data);
    return response.data;
};

// Đăng ký
export const register = async (data) => {
    const response = await api.post("/auth/register", data);
    return response.data;
};

// Đăng xuất
export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
};