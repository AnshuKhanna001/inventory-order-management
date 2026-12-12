
"use client";

import Link from "next/link";
import { useCart } from "../context/cart-context";

export default function CartContent() {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const subtotal = cart.reduce((total, item) => {
    return total + item.price * item.quantity;
  }, 0);

  const totalItems = cart.reduce((total, item) => {
    return total + item.quantity;
  }, 0);

  if (cart.length === 0) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-7xl flex-col items-center justify-center px-6 text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
          <span className="text-4xl">🛒</span>
        </div>

        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
          Your cart is empty
        </h1>

        <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          Looks like you haven't added anything to your cart yet.
        </p>

        <Link
          href="/products"
          className="mt-7 rounded-full bg-foreground px-7 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-80"
        >
          Continue shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-12 md:py-16">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
            Shopping Cart
          </h1>

          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
          </p>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400"
        >
          Clear cart
        </button>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Cart items */}
        <section className="space-y-4 lg:col-span-2">
          {cart.map((item) => (
            <article
              key={item._id}
              className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-neutral-900"
            >
              {/* Product placeholder */}
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-neutral-100 dark:bg-neutral-800">
                <span className="text-3xl font-semibold text-neutral-300 dark:text-neutral-500">
                  {item.name.charAt(0).toUpperCase()}
                </span>
              </div>

              {/* Product information */}
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold text-neutral-900 dark:text-white">
                  {item.name}
                </h2>

                <p className="mt-2 font-semibold text-neutral-900 dark:text-white">
                  ₹{item.price.toLocaleString("en-IN")}
                </p>

                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {item.stock} available
                </p>
              </div>

              {/* Quantity controls */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(item._id, item.quantity - 1)
                  }
                  disabled={item.quantity <= 1}
                  aria-label={`Decrease quantity of ${item.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-lg hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:hover:bg-neutral-800"
                >
                  −
                </button>

                <span className="w-6 text-center text-sm font-semibold">
                  {item.quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    updateQuantity(item._id, item.quantity + 1)
                  }
                  disabled={item.quantity >= item.stock}
                  aria-label={`Increase quantity of ${item.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-lg hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:hover:bg-neutral-800"
                >
                  +
                </button>
              </div>

              {/* Item subtotal and remove */}
              <div className="flex items-center justify-between gap-4 sm:block sm:text-right">
                <p className="font-bold text-neutral-900 dark:text-white">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </p>

                <button
                  type="button"
                  onClick={() => removeFromCart(item._id)}
                  className="mt-1 text-sm text-red-600 hover:text-red-700 dark:text-red-400"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </section>

        {/* Order summary */}
        <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-6 dark:border-white/10 dark:bg-neutral-900">
          <h2 className="text-lg font-bold text-neutral-900 dark:text-white">
            Order Summary
          </h2>

          <div className="mt-6 flex justify-between text-sm">
            <span className="text-neutral-500 dark:text-neutral-400">
              Items ({totalItems})
            </span>

            <span className="font-medium">
              ₹{subtotal.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="mt-4 flex justify-between border-t border-neutral-200 pt-4 dark:border-white/10">
            <span className="font-semibold">Subtotal</span>

            <span className="text-xl font-bold">
              ₹{subtotal.toLocaleString("en-IN")}
            </span>
          </div>

          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            Shipping and taxes will be calculated at checkout.
          </p>

          <button
            type="button"
            disabled
            className="mt-7 w-full cursor-not-allowed rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background opacity-50"
          >
            Checkout coming soon
          </button>

          <Link
            href="/products"
            className="mt-4 block text-center text-sm font-medium text-neutral-600 hover:text-black dark:text-neutral-300 dark:hover:text-white"
          >
            Continue shopping
          </Link>
        </aside>
      </div>
    </main>
  );
}
