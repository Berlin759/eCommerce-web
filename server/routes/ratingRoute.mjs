import { Router } from "express";
import {
    addRating,
    addAdminReview,
    listRatings,
    listByAdminRatings,
    removeRating,
    singleRating,
    updateRating,
} from "../controllers/ratingController.mjs";
import userAuth from "../middleware/userAuth.js";
import adminAuth from "../middleware/adminAuth.js";
import upload from "../middleware/multer.mjs";

const router = Router();

const routeValue = "/api/rating/";

router.post(`${routeValue}add`, userAuth, upload.array("images", 5), addRating);
router.post(`${routeValue}remove`, adminAuth, removeRating);
router.put(`${routeValue}update/:id`, adminAuth, upload.array("images", 5), updateRating);
router.get(`${routeValue}single`, singleRating);
router.get(`${routeValue}list`, listRatings);
router.get(`${routeValue}admin/list`, adminAuth, listByAdminRatings);
router.post(`${routeValue}admin/add`, adminAuth, upload.array("images", 5), addAdminReview);

export default router;
