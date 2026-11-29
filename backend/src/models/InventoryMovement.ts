import mongoose from "mongoose";
import {
  inventoryMovementTypes,
  type InventoryMovement,
} from "../types/inventoryMovement.js";

const InventoryMovementSchema = new mongoose.Schema<InventoryMovement>(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    type: {
      type: String,
      enum: inventoryMovementTypes,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: function (value) {
          return Number.isInteger(value) && value !== 0;
        },
        message: "Quantity must be a non-zero integer",
      },
    },
    previousStock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Stock must be an integer",
      },
    },
    newStock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Stock must be an integer",
      },
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    reason: { type: String },
  },
  { timestamps: true },
);

const InventoryMovementModel = mongoose.model(
  "InventoryMovement",
  InventoryMovementSchema,
);
export default InventoryMovementModel;
