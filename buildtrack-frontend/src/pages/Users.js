
import React, { useEffect, useState } from "react";
import {
    Search,
    Bell,
    Plus,
    Pencil,
    Trash2,
    Lock,
    Unlock,
    X,
    UserRound,
    Users,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Users.css";

function UsersPage() {
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [keyword, setKeyword] = useState("");
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [message, setMessage] = useState("");

    // LẤY THÔNG TIN NGƯỜI DÙNG ĐANG ĐĂNG NHẬP
    let currentUser = {};

    try {
        currentUser = JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
        currentUser = {};
    }

    const token = sessionStorage.getItem("token");

    const config = {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };

    // FORM
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        password: "",
        role: "Customer",
        status: true,
    });

    // ================================
    // CHUẨN HÓA VAI TRÒ
    // ================================

    const normalizeRole = (role) => {
        if (!role) return "";

        const value = String(role).toLowerCase();

        if (value === "admin") return "Admin";
        if (value === "manager") return "Manager";
        if (value === "customer") return "Customer";

        return role;
    };

    const roleName = (role) => {
        const normalized = normalizeRole(role);

        const roles = {
            Admin: "Quản trị viên",
            Manager: "Người quản lý thiết bị",
            Customer: "Người sử dụng",
        };

        return roles[normalized] || normalized;
    };

    const roleClass = (role) => {
        return normalizeRole(role).toLowerCase();
    };

    // ================================
    // LẤY DANH SÁCH TÀI KHOẢN
    // ================================

    const fetchUsers = async () => {
        try {
            setLoading(true);

            const res = await api.get("/users", config);

            setUsers(res.data.data || []);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Không thể tải danh sách tài khoản"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // ================================
    // FORM
    // ================================

    const resetForm = () => {
        setForm({
            fullName: "",
            email: "",
            password: "",
            role: "Customer",
            status: true,
        });

        setEditingId(null);
        setShowForm(false);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const openAddForm = () => {
        resetForm();
        setShowForm(true);
    };

    const openEditForm = (user) => {
        setEditingId(user._id);

        setForm({
            fullName: user.fullName || "",
            email: user.email || "",
            password: "",
            role: normalizeRole(user.role),
            status: user.status !== false,
        });

        setShowForm(true);
    };

    // ================================
    // THÊM / SỬA TÀI KHOẢN
    // ================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                role: normalizeRole(form.role),
                status: form.status,
            };

            if (form.password.trim()) {
                payload.password = form.password;
            }

            if (editingId) {
                await api.put(
                    `/users/${editingId}`,
                    payload,
                    config
                );

                setMessage("Cập nhật tài khoản thành công");
            } else {
                if (!form.password) {
                    setMessage("Vui lòng nhập mật khẩu");
                    return;
                }

                payload.password = form.password;

                await api.post("/users", payload, config);

                setMessage("Thêm tài khoản thành công");
            }

            resetForm();
            await fetchUsers();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Không thể lưu tài khoản"
            );
        }
    };

    // ================================
    // KHÓA / MỞ KHÓA
    // ================================

    const toggleStatus = async (user) => {
        const currentId = currentUser.id || currentUser._id;

        if (user._id === currentId && user.status !== false) {
            setMessage("Không thể tự khóa tài khoản của mình");
            return;
        }

        const action = user.status !== false
            ? "khóa"
            : "mở khóa";

        if (!window.confirm(
            `Bạn có chắc muốn ${action} tài khoản này?`
        )) {
            return;
        }

        try {
            await api.put(
                `/users/${user._id}`,
                { status: user.status === false },
                config
            );

            setMessage(
                user.status !== false
                    ? "Đã khóa tài khoản"
                    : "Đã mở khóa tài khoản"
            );

            await fetchUsers();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Không thể thay đổi trạng thái"
            );
        }
    };

    // ================================
    // XÓA TÀI KHOẢN
    // ================================

    const handleDelete = async (user) => {
        const currentId = currentUser.id || currentUser._id;

        if (user._id === currentId) {
            setMessage("Không thể tự xóa tài khoản của mình");
            return;
        }

        if (!window.confirm(
            `Bạn có chắc muốn xóa tài khoản ${user.email}?`
        )) {
            return;
        }

        try {
            await api.delete(`/users/${user._id}`, config);

            setMessage("Xóa tài khoản thành công");

            await fetchUsers();
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Không thể xóa tài khoản"
            );
        }
    };

    // ================================
    // TÌM KIẾM
    // ================================

    const filteredUsers = users.filter((user) => {
        const value = keyword.toLowerCase();

        return (
            user.fullName?.toLowerCase().includes(value) ||
            user.email?.toLowerCase().includes(value) ||
            user.role?.toLowerCase().includes(value)
        );
    });

    // ================================
    // GIAO DIỆN
    // ================================

    return (
        <div className="dashboard-container">

            {/* SIDEBAR DÙNG CHUNG */}
            <Sidebar />

            {/* MAIN */}
            <main className="dashboard-main users-main">

                {/* HEADER */}
                <header className="dashboard-topbar">

                    <div className="dashboard-topbar-title">
                        <h2>Quản lý tài khoản</h2>

                        <p>
                            Quản lý thông tin và quyền truy cập người dùng
                        </p>
                    </div>

                    <div className="dashboard-topbar-right">

                        <button
                            className="dashboard-icon-button"
                            onClick={() => navigate("/search")}
                            title="Tìm kiếm"
                        >
                            <Search size={20} />
                        </button>

                        <button
                            className="dashboard-icon-button"
                            title="Thông báo"
                        >
                            <Bell size={20} />
                        </button>

                        <div className="dashboard-profile">

                            <div className="dashboard-profile-avatar">
                                {(currentUser.fullName || "A")
                                    .charAt(0)
                                    .toUpperCase()}
                            </div>

                            <div className="dashboard-profile-info">
                                <strong>
                                    {currentUser.fullName || "Admin BuildTrack"}
                                </strong>

                                <span>
                                    {roleName(currentUser.role || "Admin")}
                                </span>
                            </div>

                        </div>

                    </div>
                </header>

                {/* CONTENT */}
                <div className="users-page-content">

                    {/* TIÊU ĐỀ */}
                    <div className="users-page-heading">

                        <div>
                            <h1>Quản lý tài khoản</h1>

                            <p>
                                Quản lý thông tin và quyền truy cập
                                người dùng trong hệ thống.
                            </p>
                        </div>

                    </div>

                    {/* MESSAGE */}
                    {message && (
                        <div className="users-message">
                            <span>{message}</span>

                            <button
                                onClick={() => setMessage("")}
                            >
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {/* SUMMARY */}
                    <section className="users-summary">

                        <div className="users-summary-icon">
                            <Users size={25} />
                        </div>

                        <div>
                            <span>Tổng số tài khoản</span>
                            <h2>{users.length}</h2>
                        </div>

                    </section>

                    {/* TABLE */}
                    <section className="users-content">

                        <div className="users-toolbar">

                            <div className="users-search">
                                <Search size={19} />

                                <input
                                    type="text"
                                    placeholder="Tìm theo họ tên, email hoặc vai trò..."
                                    value={keyword}
                                    onChange={(e) =>
                                        setKeyword(e.target.value)
                                    }
                                />
                            </div>

                            <button
                                className="users-add-btn"
                                onClick={openAddForm}
                            >
                                <Plus size={18} />
                                Thêm tài khoản
                            </button>

                        </div>

                        <div className="users-table-wrapper">

                            <table className="users-table">

                                <thead>
                                    <tr>
                                        <th>STT</th>
                                        <th>Họ và tên</th>
                                        <th>Email</th>
                                        <th>Vai trò</th>
                                        <th>Trạng thái</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {loading ? (
                                        <tr>
                                            <td colSpan="6">
                                                Đang tải dữ liệu...
                                            </td>
                                        </tr>
                                    ) : filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan="6">
                                                Không có tài khoản nào
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map((user, index) => (
                                            <tr key={user._id}>

                                                <td>{index + 1}</td>

                                                <td>
                                                    <div className="users-name-cell">

                                                        <div className="users-avatar">
                                                            {(user.fullName || "U")
                                                                .charAt(0)
                                                                .toUpperCase()}
                                                        </div>

                                                        <span>
                                                            {user.fullName}
                                                        </span>

                                                    </div>
                                                </td>

                                                <td>{user.email}</td>

                                                <td>
                                                    <span
                                                        className={`role-badge ${roleClass(user.role)}`}
                                                    >
                                                        {roleName(user.role)}
                                                    </span>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`status-badge ${user.status !== false
                                                            ? "active"
                                                            : "inactive"
                                                            }`}
                                                    >
                                                        {user.status !== false
                                                            ? "Hoạt động"
                                                            : "Đã khóa"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="users-actions">

                                                        {/* SỬA */}
                                                        <button
                                                            title="Sửa tài khoản"
                                                            onClick={() =>
                                                                openEditForm(user)
                                                            }
                                                        >
                                                            <Pencil size={17} />
                                                        </button>

                                                        {/* KHÓA / MỞ KHÓA */}
                                                        <button
                                                            title={
                                                                user.status !== false
                                                                    ? "Khóa tài khoản"
                                                                    : "Mở khóa tài khoản"
                                                            }
                                                            onClick={() =>
                                                                toggleStatus(user)
                                                            }
                                                        >
                                                            {user.status !== false
                                                                ? <Lock size={17} />
                                                                : <Unlock size={17} />
                                                            }
                                                        </button>

                                                        {/* XÓA */}
                                                        <button
                                                            title="Xóa tài khoản"
                                                            className="delete"
                                                            onClick={() =>
                                                                handleDelete(user)
                                                            }
                                                        >
                                                            <Trash2 size={17} />
                                                        </button>

                                                    </div>
                                                </td>

                                            </tr>
                                        ))
                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>

                </div>

            </main>

            {/* MODAL */}
            {showForm && (
                <div
                    className="users-modal-overlay"
                    onClick={(e) => {
                        if (
                            e.target.className ===
                            "users-modal-overlay"
                        ) {
                            resetForm();
                        }
                    }}
                >

                    <div className="users-modal">

                        <div className="users-modal-header">

                            <h2>
                                {editingId
                                    ? "Cập nhật tài khoản"
                                    : "Thêm tài khoản"}
                            </h2>

                            <button onClick={resetForm}>
                                <X size={21} />
                            </button>

                        </div>

                        <form onSubmit={handleSubmit}>

                            <label>Họ và tên</label>

                            <input
                                name="fullName"
                                value={form.fullName}
                                onChange={handleChange}
                                placeholder="Nhập họ và tên"
                                required
                            />

                            <label>Email</label>

                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="Nhập email"
                                required
                            />

                            <label>
                                Mật khẩu
                                {editingId &&
                                    " (Để trống nếu không đổi)"}
                            </label>

                            <input
                                type="password"
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                placeholder="Nhập mật khẩu"
                                required={!editingId}
                                minLength={6}
                            />

                            <label>Vai trò</label>

                            <select
                                name="role"
                                value={form.role}
                                onChange={handleChange}
                            >
                                <option value="Admin">
                                    Quản trị viên
                                </option>

                                <option value="Manager">
                                    Người quản lý thiết bị
                                </option>

                                <option value="Customer">
                                    Người sử dụng
                                </option>
                            </select>

                            {editingId && (
                                <label className="users-checkbox">

                                    <input
                                        type="checkbox"
                                        name="status"
                                        checked={form.status}
                                        onChange={handleChange}
                                    />

                                    Tài khoản đang hoạt động

                                </label>
                            )}

                            <div className="users-form-actions">

                                <button
                                    type="button"
                                    onClick={resetForm}
                                >
                                    Hủy
                                </button>

                                <button type="submit">
                                    {editingId
                                        ? "Lưu thay đổi"
                                        : "Tạo tài khoản"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

        </div>
    );
}

export default UsersPage;
