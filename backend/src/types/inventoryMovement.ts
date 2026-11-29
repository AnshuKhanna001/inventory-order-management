import type mongoose from "mongoose";

export const inventoryMovementTypes = [
  "initial_stock",
  "sale",
  "cancellation",
  "adjustment",
] as const;

export type InventoryMovementType =
  (typeof inventoryMovementTypes)[number];

export type InventoryMovement = {
  product: mongoose.Types.ObjectId
  type: InventoryMovementType
  quantity: number
  previousStock: number
  newStock: number
  performedBy: mongoose.Types.ObjectId
  order?: mongoose.Types.ObjectId
  reason?: string
}