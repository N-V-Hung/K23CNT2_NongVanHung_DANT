import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Plus,
    Search,
    RefreshCw,
    CheckCircle2,
    RotateCcw,
    AlertTriangle,
    XCircle,
    Trash2,
    X,
    Wallet,
    Clock,
    ShieldCheck,
    ArrowDownLeft
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import api from "../services/api";
import "../styles/Payments.css";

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

function Payments() {
    const [payments, setPayments] = useState([]);
    const [rentals, setRentals] = useState([]);
    const [summary, setSummary] = useState({
        depositPaid: 0,
        rentalFeePaid: 0,
        extensionFeePaid: 0,
        penaltyPaid: 0,
        refundedTotal: 0,
        pendingTotal: 0,
        netRevenue: 0,
        totalTransactions: 0
    });

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("all");
    const [methodFilter, setMethodFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [processingId, setProcessingId] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Modal tạo phiếu thanh toán
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState({
        rentalId: "",
        paymentType: "Deposit",
        amount: "",
        method: "BankTransfer",
        transactionCode: "",
        note: "",
        markAsPaid: false
    });

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [payRes, sumRes, rentRes] = await Promise.all([
                api.get("/payments"),
                api.get("/payments/summary"),
                api.get("/rentals")
            ]);

            if (payRes.data?.success) {
                setPayments(payRes.data.data || []);
            }

            if (sumRes.data?.success) {
                setSummary(sumRes.data.data);
            }

            if (rentRes.data?.success) {
                setRentals(rentRes.data.data || []);
            }
        } catch (err) {
            console.error("Load payments error:", err);
            setError(
                err.response?.data?.message ||
                "Không thể tải dữ liệu thanh toán."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const filteredPayments = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();

        return payments.filter((item) => {
            const matchStatus =
                statusFilter === "all" || item.status === statusFilter;
            const matchType =
                typeFilter === "all" || item.paymentType === typeFilter;
            const matchMethod =
                methodFilter === "all" || item.method === methodFilter;

            const hay = [
                item.paymentCode,
                item.transactionCode,
                item.userId?.fullName,
                item.userId?.email,
                item.note,
                item.rentalId?._id || item.rentalId
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchSearch = !keyword || hay.includes(keyword);

            return matchStatus && matchType && matchMethod && matchSearch;
        });
    }, [payments, searchTerm, statusFilter, typeFilter, methodFilter]);

    const selectedRental = useMemo(() => {
        return rentals.find((r) => r._id === form.rentalId) || null;
    }, [rentals, form.rentalId]);

    const openCreateModal = () => {
        setForm({
            rentalId: rentals[0]?._id || "",
            paymentType: "Deposit",
            amount: "",
            method: "BankTransfer",
            transactionCode: "",
            note: "",
            markAsPaid: false
        });
        setShowModal(true);
    };

    const handleCreatePayment = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        if (!form.rentalId) {
            alert("Vui lòng chọn đơn thuê.");
            return;
        }

        if (!Number(form.amount) || Number(form.amount) <= 0) {
            alert("Số tiền thanh toán phải lớn hơn 0.");
            return;
        }

        setSubmitting(true);

        try {
            const response = await api.post("/payments", {
                rentalId: form.rentalId,
                paymentType: form.paymentType,
                amount: Number(form.amount),
                method: form.method,
                transactionCode: form.transactionCode,
                note: form.note,
                markAsPaid: form.markAsPaid
            });

            if (response.data?.success) {
                setMessage(response.data.message || "Tạo phiếu thanh toán thành công.");
                setShowModal(false);
                await fetchData();
            } else {
                alert(response.data?.message || "Không thể tạo phiếu thanh toán.");
            }
        } catch (err) {
            alert(err.response?.data?.message || "Lỗi khi tạo phiếu thanh toán.");
        } finally {
            setSubmitting(false);
        }
    };

    const runAction = async (paymentId, action, confirmText, body = {}) => {
        if (confirmText && !window.confirm(confirmText)) return;

        setProcessingId(paymentId);
        setError("");
        setMessage("");

        try {
            let response;
            if (action === "delete") {
                response = await api.delete(`/payments/${paymentId}`);
            } else {
                response = await api.post(`/payments/${paymentId}/${action}`, body);
            }

            if (response.data?.success) {
                setMessage(response.data.message || "Thao tác thành công.");
                await fetchData();
            } else {
                setError(response.data?.message || "Không thể thực hiện thao tác.");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Có lỗi xảy ra.");
        } finally {
            setProcessingId("");
        }
    };

    return (
        <div className="payments-layout">
            <Sidebar />

            <main className="payments-main">
                <div className="payments-header">
                    <div>
                        <h1>Quản lý thanh toán</h1>
                        <p>Theo dõi tiền đặt cọc, tiền thuê, phí gia hạn, phí phạt và hoàn cọc</p>
                    </div>

                    <button
                        type="button"
                        className="payments-add-button"
                        onClick={openCreateModal}
                    >
                        <Plus size={18} />
                        <span>Tạo phiếu thanh toán</span>
                    </button>
                </div>

                {error && <div className="payments-alert error">{error}</div>}
                {message && <div className="payments-alert success">{message}</div>}

                {/* THỐNG KÊ */}
                <div className="payments-stat-grid">
                    <div className="payments-stat-card">
                        <div>
                            <span>Doanh thu ròng (Đã thu)</span>
                            <h2>{formatCurrency(summary.netRevenue)}</h2>
                        </div>
                        <Wallet className="payments-stat-icon green" />
                    </div>

                    <div className="payments-stat-card">
                        <div>
                            <span>Tiền cọc đã thu</span>
                            <h2>{formatCurrency(summary.depositPaid)}</h2>
                        </div>
                        <ShieldCheck className="payments-stat-icon blue" />
                    </div>

                    <div className="payments-stat-card">
                        <div>
                            <span>Chờ thanh toán</span>
                            <h2>{formatCurrency(summary.pendingTotal)}</h2>
                        </div>
                        <Clock className="payments-stat-icon orange" />
                    </div>

                    <div className="payments-stat-card">
                        <div>
                            <span>Đã hoàn tiền</span>
                            <h2>{formatCurrency(summary.refundedTotal)}</h2>
                        </div>
                        <ArrowDownLeft className="payments-stat-icon red" />
                    </div>
                </div>

                {/* BỘ LỌC */}
                <div className="payments-filter-panel">
                    <div className="payments-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Tìm mã phiếu, mã giao dịch, tên/email khách hàng..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                    >
                        <option value="all">Tất cả loại khoản</option>
                        {Object.entries(TYPE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>

                    <select
                        value={methodFilter}
                        onChange={(e) => setMethodFilter(e.target.value)}
                    >
                        <option value="all">Tất cả phương thức</option>
                        {Object.entries(METHOD_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">Tất cả trạng thái</option>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className="payments-refresh-button"
                        onClick={fetchData}
                        disabled={loading}
                    >
                        <RefreshCw size={15} />
                        <span>Làm mới</span>
                    </button>
                </div>

                {/* BẢNG GIAO DỊCH */}
                <div className="payments-table-panel">
                    <div className="payments-table-heading">
                        <h3>Danh sách phiếu thanh toán</h3>
                        <p>Hiển thị {filteredPayments.length} / {payments.length} giao dịch</p>
                    </div>

                    <div className="payments-table-wrapper">
                        <table className="payments-table">
                            <thead>
                                <tr>
                                    <th>Mã phiếu</th>
                                    <th>Đơn thuê</th>
                                    <th>Khách hàng</th>
                                    <th>Loại khoản</th>
                                    <th>Số tiền</th>
                                    <th>Phương thức</th>
                                    <th>Trạng thái</th>
                                    <th>Thanh toán lúc</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="9" className="payments-empty">
                                            Đang tải dữ liệu thanh toán...
                                        </td>
                                    </tr>
                                ) : filteredPayments.length === 0 ? (
                                    <tr>
                                        <td colSpan="9" className="payments-empty">
                                            Chưa có phiếu thanh toán nào phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredPayments.map((item) => {
                                        const busy = processingId === item._id;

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
                                                    <strong>{item.userId?.fullName || "—"}</strong>
                                                    <small>{item.userId?.email || ""}</small>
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

                                                <td>
                                                    {METHOD_LABELS[item.method] || item.method}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`payment-status-badge ${String(item.status).toLowerCase()}`}
                                                    >
                                                        {STATUS_LABELS[item.status] || item.status}
                                                    </span>
                                                    {item.confirmedBy?.fullName && (
                                                        <small>Bởi: {item.confirmedBy.fullName}</small>
                                                    )}
                                                </td>

                                                <td>{formatDateTime(item.paidAt || item.createdAt)}</td>

                                                <td>
                                                    <div className="payments-actions">
                                                        {item.status === "Pending" && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="payment-action-btn confirm"
                                                                    title="Xác nhận đã thanh toán / hoàn tiền"
                                                                    disabled={busy}
                                                                    onClick={() =>
                                                                        runAction(
                                                                            item._id,
                                                                            "confirm",
                                                                            `Xác nhận giao dịch ${item.paymentCode}?`
                                                                        )
                                                                    }
                                                                >
                                                                    <CheckCircle2 size={16} />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="payment-action-btn fail"
                                                                    title="Đánh dấu thất bại"
                                                                    disabled={busy}
                                                                    onClick={() =>
                                                                        runAction(
                                                                            item._id,
                                                                            "fail",
                                                                            `Đánh dấu phiếu ${item.paymentCode} thất bại?`
                                                                        )
                                                                    }
                                                                >
                                                                    <AlertTriangle size={16} />
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="payment-action-btn cancel"
                                                                    title="Hủy phiếu"
                                                                    disabled={busy}
                                                                    onClick={() =>
                                                                        runAction(
                                                                            item._id,
                                                                            "cancel",
                                                                            `Hủy phiếu ${item.paymentCode}?`
                                                                        )
                                                                    }
                                                                >
                                                                    <XCircle size={16} />
                                                                </button>
                                                            </>
                                                        )}

                                                        {item.status === "Paid" && (
                                                            <button
                                                                type="button"
                                                                className="payment-action-btn refund"
                                                                title="Hoàn tiền"
                                                                disabled={busy}
                                                                onClick={() => {
                                                                    const reason = window.prompt("Nhập lý do hoàn tiền (không bắt buộc):", "");
                                                                    if (reason === null) return;
                                                                    runAction(item._id, "refund", null, { reason });
                                                                }}
                                                            >
                                                                <RotateCcw size={16} />
                                                            </button>
                                                        )}

                                                        {["Pending", "Failed", "Cancelled"].includes(item.status) && (
                                                            <button
                                                                type="button"
                                                                className="payment-action-btn delete"
                                                                title="Xóa phiếu"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    runAction(
                                                                        item._id,
                                                                        "delete",
                                                                        `Xóa vĩnh viễn phiếu ${item.paymentCode}?`
                                                                    )
                                                                }
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        )}
                                                    </div>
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

            {/* MODAL TẠO PHIẾU THANH TOÁN */}
            {showModal && (
                <div className="payments-modal-overlay">
                    <div className="payments-modal">
                        <div className="payments-modal-header">
                            <div>
                                <h2>Tạo phiếu thanh toán</h2>
                                <p>Ghi nhận tiền đặt cọc, phí thuê, phí gia hạn hoặc hoàn cọc</p>
                            </div>
                            <button
                                type="button"
                                className="payments-modal-close"
                                onClick={() => setShowModal(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleCreatePayment}>
                            <div className="payments-form-grid">
                                <div className="payments-form-group full">
                                    <label>Chọn đơn thuê</label>
                                    <select
                                        value={form.rentalId}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, rentalId: e.target.value }))
                                        }
                                        required
                                    >
                                        <option value="">-- Chọn đơn thuê --</option>
                                        {rentals.map((r) => (
                                            <option key={r._id} value={r._id}>
                                                {shortId(r._id)} — {r.userId?.fullName || "Khách hàng"} — {formatCurrency(r.totalPrice)} ({r.status})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="payments-form-group">
                                    <label>Loại khoản thu / chi</label>
                                    <select
                                        value={form.paymentType}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, paymentType: e.target.value }))
                                        }
                                    >
                                        {Object.entries(TYPE_LABELS).map(([k, v]) => (
                                            <option key={k} value={k}>{v}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="payments-form-group">
                                    <label>Phương thức thanh toán</label>
                                    <select
                                        value={form.method}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, method: e.target.value }))
                                        }
                                    >
                                        {Object.entries(METHOD_LABELS).map(([k, v]) => (
                                            <option key={k} value={k}>{v}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="payments-form-group full">
                                    <label>Số tiền (VNĐ)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        step="1000"
                                        placeholder="Nhập số tiền..."
                                        value={form.amount}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, amount: e.target.value }))
                                        }
                                        required
                                    />
                                    {selectedRental && (
                                        <div className="payments-quick-amounts">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        paymentType: "Deposit",
                                                        amount: String(Math.round(Number(selectedRental.totalPrice || 0) * 0.3))
                                                    }))
                                                }
                                            >
                                                Cọc 30% ({formatCurrency(Number(selectedRental.totalPrice || 0) * 0.3)})
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        paymentType: "RentalFee",
                                                        amount: String(Number(selectedRental.totalPrice || 0))
                                                    }))
                                                }
                                            >
                                                Toàn bộ đơn ({formatCurrency(selectedRental.totalPrice)})
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="payments-form-group full">
                                    <label>Mã giao dịch (không bắt buộc)</label>
                                    <input
                                        type="text"
                                        placeholder="VD: FT261228123456..."
                                        value={form.transactionCode}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, transactionCode: e.target.value }))
                                        }
                                    />
                                </div>

                                <div className="payments-form-group full">
                                    <label>Ghi chú</label>
                                    <textarea
                                        rows="2"
                                        placeholder="VD: Tiền cọc đơn thuê / Phí gia hạn đợt 1..."
                                        value={form.note}
                                        onChange={(e) =>
                                            setForm((prev) => ({ ...prev, note: e.target.value }))
                                        }
                                    />
                                </div>

                                <div className="payments-form-group full">
                                    <label className="payments-checkbox">
                                        <input
                                            type="checkbox"
                                            checked={form.markAsPaid}
                                            onChange={(e) =>
                                                setForm((prev) => ({ ...prev, markAsPaid: e.target.checked }))
                                            }
                                        />
                                        <span>Xác nhận đã thu / hoàn tiền ngay khi tạo</span>
                                    </label>
                                </div>
                            </div>

                            <div className="payments-form-actions">
                                <button
                                    type="button"
                                    className="payments-cancel-btn"
                                    onClick={() => setShowModal(false)}
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    className="payments-submit-btn"
                                    disabled={submitting}
                                >
                                    {submitting ? "Đang lưu..." : "Tạo phiếu"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Payments;
