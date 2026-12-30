import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    Package,
    CheckCircle,
    Wrench,
    AlertCircle,
    RefreshCw,
    Home,
    Wallet,
    ShieldCheck,
    Clock,
    TrendingUp,
    CreditCard,
    ClipboardList,
    Bell,
    ArrowRight,
} from "lucide-react";
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    BarChart,
    Bar,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
} from "recharts";

import Sidebar from "../components/Sidebar";
import api from "../services/api";
import "../styles/Dashboard.css";

const COLORS = ["#22c55e", "#f59e0b", "#ef4444", "#64748b"];

const getArray = (res) => {
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.devices)) return res.data.devices;
    if (Array.isArray(res.data?.categories)) return res.data.categories;
    return [];
};

const formatCurrency = (value) => {
    return Number(value || 0).toLocaleString("vi-VN") + " VNĐ";
};

const formatShortCurrency = (value) => {
    const num = Number(value || 0);
    if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)} tỷ`;
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)} tr`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(0)}k`;
    return `${num}`;
};

const getStatus = (device) => {
    const status = String(device.status || "").toLowerCase();

    if (status === "available") return "Available";
    if (status === "rented") return "Rented";
    if (status === "maintenance") return "Maintenance";
    if (status === "inactive" || status === "unavailable") return "Inactive";

    return device.status || "Inactive";
};

const getQuantity = (device) => Number(device.quantity || 0);
const getDeviceName = (device) => device.name || device.deviceName || "Chưa có tên";

const getCategoryId = (device) => {
    const category = device.category || device.categoryId;
    if (category && typeof category === "object") {
        return category._id || category.id;
    }
    return category;
};

const getCategoryName = (device, categories) => {
    const category = device.category || device.categoryId;
    if (category && typeof category === "object") {
        return category.name || category.categoryName || "Khác";
    }
    const categoryId = getCategoryId(device);
    const found = categories.find(
        (item) => String(item._id || item.id) === String(categoryId)
    );
    return found?.name || found?.categoryName || "Khác";
};

function Dashboard() {
    const [devices, setDevices] = useState([]);
    const [categories, setCategories] = useState([]);
    const [statsData, setStatsData] = useState({
        overview: {
            totalMaintenanceCost: 0,
            totalRentalValue: 0,
            totalRentals: 0,
            totalMaintenances: 0,
        },
        revenue: {
            depositPaid: 0,
            rentalFeePaid: 0,
            extensionFeePaid: 0,
            penaltyPaid: 0,
            refundedTotal: 0,
            pendingTotal: 0,
            netRevenue: 0,
            estimatedProfit: 0,
            totalTransactions: 0,
        },
        revenueByMonth: [],
        rentalsByMonth: [],
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    let currentUser = {};
    try {
        currentUser = JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
        currentUser = {};
    }
    const role = String(currentUser.role || "").toLowerCase();
    const isManager = role === "manager";

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError("");

            const [deviceResponse, categoryResponse, statisticsResponse] =
                await Promise.all([
                    api.get("/devices"),
                    api.get("/categories"),
                    api.get("/statistics"),
                ]);

            setDevices(getArray(deviceResponse));
            setCategories(getArray(categoryResponse));

            if (statisticsResponse.data?.success && statisticsResponse.data?.data) {
                const payload = statisticsResponse.data.data;
                setStatsData({
                    overview: payload.overview || {},
                    revenue: payload.revenue || {},
                    revenueByMonth: payload.revenueByMonth || [],
                    rentalsByMonth: payload.rentalsByMonth || [],
                });
            }
        } catch (err) {
            console.error("Lỗi tải dữ liệu tổng quan:", err);

            setError(
                err.response?.data?.message ||
                "Không thể tải dữ liệu tổng quan. Vui lòng thử lại."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const statistics = useMemo(() => {
        const totalQuantity = devices.reduce((sum, d) => sum + getQuantity(d), 0);
        const available = devices
            .filter((d) => getStatus(d) === "Available")
            .reduce((sum, d) => sum + getQuantity(d), 0);
        const rented = devices
            .filter((d) => getStatus(d) === "Rented")
            .reduce((sum, d) => sum + getQuantity(d), 0);
        const maintenance = devices
            .filter((d) => getStatus(d) === "Maintenance")
            .reduce((sum, d) => sum + getQuantity(d), 0);
        const inactive = devices
            .filter((d) => getStatus(d) === "Inactive")
            .reduce((sum, d) => sum + getQuantity(d), 0);

        return { total: totalQuantity, available, rented, maintenance, inactive };
    }, [devices]);

    const statusData = useMemo(() => {
        return [
            { name: "Có sẵn", value: statistics.available },
            { name: "Đang cho thuê", value: statistics.rented },
            { name: "Đang bảo trì", value: statistics.maintenance },
            { name: "Ngừng hoạt động", value: statistics.inactive },
        ].filter((item) => item.value > 0);
    }, [statistics]);

    const categoryData = useMemo(() => {
        const result = {};
        devices.forEach((device) => {
            const categoryName = getCategoryName(device, categories);
            result[categoryName] = (result[categoryName] || 0) + getQuantity(device);
        });
        return Object.entries(result).map(([name, quantity]) => ({ name, quantity }));
    }, [devices, categories]);

    // Kết hợp doanh thu thực thu (Payments) & giá trị đơn thuê theo tháng
    const monthlyChartData = useMemo(() => {
        const map = {};

        for (const row of statsData.rentalsByMonth || []) {
            if (!row?._id?.year || !row?._id?.month) continue;
            const key = `${row._id.year}-${String(row._id.month).padStart(2, "0")}`;
            map[key] = {
                key,
                label: `T${row._id.month}/${row._id.year}`,
                rentalValue: Number(row.totalValue || 0),
                revenue: 0,
            };
        }

        for (const row of statsData.revenueByMonth || []) {
            if (!row?._id?.year || !row?._id?.month) continue;
            const key = `${row._id.year}-${String(row._id.month).padStart(2, "0")}`;
            if (!map[key]) {
                map[key] = {
                    key,
                    label: `T${row._id.month}/${row._id.year}`,
                    rentalValue: 0,
                    revenue: 0,
                };
            }
            map[key].revenue = Number(row.revenue || 0);
        }

        return Object.values(map).sort((a, b) => a.key.localeCompare(b.key));
    }, [statsData.revenueByMonth, statsData.rentalsByMonth]);

    const topDevices = useMemo(() => {
        return [...devices]
            .sort((a, b) => getQuantity(b) - getQuantity(a))
            .slice(0, 5);
    }, [devices]);

    const translateStatus = (status) => {
        switch (status) {
            case "Available":
                return "Có sẵn";
            case "Rented":
                return "Đang cho thuê";
            case "Maintenance":
                return "Đang bảo trì";
            case "Inactive":
                return "Ngừng hoạt động";
            default:
                return status || "Chưa xác định";
        }
    };

    const getStatusClass = (status) => {
        switch (status) {
            case "Available":
                return "available";
            case "Rented":
                return "rented";
            case "Maintenance":
                return "maintenance";
            default:
                return "unavailable";
        }
    };

    const rev = statsData.revenue || {};
    const ov = statsData.overview || {};

    const revenueCards = [
        {
            title: "Doanh thu thực thu",
            value: formatCurrency(rev.netRevenue),
            sub: `Thuê: ${formatShortCurrency(rev.rentalFeePaid)} • Gia hạn: ${formatShortCurrency(rev.extensionFeePaid)}`,
            icon: Wallet,
            className: "revenue",
        },
        {
            title: "Tiền cọc đang giữ",
            value: formatCurrency(rev.depositPaid),
            sub: `Đã hoàn: ${formatCurrency(rev.refundedTotal)}`,
            icon: ShieldCheck,
            className: "deposit",
        },
        {
            title: "Chờ thanh toán",
            value: formatCurrency(rev.pendingTotal),
            sub: `${rev.totalTransactions || 0} giao dịch ghi nhận`,
            icon: Clock,
            className: "pending-pay",
        },
        {
            title: "Lợi nhuận ước tính",
            value: formatCurrency(rev.estimatedProfit),
            sub: `Chi phí bảo trì: ${formatCurrency(ov.totalMaintenanceCost)}`,
            icon: TrendingUp,
            className: "profit",
        },
    ];

    const deviceCards = [
        {
            title: "Tổng thiết bị",
            value: statistics.total,
            icon: Package,
            className: "total",
        },
        {
            title: "Có sẵn",
            value: statistics.available,
            icon: CheckCircle,
            className: "available",
        },
        {
            title: "Đang cho thuê",
            value: statistics.rented,
            icon: Package,
            className: "rented",
        },
        {
            title: "Đang bảo trì",
            value: statistics.maintenance,
            icon: Wrench,
            className: "maintenance",
        },
    ];

    const quickLinks = [
        { label: "Trang chủ", to: "/home", icon: Home, accent: "blue" },
        { label: "Quản lý thiết bị", to: "/devices", icon: Package, accent: "indigo" },
        { label: "Quản lý thanh toán", to: "/payments", icon: CreditCard, accent: "green" },
        ...(isManager
            ? [
                { label: "Đơn thuê", to: "/rentals", icon: ClipboardList, accent: "amber" },
                { label: "Bảo trì", to: "/maintenance", icon: Wrench, accent: "red" },
            ]
            : []),
        { label: "Thông báo", to: "/notifications", icon: Bell, accent: "purple" },
    ];

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main dashboard-overview">
                <div className="overview-header">
                    <div>
                        <h1>Tổng quan</h1>
                        <p>
                            Tổng hợp doanh thu, giao dịch thanh toán và tình hình thiết bị BuildTrack.
                        </p>
                    </div>

                    <div className="overview-header-actions">
                        <Link to="/home" className="overview-home-link">
                            <Home size={17} />
                            <span>Trang chủ</span>
                        </Link>

                        <button
                            className="overview-refresh"
                            onClick={fetchDashboardData}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            <span>Làm mới</span>
                        </button>
                    </div>
                </div>

                {/* LỐI TẮT NHANH */}
                <div className="overview-quick-links">
                    {quickLinks.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className={`overview-quick-link ${item.accent}`}
                            >
                                <Icon size={16} />
                                <span>{item.label}</span>
                                <ArrowRight size={14} className="quick-arrow" />
                            </Link>
                        );
                    })}
                </div>

                {error && (
                    <div className="overview-error">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="overview-loading">Đang tải dữ liệu...</div>
                ) : (
                    <>
                        {/* HÀNG 1: DOANH THU & TÀI CHÍNH */}
                        <div className="overview-section-label">
                            <span>Doanh thu & Thanh toán</span>
                            <Link to="/payments">Xem chi tiết thanh toán →</Link>
                        </div>

                        <div className="overview-stat-cards overview-revenue-cards">
                            {revenueCards.map((card, index) => {
                                const Icon = card.icon;
                                return (
                                    <div
                                        className={`overview-stat-card ${card.className}`}
                                        key={index}
                                    >
                                        <div className="overview-stat-content">
                                            <span className="overview-stat-title">
                                                {card.title}
                                            </span>
                                            <h2 className="overview-money-value">
                                                {card.value}
                                            </h2>
                                            <small className="overview-stat-sub">
                                                {card.sub}
                                            </small>
                                        </div>

                                        <div className="overview-stat-icon">
                                            <Icon size={24} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* BIỂU ĐỒ DOANH THU THEO THÁNG */}
                        <section className="overview-panel overview-revenue-chart-panel">
                            <div className="overview-panel-header">
                                <div>
                                    <h3>Doanh thu theo tháng</h3>
                                    <span>So sánh giá trị đơn thuê và doanh thu đã thu (VNĐ)</span>
                                </div>
                                <span className="overview-total-pill">
                                    Tổng giá trị đã giao/trả: {formatCurrency(ov.totalRentalValue)}
                                </span>
                            </div>

                            {monthlyChartData.length === 0 ? (
                                <div className="overview-empty">
                                    Chưa có dữ liệu doanh thu theo tháng.
                                </div>
                            ) : (
                                <div className="overview-chart">
                                    <ResponsiveContainer width="100%" height={290}>
                                        <AreaChart
                                            data={monthlyChartData}
                                            margin={{ top: 12, right: 20, left: 6, bottom: 8 }}
                                        >
                                            <defs>
                                                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                                                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                                                </linearGradient>
                                                <linearGradient id="rentGrad" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                                                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                                            <YAxis tickFormatter={formatShortCurrency} tick={{ fontSize: 12 }} />
                                            <Tooltip
                                                formatter={(value, name) => [
                                                    formatCurrency(value),
                                                    name,
                                                ]}
                                            />
                                            <Legend />
                                            <Area
                                                type="monotone"
                                                dataKey="rentalValue"
                                                name="Giá trị đơn thuê"
                                                stroke="#2563eb"
                                                strokeWidth={2}
                                                fill="url(#rentGrad)"
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="revenue"
                                                name="Doanh thu thực thu"
                                                stroke="#16a34a"
                                                strokeWidth={2.5}
                                                fill="url(#revGrad)"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </section>

                        {/* HÀNG 2: THỐNG KÊ THIẾT BỊ */}
                        <div className="overview-section-label">
                            <span>Tình hình thiết bị</span>
                            <Link to="/devices">Quản lý thiết bị →</Link>
                        </div>

                        <div className="overview-stat-cards">
                            {deviceCards.map((card, index) => {
                                const Icon = card.icon;
                                return (
                                    <div
                                        className={`overview-stat-card ${card.className}`}
                                        key={index}
                                    >
                                        <div className="overview-stat-content">
                                            <span className="overview-stat-title">
                                                {card.title}
                                            </span>
                                            <h2>{card.value.toLocaleString("vi-VN")}</h2>
                                        </div>

                                        <div className="overview-stat-icon">
                                            <Icon size={24} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* BIỂU ĐỒ THIẾT BỊ */}
                        <div className="overview-chart-grid">
                            <section className="overview-panel">
                                <div className="overview-panel-header">
                                    <h3>Tình trạng thiết bị</h3>
                                    <span>Phân bố thiết bị</span>
                                </div>

                                {statusData.length === 0 ? (
                                    <div className="overview-empty">
                                        Chưa có dữ liệu thống kê.
                                    </div>
                                ) : (
                                    <div className="overview-chart">
                                        <ResponsiveContainer width="100%" height={300}>
                                            <PieChart>
                                                <Pie
                                                    data={statusData}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    cx="50%"
                                                    cy="50%"
                                                    outerRadius={105}
                                                    innerRadius={55}
                                                    paddingAngle={3}
                                                    label={({ percent }) =>
                                                        `${(percent * 100).toFixed(0)}%`
                                                    }
                                                >
                                                    {statusData.map((item, index) => (
                                                        <Cell
                                                            key={item.name}
                                                            fill={COLORS[index % COLORS.length]}
                                                        />
                                                    ))}
                                                </Pie>

                                                <Tooltip />
                                                <Legend />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </section>

                            <section className="overview-panel">
                                <div className="overview-panel-header">
                                    <h3>Thiết bị theo danh mục</h3>
                                    <span>Số lượng thiết bị</span>
                                </div>

                                {categoryData.length === 0 ? (
                                    <div className="overview-empty">
                                        Chưa có dữ liệu thống kê.
                                    </div>
                                ) : (
                                    <div className="overview-chart">
                                        <ResponsiveContainer width="100%" height={300}>
                                            <BarChart
                                                data={categoryData}
                                                margin={{
                                                    top: 15,
                                                    right: 15,
                                                    left: 0,
                                                    bottom: 15,
                                                }}
                                            >
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                                <YAxis />
                                                <Tooltip />
                                                <Bar
                                                    dataKey="quantity"
                                                    name="Số lượng"
                                                    fill="#3b82f6"
                                                    radius={[6, 6, 0, 0]}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </section>
                        </div>

                        {/* BẢNG THIẾT BỊ */}
                        <section className="overview-panel overview-table-panel">
                            <div className="overview-panel-header">
                                <div>
                                    <h3>Danh sách thiết bị</h3>
                                    <span>5 thiết bị có số lượng lớn nhất</span>
                                </div>
                            </div>

                            {topDevices.length === 0 ? (
                                <div className="overview-empty">
                                    Chưa có thiết bị.
                                </div>
                            ) : (
                                <div className="overview-table-wrapper">
                                    <table className="overview-table">
                                        <thead>
                                            <tr>
                                                <th>STT</th>
                                                <th>Tên thiết bị</th>
                                                <th>Danh mục</th>
                                                <th>Số lượng</th>
                                                <th>Trạng thái</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {topDevices.map((device, index) => {
                                                const status = getStatus(device);

                                                return (
                                                    <tr key={device._id || device.id || index}>
                                                        <td>{index + 1}</td>
                                                        <td className="overview-device-name">
                                                            {getDeviceName(device)}
                                                        </td>
                                                        <td>
                                                            {getCategoryName(device, categories)}
                                                        </td>
                                                        <td>
                                                            {getQuantity(device).toLocaleString("vi-VN")}
                                                        </td>
                                                        <td>
                                                            <span
                                                                className={`overview-status ${getStatusClass(
                                                                    status
                                                                )}`}
                                                            >
                                                                {translateStatus(status)}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        {/* TÓM TẮT */}
                        <div className="overview-summary">
                            <div className="overview-summary-item">
                                <span>Tổng số đơn thuê</span>
                                <strong>{ov.totalRentals || 0}</strong>
                            </div>

                            <div className="overview-summary-item">
                                <span>Tổng số danh mục</span>
                                <strong>{categories.length}</strong>
                            </div>

                            <div className="overview-summary-item">
                                <span>Tổng số phiếu bảo trì</span>
                                <strong>{ov.totalMaintenances || 0}</strong>
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default Dashboard;
