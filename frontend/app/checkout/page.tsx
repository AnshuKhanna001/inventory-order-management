
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useAuth } from "../context/auth-context";
import { useCart } from "../context/cart-context";

import {
  previewOrder,
  confirmOrder,
  type OrderPreviewResponse,
  type ConfirmedOrder,
} from "../lib/order-api";

// Deduplicate identical concurrent preview requests.
let previewPromise:
  | {
      key: string;
      promise: ReturnType<typeof previewOrder>;
    }
  | null = null;

function previewOrderOnce(
  payload: Parameters<typeof previewOrder>[0],
  token: string,
) {
  const key = JSON.stringify({ token, payload });

  if (previewPromise?.key === key) {
    return previewPromise.promise;
  }

  const promise = previewOrder(payload, token);

  previewPromise = { key, promise };

  promise.finally(() => {
    if (previewPromise?.promise === promise) {
      previewPromise = null;
    }
  }).catch(() => {});

  return promise;
}

export default function CheckoutPage() {
  const router = useRouter();

  const { token, isAuthenticated, isLoading } = useAuth();
  const { cart, clearCart } = useCart();

  const [preview, setPreview] =
    useState<OrderPreviewResponse | null>(null);

  const [isPreviewLoading, setIsPreviewLoading] =
    useState(false);

  const [error, setError] = useState<string | null>(null);

  const [retryCount, setRetryCount] = useState(0);

  const [isAdjustedQuantityAccepted, setIsAdjustedQuantityAccepted] =
    useState(false);

  const [isConfirming, setIsConfirming] = useState(false);

  const [confirmationError, setConfirmationError] =
    useState<string | null>(null);

  const [confirmedOrder, setConfirmedOrder] =
    useState<ConfirmedOrder | null>(null);

  // Prevent multiple confirmation requests from rapid clicks.
  const confirmationInProgress = useRef(false);

  // Check authentication and cart.
  useEffect(() => {
    if (isLoading || confirmedOrder) return;

    if (!isAuthenticated || !token) {
      router.replace("/login?redirect=/checkout");
      return;
    }

    if (cart.length === 0) {
      router.replace("/cart");
    }
  }, [
    isLoading,
    isAuthenticated,
    token,
    cart,
    router,
    confirmedOrder,
  ]);

  // Generate order preview.
  useEffect(() => {
    if (
      isLoading ||
      !isAuthenticated ||
      !token ||
      cart.length === 0 ||
      confirmedOrder
    ) {
      return;
    }

    const authToken = token;
    let isActive = true;

    async function loadPreview() {
      setIsPreviewLoading(true);
      setError(null);
      setPreview(null);
      setIsAdjustedQuantityAccepted(false);

      try {
        const payload = {
          items: cart.map((item) => ({
            productId: item._id,
            quantity: item.quantity,
          })),
        };

        const result = await previewOrderOnce(
          payload,
          authToken,
        );

        if (isActive) {
          setPreview(result);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to generate order preview.",
          );
        }
      } finally {
        if (isActive) {
          setIsPreviewLoading(false);
        }
      }
    }

    loadPreview();

    return () => {
      isActive = false;
    };
  }, [
    isLoading,
    isAuthenticated,
    token,
    cart,
    retryCount,
    confirmedOrder,
  ]);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(price);

  const hasAdjustedQuantities =
    preview?.data.items.some(
      (item) =>
        item.acceptedQuantity < item.requestedQuantity,
    ) ?? false;

  // Confirm order.
  async function handlePlaceOrder() {
    if (
      !preview ||
      !token ||
      isConfirming ||
      confirmationInProgress.current
    ) {
      return;
    }

    if (
      hasAdjustedQuantities &&
      !isAdjustedQuantityAccepted
    ) {
      return;
    }

    if (preview.data.items.length === 0) {
      setConfirmationError(
        "There are no available items to place an order.",
      );
      return;
    }

    confirmationInProgress.current = true;
    setIsConfirming(true);
    setConfirmationError(null);

    try {
      const payload = {
        items: preview.data.items.map((item) => ({
          productId: item.productId,
          requestedQuantity: item.requestedQuantity,
          acceptedQuantity: item.acceptedQuantity,
          expectedPrice: item.price,
        })),
      };

      const result = await confirmOrder(payload, token);

      // Store the confirmed order before clearing the cart.
      setConfirmedOrder(result.data);

      // Clear cart only after successful confirmation.
      clearCart();
    } catch (err) {
      setConfirmationError(
        err instanceof Error
          ? err.message
          : "Unable to place your order.",
      );
    } finally {
      confirmationInProgress.current = false;
      setIsConfirming(false);
    }
  }

  // Successful order screen.
  if (confirmedOrder) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20">
        <div className="rounded-2xl border border-black/10 p-8 text-center dark:border-white/10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-2xl text-green-600">
            ✓
          </div>

          <h1 className="mt-6 text-2xl font-bold">
            Order placed successfully!
          </h1>

          <p className="mt-3 text-sm text-foreground/60">
            Your order has been confirmed.
          </p>

          <div className="mt-8 rounded-xl bg-foreground/5 p-5 text-left">
            <div className="flex justify-between gap-4 text-sm">
              <span className="text-foreground/60">
                Order ID
              </span>
              <span className="font-medium break-all">
                {confirmedOrder._id}
              </span>
            </div>

            <div className="mt-4 flex justify-between text-sm">
              <span className="text-foreground/60">
                Status
              </span>
              <span className="font-medium capitalize">
                {confirmedOrder.status}
              </span>
            </div>

            <div className="mt-4 flex justify-between text-sm">
              <span className="text-foreground/60">
                Total
              </span>
              <span className="font-bold">
                {formatPrice(confirmedOrder.totalAmount)}
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="mt-8 inline-block rounded-full bg-foreground px-7 py-3 text-sm font-semibold text-background hover:opacity-80"
          >
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  if (isLoading || !isAuthenticated || cart.length === 0) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-foreground/60">
          Preparing checkout...
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">
          Checkout
        </h1>

        <p className="mt-2 text-sm text-foreground/60">
          Review your order before placing it.
        </p>
      </div>

      {isPreviewLoading && (
        <div className="py-16 text-center">
          <p className="text-sm text-foreground/60">
            Generating your order preview...
          </p>
        </div>
      )}

      {error && !isPreviewLoading && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6">
          <p className="font-medium text-red-600 dark:text-red-400">
            Unable to generate order preview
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

      {preview && !isPreviewLoading && (
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          <section>
            <h2 className="mb-5 text-xl font-semibold">
              Order Items
            </h2>

            <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
              {preview.data.items.map((item) => (
                <div
                  key={item.productId}
                  className="flex flex-col gap-3 border-b border-black/10 p-5 last:border-b-0 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h3 className="font-medium">
                      {item.productName}
                    </h3>

                    <p className="mt-1 text-sm text-foreground/60">
                      {formatPrice(item.price)} ×{" "}
                      {item.acceptedQuantity}
                    </p>

                    {item.acceptedQuantity <
                      item.requestedQuantity && (
                      <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">
                        Requested {item.requestedQuantity},
                        available {item.acceptedQuantity}
                      </p>
                    )}
                  </div>

                  <p className="font-semibold">
                    {formatPrice(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            {preview.data.unavailableItems.length > 0 && (
              <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
                <p className="font-medium text-amber-700 dark:text-amber-400">
                  Some items are unavailable.
                </p>

                <p className="mt-1 text-sm text-foreground/70">
                  {preview.data.unavailableItems.length} item(s)
                  could not be included in this order.
                </p>
              </div>
            )}

            {hasAdjustedQuantities && (
              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-500/30 p-5">
                <input
                  type="checkbox"
                  checked={isAdjustedQuantityAccepted}
                  onChange={(event) =>
                    setIsAdjustedQuantityAccepted(
                      event.target.checked,
                    )
                  }
                  className="mt-1 h-4 w-4 accent-current"
                />

                <span className="text-sm">
                  I have reviewed and accept the adjusted
                  product quantities.
                </span>
              </label>
            )}

            <Link
              href="/cart"
              className="mt-6 inline-block text-sm font-medium text-foreground/70 hover:text-foreground"
            >
              ← Back to Cart
            </Link>
          </section>

          <aside className="h-fit rounded-xl border border-black/10 p-6 dark:border-white/10">
            <h2 className="text-xl font-semibold">
              Order Summary
            </h2>

            <div className="mt-6 flex justify-between text-sm">
              <span className="text-foreground/60">
                Accepted items
              </span>

              <span>
                {preview.data.items.reduce(
                  (total, item) =>
                    total + item.acceptedQuantity,
                  0,
                )}
              </span>
            </div>

            <div className="mt-4 flex justify-between border-t border-black/10 pt-4 dark:border-white/10">
              <span className="font-semibold">
                Total
              </span>

              <span className="text-xl font-bold">
                {formatPrice(preview.data.totalAmount)}
              </span>
            </div>

            {confirmationError && (
              <p className="mt-4 text-sm text-red-600 dark:text-red-400">
                {confirmationError}
              </p>
            )}

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={
                isConfirming ||
                isPreviewLoading ||
                preview.data.items.length === 0 ||
                (hasAdjustedQuantities &&
                  !isAdjustedQuantityAccepted)
              }
              className="mt-7 w-full rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isConfirming
                ? "Placing Order..."
                : "Place Order"}
            </button>

            <p className="mt-3 text-center text-xs text-foreground/50">
              Review your order before confirmation.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
