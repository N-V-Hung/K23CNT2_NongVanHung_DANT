
import React, { useEffect, useState } from "react";
import {
    UserRound,
    Mail,
    ShieldCheck,
    CalendarDays,
    Pencil,
    Save,
    X,
    RefreshCw
} from "lucide-react";

import api from "../../services/api";
import CustomerSidebar from "../../components/CustomerSidebar";
import "../../styles/customer/CustomerProfile.css";

const roleText = {
    Admin: "Quản trị viên",
    Manager: "Người quản lý thiết bị",
    Customer: "Khách hàng"
};

function CustomerProfile() {
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({
        fullName: "",
        email: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/users/me");

            if (response.data.success) {
                const user = response.data.data;

                setProfile(user);
                setForm({
                    fullName: user.fullName || "",
                    email: user.email || ""
                });
            } else {
                setError(
                    response.data.message ||
                    "Không thể tải thông tin cá nhân."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể kết nối đến máy chủ."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const handleCancel = () => {
        setForm({
            fullName: profile?.fullName || "",
            email: profile?.email || ""
        });

        setEditing(false);
        setError("");
        setMessage("");
    };

    const handleSave = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        const fullName = form.fullName.trim();
        const email = form.email.trim().toLowerCase();

        if (!fullName) {
            setError("Vui lòng nhập họ và tên.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError("Email không hợp lệ.");
            return;
        }

        try {
            setSaving(true);

            const response = await api.put("/users/me", {
                fullName,
                email
            });

            if (response.data.success) {
                const updatedUser = response.data.data;

                setProfile(updatedUser);
                setForm({
                    fullName: updatedUser.fullName || "",
                    email: updatedUser.email || ""
                });

                setEditing(false);
                setMessage("Cập nhật thông tin thành công.");
            } else {
                setError(
                    response.data.message ||
                    "Cập nhật thông tin thất bại."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể cập nhật thông tin."
            );
        } finally {
            setSaving(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "Chưa có thông tin";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Chưa có thông tin";
        }

        return parsedDate.toLocaleDateString("vi-VN");
    };

    return (
        <div className="bt-profile-layout">
            <CustomerSidebar />

            <main className="bt-profile-main">
                <header className="bt-profile-header">
                    <div>
                        <span className="bt-profile-eyebrow">
                            TÀI KHOẢN CỦA BẠN
                        </span>
                        <h1>Thông tin cá nhân</h1>
                        <p>
                            Xem và cập nhật thông tin tài khoản BuildTrack.
                        </p>
                    </div>

                    <div className="bt-profile-header-icon">
                        <UserRound size={25} />
                    </div>
                </header>

                {loading ? (
                    <div className="bt-profile-message">
                        <RefreshCw size={20} />
                        Đang tải thông tin tài khoản...
                    </div>
                ) : error && !profile ? (
                    <div className="bt-profile-message error">
                        {error}
                        <button onClick={fetchProfile}>
                            Thử lại
                        </button>
                    </div>
                ) : profile ? (
                    <>
                        <section className="bt-profile-cover">
                            <div className="bt-profile-avatar">
                                <UserRound size={42} />
                            </div>

                            <div className="bt-profile-cover-info">
                                <span>THÀNH VIÊN BUILDTRACK</span>
                                <h2>{profile.fullName}</h2>
                                <p>{profile.email}</p>
                            </div>

                            <div className="bt-profile-role">
                                <ShieldCheck size={17} />
                                {roleText[profile.role] || profile.role}
                            </div>
                        </section>

                        {message && (
                            <div className="bt-profile-alert success">
                                {message}
                            </div>
                        )}

                        {error && (
                            <div className="bt-profile-alert error">
                                {error}
                            </div>
                        )}

                        <section className="bt-profile-card">
                            <div className="bt-profile-card-heading">
                                <div>
                                    <h2>Thông tin tài khoản</h2>
                                    <p>
                                        Thông tin được sử dụng trong quá trình thuê thiết bị.
                                    </p>
                                </div>

                                {!editing && (
                                    <button
                                        type="button"
                                        className="bt-profile-edit-button"
                                        onClick={() => {
                                            setEditing(true);
                                            setMessage("");
                                            setError("");
                                        }}
                                    >
                                        <Pencil size={16} />
                                        Chỉnh sửa
                                    </button>
                                )}
                            </div>

                            <form onSubmit={handleSave}>
                                <div className="bt-profile-fields">
                                    <div className="bt-profile-field">
                                        <label>Họ và tên</label>
                                        <div className="bt-profile-input-wrap">
                                            <UserRound size={18} />
                                            <input
                                                type="text"
                                                name="fullName"
                                                value={form.fullName}
                                                onChange={handleChange}
                                                disabled={!editing}
                                                placeholder="Nhập họ và tên"
                                            />
                                        </div>
                                    </div>

                                    <div className="bt-profile-field">
                                        <label>Địa chỉ email</label>
                                        <div className="bt-profile-input-wrap">
                                            <Mail size={18} />
                                            <input
                                                type="email"
                                                name="email"
                                                value={form.email}
                                                onChange={handleChange}
                                                disabled={!editing}
                                                placeholder="Nhập email"
                                            />
                                        </div>
                                    </div>

                                    <div className="bt-profile-field">
                                        <label>Vai trò tài khoản</label>
                                        <div className="bt-profile-input-wrap disabled">
                                            <ShieldCheck size={18} />
                                            <input
                                                value={
                                                    roleText[profile.role] ||
                                                    profile.role ||
                                                    ""
                                                }
                                                disabled
                                                readOnly
                                            />
                                        </div>
                                    </div>

                                    <div className="bt-profile-field">
                                        <label>Ngày tạo tài khoản</label>
                                        <div className="bt-profile-input-wrap disabled">
                                            <CalendarDays size={18} />
                                            <input
                                                value={formatDate(profile.createdAt)}
                                                disabled
                                                readOnly
                                            />
                                        </div>
                                    </div>
                                </div>

                                {editing && (
                                    <div className="bt-profile-actions">
                                        <button
                                            type="button"
                                            className="bt-profile-cancel-button"
                                            onClick={handleCancel}
                                            disabled={saving}
                                        >
                                            <X size={17} />
                                            Hủy
                                        </button>

                                        <button
                                            type="submit"
                                            className="bt-profile-save-button"
                                            disabled={saving}
                                        >
                                            <Save size={17} />
                                            {saving
                                                ? "Đang lưu..."
                                                : "Lưu thay đổi"}
                                        </button>
                                    </div>
                                )}
                            </form>
                        </section>

                        <div className="bt-profile-note">
                            <ShieldCheck size={20} />
                            <div>
                                <strong>Thông tin tài khoản được bảo vệ</strong>
                                <p>
                                    Bạn chỉ có thể cập nhật họ tên và email.
                                    Vai trò và trạng thái tài khoản do quản trị viên quản lý.
                                </p>
                            </div>
                        </div>
                    </>
                ) : null}
            </main>
        </div>
    );
}

export default CustomerProfile;
