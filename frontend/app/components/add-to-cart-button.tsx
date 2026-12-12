"use client";

import type { Product } from "../lib/product-api";
import { useCart } from "../context/cart-context";

interface AddToCartButtonProps {
  product: Product;
}

export function AddToCartButton({
  product,
}: AddToCartButtonProps) {
  const { addToCart } = useCart();

  const isInStock = product.stock > 0;

  return (
    <button
      type="button"
      onClick={() => addToCart(product)}
      disabled={!isInStock}
      className="mt-5 w-full rounded-full bg-foreground px-7 py-4 text-sm font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {isInStock ? "Add to cart" : "Out of stock"}
    </button>
  );
}