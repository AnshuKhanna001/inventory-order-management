import type { CartItem } from "./cart-types";
import type { Product } from "./product-api";

export type CartAction =
  | {
      type: "ADD_ITEM";
      payload: Product;
    }
  | {
      type: "REMOVE_ITEM";
      payload: string;
    }
  | {
      type: "UPDATE_QUANTITY";
      payload: {
        productId: string;
        quantity: number;
      };
    }
  | {
      type: "CLEAR_CART";
    }
  | {
      type: "LOAD_CART";
      payload: CartItem[];
    };

export const initialCartState: CartItem[] = [];

export function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "ADD_ITEM": {
      const product = action.payload;

      if (product.stock <= 0) {
        return state;
      }

      const existingItem = state.find((item) => item._id === product._id);

      if (existingItem) {
        if (existingItem.quantity >= product.stock) {
          return state;
        }

        return state.map((item) =>
          item._id === product._id
            ? {
                ...item,
                quantity: item.quantity + 1,
                stock: product.stock,
              }
            : item,
        );
      }

      return [
        ...state,
        {
          _id: product._id,
          name: product.name,
          price: product.price,
          stock: product.stock,
          quantity: 1,
        },
      ];
    }
    case "REMOVE_ITEM": {
      return state.filter((item) => item._id !== action.payload);
    }

    case "UPDATE_QUANTITY": {
      const { productId, quantity } = action.payload;

      return state.map((item) =>
        item._id === productId
          ? {
              ...item,
              quantity: Math.max(1, Math.min(quantity, item.stock)),
            }
          : item,
      );
    }

    case "CLEAR_CART": {
      return [];
    }

    case "LOAD_CART":
      return action.payload;

    default:
      return state;
  }
}
