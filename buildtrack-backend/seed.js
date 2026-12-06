require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
// Import Models
const User = require("./src/models/User");
const Category = require("./src/models/Category");
const Device = require("./src/models/Device");
const Rental = require("./src/models/Rental");
const Maintenance = require("./src/models/Maintenance");

async function seedData() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("Đã kết nối MongoDB!");

        // =====================================
        // 1. TẠO USERS
        // =====================================
        const passwordHash = await bcrypt.hash("BuildTrack123", 10);

        const userData = [
            {
                fullName: "Admin BuildTrack",
                email: "admin@buildtrack.vn",
                password: passwordHash,
                role: "Admin",
                status: true
            },
            {
                fullName: "Quản lý thiết bị",
                email: "manager@buildtrack.vn",
                password: passwordHash,
                role: "Manager",
                status: true
            },
            {
                fullName: "Nguyễn Văn An",
                email: "customer@buildtrack.vn",
                password: passwordHash,
                role: "Customer",
                status: true
            }
        ];

        const users = [];

        for (const item of userData) {
            let user = await User.findOne({ email: item.email });

            if (!user) {
                user = await User.create(item);
                console.log("Đã tạo user:", item.email);
            } else {
                console.log("User đã tồn tại:", item.email);
            }

            users.push(user);
        }

        const admin = users[0];
        const manager = users[1];
        const customer = users[2];

        // =====================================
        // 2. TẠO CATEGORIES
        // =====================================
        const categoryData = [
            {
                name: "Máy xúc",
                slug: "may-xuc",
                description: "Các loại máy xúc công trình",
                icon: "excavator",
                isActive: true
            },
            {
                name: "Máy ủi",
                slug: "may-ui",
                description: "Các loại máy ủi đất",
                icon: "bulldozer",
                isActive: true
            },
            {
                name: "Máy cẩu",
                slug: "may-cau",
                description: "Các loại máy cẩu xây dựng",
                icon: "crane",
                isActive: true
            },
            {
                name: "Máy trộn bê tông",
                slug: "may-tron-be-tong",
                description: "Các loại máy trộn bê tông",
                icon: "mixer",
                isActive: true
            }
        ];

        const categories = [];

        for (const item of categoryData) {
            let category = await Category.findOne({ slug: item.slug });

            if (!category) {
                category = await Category.create(item);
                console.log("Đã tạo category:", item.name);
            }

            categories.push(category);
        }

        const catExcavator = categories[0];
        const catBulldozer = categories[1];
        const catCrane = categories[2];
        const catMixer = categories[3];

        // =====================================
        // 3. TẠO DEVICES
        // =====================================
        const deviceData = [
            {
                deviceCode: "BT001",
                name: "Máy xúc CAT 320",
                categoryId: catExcavator._id,
                description: "Máy xúc phục vụ đào đất công trình",
                price: 2500000,
                quantity: 2,
                status: "Available"
            },
            {
                deviceCode: "BT002",
                name: "Máy xúc Komatsu PC200",
                categoryId: catExcavator._id,
                description: "Máy xúc bánh xích Komatsu",
                price: 2200000,
                quantity: 2,
                status: "Available"
            },
            {
                deviceCode: "BT003",
                name: "Máy xúc Hitachi ZX210",
                categoryId: catExcavator._id,
                description: "Máy xúc phục vụ thi công",
                price: 2300000,
                quantity: 1,
                status: "Available"
            },
            {
                deviceCode: "BT004",
                name: "Máy ủi D6",
                categoryId: catBulldozer._id,
                description: "Máy ủi san lấp mặt bằng",
                price: 3000000,
                quantity: 1,
                status: "Available"
            },
            {
                deviceCode: "BT005",
                name: "Máy ủi Komatsu D65",
                categoryId: catBulldozer._id,
                description: "Máy ủi công trình",
                price: 2800000,
                quantity: 1,
                status: "Available"
            },
            {
                deviceCode: "BT006",
                name: "Cẩu bánh lốp 25 tấn",
                categoryId: catCrane._id,
                description: "Cẩu nâng vật liệu xây dựng",
                price: 4500000,
                quantity: 1,
                status: "Available"
            },
            {
                deviceCode: "BT007",
                name: "Cẩu tháp",
                categoryId: catCrane._id,
                description: "Cẩu tháp phục vụ công trình cao tầng",
                price: 6000000,
                quantity: 1,
                status: "Available"
            },
            {
                deviceCode: "BT008",
                name: "Máy trộn bê tông 350L",
                categoryId: catMixer._id,
                description: "Máy trộn bê tông dung tích 350 lít",
                price: 500000,
                quantity: 3,
                status: "Available"
            },
            {
                deviceCode: "BT009",
                name: "Máy trộn bê tông 500L",
                categoryId: catMixer._id,
                description: "Máy trộn bê tông dung tích 500 lít",
                price: 700000,
                quantity: 2,
                status: "Available"
            },
            {
                deviceCode: "BT010",
                name: "Máy xúc mini",
                categoryId: catExcavator._id,
                description: "Máy xúc nhỏ phục vụ công trình dân dụng",
                price: 1200000,
                quantity: 2,
                status: "Available"
            }
        ];

        const devices = [];

        for (const item of deviceData) {
            let device = await Device.findOne({
                deviceCode: item.deviceCode
            });

            if (!device) {
                device = await Device.create(item);
                console.log("Đã tạo thiết bị:", item.deviceCode);
            }

            devices.push(device);
        }

        // =====================================
        // 4. TẠO RENTALS
        // =====================================
        const rentalData = [
            {
                userId: customer._id,
                deviceId: devices[0]._id,
                quantity: 1,
                rentalDuration: 7,
                price: devices[0].price,
                totalPrice: devices[0].price * 7,
                handoverDate: new Date(),
                extensionReason: "",
                extensionStatus: "None",
                status: "Pending",
                conditionBeforeRental: "Thiết bị hoạt động bình thường",
                note: "Dữ liệu thuê thử nghiệm"
            },
            {
                userId: customer._id,
                deviceId: devices[7]._id,
                quantity: 1,
                rentalDuration: 5,
                price: devices[7].price,
                totalPrice: devices[7].price * 5,
                handoverDate: new Date(),
                extensionReason: "",
                extensionStatus: "None",
                status: "Approved",
                approvedBy: manager._id,
                conditionBeforeRental: "Thiết bị hoạt động bình thường",
                note: "Đã được phê duyệt"
            }
        ];

        for (const item of rentalData) {
            const existingRental = await Rental.findOne({
                userId: item.userId,
                deviceId: item.deviceId,
                note: item.note
            });

            if (!existingRental) {
                await Rental.create(item);
                console.log("Đã tạo rental");
            }
        }

        // =====================================
        // 5. TẠO MAINTENANCES
        // =====================================
        const maintenanceData = [
            {
                deviceId: devices[1]._id,
                maintenanceDate: new Date(),
                maintenanceType: "Periodic",
                content: "Kiểm tra hệ thống động cơ",
                cost: 1500000,
                status: "Completed",
                note: "Bảo dưỡng định kỳ"
            },
            {
                deviceId: devices[3]._id,
                maintenanceDate: new Date(),
                maintenanceType: "Repair",
                content: "Kiểm tra hệ thống thủy lực",
                cost: 2500000,
                status: "Pending",
                note: "Chờ kiểm tra"
            },
            {
                deviceId: devices[5]._id,
                maintenanceDate: new Date(),
                maintenanceType: "Repair",
                content: "Kiểm tra hệ thống nâng",
                cost: 1000000,
                status: "InProgress",
                note: "Đang thực hiện bảo trì"
            }
        ];

        for (const item of maintenanceData) {
            const existingMaintenance = await Maintenance.findOne({
                deviceId: item.deviceId,
                content: item.content
            });

            if (!existingMaintenance) {
                await Maintenance.create(item);
                console.log("Đã tạo maintenance");
            }
        }

        console.log("\n================================");
        console.log("SEED DATA HOÀN THÀNH!");
        console.log("================================");
        console.log("Admin: admin@gmail.com");
        console.log("Manager: manager@gmail.com");
        console.log("Customer: customer@gmail.com");
        console.log("Mật khẩu chung: 123456");

    } catch (error) {
        console.error("Lỗi seed data:", error);
    } finally {
        await mongoose.disconnect();
        process.exit();
    }
}

seedData();