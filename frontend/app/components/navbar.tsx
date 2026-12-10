
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
  return (
    <header className="border-b border-black/10 dark:border-white/10">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        {/* Logo */}
        <h1 className="text-2xl font-bold tracking-tight">
          StockFlow.
        </h1>

        <div className="hidden items-center gap-8 md:flex">
          <a
            href="/"
            className="text-sm text-foreground/70 hover:text-foreground"
          >
            Shop
          </a>

          <a
            href="/about"
            className="text-sm text-foreground/70 hover:text-foreground"
          >
            About
          </a>
        </div>

        <div className="flex items-center gap-5">
          <ThemeToggle />

          <a
            href="/cart"
            className="text-sm hover:text-foreground/70"
          >
            Cart
          </a>

          <a
            href="/login"
            className="text-sm font-medium hover:text-foreground/70"
          >
            Login
          </a>
        </div>
      </nav>
    </header>
  );
}
