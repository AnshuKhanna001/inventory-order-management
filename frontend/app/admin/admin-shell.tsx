
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "../context/auth-context";

const navigation = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: "▦",
  },
  {
    label: "Products",
    href: "/admin/products",
    icon: "□",
  },
  {
    label: "Orders",
    href: "/admin/orders",
    icon: "▤",
  },
  {
    label: "Inventory",
    href: "/admin/inventory",
    icon: "▥",
  },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { customer } = useAuth();

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-black/10 bg-white dark:border-white/10 dark:bg-neutral-900 md:flex md:flex-col">
        <div className="border-b border-black/10 px-6 py-6 dark:border-white/10">
          <Link href="/admin" className="text-2xl font-bold tracking-tight">
            StockFlow<span className="text-neutral-400">.</span>
          </Link>
          <p className="mt-1 text-xs text-neutral-500">
            Administration
          </p>
        </div>

        <nav className="flex-1 space-y-1 px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Workspace
          </p>

          {navigation.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                }`}
              >
                <span className="w-5 text-center text-base">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-black/10 p-4 dark:border-white/10">
          <Link
            href="/"
            className="block rounded-lg px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-white"
          >
            ← Back to Store
          </Link>

          <div className="mt-3 rounded-lg bg-neutral-100 p-3 dark:bg-neutral-800">
            <p className="truncate text-sm font-semibold">
              {customer?.name ?? "Administrator"}
            </p>
            <p className="mt-1 text-xs text-neutral-500">Administrator</p>
          </div>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-20 border-b border-black/10 bg-white/90 px-5 py-4 backdrop-blur dark:border-white/10 dark:bg-neutral-900/90 md:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div>
              <p className="text-sm font-semibold">StockFlow Admin</p>
              <p className="text-xs text-neutral-500">
                Inventory and order management
              </p>
            </div>

            <Link
              href="/"
              className="text-sm text-neutral-500 hover:text-neutral-900 dark:hover:text-white md:hidden"
            >
              Store ↗
            </Link>

            <p className="hidden text-sm text-neutral-500 md:block">
              Signed in as {customer?.name ?? "Administrator"}
            </p>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-black/10 bg-white px-4 py-3 dark:border-white/10 dark:bg-neutral-900 md:hidden">
          {navigation.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium ${
                  isActive
                    ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                    : "text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
