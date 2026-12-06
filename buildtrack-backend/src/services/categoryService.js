const Category = require("../models/Category");
const Device = require("../models/Device");

// LẤY DANH SÁCH DANH MỤC
const getAllCategories = async () => {
    return await Category.find().sort({ createdAt: -1 });
};

// LẤY DANH MỤC THEO ID
const getCategoryById = async (id) => {
    const category = await Category.findById(id);

    if (!category) {
        throw new Error("Không tìm thấy danh mục");
    }

    return category;
};

// TẠO DANH MỤC
const createCategory = async (data) => {
    const { name, description, icon, slug } = data;

    if (!name) {
        throw new Error("Tên danh mục không được để trống");
    }

    const existingCategory = await Category.findOne({
        name: name.trim(),
    });

    if (existingCategory) {
        throw new Error("Tên danh mục đã tồn tại");
    }

    return await Category.create({
        name: name.trim(),
        description: description || "",
        icon: icon || "",
        slug: slug || "",
        isActive: true,
    });
};

// CẬP NHẬT DANH MỤC
const updateCategory = async (id, data) => {
    const category = await Category.findById(id);

    if (!category) {
        throw new Error("Không tìm thấy danh mục");
    }

    if (data.name) {
        const existingCategory = await Category.findOne({
            name: data.name.trim(),
            _id: { $ne: id },
        });

        if (existingCategory) {
            throw new Error("Tên danh mục đã tồn tại");
        }
    }

    const allowedFields = ["name", "description", "icon", "slug", "isActive"];

    allowedFields.forEach((field) => {
        if (data[field] !== undefined) {
            category[field] = data[field];
        }
    });

    await category.save();

    return category;
};

// XÓA DANH MỤC
const deleteCategory = async (id) => {
    const category = await Category.findById(id);

    if (!category) {
        throw new Error("Không tìm thấy danh mục");
    }

    const existingDevice = await Device.findOne({
        categoryId: id,
    });

    if (existingDevice) {
        throw new Error(
            "Danh mục đang được sử dụng bởi thiết bị, không thể xóa"
        );
    }

    await Category.findByIdAndDelete(id);

    return {
        message: "Xóa danh mục thành công",
    };
};

// THAY ĐỔI TRẠNG THÁI DANH MỤC
const changeCategoryStatus = async (id, isActive) => {
    const category = await Category.findById(id);

    if (!category) {
        throw new Error("Không tìm thấy danh mục");
    }

    category.isActive = isActive;
    await category.save();

    return category;
};

module.exports = {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
    changeCategoryStatus,
};