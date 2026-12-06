
import React, { useEffect, useState } from "react";
import {
    Boxes,
    Plus,
    Edit,
    Trash2,
    RefreshCw,
    X,
    Save,
    Search,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";

import "../styles/Dashboard.css";
import "../styles/Categories.css";


// ==========================================
// TẠO SLUG TỪ TÊN DANH MỤC
// ==========================================

const createSlug = (text = "") => {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
};


// ==========================================
// COMPONENT CATEGORIES
// ==========================================

function Categories() {

    const [categories, setCategories] = useState([]);
    const [keyword, setKeyword] = useState("");

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        name: "",
        description: "",
    });

    const token = sessionStorage.getItem("token");

    const headers = {
        Authorization: `Bearer ${token}`,
    };


    // ==========================================
    // LẤY DANH SÁCH DANH MỤC
    // ==========================================

    const fetchCategories = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/categories", {
                headers,
            });

            const result =
                response.data?.data ??
                response.data?.categories ??
                response.data ??
                [];

            setCategories(Array.isArray(result) ? result : []);

        } catch (err) {
            console.error("Fetch categories:", err);

            setError(
                err.response?.data?.message ||
                "Không thể tải danh sách danh mục."
            );

        } finally {
            setLoading(false);
        }
    };


    // ==========================================
    // LOAD LẦN ĐẦU
    // ==========================================

    useEffect(() => {
        fetchCategories();
    }, []);


    // ==========================================
    // MỞ FORM THÊM
    // ==========================================

    const openAddForm = () => {

        setEditingId(null);

        setFormData({
            name: "",
            description: "",
        });

        setError("");
        setSuccess("");

        setShowForm(true);
    };


    // ==========================================
    // MỞ FORM SỬA
    // ==========================================

    const openEditForm = (category) => {

        setEditingId(category._id);

        setFormData({
            name: category.name || "",
            description: category.description || "",
        });

        setError("");
        setSuccess("");

        setShowForm(true);
    };


    // ==========================================
    // THAY ĐỔI FORM
    // ==========================================

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };


    // ==========================================
    // THÊM / CẬP NHẬT DANH MỤC
    // ==========================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        const name = formData.name.trim();

        if (!name) {
            setError("Vui lòng nhập tên danh mục.");
            return;
        }

        try {

            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                name,
                slug: createSlug(name),
                description: formData.description.trim(),
            };

            if (editingId) {

                await api.put(
                    `/categories/${editingId}`,
                    payload,
                    { headers }
                );

                setSuccess("Cập nhật danh mục thành công.");

            } else {

                await api.post(
                    "/categories",
                    payload,
                    { headers }
                );

                setSuccess("Thêm danh mục thành công.");
            }

            setShowForm(false);
            setEditingId(null);

            setFormData({
                name: "",
                description: "",
            });

            await fetchCategories();

        } catch (err) {

            console.error("Save category:", err);

            setError(
                err.response?.data?.message ||
                "Không thể lưu danh mục."
            );

        } finally {

            setSaving(false);
        }
    };


    // ==========================================
    // XÓA DANH MỤC
    // ==========================================

    const handleDelete = async (category) => {

        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa danh mục "${category.name}" không?`
        );

        if (!confirmed) return;

        try {

            setError("");
            setSuccess("");

            await api.delete(
                `/categories/${category._id}`,
                { headers }
            );

            setSuccess("Xóa danh mục thành công.");

            await fetchCategories();

        } catch (err) {

            console.error("Delete category:", err);

            setError(
                err.response?.data?.message ||
                "Không thể xóa danh mục."
            );
        }
    };


    // ==========================================
    // TÌM KIẾM
    // ==========================================

    const filteredCategories = categories.filter((category) => {

        const value = keyword.toLowerCase().trim();

        return (
            (category.name || "")
                .toLowerCase()
                .includes(value) ||

            (category.description || "")
                .toLowerCase()
                .includes(value) ||

            (category.slug || "")
                .toLowerCase()
                .includes(value)
        );
    });


    // ==========================================
    // GIAO DIỆN
    // ==========================================

    return (

        <div className="dashboard-container">

            {/* SIDEBAR DÙNG CHUNG */}
            <Sidebar />


            {/* NỘI DUNG CHÍNH */}
            <main className="dashboard-main">

                <div className="dashboard-content">

                    <div className="categories-page">


                        {/* TIÊU ĐỀ */}
                        <div className="categories-heading">

                            <div>

                                <h1>
                                    Quản lý danh mục
                                </h1>

                                <p>
                                    Quản lý các nhóm thiết bị
                                    trong hệ thống BuildTrack.
                                </p>

                            </div>


                            <button
                                className="category-add-button"
                                onClick={openAddForm}
                            >

                                <Plus size={18} />

                                Thêm danh mục

                            </button>

                        </div>


                        {/* THÔNG BÁO */}
                        {error && (

                            <div className="category-alert error">

                                {error}

                            </div>

                        )}

                        {success && (

                            <div className="category-alert success">

                                {success}

                            </div>

                        )}


                        {/* TÌM KIẾM */}
                        <section className="category-filter">

                            <div className="category-search-input">

                                <Search size={18} />

                                <input
                                    type="text"
                                    placeholder="Tìm kiếm danh mục..."
                                    value={keyword}
                                    onChange={(e) =>
                                        setKeyword(e.target.value)
                                    }
                                />

                            </div>


                            <button
                                className="category-refresh-button"
                                onClick={fetchCategories}
                                disabled={loading}
                            >

                                <RefreshCw
                                    size={17}
                                />

                                Làm mới

                            </button>

                        </section>


                        {/* BẢNG DANH MỤC */}
                        <section className="category-table-panel">


                            {/* HEADER BẢNG */}
                            <div className="category-table-heading">

                                <div>

                                    <h3>
                                        Danh sách danh mục
                                    </h3>

                                    <p>
                                        Tổng số:{" "}
                                        {filteredCategories.length}
                                        {" "}danh mục
                                    </p>

                                </div>


                                <div className="category-total">

                                    <Boxes size={19} />

                                    {filteredCategories.length}

                                </div>

                            </div>


                            {/* LOADING */}
                            {loading ? (

                                <div className="category-empty">

                                    Đang tải dữ liệu...

                                </div>


                            ) : filteredCategories.length === 0 ? (

                                /* KHÔNG CÓ DỮ LIỆU */
                                <div className="category-empty">

                                    <Boxes size={38} />

                                    <p>
                                        Chưa có danh mục phù hợp.
                                    </p>

                                </div>


                            ) : (

                                /* BẢNG */
                                <div className="category-table-wrapper">

                                    <table className="category-table">

                                        <thead>

                                            <tr>

                                                <th>
                                                    STT
                                                </th>

                                                <th>
                                                    Tên danh mục
                                                </th>

                                                <th>
                                                    Mô tả
                                                </th>

                                                <th>
                                                    Thao tác
                                                </th>

                                            </tr>

                                        </thead>


                                        <tbody>

                                            {filteredCategories.map(
                                                (category, index) => (

                                                    <tr
                                                        key={category._id}
                                                    >

                                                        <td>
                                                            {index + 1}
                                                        </td>


                                                        <td>

                                                            <strong>
                                                                {category.name}
                                                            </strong>

                                                        </td>


                                                        <td>

                                                            {category.description ||
                                                                "—"}

                                                        </td>


                                                        <td>

                                                            <div className="category-actions">


                                                                {/* SỬA */}
                                                                <button
                                                                    title="Sửa danh mục"
                                                                    onClick={() =>
                                                                        openEditForm(category)
                                                                    }
                                                                >

                                                                    <Edit size={17} />

                                                                </button>


                                                                {/* XÓA */}
                                                                <button
                                                                    title="Xóa danh mục"
                                                                    className="category-delete"
                                                                    onClick={() =>
                                                                        handleDelete(category)
                                                                    }
                                                                >

                                                                    <Trash2 size={17} />

                                                                </button>


                                                            </div>

                                                        </td>

                                                    </tr>

                                                )
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                            )}

                        </section>

                    </div>

                </div>

            </main>


            {/* ==================================
                FORM THÊM / SỬA
            ================================== */}

            {showForm && (

                <div className="category-modal-overlay">

                    <div className="category-modal">


                        {/* HEADER FORM */}
                        <div className="category-modal-heading">

                            <div>

                                <h2>

                                    {editingId
                                        ? "Cập nhật danh mục"
                                        : "Thêm danh mục"}

                                </h2>

                                <p>
                                    Nhập thông tin danh mục thiết bị.
                                </p>

                            </div>


                            <button
                                className="category-close"
                                onClick={() => setShowForm(false)}
                                type="button"
                            >

                                <X size={21} />

                            </button>

                        </div>


                        {/* FORM */}
                        <form onSubmit={handleSubmit}>


                            {/* TÊN */}
                            <label>
                                Tên danh mục *
                            </label>

                            <input
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Ví dụ: Xe tải"
                                required
                                maxLength={100}
                            />


                            {/* MÔ TẢ */}
                            <label>
                                Mô tả
                            </label>

                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows={4}
                                placeholder="Nhập mô tả danh mục"
                            />


                            {/* BUTTON */}
                            <div className="category-modal-actions">


                                <button
                                    type="button"
                                    className="category-cancel"
                                    onClick={() => setShowForm(false)}
                                >

                                    Hủy

                                </button>


                                <button
                                    type="submit"
                                    className="category-save"
                                    disabled={saving}
                                >

                                    <Save size={17} />

                                    {saving
                                        ? "Đang lưu..."
                                        : "Lưu thông tin"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    );
}

export default Categories;
