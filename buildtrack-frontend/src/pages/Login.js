
import React, { useState } from "react";

import {
    HardHat,
    Mail,
    Lock,
    Eye,
    EyeOff,
    ArrowLeft
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import api from "../services/api";
import "../styles/Login.css";

function Login() {
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [forgotPassword, setForgotPassword] = useState(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // Tài khoản dùng thử
    const testAccounts = [
        {
            label: "Admin",
            email: "admin@buildtrack.vn",
            password: "BuildTrack123"
        },
        {
            label: "Manager",
            email: "manager@buildtrack.vn",
            password: "BuildTrack123"
        },
        {
            label: "Customer",
            email: "customer@buildtrack.vn",
            password: "BuildTrack123"
        }
    ];

    const fillAccount = (account) => {
        setEmail(account.email);
        setPassword(account.password);
        setMessage("");
    };
    // ==============================
    // XỬ LÝ ĐĂNG NHẬP
    // ==============================
    const handleLogin = async (e) => {
        e.preventDefault();

        setMessage("");

        if (!email.trim() || !password) {
            setMessage("Vui lòng nhập email và mật khẩu.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/auth/login", {
                email: email.trim(),
                password
            });

            const data = response.data;

            if (data.success && data.token && data.user) {
                // Lưu token đăng nhập
                sessionStorage.setItem("token", data.token);

                // Lưu thông tin người dùng
                sessionStorage.setItem(
                    "user",
                    JSON.stringify(data.user)
                );

                // Chuyển đến Dashboard

                const role = (data.user.role || "").toLowerCase();

                if (role === "admin") {
                    navigate("/dashboard", { replace: true });
                } else if (role === "manager") {
                    navigate("/dashboard", { replace: true });
                } else if (role === "customer") {
                    navigate("/customer/dashboard", { replace: true });
                } else if (role === "staff") {
                    navigate("/search", { replace: true });
                } else {
                    setMessage("Tài khoản không có quyền truy cập hệ thống.");
                }

            }
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Không thể kết nối đến máy chủ."
            );

        } finally {
            setLoading(false);
        }
    };

    // ==============================
    // XỬ LÝ QUÊN MẬT KHẨU
    // ==============================
    const handleForgotPassword = (e) => {
        e.preventDefault();

        setMessage("");

        if (!email.trim()) {
            setMessage("Vui lòng nhập email của bạn.");
            return;
        }

        setMessage(
            "Chức năng gửi email đặt lại mật khẩu sẽ được triển khai sau."
        );
    };

    return (
        <div className="login-container">

            {/* BÊN TRÁI */}
            <div className="login-left">

                <div className="login-brand">
                    <HardHat size={42} />
                    <h1>BuildTrack</h1>
                </div>

                <div className="login-content">
                    <h2>
                        QUẢN LÝ THIẾT BỊ
                        <br />
                        MÁY XÂY DỰNG
                    </h2>

                    <p>
                        Giải pháp quản lý thiết bị, phân công
                        và bảo trì tài sản hiệu quả trong doanh nghiệp.
                    </p>
                </div>

                <div className="login-footer">
                    © 2026 BuildTrack. All rights reserved.
                </div>

            </div>

            {/* BÊN PHẢI */}
            <div className="login-right">

                <div className="login-form">

                    {!forgotPassword ? (
                        <>
                            <h2>Đăng nhập</h2>

                            <p className="login-subtitle">
                                Chào mừng bạn quay trở lại BuildTrack!
                            </p>

                            <form onSubmit={handleLogin}>

                                <label>Email</label>

                                <div className="input-group">
                                    <Mail size={19} />

                                    <input
                                        type="email"
                                        placeholder="Nhập email của bạn"
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            setMessage("");
                                        }}
                                        required
                                    />
                                </div>

                                <label>Mật khẩu</label>

                                <div className="input-group">
                                    <Lock size={19} />

                                    <input
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        placeholder="Nhập mật khẩu"
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            setMessage("");
                                        }}
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff size={19} />
                                        ) : (
                                            <Eye size={19} />
                                        )}
                                    </button>
                                </div>

                                <div className="forgot-password">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setForgotPassword(true);
                                            setMessage("");
                                        }}
                                    >
                                        Quên mật khẩu?
                                    </button>
                                </div>

                                {message && (
                                    <p className="forgot-message">
                                        {message}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    className="login-button"
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Đang đăng nhập..."
                                        : "Đăng nhập"}
                                </button>

                            </form>
                            <div className="register-login-link">
                                Chưa có tài khoản?
                                <button
                                    type="button"
                                    onClick={() => navigate("/register")}
                                    style={{
                                        border: "none",
                                        background: "none",
                                        color: "#24618c",
                                        fontWeight: "600",
                                        cursor: "pointer",
                                        fontSize: "14px"
                                    }}
                                >
                                    {" "}Đăng ký
                                </button>
                            </div>
                            <div className="test-accounts">
                                <h3>Tài khoản dùng thử</h3>
                                <p>Nhấn vào tài khoản để tự điền thông tin</p>

                                <div className="test-account-list">
                                    {testAccounts.map((account) => (
                                        <button
                                            key={account.label}
                                            type="button"
                                            className="test-account-item"
                                            onClick={() => fillAccount(account)}
                                        >
                                            <span className="test-account-role">
                                                {account.label}
                                            </span>

                                            <span className="test-account-email">
                                                {account.email}
                                            </span>

                                            <span className="test-account-action">
                                                Chọn
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                className="back-login"
                                onClick={() => {
                                    setForgotPassword(false);
                                    setMessage("");
                                }}
                            >
                                <ArrowLeft size={18} />
                                Quay lại đăng nhập
                            </button>

                            <h2>Quên mật khẩu?</h2>

                            <p className="login-subtitle">
                                Nhập địa chỉ email đã đăng ký
                                để yêu cầu đặt lại mật khẩu.
                            </p>

                            <form onSubmit={handleForgotPassword}>

                                <label>Email</label>

                                <div className="input-group">
                                    <Mail size={19} />

                                    <input
                                        type="email"
                                        placeholder="Nhập email của bạn"
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            setMessage("");
                                        }}
                                        required
                                    />
                                </div>

                                {message && (
                                    <p className="forgot-message">
                                        {message}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    className="login-button"
                                >
                                    Gửi yêu cầu
                                </button>

                            </form>
                        </>
                    )}

                </div>

            </div>

        </div>
    );
}
export default Login;
