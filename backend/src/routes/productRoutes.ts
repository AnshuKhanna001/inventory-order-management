import { Router } from "express";
import {
  createProduct,
  getProducts,
  getProductById,
  updateProductById,
  deleteProductById,
  adjustProductStock,
} from "../controllers/productController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import { getProductInventoryMovements } from "../controllers/inventoryMovementController.js";

const router = Router();

router.get("/", getProducts);
router.get("/:id", getProductById);
router.post("/", authMiddleware, adminMiddleware, createProduct);
router.patch("/:id", authMiddleware, adminMiddleware, updateProductById);
router.delete("/:id", authMiddleware, adminMiddleware, deleteProductById);
router.patch("/:id/stock", authMiddleware, adminMiddleware, adjustProductStock);
router.get(
  "/:id/inventory-movements",
  authMiddleware,
  adminMiddleware,
  getProductInventoryMovements,
);

export default router;
