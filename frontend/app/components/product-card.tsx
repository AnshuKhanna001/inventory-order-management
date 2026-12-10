
import type { Product } from "../lib/product-api";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const isInStock = product.stock > 0;

  return (
    <article className="group overflow-hidden rounded-2xl border border-black/10 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-white/10 dark:bg-neutral-900">
      {/* Product image placeholder */}
      <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-neutral-100 dark:bg-neutral-800">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-700">
          <span className="text-2xl font-semibold text-neutral-400 dark:text-neutral-500">
            {product.name.charAt(0).toUpperCase()}
          </span>
        </div>

        <span
          className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-medium ${
            isInStock
              ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400"
              : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400"
          }`}
        >
          {isInStock ? "In stock" : "Out of stock"}
        </span>
      </div>

      {/* Product information */}
      <div className="p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {product.category}
        </p>

        <h3 className="mt-2 truncate text-base font-semibold text-neutral-900 dark:text-white">
          {product.name}
        </h3>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-lg font-semibold text-neutral-900 dark:text-white">
            ₹{product.price.toLocaleString("en-IN")}
          </p>

          <a
            href={`/products/${product._id}`}
            className="text-sm font-medium text-neutral-600 transition-colors hover:text-black dark:text-neutral-300 dark:hover:text-white"
          >
            View details →
          </a>
        </div>
      </div>
    </article>
  );
}
