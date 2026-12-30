import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    RefreshCw,
    Wallet,
    ShieldCheck,
    Clock,
    ArrowDownLeft,
    CreditCard,
    Landmark,
    Smartphone,
    Banknote,
    X,
    CheckCircle2,
    Copy
} from "lucide-react";

import CustomerSidebar from "../../components/CustomerSidebar";
import api from "../../services/api";
import "../../styles/Payments.css";

const TYPE_LABELS = {
    Deposit: "Tiền cọc",
    RentalFee: "Tiền thuê",
    ExtensionFee: "Phí gia hạn",
    Penalty: "Phí phạt / Hư hỏng",
    Refund: "Hoàn cọc"
};

const METHOD_LABELS = {
    Cash: "Tiền mặt",
    BankTransfer: "Chuyển khoản",
    VNPay: "VNPay",
    MoMo: "MoMo"
};

const STATUS_LABELS = {
    Pending: "Chờ thanh toán",
    Paid: "Đã thanh toán",
    Failed: "Thất bại",
    Refunded: "Đã hoàn tiền",
    Cancelled: "Đã hủy"
};

const BANK_INFO = {
    bankId: "BIDV",
    bankName: "BIDV",
    accountNo: "8820474414",
    accountName: "NONG VAN HUNG",
};

const getVietQrUrl = (amount, addInfo) => {
    const safeAmount = Math.max(Math.round(Number(amount || 0)), 0);
    const params = new URLSearchParams({
        amount: String(safeAmount),
        addInfo: addInfo || "",
        accountName: BANK_INFO.accountName,
    });
    return `https://img.vietqr.io/image/${BANK_INFO.bankId}-${BANK_INFO.accountNo}-compact2.png?${params.toString()}`;
};

const METHOD_OPTIONS = [
    { key: "BankTransfer", label: "Chuyển khoản ngân hàng", icon: Landmark },
    { key: "VNPay", label: "Cổng VNPay", icon: CreditCard },
    { key: "MoMo", label: "Ví MoMo", icon: Smartphone },
    { key: "Cash", label: "Tiền mặt", icon: Banknote },
];

const formatCurrency = (value) => {
    return Number(value || 0).toLocaleString("vi-VN") + " VNĐ";
};

const formatDateTime = (date) => {
    if (!date) return "—";
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("vi-VN");
};

const shortId = (id) => {
    if (!id) return "—";
    const str = String(id._id || id);
    return "#" + str.slice(-6).toUpperCase();
};

