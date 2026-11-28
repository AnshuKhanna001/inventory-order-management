import { Router } from "express";
import {
  getOrderById,
  getOrdersByCustomerId,
  cancelOrder,
  orderConfirm,
  orderPreview,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";

const orderRouter = Router();

orderRouter.get("/", authMiddleware, getOrdersByCustomerId);
orderRouter.get("/:id", authMiddleware, getOrderById);
orderRouter.post("/preview", authMiddleware, orderPreview);
orderRouter.post("/confirm", authMiddleware, orderConfirm);
orderRouter.post("/:id/cancel",authMiddleware,cancelOrder)
orderRouter.patch("/:id/status",authMiddleware,adminMiddleware,updateOrderStatus);

export default orderRouter;
