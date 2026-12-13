import { Suspense } from "react";
import { Navbar } from "./components/navbar";
import { Hero } from "./components/hero";
import { ProductCard } from "./components/product-card";
import { getProducts } from "./lib/product-api";
import Link from "next/link";

async function FeaturedProducts() {
  const products = await getProducts();

  return (
    <section
      id="featured"
      className="mx-auto max-w-7xl px-6 py-20"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground/50">
            Handpicked for you
          </p>

          <h2 className="mt-3 text-3xl font-semibold tracking-tight">
            Featured collection
          </h2>

          <p className="mt-3 text-foreground/60">
            Discover products selected for everyday living.
          </p>
        </div>

        <Link
          href="/products"
          className="text-sm font-medium text-foreground/70 transition-colors hover:text-foreground"
        >
          View all products →
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-foreground/10 px-6 py-16 text-center">
          <p className="font-medium">No products available yet.</p>
          <p className="mt-2 text-sm text-foreground/50">
            Check back soon for our latest collection.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.slice(0, 8).map((product) => (
            <ProductCard
              key={product._id}
              product={product}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function FeaturedProductsFallback() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <div className="h-8 w-56 animate-pulse rounded bg-foreground/10" />

      <div className="mt-4 h-4 w-72 animate-pulse rounded bg-foreground/10" />

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-foreground/10 p-4"
          >
            <div className="aspect-square animate-pulse rounded-xl bg-foreground/10" />
            <div className="mt-5 h-4 w-3/4 animate-pulse rounded bg-foreground/10" />
            <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-foreground/10" />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <Hero />

      <Suspense fallback={<FeaturedProductsFallback />}>
        <FeaturedProducts />
      </Suspense>
    </main>
  );
}
