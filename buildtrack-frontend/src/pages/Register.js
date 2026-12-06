
import React, { useState } from "react";
import {
    HardHat,
    Mail,
    Lock,
    User,
    Eye,
    EyeOff,
    ArrowLeft
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";
import "../styles/Register.css";

function Register() {
    const navigate = useNavigate();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();

        setMessage("");
        setMessageType("");

        if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
            setMessage("Vui lòng nhập đầy đủ thông tin.");
            setMessageType("error");
            return;
        }

        if (password.length < 6) {
            setMessage("Mật khẩu phải có ít nhất 6 ký tự.");
            setMessageType("error");
            return;
        }

        if (password !== confirmPassword) {
            setMessage("Mật khẩu xác nhận không khớp.");
            setMessageType("error");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/auth/register", {
                fullName: fullName.trim(),
                email: email.trim().toLowerCase(),
                password
            });

            if (response.data.success) {
                setMessage("Đăng ký thành công! Đang chuyển đến đăng nhập...");
                setMessageType("success");

                setTimeout(() => {
                    navigate("/login", { replace: true });
                }, 1200);
            } else {
                setMessage(response.data.message || "Đăng ký không thành công.");
                setMessageType("error");
            }
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Không thể kết nối đến máy chủ."
            );
            setMessageType("error");
        } finally {
            setLoading(false);
        }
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

                <div className="register-form">

                    <button
                        type="button"
                        className="back-login"
                        onClick={() => navigate("/login")}
                    >
                        <ArrowLeft size={18} />
                        Quay lại đăng nhập
                    </button>

                    <h2>Đăng ký tài khoản</h2>

                    <p className="login-subtitle">
                        Tạo tài khoản để sử dụng BuildTrack
                    </p>

                    <form onSubmit={handleRegister}>

                        {/* HỌ TÊN */}
                        <label>Họ và tên</label>

                        <div className="input-group">
                            <User size={19} />

                            <input
                                type="text"
                                placeholder="Nhập họ và tên"
                                value={fullName}
                                onChange={(e) => {
                                    setFullName(e.target.value);
                                    setMessage("");
                                }}
                                required
                            />
                        </div>

                        {/* EMAIL */}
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

                        {/* MẬT KHẨU */}
                        <label>Mật khẩu</label>

                        <div className="input-group">
                            <Lock size={19} />

                            <input
                                type={showPassword ? "text" : "password"}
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
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword
                                    ? <EyeOff size={19} />
                                    : <Eye size={19} />
                                }
                            </button>
                        </div>

                        {/* XÁC NHẬN MẬT KHẨU */}
                        <label>Xác nhận mật khẩu</label>

                        <div className="input-group">
                            <Lock size={19} />

                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                placeholder="Nhập lại mật khẩu"
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    setMessage("");
                                }}
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                            >
                                {showConfirmPassword
                                    ? <EyeOff size={19} />
                                    : <Eye size={19} />
                                }
                            </button>
                        </div>

                        {/* THÔNG BÁO */}
                        {message && (
                            <div className={`register-message ${messageType}`}>
                                {message}
                            </div>
                        )}

                        {/* NÚT ĐĂNG KÝ */}
                        <button
                            type="submit"
                            className="login-button"
                            disabled={loading}
                        >
                            {loading
                                ? "Đang đăng ký..."
                                : "Đăng ký"}
                        </button>

                    </form>

                    <div className="register-login-link">
                        Đã có tài khoản?
                        <Link to="/login"> Đăng nhập</Link>
                    </div>

                </div>

            </div>

        </div>
    );
}

export default Register;
