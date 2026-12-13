
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "../../context/auth-context";
import {
  cancelOrder,
  getOrderById,
  type ConfirmedOrder,
  type OrderStatus,
} from "../../lib/order-api";

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const router = useRouter();
  const { token, isAuthenticated, isLoading } = useAuth();

  const [order, setOrder] = useState<ConfirmedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!token || !orderId) return;

    setLoading(true);
    setError("");

    try {
      const response = await getOrderById(orderId, token);
      setOrder(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to fetch order details."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, token]);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !token) {
      router.replace(`/login?redirect=/orders/${orderId}`);
      return;
    }

    fetchOrder();
  }, [isLoading, isAuthenticated, token, router, orderId, fetchOrder]);

  async function handleCancelOrder() {
    if (!token || !order) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    setCancelling(true);
    setError("");

    try {
      const response = await cancelOrder(order._id, token);
      setOrder(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to cancel order."
      );
    } finally {
      setCancelling(false);
    }
  }

  function getStatusClasses(status: OrderStatus) {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300";

      case "processing":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";

      case "shipped":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300";

      case "delivered":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";

      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";

      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
    }
  }

  if (isLoading || loading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-16">
        <p className="text-foreground/60">Loading order details...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (error && !order) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-16">
        <p className="text-red-600 dark:text-red-400">{error}</p>

        <button
          type="button"
          onClick={fetchOrder}
          className="mt-4 rounded-lg border border-black/10 px-4 py-2 text-sm dark:border-white/10"
        >
          Try again
        </button>

        <div className="mt-6">
          <Link href="/orders" className="text-sm underline">
            Back to My Orders
          </Link>
        </div>
      </main>
    );
  }

  if (!order) {
    return null;
  }

  const canCancel =
    order.status === "pending" || order.status === "processing";

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <Link
        href="/orders"
        className="text-sm text-foreground/60 hover:text-foreground"
      >
        ← Back to My Orders
      </Link>

      <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Order Details
          </h1>

          <p className="mt-2 text-sm text-foreground/60">
            Order ID: {order._id}
          </p>

          <p className="mt-1 text-sm text-foreground/60">
            Placed on:{" "}
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>

        <span
          className={`w-fit rounded-full px-4 py-2 text-sm font-medium capitalize ${getStatusClasses(
            order.status
          )}`}
        >
          {order.status}
        </span>
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Ordered Products</h2>

        <div className="mt-4 divide-y divide-black/10 rounded-xl border border-black/10 dark:divide-white/10 dark:border-white/10">
          {order.items.map((item, index) => (
            <div
              key={`${item.product}-${index}`}
              className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <h3 className="font-medium">{item.productName}</h3>

                <p className="mt-1 text-sm text-foreground/60">
                  ₹{item.price.toLocaleString("en-IN")} ×{" "}
                  {item.quantity}
                </p>

                {item.requestedQuantity !== item.quantity && (
                  <p className="mt-1 text-xs text-foreground/50">
                    Requested: {item.requestedQuantity} | Confirmed:{" "}
                    {item.quantity}
                  </p>
                )}
              </div>

              <p className="font-semibold">
                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 flex justify-between border-t border-black/10 pt-6 dark:border-white/10">
        <span className="text-lg font-semibold">Total Amount</span>

        <span className="text-xl font-bold">
          ₹{order.totalAmount.toLocaleString("en-IN")}
        </span>
      </section>

      {canCancel && (
        <div className="mt-8">
          <button
            type="button"
            onClick={handleCancelOrder}
            disabled={cancelling}
            className="rounded-lg bg-red-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelling ? "Cancelling..." : "Cancel Order"}
          </button>
        </div>
      )}
    </main>
  );
}

export default function OrderDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-6 py-16">
          <p className="text-foreground/60">
            Loading order details...
          </p>
        </main>
      }
    >
      <OrderDetailsContent />
    </Suspense>
  );
}
