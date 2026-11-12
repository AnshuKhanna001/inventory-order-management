import { Router } from "express";
import { orderPreview } from "../controllers/orderController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const orderRouter = Router();

orderRouter.post("/preview", authMiddleware, orderPreview);

export default orderRouter;
