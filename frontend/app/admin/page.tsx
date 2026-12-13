
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAdminOrders, getAdminProducts } from "../lib/admin-api";
import type { AdminOrder } from "../lib/admin-api";

type DashboardData = {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  recentOrders: AdminOrder[];
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const statusStyles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  processing: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  shipped: "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300",
  delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      try {
        const token = localStorage.getItem("stockflow_auth_token");

        if (!token) {
          throw new Error("Authentication token not found. Please log in again.");
        }

        const [productsResponse, ordersResponse, pendingResponse] =
          await Promise.all([
            getAdminProducts(token, 1, 1),
            getAdminOrders(token, { page: 1, limit: 5, sort: "newest" }),
            getAdminOrders(token, { page: 1, limit: 1, status: "pending" }),
          ]);

        if (cancelled) return;

        setData({
          totalProducts: productsResponse.pagination.totalProducts,
          totalOrders: ordersResponse.pagination.totalOrders,
          pendingOrders: pendingResponse.pagination.totalOrders,
          recentOrders: ordersResponse.data,
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="text-sm text-neutral-500">Loading dashboard...</p>;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
        {error}
      </div>
    );
  }

  if (!data) return null;

  const stats = [
    {
      label: "Active products",
      value: data.totalProducts,
      description: "Products currently available in the store",
      href: "/admin/products",
    },
    {
      label: "Total orders",
      value: data.totalOrders,
      description: "All orders recorded in the system",
      href: "/admin/orders",
    },
    {
      label: "Pending orders",
      value: data.pendingOrders,
      description: "Orders waiting for processing",
      href: "/admin/orders?status=pending",
    },
  ];

  return (
    <section className="space-y-8">
      <div>
        <p className="text-sm text-neutral-500">Overview</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Monitor your store products and order activity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-neutral-200 bg-white p-6 transition hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-600"
          >
            <p className="text-sm text-neutral-500">{stat.label}</p>
            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {stat.value.toLocaleString("en-IN")}
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              {stat.description}
            </p>
          </Link>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-6 py-5 dark:border-neutral-800">
          <div>
            <h2 className="font-semibold">Recent orders</h2>
            <p className="mt-1 text-sm text-neutral-500">
              The latest five orders received by your store.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="text-sm font-medium hover:underline"
          >
            View all
          </Link>
        </div>

        {data.recentOrders.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-neutral-500">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-950">
                <tr>
                  <th className="px-6 py-4 font-medium">Order</th>
                  <th className="px-6 py-4 font-medium">Customer</th>
                  <th className="px-6 py-4 font-medium">Date</th>
                  <th className="px-6 py-4 font-medium">Amount</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {data.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="whitespace-nowrap px-6 py-4 font-medium">
                      #{order._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="px-6 py-4">
                      <p>{order.customer?.name ?? "Unknown customer"}</p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {order.customer?.email ?? ""}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-neutral-500">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                          statusStyles[order.status] ?? ""
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
