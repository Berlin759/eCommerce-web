import { ObjectId } from "mongodb";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import ratingModel from "../models/ratingModel.js";

const cleanupTempFile = (filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error("Error cleaning up temporary file:", error);
    }
};

const uploadRatingImages = async (files = []) => {
    if (!files.length) return [];
    const urls = await Promise.all(
        files.map(async (file) => {
            try {
                const result = await cloudinary.uploader.upload(file.path, {
                    folder: "orebi/reviews",
                    resource_type: "image",
                    transformation: [
                        { width: 1000, height: 1000, crop: "limit" },
                        { quality: "auto", fetch_format: "auto" },
                    ],
                });
                cleanupTempFile(file.path);
                return result.secure_url;
            } catch (error) {
                cleanupTempFile(file.path);
                throw error;
            }
        })
    );
    return urls;
};

const addRating = async (req, res) => {
    try {
        const userId = req.user?.id;
        const {
            orderId,
            productId,
            rating,
            description,
        } = req.body;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Invalid Order Id!",
            });
        };

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "Invalid Product Id!",
            });
        };

        if (!rating) {
            return res.status(400).json({
                success: false,
                message: "Please select rating start!",
            });
        };

        // const existingRating = await ratingModel.findOne({
        //     userId: userId,
        //     productId: productId,
        // });

        // if (existingRating) {
        //     return res.status(400).json({
        //         success: false,
        //         message: "You already rated this product",
        //     });
        // };

        const images = await uploadRatingImages(req.files || []);

        const ratingPayload = {
            userId: new ObjectId(userId),
            orderId: new ObjectId(orderId),
            productId: new ObjectId(productId),
            rating: rating,
            description: description,
            images,
        };

        const createRating = await ratingModel.create(ratingPayload);

        if (!createRating) {
            return res.status(400).json({
                success: false,
                message: "Something went Wrong, please try again later.",
            });
        };

        return res.status(200).json({
            success: true,
            message: "Rating added successfully",
        });
    } catch (error) {
        console.error("addRating Error------------>", error);
        return res.status(400).json({ success: false, message: error.message });
    };
};

const listRatings = async (req, res) => {
    try {
        const { productId, limit } = req.query;

        let filter = {};

        if (productId) {
            filter.productId = new ObjectId(productId);
        };

        let query = ratingModel.find(filter).populate("userId", "name email avatar phone countryCode").populate("productId", "name").sort({ createdAt: -1 });

        if (limit) {
            query = query.limit(parseInt(limit));
        };

        let dbRatings = await query;

        const formattedRatings = dbRatings.map((r) => {
            const obj = r.toObject();
            if (!obj.userId && obj.reviewerName) {
                obj.displayName = obj.reviewerName;
            } else if (obj.userId) {
                obj.displayName = obj.userId.name;
            }
            return obj;
        });

        return res.status(200).json({
            success: true,
            ratings: formattedRatings,
            total: formattedRatings.length,
        });
    } catch (error) {
        console.error("List Ratings error:", error);
        return res.status(400).json({ success: false, message: error.message });
    };
};

const listByAdminRatings = async (req, res) => {
    try {
        const { page = 1, limit = 10, rating, search, sort } = req.query;

        let filter = {};

        if (rating && rating !== "all") {
            filter.rating = parseInt(rating);
        };

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
            ];
        };

        let sortBy;
        if (sort === "new") {
            sortBy = { createdAt: -1 };
        } else if (sort === "old") {
            sortBy = { createdAt: 1 };
        } else if (sort === "high") {
            sortBy = { rating: -1 };
        } else if (sort === "low") {
            sortBy = { rating: 1 };
        } else {
            sortBy = { createdAt: -1 };
        };

        const ratingList = await ratingModel.find(filter)
            .populate("userId", "name email avatar phone countryCode")
            .populate("productId", "name images category")
            .sort(sortBy)
            // .limit(limit * 1)
            // .skip((page - 1) * limit);

        const totalRatingCount = await ratingModel.countDocuments(filter);

        return res.status(200).json({
            success: true,
            ratings: ratingList,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalRatingCount / limit),
                totalItems: totalRatingCount,
                itemsPerPage: parseInt(limit),
            },
            totalCount: totalRatingCount,
        });
    } catch (error) {
        console.error("List By Admin Ratings error:", error);
        return res.status(400).json({ success: false, message: error.message });
    };
};