function CustomerPayments() {
    const [payments, setPayments] = useState([]);
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Modal thanh toán
    const [payingItem, setPayingItem] = useState(null);
    const [method, setMethod] = useState("BankTransfer");
    const [transactionCode, setTransactionCode] = useState("");
    const [payNote, setPayNote] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [qrError, setQrError] = useState(false);
    const [copiedKey, setCopiedKey] = useState("");

    const handleCopy = async (text, key) => {
        try {
            await navigator.clipboard.writeText(String(text));
            setCopiedKey(key);
            setTimeout(() => setCopiedKey(""), 1800);
        } catch {
            // Bỏ qua nếu trình duyệt chặn clipboard
        }
    };

    const fetchPayments = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/payments");

            if (response.data?.success) {
                setPayments(response.data.data || []);
            } else {
                setError("Không thể tải lịch sử thanh toán.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể kết nối đến máy chủ."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    const openPayModal = (item) => {
        setPayingItem(item);
        setMethod(item.method || "BankTransfer");
        setTransactionCode("");
        setPayNote("");
        setQrError(false);
        setCopiedKey("");
        setError("");
        setMessage("");
    };

    const handlePaySubmit = async (e) => {
        e.preventDefault();
        if (!payingItem) return;

        setSubmitting(true);
        setError("");
        setMessage("");

        try {
            const response = await api.post(`/payments/${payingItem._id}/pay`, {
                method,
                transactionCode,
                note: payNote
            });

            if (response.data?.success) {
                setMessage(
                    response.data.message ||
                    "Thanh toán thành công! Trạng thái đã được cập nhật."
                );
                setPayingItem(null);
                window.dispatchEvent(new Event("notificationsUpdated"));
                await fetchPayments();
            } else {
                alert(response.data?.message || "Không thể thanh toán.");
            }
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Có lỗi xảy ra khi thanh toán."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const stats = useMemo(() => {
        let totalPaid = 0;
        let totalDeposit = 0;
        let totalPending = 0;
        let totalRefunded = 0;

        for (const p of payments) {
            if (p.status === "Pending") totalPending += p.amount;
            if (p.status === "Paid") {
                if (p.paymentType === "Deposit") totalDeposit += p.amount;
                else if (p.paymentType === "Refund") totalRefunded += p.amount;
                else totalPaid += p.amount;
            }
            if (p.status === "Refunded") totalRefunded += p.amount;
        }

        return { totalPaid, totalDeposit, totalPending, totalRefunded };
    }, [payments]);

    const filteredPayments = useMemo(() => {
        return payments.filter(
            (p) => statusFilter === "all" || p.status === statusFilter
        );
    }, [payments, statusFilter]);

    return (
        <div className="bt-customer-layout">
            <CustomerSidebar />

            <main className="bt-main payments-main">
                <div className="payments-header">
                    <div>
                        <h1>Lịch sử thanh toán</h1>
                        <p>Thanh toán tiền cọc, tiền thuê, phí gia hạn trực tuyến và theo dõi trạng thái tự động</p>
                    </div>

                    <button
                        type="button"
                        className="payments-refresh-button"
                        onClick={fetchPayments}
                        disabled={loading}
                    >
                        <RefreshCw size={15} />
                        <span>Làm mới</span>
                    </button>
                </div>

                {error && <div className="payments-alert error">{error}</div>}
                {message && <div className="payments-alert success">{message}</div>}

                <div className="payments-stat-grid">
                    <div className="payments-stat-card">
                        <div>
                            <span>Đã thanh toán (Thuê / Gia hạn)</span>
                            <h2>{formatCurrency(stats.totalPaid)}</h2>
                        </div>
                        <Wallet className="payments-stat-icon green" />
                    </div>

                    <div className="payments-stat-card">
                        <div>
                            <span>Tiền cọc đang giữ</span>
                            <h2>{formatCurrency(stats.totalDeposit)}</h2>
                        </div>
                        <ShieldCheck className="payments-stat-icon blue" />
                    </div>

                    <div className="payments-stat-card">
                        <div>
                            <span>Chờ thanh toán</span>
                            <h2>{formatCurrency(stats.totalPending)}</h2>
                        </div>
                        <Clock className="payments-stat-icon orange" />
                    </div>

                    <div className="payments-stat-card">
                        <div>
                            <span>Đã được hoàn tiền</span>
                            <h2>{formatCurrency(stats.totalRefunded)}</h2>
                        </div>
                        <ArrowDownLeft className="payments-stat-icon red" />
                    </div>
                </div>

                <div className="payments-filter-panel">
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">Tất cả trạng thái</option>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>
                </div>

                <div className="payments-table-panel">
                    <div className="payments-table-heading">
                        <h3>Danh sách giao dịch của tôi</h3>
                        <p>Tổng cộng {filteredPayments.length} phiếu thanh toán</p>
                    </div>

                    <div className="payments-table-wrapper">
                        <table className="payments-table">
                            <thead>
                                <tr>
                                    <th>Mã phiếu</th>
                                    <th>Đơn thuê</th>
                                    <th>Loại khoản</th>
                                    <th>Số tiền</th>
                                    <th>Phương thức</th>
                                    <th>Trạng thái</th>
                                    <th>Thời gian</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="8" className="payments-empty">
                                            Đang tải lịch sử thanh toán...
                                        </td>
                                    </tr>
                                ) : filteredPayments.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="payments-empty">
                                            Bạn chưa có giao dịch thanh toán nào.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPayments.map((item) => {
                                        const canPay =
                                            item.status === "Pending" &&
                                            item.paymentType !== "Refund";

                                        return (
                                            <tr key={item._id}>
                                                <td>
                                                    <span className="payments-code">
                                                        {item.paymentCode}
                                                    </span>
                                                    {item.transactionCode && (
                                                        <small>GD: {item.transactionCode}</small>
                                                    )}
                                                </td>
                                                <td>
                                                    <strong>{shortId(item.rentalId)}</strong>
                                                    {item.rentalId?.totalPrice !== undefined && (
                                                        <small>
                                                            Tổng đơn: {formatCurrency(item.rentalId.totalPrice)}
                                                        </small>
                                                    )}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`payment-type-badge ${String(item.paymentType).toLowerCase()}`}
                                                    >
                                                        {TYPE_LABELS[item.paymentType] || item.paymentType}
                                                    </span>
                                                </td>
                                                <td className="payments-amount">
                                                    {formatCurrency(item.amount)}
                                                </td>
                                                <td>{METHOD_LABELS[item.method] || item.method}</td>
                                                <td>
                                                    <span
                                                        className={`payment-status-badge ${String(item.status).toLowerCase()}`}
                                                    >
                                                        {STATUS_LABELS[item.status] || item.status}
                                                    </span>
                                                </td>
                                                <td>{formatDateTime(item.paidAt || item.createdAt)}</td>
                                                <td>
                                                    {canPay ? (
                                                        <button
                                                            type="button"
                                                            className="payment-pay-btn"
                                                            onClick={() => openPayModal(item)}
                                                        >
                                                            <CreditCard size={14} />
                                                            <span>Thanh toán</span>
                                                        </button>
                                                    ) : item.status === "Paid" ? (
                                                        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#15803d", fontSize: "12.5px", fontWeight: 600 }}>
                                                            <CheckCircle2 size={15} />
                                                            <span>Hoàn tất</span>
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: "#94a3b8", fontSize: "12.5px" }}>—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {/* MODAL THANH TOÁN */}
            {payingItem && (
                <div className="payments-modal-overlay">
                    <div className="payments-modal">
                        <div className="payments-modal-header">
                            <div>
                                <h2>Thanh toán phiếu {payingItem.paymentCode}</h2>
                                <p>
                                    {TYPE_LABELS[payingItem.paymentType] || payingItem.paymentType} • Đơn thuê {shortId(payingItem.rentalId)}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="payments-modal-close"
                                onClick={() => setPayingItem(null)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handlePaySubmit}>
                            <div className="pay-summary-box">
                                <div>
                                    <span>Mã phiếu / Nội dung thanh toán</span>
                                    <strong>{payingItem.paymentCode}</strong>
                                </div>
                                <div className="pay-summary-amount">
                                    <span>Số tiền cần thanh toán</span>
                                    <strong>{formatCurrency(payingItem.amount)}</strong>
                                </div>
                            </div>

                            <div className="payments-form-group full" style={{ marginBottom: "16px" }}>
                                <label>Chọn phương thức thanh toán</label>
                                <div className="pay-method-grid">
                                    {METHOD_OPTIONS.map((opt) => {
                                        const Icon = opt.icon;
                                        return (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                className={`pay-method-card ${method === opt.key ? "active" : ""}`}
                                                onClick={() => setMethod(opt.key)}
                                            >
                                                <Icon size={18} />
                                                <span>{opt.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {method !== "Cash" && (
                                <div className="pay-qr-wrapper">
                                    <div className="pay-qr-image-box">
                                        {!qrError ? (
                                            <img
                                                src={getVietQrUrl(payingItem.amount, payingItem.paymentCode)}
                                                alt={`Mã QR chuyển khoản ${payingItem.paymentCode}`}
                                                onError={() => setQrError(true)}
                                            />
                                        ) : (
                                            <div className="pay-qr-fallback">
                                                Không tải được ảnh QR.<br />
                                                Vui lòng chuyển khoản theo thông tin bên cạnh.
                                            </div>
                                        )}
                                    </div>

                                    <div className="pay-transfer-details">
                                        <div className="pay-detail-row">
                                            <span>Ngân hàng</span>
                                            <strong>{BANK_INFO.bankName}</strong>
                                        </div>

                                        <div className="pay-detail-row">
                                            <span>Chủ tài khoản</span>
                                            <strong>{BANK_INFO.accountName}</strong>
                                        </div>

                                        <div className="pay-detail-row">
                                            <span>Số tài khoản</span>
                                            <div className="pay-copy-group">
                                                <strong>{BANK_INFO.accountNo}</strong>
                                                <button
                                                    type="button"
                                                    className="pay-copy-btn"
                                                    onClick={() => handleCopy(BANK_INFO.accountNo, "acc")}
                                                >
                                                    <Copy size={12} />
                                                    <span>{copiedKey === "acc" ? "Đã chép" : "Chép"}</span>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="pay-detail-row">
                                            <span>Số tiền</span>
                                            <strong className="pay-highlight-amount">
                                                {formatCurrency(payingItem.amount)}
                                            </strong>
                                        </div>

                                        <div className="pay-detail-row">
                                            <span>Nội dung CK</span>
                                            <div className="pay-copy-group">
                                                <strong className="pay-highlight-code">
                                                    {payingItem.paymentCode}
                                                </strong>
                                                <button
                                                    type="button"
                                                    className="pay-copy-btn"
                                                    onClick={() => handleCopy(payingItem.paymentCode, "code")}
                                                >
                                                    <Copy size={12} />
                                                    <span>{copiedKey === "code" ? "Đã chép" : "Chép"}</span>
                                                </button>
                                            </div>
                                        </div>

                                        <small className="pay-qr-hint">
                                            Quét mã VietQR bằng bất kỳ ứng dụng ngân hàng nào (tự điền đúng số tiền & nội dung).
                                        </small>
                                    </div>
                                </div>
                            )}

                            <div className="payments-form-grid" style={{ marginTop: "16px" }}>
                                <div className="payments-form-group full">
                                    <label>Mã giao dịch (để trống hệ thống sẽ tự sinh mã)</label>
                                    <input
                                        type="text"
                                        placeholder="VD: FT261228999999..."
                                        value={transactionCode}
                                        onChange={(e) => setTransactionCode(e.target.value)}
                                    />
                                </div>

                                <div className="payments-form-group full">
                                    <label>Ghi chú (không bắt buộc)</label>
                                    <input
                                        type="text"
                                        placeholder="VD: Thanh toán tiền cọc 30%..."
                                        value={payNote}
                                        onChange={(e) => setPayNote(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="pay-demo-note">
                                Chế độ mô phỏng (Demo đồ án): ngay khi bấm <strong>Xác nhận thanh toán</strong>, hệ thống sẽ tự động cập nhật phiếu sang <strong>Đã thanh toán (Paid)</strong> và gửi thông báo tới Quản lý.
                            </div>

                            <div className="payments-form-actions">
                                <button
                                    type="button"
                                    className="payments-cancel-btn"
                                    onClick={() => setPayingItem(null)}
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="payments-submit-btn"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? "Đang xử lý..."
                                        : `Xác nhận thanh toán (${formatCurrency(payingItem.amount)})`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CustomerPayments;
