
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "../context/auth-context";
import {
  getMyOrders,
  type ConfirmedOrder,
  type OrderPagination,
  type OrderStatus,
} from "../lib/order-api";

const PAGE_LIMIT = 10;

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(price);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusClasses(status: OrderStatus) {
  const styles: Record<OrderStatus, string> = {
    pending:
      "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    processing:
      "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    shipped:
      "bg-purple-500/10 text-purple-700 dark:text-purple-400",
    delivered:
      "bg-green-500/10 text-green-700 dark:text-green-400",
    cancelled:
      "bg-red-500/10 text-red-700 dark:text-red-400",
  };

  return styles[status];
}

export default function OrdersPage() {
  const router = useRouter();
  const { token, isAuthenticated, isLoading } = useAuth();

  const [orders, setOrders] = useState<ConfirmedOrder[]>([]);
  const [pagination, setPagination] =
    useState<OrderPagination | null>(null);

  const [page, setPage] = useState(1);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !token) {
      router.replace("/login?redirect=/orders");
      return;
    }

    const authToken = token;
    let isActive = true;

    async function loadOrders() {
      setIsFetching(true);
      setError(null);

      try {
        const response = await getMyOrders(
          authToken,
          page,
          PAGE_LIMIT,
        );

        if (isActive) {
          setOrders(response.result);
          setPagination(response.pagination);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to fetch orders.",
          );
        }
      } finally {
        if (isActive) {
          setIsFetching(false);
        }
      }
    }

    loadOrders();

    return () => {
      isActive = false;
    };
  }, [
    isLoading,
    isAuthenticated,
    token,
    router,
    page,
    retryCount,
  ]);

  if (isLoading || !isAuthenticated) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-foreground/60">
          Loading orders...
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">
          My Orders
        </h1>

        <p className="mt-2 text-sm text-foreground/60">
          View and track your previous orders.
        </p>
      </div>

      {isFetching && (
        <div className="py-16 text-center">
          <p className="text-sm text-foreground/60">
            Loading your orders...
          </p>
        </div>
      )}

      {error && !isFetching && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6">
          <p className="font-medium text-red-600 dark:text-red-400">
            Unable to load orders
          </p>

          <p className="mt-2 text-sm text-foreground/70">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-4 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-80"
          >
            Try Again
          </button>
        </div>
      )}

      {!isFetching && !error && orders.length === 0 && (
        <div className="rounded-xl border border-black/10 px-6 py-20 text-center dark:border-white/10">
          <h2 className="text-xl font-semibold">
            No orders yet
          </h2>

          <p className="mt-2 text-sm text-foreground/60">
            Your orders will appear here after you make a purchase.
          </p>

          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background hover:opacity-80"
          >
            Start Shopping
          </Link>
        </div>
      )}

      {!isFetching && !error && orders.length > 0 && (
        <>
          <div className="space-y-5">
            {orders.map((order) => (
              <article
                key={order._id}
                className="rounded-xl border border-black/10 p-6 dark:border-white/10"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-foreground/50">
                      ORDER ID
                    </p>

                    <p className="mt-1 break-all font-medium">
                      {order._id}
                    </p>

                    <p className="mt-2 text-sm text-foreground/60">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses(order.status)}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-4 border-t border-black/10 pt-5 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-foreground/60">
                    {order.items.length} product type(s)
                    <p className="mt-1 font-semibold text-foreground">
                      {formatPrice(order.totalAmount)}
                    </p>
                  </div>

                  <Link
                    href={`/orders/${order._id}`}
                    className="w-fit rounded-full border border-black/20 px-5 py-2 text-sm font-medium hover:bg-foreground/5 dark:border-white/20"
                  >
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-full border border-black/20 px-5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/20"
              >
                Previous
              </button>

              <p className="text-sm text-foreground/60">
                Page {pagination.currentPage} of{" "}
                {pagination.totalPages}
              </p>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-full border border-black/20 px-5 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/20"
              >
                Next
              </button>
            </div>
          )}

          {pagination && (
            <p className="mt-4 text-center text-xs text-foreground/50">
              {pagination.totalOrders} total order(s)
            </p>
          )}
        </>
      )}
    </main>
  );
}
