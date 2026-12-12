import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Navbar } from "../../components/navbar";
import { getProductById } from "../../lib/product-api";
import { AddToCartButton } from "../../components/add-to-cart-button";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

async function ProductDetails({ params }: ProductPageProps) {
  const { id } = await params;

  let product;

  try {
    product = await getProductById(id);
  } catch {
    notFound();
  }

  return (
    <section className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
      {/* Product visual */}
      <div className="flex aspect-square items-center justify-center rounded-3xl bg-neutral-100 dark:bg-neutral-900">
        <div className="flex h-32 w-32 items-center justify-center rounded-full bg-neutral-200 dark:bg-neutral-800">
          <span className="text-5xl font-semibold text-neutral-400">
            {product.name.charAt(0).toUpperCase()}
          </span>
        </div>
      </div>

      {/* Product information */}
      <div className="flex flex-col justify-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground/50">
          {product.category}
        </p>

        <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-5xl">
          {product.name}
        </h1>

        <p className="mt-5 text-2xl font-semibold">
          ₹{product.price.toLocaleString("en-IN")}
        </p>

        <div className="mt-8 border-t border-foreground/10 pt-6">
          <h2 className="text-sm font-semibold">Description</h2>

          <p className="mt-3 leading-7 text-foreground/60">
            {product.description || "No description available."}
          </p>
        </div>

        <AddToCartButton product={product} />
      </div>
    </section>
  );
}

function ProductDetailsFallback() {
  return (
    <section className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-16 md:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-3xl bg-foreground/10" />

      <div className="flex flex-col justify-center gap-5">
        <div className="h-4 w-28 animate-pulse rounded bg-foreground/10" />
        <div className="h-10 w-3/4 animate-pulse rounded bg-foreground/10" />
        <div className="h-7 w-32 animate-pulse rounded bg-foreground/10" />
      </div>
    </section>
  );
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <Suspense fallback={<ProductDetailsFallback />}>
        <ProductDetails params={params} />
      </Suspense>
    </main>
  );
}
