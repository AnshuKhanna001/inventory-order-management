
import type { Product } from "./product-api";

export type CartItem = Pick<
  Product,
  "_id" | "name" | "price" | "stock"
> & {
  quantity: number;
};
