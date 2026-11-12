import type mongoose from "mongoose";

export type OrderItem = {
  product: mongoose.Types.ObjectId;
  productName: string;
  requestedQuantity: number;
  quantity: number;
  price: number;
};

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type Order = {
  customer: mongoose.Types.ObjectId;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
};
