
"use client";

import Link from "next/link";
import { useCart } from "../context/cart-context";

export default function CartLink() {
  const { cart } = useCart();

  const totalAmount = cart.reduce((acc, item) => {
    return acc + item.quantity;
  }, 0);

  return (
    <Link href="/cart" className="text-sm font-medium">
      Cart
      {totalAmount > 0 && (
        <span className="ml-1">({totalAmount})</span>
      )}
    </Link>
  );
}