const removeRating = async (req, res) => {
    try {
        const { ratingId } = req.body;

        if (!ratingId) {
            return res.status(400).json({
                success: false,
                message: "Invalid Rating Id!",
            });
        };

        const ratingDetails = await ratingModel.findById(ratingId);
        if (!ratingDetails) {
            return res.status(400).json({ success: false, message: "Rating Details not found" });
        };

        await ratingModel.findByIdAndDelete(ratingDetails._id);

        return res.status(200).json({ success: true, message: "Rating removed successfully" });
    } catch (error) {
        console.error("removeRating Error------------>", error);
        return res.status(400).json({ success: false, message: error.message });
    }
};

const singleRating = async (req, res) => {
    try {
        const ratingId = req.body._id || req.query._id || req.params.id;

        if (!ratingId) {
            return res.status(400).json({
                success: false,
                message: "Rating ID is required",
            });
        };

        const ratingDetails = await ratingModel.findById(ratingId);

        if (!ratingDetails) {
            return res.status(400).json({
                success: false,
                message: "Rating not found",
            });
        };

        return res.status(200).json({ success: true, rating: ratingDetails });
    } catch (error) {
        console.error("Single rating error:", error);
        return res.status(400).json({ success: false, message: error.message });
    };
};

const updateRating = async (req, res) => {
    try {
        const ratingId = req.body.ratingId || req.params.id;
        const { rating, description, keepImages } = req.body;

        if (!ratingId) {
            return res.status(400).json({
                success: false,
                message: "Rating Id is required",
            });
        };

        let existingRating = await ratingModel.findById(ratingId);
        if (!existingRating) {
            return res.status(400).json({
                success: false,
                message: "Rating not found",
            });
        };

        const updateObj = {};

        if (rating) {
            updateObj["rating"] = rating;
        };

        if (description !== undefined) {
            updateObj["description"] = description;
        };

        let retainedImages = existingRating.images || [];
        if (keepImages !== undefined) {
            try {
                const parsed = typeof keepImages === "string" ? JSON.parse(keepImages) : keepImages;
                if (Array.isArray(parsed)) retainedImages = parsed;
            } catch (e) {
                retainedImages = existingRating.images || [];
            }
        }

        const newImages = await uploadRatingImages(req.files || []);
        if (keepImages !== undefined || newImages.length > 0) {
            updateObj["images"] = [...retainedImages, ...newImages].slice(0, 5);
        }

        if (Object.keys(updateObj).length > 0) {
            let updateRating = await ratingModel.findByIdAndUpdate(ratingId, updateObj, { new: true });

            if (!updateRating) {
                return res.status(400).json({
                    success: false,
                    message: "Something went Wrong, please try again later.",
                });
            };

            existingRating = updateRating;
        };

        return res.status(200).json({
            success: true,
            message: "Rating updated successfully",
            rating: existingRating,
        });
    } catch (error) {
        console.error("Update Rating error:", error);
        return res.status(400).json({ success: false, message: error.message });
    };
};

const addAdminReview = async (req, res) => {
    try {
        const { productId, reviewerName, rating, description } = req.body;

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "Product is required!",
            });
        };

        if (!reviewerName || reviewerName.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Reviewer name is required!",
            });
        };

        if (!rating) {
            return res.status(400).json({
                success: false,
                message: "Please select a star rating!",
            });
        };

        const images = await uploadRatingImages(req.files || []);

        const ratingPayload = {
            productId: new ObjectId(productId),
            reviewerName: reviewerName.trim(),
            rating: rating,
            description: description || "",
            images,
        };

        const createRating = await ratingModel.create(ratingPayload);

        if (!createRating) {
            return res.status(400).json({
                success: false,
                message: "Something went wrong, please try again later.",
            });
        };

        return res.status(200).json({
            success: true,
            message: "Review added successfully",
        });
    } catch (error) {
        console.error("addAdminReview Error------------>", error);
        return res.status(400).json({ success: false, message: error.message });
    }
};

export {
    addRating,
    addAdminReview,
    listRatings,
    listByAdminRatings,
    removeRating,
    singleRating,
    updateRating,
};
