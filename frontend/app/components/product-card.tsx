
import Link from "next/link";
import type { Product } from "../lib/product-api";
import { AddToCartButton } from "./add-to-cart-button";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const isInStock = product.stock > 0;

  return (
    <article className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-xl dark:border-white/10 dark:bg-neutral-900 dark:hover:border-white/20">
      {/* Product image placeholder */}
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-neutral-50 dark:bg-neutral-800">
        <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-neutral-100 transition-transform duration-300 group-hover:scale-110 dark:bg-neutral-700">
          <span className="text-4xl font-semibold text-neutral-300 dark:text-neutral-500">
            {product.name.charAt(0).toUpperCase()}
          </span>
        </div>

        <span
          className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${
            isInStock
              ? "bg-green-50 text-green-700 ring-1 ring-green-200 dark:bg-green-950 dark:text-green-400 dark:ring-green-900"
              : "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-400 dark:ring-red-900"
          }`}
        >
          {isInStock ? "In stock" : "Out of stock"}
        </span>
      </div>

      {/* Product information */}
      <div className="p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {product.category}
        </p>

        <h3 className="mt-2 truncate text-base font-semibold text-neutral-900 dark:text-white">
          {product.name}
        </h3>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-xl font-bold text-neutral-900 dark:text-white">
            ₹{product.price.toLocaleString("en-IN")}
          </p>

          <Link
            href={`/products/${product._id}`}
            className="text-sm font-medium text-neutral-600 transition-colors hover:text-black dark:text-neutral-300 dark:hover:text-white"
          >
            View details →
          </Link>
        </div>

        <AddToCartButton product={product} />
      </div>
    </article>
  );
}
