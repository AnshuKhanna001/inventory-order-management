
import { Suspense } from "react";
import { Navbar } from "../components/navbar";
import { ProductFilters } from "../components/product-filters";
import { getProducts } from "../lib/product-api";

async function ProductsList() {
  const products = await getProducts();

  return <ProductFilters products={products} />;
}

function ProductsFallback() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="h-10 w-56 animate-pulse rounded bg-foreground/10" />
      <div className="mt-4 h-4 w-72 animate-pulse rounded bg-foreground/10" />

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-foreground/10 p-4"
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

export default function ProductsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <Suspense fallback={<ProductsFallback />}>
        <ProductsList />
      </Suspense>
    </main>
  );
}
