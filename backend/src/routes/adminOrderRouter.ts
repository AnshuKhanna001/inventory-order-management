import { Router } from "express";
import {
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";

import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";

const adminOrderRouter = Router();

adminOrderRouter.get("/", authMiddleware, adminMiddleware, getAllOrders);

adminOrderRouter.patch("/:id/status", authMiddleware, adminMiddleware, updateOrderStatus);

export default adminOrderRouter;