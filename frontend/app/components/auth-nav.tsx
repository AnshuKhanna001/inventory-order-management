
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "../context/auth-context";

export function AuthNav() {
  const router = useRouter();

  const {
    customer,
    isAuthenticated,
    isLoading,
    logout,
  } = useAuth();

  const handleLogout = () => {
    logout();
    router.replace("/");
  };

  if (isLoading) return null;

  if (isAuthenticated) {
    return (
      <div className="flex items-center gap-4">
        {customer?.role === "admin" && (
          <Link
            href="/admin"
            className="text-sm font-medium text-foreground/70 hover:text-foreground"
          >
            Admin
          </Link>
        )}

        {customer?.role === "customer" && (
          <Link
            href="/orders"
            className="text-sm font-medium text-foreground/70 hover:text-foreground"
          >
            My Orders
          </Link>
        )}

        <span className="hidden text-sm text-foreground/70 sm:inline">
          Hi, {customer?.name}
        </span>

        <button
          type="button"
          onClick={handleLogout}
          className="text-sm font-medium hover:text-foreground/70"
        >
          Logout
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className="text-sm font-medium hover:text-foreground/70"
    >
      Login
    </Link>
  );
}
