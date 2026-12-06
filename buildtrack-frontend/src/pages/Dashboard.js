import React, { useEffect, useMemo, useState } from "react";
import {
    Package,
    CheckCircle,
    Wrench,
    AlertCircle,
    RefreshCw,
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

const getStatus = (device) => {
    const status = String(device.status || "").toLowerCase();

    if (status === "available") return "Available";
    if (status === "rented") return "Rented";
    if (status === "maintenance") return "Maintenance";
    if (status === "unavailable") return "Unavailable";

    return device.status || "Unavailable";
};

const getQuantity = (device) => {
    return Number(device.quantity || 0);
};

const getDeviceName = (device) => {
    return device.name || device.deviceName || "Chưa có tên";
};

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
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            setError("");

            const token = sessionStorage.getItem("token");

            const headers = token
                ? { Authorization: `Bearer ${token}` }
                : {};

            const [deviceResponse, categoryResponse] = await Promise.all([
                api.get("/devices", { headers }),
                api.get("/categories", { headers }),
            ]);

            setDevices(getArray(deviceResponse));
            setCategories(getArray(categoryResponse));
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
        const totalQuantity = devices.reduce(
            (sum, device) => sum + getQuantity(device),
            0
        );

        const available = devices
            .filter((device) => getStatus(device) === "Available")
            .reduce((sum, device) => sum + getQuantity(device), 0);

        const rented = devices
            .filter((device) => getStatus(device) === "Rented")
            .reduce((sum, device) => sum + getQuantity(device), 0);

        const maintenance = devices
            .filter((device) => getStatus(device) === "Maintenance")
            .reduce((sum, device) => sum + getQuantity(device), 0);

        const unavailable = devices
            .filter((device) => getStatus(device) === "Unavailable")
            .reduce((sum, device) => sum + getQuantity(device), 0);

        return {
            total: totalQuantity,
            available,
            rented,
            maintenance,
            unavailable,
        };
    }, [devices]);

    const statusData = useMemo(() => {
        return [
            {
                name: "Có sẵn",
                value: statistics.available,
            },
            {
                name: "Đang cho thuê",
                value: statistics.rented,
            },
            {
                name: "Đang bảo trì",
                value: statistics.maintenance,
            },
            {
                name: "Không khả dụng",
                value: statistics.unavailable,
            },
        ].filter((item) => item.value > 0);
    }, [statistics]);

    const categoryData = useMemo(() => {
        const result = {};

        devices.forEach((device) => {
            const categoryName = getCategoryName(device, categories);

            result[categoryName] =
                (result[categoryName] || 0) + getQuantity(device);
        });

        return Object.entries(result).map(([name, quantity]) => ({
            name,
            quantity,
        }));
    }, [devices, categories]);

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
            case "Unavailable":
                return "Không khả dụng";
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
            case "Unavailable":
                return "unavailable";
            default:
                return "unavailable";
        }
    };

    const cards = [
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

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-main dashboard-overview">
                <div className="overview-header">
                    <div>
                        <h1>Tổng quan</h1>
                        <p>
                            Tổng hợp tình hình quản lý thiết bị và hoạt động của BuildTrack.
                        </p>
                    </div>

                    <button
                        className="overview-refresh"
                        onClick={fetchDashboardData}
                        disabled={loading}
                    >
                        <RefreshCw size={18} />
                        <span>Làm mới</span>
                    </button>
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
                        {/* THẺ THỐNG KÊ */}
                        <div className="overview-stat-cards">
                            {cards.map((card, index) => {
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

                        {/* BIỂU ĐỒ */}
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

                                                <XAxis
                                                    dataKey="name"
                                                    tick={{ fontSize: 12 }}
                                                />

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
                                <span>Tổng số danh mục</span>
                                <strong>{categories.length}</strong>
                            </div>

                            <div className="overview-summary-item">
                                <span>Không khả dụng</span>
                                <strong>{statistics.unavailable}</strong>
                            </div>

                            <div className="overview-summary-item">
                                <span>Tổng số loại thiết bị</span>
                                <strong>{devices.length}</strong>
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default Dashboard;