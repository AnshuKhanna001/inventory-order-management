
"use client";

import { useEffect, useState } from "react";
import {
  getAdminOrders,
  updateAdminOrderStatus,
  type AdminOrder,
} from "../../lib/admin-api";
import type { OrderStatus } from "../../lib/order-api";

type StatusFilter = "" | OrderStatus;

const statuses: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

type UpdatableOrderStatus = "processing" | "shipped" | "delivered";

const nextStatus: Partial<Record<OrderStatus, UpdatableOrderStatus>> = {
  pending: "processing",
  processing: "shipped",
  shipped: "delivered",
};

const statusStyles: Record<OrderStatus, string> = {
  pending:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  processing:
    "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  shipped:
    "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300",
  delivered:
    "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  cancelled:
    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getOrderNumber(id: string) {
  return id.slice(-8).toUpperCase();
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("stockflow_auth_token");

        if (!token) {
          throw new Error("Your session has expired. Please log in again.");
        }

        const response = await getAdminOrders(token, {
          page,
          limit: 10,
          sort: "newest",
          ...(statusFilter ? { status: statusFilter } : {}),
        });

        if (!active) return;

        setOrders(response.data);
        setTotalOrders(response.pagination.totalOrders);
        setTotalPages(Math.max(response.pagination.totalPages, 1));
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load orders."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();

    return () => {
      active = false;
    };
  }, [page, statusFilter]);

  async function refreshOrders() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("stockflow_auth_token");

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await getAdminOrders(token, {
        page,
        limit: 10,
        sort: "newest",
        ...(statusFilter ? { status: statusFilter } : {}),
      });

      setOrders(response.data);
      setTotalOrders(response.pagination.totalOrders);
      setTotalPages(Math.max(response.pagination.totalPages, 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusUpdate(order: AdminOrder) {
    const targetStatus = nextStatus[order.status];

    if (!targetStatus) return;

    const confirmed = window.confirm(
      `Move order #${getOrderNumber(order._id)} from ${order.status} to ${targetStatus}?`
    );

    if (!confirmed) return;

    setUpdatingId(order._id);
    setActionError("");
    setSuccessMessage("");

    try {
      const token = localStorage.getItem("stockflow_auth_token");

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      await updateAdminOrderStatus(order._id, targetStatus, token);

      setSuccessMessage(
        `Order #${getOrderNumber(order._id)} updated to ${targetStatus}.`
      );

      setSelectedOrder((current) =>
        current?._id === order._id
          ? { ...current, status: targetStatus }
          : current
      );

      await refreshOrders();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update order status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function handleFilterChange(value: string) {
    setPage(1);
    setStatusFilter(value as StatusFilter);
    setSuccessMessage("");
    setActionError("");
  }

  return (
    <section className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-neutral-500">Order management</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Orders
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Review customer orders and manage their fulfillment status.
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-xs text-neutral-500">Orders in this view</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">
            {totalOrders.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <label
            htmlFor="order-status-filter"
            className="mb-2 block text-sm font-medium"
          >
            Filter by status
          </label>

          <select
            id="order-status-filter"
            value={statusFilter}
            onChange={(event) => handleFilterChange(event.target.value)}
            className="min-w-48 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <option value="">All orders</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={refreshOrders}
          disabled={loading}
          className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-800 dark:hover:bg-neutral-800"
        >
          Refresh orders
        </button>
      </div>

      {actionError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {actionError}
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <p>{error}</p>
          <button
            type="button"
            onClick={refreshOrders}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-neutral-500">
            Loading orders...
          </p>
        ) : orders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-medium">No orders found</p>
            <p className="mt-2 text-sm text-neutral-500">
              There are no orders matching this status.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-950">
                <tr>
                  <th className="px-5 py-4 font-medium">Order</th>
                  <th className="px-5 py-4 font-medium">Customer</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Items</th>
                  <th className="px-5 py-4 font-medium">Total</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {orders.map((order) => {
                  const targetStatus = nextStatus[order.status];

                  return (
                    <tr key={order._id}>
                      <td className="whitespace-nowrap px-5 py-4 font-medium">
                        #{getOrderNumber(order._id)}
                      </td>

                      <td className="min-w-48 px-5 py-4">
                        <p className="font-medium">
                          {order.customer?.name ?? "Unknown customer"}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {order.customer?.email ?? ""}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-neutral-500">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {order.items.reduce(
                          (total, item) => total + item.quantity,
                          0
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium">
                        {formatCurrency(order.totalAmount)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyles[order.status]}`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="font-medium hover:underline"
                          >
                            View details
                          </button>

                          {targetStatus && (
                            <button
                              type="button"
                              disabled={updatingId === order._id}
                              onClick={() => handleStatusUpdate(order)}
                              className="font-medium text-blue-700 hover:underline disabled:opacity-50 dark:text-blue-400"
                            >
                              {updatingId === order._id
                                ? "Updating..."
                                : `Mark ${targetStatus}`}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 border-t border-neutral-200 px-5 py-4 sm:flex-row sm:items-center dark:border-neutral-800">
          <p className="text-sm text-neutral-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
              className="rounded-lg border border-neutral-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-800"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-lg border border-neutral-200 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-800"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrder(null);
            }
          }}
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-neutral-500">Order details</p>
                <h2 className="mt-1 text-xl font-semibold">
                  #{getOrderNumber(selectedOrder._id)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
                className="rounded-lg px-3 py-1 text-xl text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
                <p className="text-xs text-neutral-500">Customer</p>
                <p className="mt-2 font-medium">
                  {selectedOrder.customer?.name ?? "Unknown customer"}
                </p>
                <p className="mt-1 break-all text-sm text-neutral-500">
                  {selectedOrder.customer?.email ?? ""}
                </p>
              </div>

              <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
                <p className="text-xs text-neutral-500">Order status</p>
                <span
                  className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyles[selectedOrder.status]}`}
                >
                  {selectedOrder.status}
                </span>
                <p className="mt-2 text-xs text-neutral-500">
                  {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold">Order items</h3>

              <div className="mt-3 divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                {selectedOrder.items.map((item, index) => (
                  <div
                    key={`${item.product}-${index}`}
                    className="flex items-center justify-between gap-4 p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {item.productName}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        Quantity: {item.quantity}
                        {item.requestedQuantity !== item.quantity &&
                          ` (requested ${item.requestedQuantity})`}
                      </p>
                    </div>

                    <div className="whitespace-nowrap text-right">
                      <p className="font-medium">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {formatCurrency(item.price)} each
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <span className="font-medium">Order total</span>
              <span className="text-xl font-semibold">
                {formatCurrency(selectedOrder.totalAmount)}
              </span>
            </div>

            {nextStatus[selectedOrder.status] && (
              <button
                type="button"
                disabled={updatingId === selectedOrder._id}
                onClick={() => handleStatusUpdate(selectedOrder)}
                className="mt-5 w-full rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
              >
                {updatingId === selectedOrder._id
                  ? "Updating..."
                  : `Mark as ${nextStatus[selectedOrder.status]}`}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
