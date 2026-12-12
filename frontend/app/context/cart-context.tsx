
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";

import type { ReactNode } from "react";

import { cartReducer, initialCartState } from "../lib/cart-reducer";

import type { CartItem } from "../lib/cart-types";
import type { Product } from "../lib/product-api";

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

// Validate one cart item at runtime.
function isValidCartItem(item: unknown): item is CartItem {
  if (typeof item !== "object" || item === null) {
    return false;
  }

  const candidate = item as Record<string, unknown>;

  return (
    typeof candidate._id === "string" &&
    candidate._id.trim().length > 0 &&
    typeof candidate.name === "string" &&
    candidate.name.trim().length > 0 &&
    typeof candidate.price === "number" &&
    Number.isFinite(candidate.price) &&
    candidate.price >= 0 &&
    typeof candidate.stock === "number" &&
    Number.isSafeInteger(candidate.stock) &&
    candidate.stock > 0 &&
    typeof candidate.quantity === "number" &&
    Number.isSafeInteger(candidate.quantity) &&
    candidate.quantity >= 1 &&
    candidate.quantity <= candidate.stock
  );
}

// Validate the complete cart and remove duplicate products.
function validateCartItems(data: unknown): CartItem[] {
  if (!Array.isArray(data)) {
    return [];
  }

  const validItems: CartItem[] = [];
  const seenIds = new Set<string>();

  for (const item of data) {
    if (!isValidCartItem(item)) {
      continue;
    }

    if (seenIds.has(item._id)) {
      continue;
    }

    seenIds.add(item._id);

    validItems.push({
      _id: item._id,
      name: item.name,
      price: item.price,
      stock: item.stock,
      quantity: item.quantity,
    });
  }

  return validItems;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, dispatch] = useReducer(cartReducer, initialCartState);

  const [isLoaded, setIsLoaded] = useState(false);

  // Load and validate saved cart.
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("stockflow-cart");

      if (savedCart) {
        const parsedCart: unknown = JSON.parse(savedCart);

        const validatedCart = validateCartItems(parsedCart);

        dispatch({
          type: "LOAD_CART",
          payload: validatedCart,
        });
      }
    } catch (error) {
      console.error("Failed to load cart:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save cart whenever it changes.
  useEffect(() => {
    if (!isLoaded) return;

    try {
      localStorage.setItem("stockflow-cart", JSON.stringify(cart));
    } catch (error) {
      console.error("Failed to save cart:", error);
    }
  }, [cart, isLoaded]);

  const addToCart = (product: Product) => {
    dispatch({ type: "ADD_ITEM", payload: product });
  };

  const removeFromCart = (productId: string) => {
    dispatch({ type: "REMOVE_ITEM", payload: productId });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    dispatch({
      type: "UPDATE_QUANTITY",
      payload: { productId, quantity },
    });
  };

  const clearCart = () => {
    dispatch({ type: "CLEAR_CART" });
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }

  return context;
}
