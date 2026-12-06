
import React, { useEffect, useMemo, useState } from "react";
import {
    Search as SearchIcon,
    RefreshCw,
    Package,
    Eye,
    X,
} from "lucide-react";

import api from "../services/api";
import Sidebar from "../components/Sidebar";
import "../styles/Search.css";

const statusLabels = {
    Available: "Có sẵn",
    Rented: "Đang cho thuê",
    Maintenance: "Đang bảo trì",
    Unavailable: "Không khả dụng",
};

const statusClasses = {
    Available: "search-status-available",
    Rented: "search-status-rented",
    Maintenance: "search-status-maintenance",
    Unavailable: "search-status-unavailable",
};

function Search() {
    const [devices, setDevices] = useState([]);
    const [categories, setCategories] = useState([]);

    const [keyword, setKeyword] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [selectedDevice, setSelectedDevice] = useState(null);

    const token = sessionStorage.getItem("token");

    const config = {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };

    // Lấy dữ liệu thiết bị
    const fetchDevices = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/devices", config);

            const result =
                response.data?.data ??
                response.data?.devices ??
                response.data;

            if (Array.isArray(result)) {
                setDevices(result);
            } else if (Array.isArray(result?.devices)) {
                setDevices(result.devices);
            } else {
                setDevices([]);
            }
        } catch (err) {
            console.error("Lỗi tải thiết bị:", err);

            setError(
                err.response?.data?.message ||
                "Không thể tải danh sách thiết bị."
            );
        } finally {
            setLoading(false);
        }
    };

    // Lấy danh mục
    const fetchCategories = async () => {
        try {
            const response = await api.get("/categories", config);

            const result =
                response.data?.data ??
                response.data?.categories ??
                response.data;

            if (Array.isArray(result)) {
                setCategories(result);
            } else if (Array.isArray(result?.categories)) {
                setCategories(result.categories);
            } else {
                setCategories([]);
            }
        } catch (err) {
            console.error("Lỗi tải danh mục:", err);
        }
    };

    useEffect(() => {
        fetchDevices();
        fetchCategories();
    }, []);

    // Lấy mã danh mục
    const getCategoryId = (device) => {
        const category =
            device.category ??
            device.categoryId ??
            device.category_id;

        if (typeof category === "object" && category !== null) {
            return category._id || category.id || "";
        }

        return category || "";
    };

    // Lấy tên danh mục
    const getCategoryName = (device) => {
        const category = device.category;

        if (typeof category === "object" && category !== null) {
            return (
                category.name ||
                category.categoryName ||
                "Chưa phân loại"
            );
        }

        const categoryId = getCategoryId(device);

        const found = categories.find(
            (item) =>
                String(item._id || item.id) === String(categoryId)
        );

        return (
            found?.name ||
            found?.categoryName ||
            device.categoryName ||
            "Chưa phân loại"
        );
    };

    // Lọc dữ liệu
    const filteredDevices = useMemo(() => {
        const searchText = keyword.toLowerCase().trim();

        return devices.filter((device) => {
            const name = String(
                device.name || device.deviceName || ""
            ).toLowerCase();

            const code = String(
                device.code || device.deviceCode || ""
            ).toLowerCase();

            const categoryName = getCategoryName(device).toLowerCase();

            const description = String(
                device.description || ""
            ).toLowerCase();

            const matchesKeyword =
                name.includes(searchText) ||
                code.includes(searchText) ||
                categoryName.includes(searchText) ||
                description.includes(searchText);

            const matchesCategory =
                categoryFilter === "all" ||
                String(getCategoryId(device)) === String(categoryFilter);

            const matchesStatus =
                statusFilter === "all" ||
                device.status === statusFilter;

            return (
                matchesKeyword &&
                matchesCategory &&
                matchesStatus
            );
        });
    }, [devices, keyword, categoryFilter, statusFilter, categories]);

    // Định dạng tiền
    const formatCurrency = (value) =>
        Number(value || 0).toLocaleString("vi-VN") + " VNĐ";

    // Làm mới
    const handleRefresh = () => {
        fetchDevices();
        fetchCategories();
    };

    // Xóa bộ lọc
    const handleReset = () => {
        setKeyword("");
        setCategoryFilter("all");
        setStatusFilter("all");
    };

    return (
        <div className="dashboard-container">

            <Sidebar />

            <main className="dashboard-main">

                <div className="search-page">

                    {/* TIÊU ĐỀ */}

                    <div className="search-page-heading">

                        <div>
                            <h1>Tìm kiếm và tra cứu</h1>

                            <p>
                                Tra cứu thông tin thiết bị trong
                                hệ thống BuildTrack.
                            </p>
                        </div>

                    </div>

                    {/* LỖI */}

                    {error && (
                        <div className="search-error">
                            {error}
                        </div>
                    )}

                    {/* BỘ LỌC */}

                    <section className="search-filter-panel">

                        <div className="search-input-box">

                            <SearchIcon size={19} />

                            <input
                                type="text"
                                value={keyword}
                                onChange={(e) =>
                                    setKeyword(e.target.value)
                                }
                                placeholder="Nhập mã, tên hoặc mô tả thiết bị..."
                            />

                            {keyword && (
                                <button
                                    type="button"
                                    onClick={() => setKeyword("")}
                                    title="Xóa tìm kiếm"
                                >
                                    <X size={17} />
                                </button>
                            )}

                        </div>

                        <select
                            value={categoryFilter}
                            onChange={(e) =>
                                setCategoryFilter(e.target.value)
                            }
                        >
                            <option value="all">
                                Tất cả danh mục
                            </option>

                            {categories.map((category) => (
                                <option
                                    key={category._id || category.id}
                                    value={category._id || category.id}
                                >
                                    {category.name ||
                                        category.categoryName}
                                </option>
                            ))}
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                setStatusFilter(e.target.value)
                            }
                        >
                            <option value="all">
                                Tất cả trạng thái
                            </option>

                            <option value="Available">
                                Có sẵn
                            </option>

                            <option value="Rented">
                                Đang cho thuê
                            </option>

                            <option value="Maintenance">
                                Đang bảo trì
                            </option>

                            <option value="Unavailable">
                                Không khả dụng
                            </option>
                        </select>

                        <button
                            className="search-refresh-button"
                            onClick={handleRefresh}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            Làm mới
                        </button>

                        <button
                            className="search-reset-button"
                            onClick={handleReset}
                        >
                            Xóa lọc
                        </button>

                    </section>

                    {/* KẾT QUẢ */}

                    <section className="search-result-panel">

                        <div className="search-result-heading">

                            <div>
                                <h3>Kết quả tra cứu</h3>

                                <p>
                                    Tìm thấy {filteredDevices.length}
                                    {" "}thiết bị
                                </p>
                            </div>

                            <div className="search-result-count">
                                <Package size={20} />
                                {filteredDevices.length}
                            </div>

                        </div>

                        {loading ? (

                            <div className="search-empty">
                                Đang tải dữ liệu...
                            </div>

                        ) : filteredDevices.length === 0 ? (

                            <div className="search-empty">

                                <SearchIcon size={40} />

                                <h3>Không tìm thấy thiết bị</h3>

                                <p>
                                    Hãy thử thay đổi từ khóa
                                    hoặc bộ lọc.
                                </p>

                            </div>

                        ) : (

                            <div className="search-table-wrapper">

                                <table className="search-table">

                                    <thead>
                                        <tr>
                                            <th>STT</th>
                                            <th>Mã thiết bị</th>
                                            <th>Tên thiết bị</th>
                                            <th>Danh mục</th>
                                            <th>Số lượng</th>
                                            <th>Giá thuê/ngày</th>
                                            <th>Trạng thái</th>
                                            <th>Chi tiết</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {filteredDevices.map(
                                            (device, index) => (

                                                <tr key={device._id}>

                                                    <td>
                                                        {index + 1}
                                                    </td>

                                                    <td>
                                                        <span className="search-device-code">
                                                            {device.code ||
                                                                device.deviceCode ||
                                                                "—"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {device.name ||
                                                                device.deviceName}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {getCategoryName(device)}
                                                    </td>

                                                    <td>
                                                        {device.quantity ?? 0}
                                                    </td>

                                                    <td>
                                                        {formatCurrency(
                                                            device.pricePerDay ??
                                                            device.rentalPrice ??
                                                            device.price ??
                                                            0
                                                        )}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`search-status-badge ${statusClasses[
                                                                device.status
                                                                ] ||
                                                                "search-status-unavailable"
                                                                }`}
                                                        >
                                                            {
                                                                statusLabels[
                                                                device.status
                                                                ] ||
                                                                device.status ||
                                                                "Không xác định"
                                                            }
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <button
                                                            className="search-detail-button"
                                                            onClick={() =>
                                                                setSelectedDevice(device)
                                                            }
                                                            title="Xem chi tiết"
                                                        >
                                                            <Eye size={17} />
                                                        </button>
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

            </main>

            {/* MODAL CHI TIẾT */}

            {selectedDevice && (

                <div className="search-modal-overlay">

                    <div className="search-detail-modal">

                        <div className="search-modal-heading">

                            <div>
                                <h2>Chi tiết thiết bị</h2>
                                <p>
                                    Thông tin thiết bị trong BuildTrack
                                </p>
                            </div>

                            <button
                                className="search-modal-close"
                                onClick={() =>
                                    setSelectedDevice(null)
                                }
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <div className="search-detail-content">

                            <div className="search-detail-item">
                                <label>Mã thiết bị</label>
                                <strong>
                                    {selectedDevice.code ||
                                        selectedDevice.deviceCode ||
                                        "—"}
                                </strong>
                            </div>

                            <div className="search-detail-item">
                                <label>Tên thiết bị</label>
                                <strong>
                                    {selectedDevice.name ||
                                        selectedDevice.deviceName ||
                                        "—"}
                                </strong>
                            </div>

                            <div className="search-detail-item">
                                <label>Danh mục</label>
                                <strong>
                                    {getCategoryName(selectedDevice)}
                                </strong>
                            </div>

                            <div className="search-detail-item">
                                <label>Số lượng</label>
                                <strong>
                                    {selectedDevice.quantity ?? 0}
                                </strong>
                            </div>

                            <div className="search-detail-item">
                                <label>Giá thuê/ngày</label>
                                <strong>
                                    {formatCurrency(
                                        selectedDevice.pricePerDay ??
                                        selectedDevice.rentalPrice ??
                                        selectedDevice.price ??
                                        0
                                    )}
                                </strong>
                            </div>

                            <div className="search-detail-item">
                                <label>Trạng thái</label>
                                <strong>
                                    {
                                        statusLabels[
                                        selectedDevice.status
                                        ] ||
                                        selectedDevice.status ||
                                        "Không xác định"
                                    }
                                </strong>
                            </div>

                            <div className="search-detail-item full">
                                <label>Mô tả</label>

                                <p>
                                    {selectedDevice.description ||
                                        "Chưa có mô tả."}
                                </p>
                            </div>

                        </div>

                        <div className="search-modal-footer">

                            <button
                                onClick={() =>
                                    setSelectedDevice(null)
                                }
                            >
                                Đóng
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}

export default Search;
