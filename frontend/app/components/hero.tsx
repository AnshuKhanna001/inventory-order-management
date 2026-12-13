import Link from "next/link";

export function Hero() {
  return (
    <section className="overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:py-24">

        <div className="flex flex-col items-start">
          <span className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-foreground/50">
            Curated for everyday living
          </span>

          <h1 className="max-w-xl text-5xl font-semibold leading-[1.1] tracking-tight sm:text-6xl lg:text-7xl">
            Less clutter.
            <br />
            More living.
          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-foreground/60">
            Discover thoughtfully selected products that bring simplicity,
            quality and style to your everyday life.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/products"
              className="rounded-full bg-foreground px-7 py-3.5 text-sm font-medium text-background transition-opacity hover:opacity-80"
            >
              Shop now
            </Link>

            <a
              href="#featured"
              className="rounded-full border border-foreground/20 px-7 py-3.5 text-sm font-medium transition-colors hover:bg-foreground/5"
            >
              Explore collection
            </a>
          </div>

          <p className="mt-10 text-xs text-foreground/40">
            Thoughtful products. Better everyday experiences.
          </p>
        </div>

        <div className="relative">
          <div className="relative flex aspect-5/4 items-center justify-center overflow-hidden rounded-3xl bg-[#eae7e0] dark:bg-[#292824]">

            {/* Decorative background */}
            <div className="absolute h-64 w-64 rounded-full bg-[#d5cec0] dark:bg-[#454238] sm:h-80 sm:w-80" />

            <div className="relative z-10 flex h-64 w-64 rotate-[-8deg] flex-col items-center justify-center rounded-4xl border border-white/60 bg-linear-to-br from-[#faf9f6] to-[#d8d3c9] shadow-2xl sm:h-72 sm:w-72">

              <div className="flex h-36 w-36 items-center justify-center rounded-full border-10 border-[#b8b2a8] bg-linear-to-br from-[#ece9e2] to-[#bcb5a9] shadow-inner">
                <div className="h-20 w-20 rounded-full border border-[#a39b8e] bg-[#ded9ce]" />
              </div>

              <span className="mt-5 text-xs font-semibold tracking-[0.3em] text-[#49443b]">
                STOCKFLOW
              </span>
            </div>

            <div className="absolute bottom-5 left-5 rounded-2xl border border-white/40 bg-white/80 px-5 py-3 shadow-lg backdrop-blur-md">
              <p className="text-xs font-medium text-neutral-500">
                OUR COLLECTION
              </p>
              <p className="mt-1 text-sm font-semibold text-neutral-900">
                Everyday essentials
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
