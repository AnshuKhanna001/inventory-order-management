
import mongoose from "mongoose";
import type { Order, OrderItem, OrderStatus } from "../types/order.js";

const orderItemSchema = new mongoose.Schema<OrderItem>(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    requestedQuantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

export const orderSchema = new mongoose.Schema<Order>(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: OrderItem[]) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"] satisfies OrderStatus[],
      default: "pending",
    },
  },
  { timestamps: true },
);

orderSchema.index({ customer: 1, createdAt: -1, _id: -1 });

orderSchema.index({ createdAt: -1, _id: -1 });

orderSchema.index({ status: 1, createdAt: -1, _id: -1 });

const OrderModel = mongoose.model<Order>("Order", orderSchema);

export default OrderModel;
