
import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import CartLink from "./cart-link";
import { AuthNav } from "./auth-nav";

export function Navbar() {
  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          StockFlow.
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <Link
            href="/"
            className="text-sm text-foreground/70 hover:text-foreground"
          >
            Shop
          </Link>

          <Link
            href="/about"
            className="text-sm text-foreground/70 hover:text-foreground"
          >
            About
          </Link>
        </div>

        <div className="flex items-center gap-5">
          <ThemeToggle />
          <CartLink />
          <AuthNav />
        </div>
      </nav>
    </header>
  );
}
