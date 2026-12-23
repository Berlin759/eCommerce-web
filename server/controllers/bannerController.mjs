import bannerModel from "../models/bannerModel.js";
import { cloudinary, deleteCloudinaryImage } from "../config/cloudinary.js";
import fs from "fs";

const cleanupTempFile = (filePath) => {
    try {
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error("Error cleaning up temporary file:", error);
    }
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseBoolean = (value, defaultValue) => {
    if (value === undefined || value === null || value === "") return defaultValue;
    if (typeof value === "boolean") return value;
    return String(value).toLowerCase() === "true" || value === "1";
};

const uploadBannerImage = async (filePath) => {
    const uploadResult = await cloudinary.uploader.upload(filePath, {
        folder: "orebi/banners",
        resource_type: "image",
        transformation: [
            { width: 1600, crop: "limit" },
            { quality: "auto", fetch_format: "auto" },
        ],
    });
    return uploadResult.secure_url;
};

const createBanner = async (req, res) => {
    try {
        const title = String(req.body.title || req.body.name || "").trim();

        if (!title) {
            return res.status(400).json({
                success: false,
                message: "Banner name is required",
            });
        }

        const existingBanner = await bannerModel.findOne({
            title: { $regex: new RegExp(`^${escapeRegex(title)}$`, "i") },
        });

        if (existingBanner) {
            return res.status(400).json({
                success: false,
                message: "Banner already exists",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Banner image is required",
            });
        }

        let imageUrl = "";

        try {
            imageUrl = await uploadBannerImage(req.file.path);
            cleanupTempFile(req.file.path);
        } catch (uploadError) {
            cleanupTempFile(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Failed to upload image",
            });
        }

        const newBanner = new bannerModel({
            title,
            image: imageUrl,
            isActive: parseBoolean(req.body.isActive, true),
        });

        await newBanner.save();

        return res.status(200).json({
            success: true,
            message: "Banner created successfully",
            banner: newBanner,
        });
    } catch (error) {
        console.error("Create banner error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

const getBanners = async (req, res) => {
    try {
        const banners = await bannerModel
            .find({ isActive: true })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            banners,
        });
    } catch (error) {
        console.error("Get banners error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

const getAdminBanners = async (req, res) => {
    try {
        const banners = await bannerModel.find({}).sort({ createdAt: -1 });

        res.json({
            success: true,
            banners,
        });
    } catch (error) {
        console.error("Get admin banners error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

const getBanner = async (req, res) => {
    try {
        const { id } = req.params;
        const banner = await bannerModel.findById(id);

        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found",
            });
        }

        res.json({
            success: true,
            banner,
        });
    } catch (error) {
        console.error("Get banner error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

const updateBanner = async (req, res) => {
    try {
        const { id } = req.params;
        const title = req.body.title !== undefined ? String(req.body.title).trim() : undefined;
        const { isActive } = req.body;

        const banner = await bannerModel.findById(id);
        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found",
            });
        }

        if (title !== undefined && !title) {
            return res.status(400).json({
                success: false,
                message: "Banner name is required",
            });
        }

        if (title && title.toLowerCase() !== banner.title.toLowerCase()) {
            const existingBanner = await bannerModel.findOne({
                title: { $regex: new RegExp(`^${escapeRegex(title)}$`, "i") },
                _id: { $ne: id },
            });

            if (existingBanner) {
                return res.status(400).json({
                    success: false,
                    message: "Banner title already exists",
                });
            }
        }

        let imageUrl = banner.image;

        if (req.file) {
            try {
                if (banner.image) {
                    await deleteCloudinaryImage(banner.image);
                }

                imageUrl = await uploadBannerImage(req.file.path);
                cleanupTempFile(req.file.path);
            } catch (uploadError) {
                cleanupTempFile(req.file.path);

                return res.status(400).json({
                    success: false,
                    message: "Failed to upload image",
                });
            }
        }

        const updatedBanner = await bannerModel.findByIdAndUpdate(
            id,
            {
                title: title || banner.title,
                image: imageUrl,
                isActive: parseBoolean(isActive, banner.isActive),
            },
            { new: true }
        );

        res.json({
            success: true,
            message: "Banner updated successfully",
            banner: updatedBanner,
        });
    } catch (error) {
        console.error("Update banner error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

const deleteBanner = async (req, res) => {
    try {
        const { id } = req.params;

        const banner = await bannerModel.findById(id);
        if (!banner) {
            return res.status(404).json({
                success: false,
                message: "Banner not found",
            });
        }

        if (banner.image) {
            await deleteCloudinaryImage(banner.image);
        }

        await bannerModel.findByIdAndDelete(id);

        res.json({
            success: true,
            message: "Banner deleted successfully",
        });
    } catch (error) {
        console.error("Delete banner error:", error);
        res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

export {
    createBanner,
    getBanners,
    getAdminBanners,
    getBanner,
    updateBanner,
    deleteBanner,
};
