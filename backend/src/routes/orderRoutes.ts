import { Router } from "express";
import {
  getOrderById,
  getOrdersByCustomerId,
  orderConfirm,
  orderPreview,
} from "../controllers/orderController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const orderRouter = Router();

orderRouter.get("/", authMiddleware, getOrdersByCustomerId);
orderRouter.get("/:id", authMiddleware, getOrderById);
orderRouter.post("/preview", authMiddleware, orderPreview);
orderRouter.post("/confirm", authMiddleware, orderConfirm);

export default orderRouter;
