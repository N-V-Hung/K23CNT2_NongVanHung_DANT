const {
    Device,
    Category,
    Maintenance,
    Rental,
    Payment
} = require("../models");

// ==================================
// TRẢ JSON
// ==================================
const sendJSON = (res, statusCode, data) => {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// ==================================
// UC08 - THỐNG KÊ VÀ TỔNG QUAN
// ==================================
const getStatistics = async (req, res) => {
    try {
        // ==============================
        // 1. THỐNG KÊ TỔNG QUAN
        // ==============================

        const totalDeviceRecords = await Device.countDocuments();
        const totalCategories = await Category.countDocuments();
        const totalMaintenances = await Maintenance.countDocuments();
        const totalRentals = await Rental.countDocuments();

        // Tổng số lượng thiết bị thực tế theo quantity
        const deviceQuantityResult = await Device.aggregate([
            {
                $group: {
                    _id: null,
                    totalQuantity: { $sum: "$quantity" }
                }
            }
        ]);

        const totalDeviceQuantity =
            deviceQuantityResult[0]?.totalQuantity || 0;

        // ==============================
        // 2. THỐNG KÊ THIẾT BỊ THEO TRẠNG THÁI
        // ==============================
        const devicesByStatus = await Device.aggregate([
            {
                $group: {
                    _id: "$status",
                    totalRecords: { $sum: 1 },
                    totalQuantity: { $sum: "$quantity" }
                }
            },
            {
                $sort: { totalQuantity: -1 }
            }
        ]);

        // ==============================
        // 3. THỐNG KÊ THIẾT BỊ THEO DANH MỤC
        // ==============================
        const devicesByCategory = await Device.aggregate([
            {
                $lookup: {
                    from: "categories",
                    localField: "categoryId",
                    foreignField: "_id",
                    as: "category"
                }
            },
            {
                $unwind: {
                    path: "$category",
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $group: {
                    _id: "$categoryId",
                    categoryName: {
                        $first: {
                            $ifNull: [
                                "$category.name",
                                "Chưa phân loại"
                            ]
                        }
                    },
                    totalRecords: { $sum: 1 },
                    totalQuantity: { $sum: "$quantity" }
                }
            },
            {
                $sort: { totalQuantity: -1 }
            }
        ]);

        // ==============================
        // 4. THỐNG KÊ ĐƠN THUÊ THEO TRẠNG THÁI
        // ==============================
        const rentalsByStatus = await Rental.aggregate([
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                    totalValue: { $sum: "$totalPrice" }
                }
            },
            {
                $sort: { total: -1 }
            }
        ]);

        // ==============================
        // 5. THỐNG KÊ BẢO TRÌ THEO TRẠNG THÁI
        // ==============================
        const maintenancesByStatus = await Maintenance.aggregate([
            {
                $group: {
                    _id: "$status",
                    total: { $sum: 1 },
                    totalCost: { $sum: "$cost" }
                }
            },
            {
                $sort: { total: -1 }
            }
        ]);

        // ==============================
        // 6. TỔNG CHI PHÍ BẢO TRÌ
        // ==============================
        const maintenanceCostResult = await Maintenance.aggregate([
            {
                $group: {
                    _id: null,
                    totalCost: { $sum: "$cost" }
                }
            }
        ]);

        const totalMaintenanceCost =
            maintenanceCostResult[0]?.totalCost || 0;

        // ==============================
        // 7. THỐNG KÊ ĐƠN THUÊ THEO THÁNG
        // ==============================
        const rentalsByMonth = await Rental.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    totalRentals: { $sum: 1 },
                    totalValue: { $sum: "$totalPrice" }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1
                }
            }
        ]);

        // ==============================
        // 8. TỔNG GIÁ TRỊ ĐƠN THUÊ
        // ==============================
        const rentalValueResult = await Rental.aggregate([
            {
                $match: {
                    status: {
                        $in: ["Rented", "Returned"]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalValue: { $sum: "$totalPrice" }
                }
            }
        ]);

        const totalRentalValue =
            rentalValueResult[0]?.totalValue || 0;

        // ==============================
        // 8B. THỐNG KÊ DOANH THU TỪ PAYMENTS
        // ==============================
        const paymentBreakdown = await Payment.aggregate([
            {
                $group: {
                    _id: {
                        paymentType: "$paymentType",
                        status: "$status"
                    },
                    totalAmount: { $sum: "$amount" },
                    count: { $sum: 1 }
                }
            }
        ]);

        const revenue = {
            depositPaid: 0,
            rentalFeePaid: 0,
            extensionFeePaid: 0,
            penaltyPaid: 0,
            refundedTotal: 0,
            pendingTotal: 0,
            netRevenue: 0,
            estimatedProfit: 0,
            totalTransactions: 0
        };

        for (const row of paymentBreakdown) {
            const { paymentType, status } = row._id;
            const amount = Number(row.totalAmount || 0);
            revenue.totalTransactions += row.count;

            if (status === "Pending") {
                revenue.pendingTotal += amount;
            } else if (status === "Paid") {
                if (paymentType === "Deposit") revenue.depositPaid += amount;
                if (paymentType === "RentalFee") revenue.rentalFeePaid += amount;
                if (paymentType === "ExtensionFee") revenue.extensionFeePaid += amount;
                if (paymentType === "Penalty") revenue.penaltyPaid += amount;
                if (paymentType === "Refund") revenue.refundedTotal += amount;
            } else if (status === "Refunded") {
                revenue.refundedTotal += amount;
            }
        }

        revenue.netRevenue =
            revenue.rentalFeePaid +
            revenue.extensionFeePaid +
            revenue.penaltyPaid;

        revenue.estimatedProfit = revenue.netRevenue - totalMaintenanceCost;

        // Doanh thu thực thu theo tháng (từ các phiếu Paid loại RentalFee/ExtensionFee/Penalty)
        const revenueByMonth = await Payment.aggregate([
            {
                $match: {
                    status: "Paid",
                    paymentType: { $in: ["RentalFee", "ExtensionFee", "Penalty"] }
                }
            },
            {
                $addFields: {
                    effectiveDate: { $ifNull: ["$paidAt", "$createdAt"] }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$effectiveDate" },
                        month: { $month: "$effectiveDate" }
                    },
                    revenue: { $sum: "$amount" },
                    transactions: { $sum: 1 }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1
                }
            }
        ]);

        // ==============================
        // 9. TRẢ KẾT QUẢ
        // ==============================
        return sendJSON(res, 200, {
            success: true,
            message: "Lấy thống kê tổng quan thành công",
            data: {
                overview: {
                    totalDeviceRecords,
                    totalDeviceQuantity,
                    totalCategories,
                    totalMaintenances,
                    totalRentals,
                    totalMaintenanceCost,
                    totalRentalValue
                },

                revenue,

                revenueByMonth,

                devicesByStatus,

                devicesByCategory,

                rentalsByStatus,

                maintenancesByStatus,

                rentalsByMonth
            }
        });

    } catch (error) {
        console.error("Get statistics error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Không thể lấy dữ liệu thống kê"
        });
    }
};

module.exports = {
    getStatistics
};