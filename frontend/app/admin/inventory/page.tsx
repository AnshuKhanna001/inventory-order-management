
"use client";

import { useEffect, useState } from "react";
import {
  getAdminProducts,
  adjustProductStock,
  getInventoryMovements,
  type AdminProduct,
  type InventoryMovement,
  type InventoryMovementType,
} from "../../lib/admin-api";

type FormSubmitEvent = {
  preventDefault: () => void;
};

const movementStyles: Record<InventoryMovementType, string> = {
  initial_stock:
    "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  sale: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  cancellation:
    "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  adjustment:
    "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300",
};

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMovementType(type: InventoryMovementType) {
  return type.replace("_", " ");
}

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [productTotalPages, setProductTotalPages] = useState(1);
  const [productLoading, setProductLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] =
    useState<AdminProduct | null>(null);

  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [movementPage, setMovementPage] = useState(1);
  const [movementTotalPages, setMovementTotalPages] = useState(1);
  const [movementLoading, setMovementLoading] = useState(false);

  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [movementError, setMovementError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setProductLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("stockflow_auth_token");

        if (!token) {
          throw new Error("Your session has expired. Please log in again.");
        }

        const response = await getAdminProducts(
          token,
          productPage,
          10,
          productSearch
        );

        if (!active) return;

        setProducts(response.result);
        setProductTotalPages(
          Math.max(response.pagination.totalPages, 1)
        );

        if (
          selectedProduct &&
          !response.result.some(
            (product) => product._id === selectedProduct._id
          )
        ) {
          setSelectedProduct(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load products."
          );
        }
      } finally {
        if (active) setProductLoading(false);
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [productPage, productSearch]);

  useEffect(() => {
    if (!selectedProduct) {
      setMovements([]);
      return;
    }

    let active = true;

    async function loadMovements() {
      setMovementLoading(true);
      setMovementError("");

      try {
        const token = localStorage.getItem("stockflow_auth_token");

        if (!token) {
          throw new Error("Your session has expired. Please log in again.");
        }

        const response = await getInventoryMovements(
          selectedProduct!._id,
          token,
          movementPage,
          10
        );

        if (!active) return;

        setMovements(response.data);
        setMovementTotalPages(
          Math.max(response.pagination.totalPages, 1)
        );
      } catch (err) {
        if (active) {
          setMovementError(
            err instanceof Error
              ? err.message
              : "Unable to load inventory movements."
          );
        }
      } finally {
        if (active) setMovementLoading(false);
      }
    }

    loadMovements();

    return () => {
      active = false;
    };
  }, [selectedProduct, movementPage]);

  function handleProductSearch(event: FormSubmitEvent) {
    event.preventDefault();
    setProductPage(1);
    setProductSearch(searchInput.trim());
    setSelectedProduct(null);
    setMovementPage(1);
    setActionMessage("");
  }

  function selectProduct(product: AdminProduct) {
    setSelectedProduct(product);
    setMovementPage(1);
    setQuantity("");
    setReason("");
    setActionMessage("");
    setMovementError("");
  }

  async function refreshSelectedProduct() {
    if (!selectedProduct) return;

    const token = localStorage.getItem("stockflow_auth_token");

    if (!token) return;

    const response = await getAdminProducts(
      token,
      productPage,
      10,
      productSearch
    );

    const updatedProduct = response.result.find(
      (product) => product._id === selectedProduct._id
    );

    if (updatedProduct) {
      setSelectedProduct(updatedProduct);
      setProducts(response.result);
    }
  }

  async function refreshMovements() {
    if (!selectedProduct) return;

    const token = localStorage.getItem("stockflow_auth_token");

    if (!token) return;

    const response = await getInventoryMovements(
      selectedProduct._id,
      token,
      movementPage,
      10
    );

    setMovements(response.data);
    setMovementTotalPages(Math.max(response.pagination.totalPages, 1));
  }

  async function handleAdjustment(event: FormSubmitEvent) {
    event.preventDefault();
    setActionMessage("");
    setMovementError("");

    if (!selectedProduct) {
      setMovementError("Select a product first.");
      return;
    }

    const adjustmentQuantity = Number(quantity);

    if (
      !Number.isSafeInteger(adjustmentQuantity) ||
      adjustmentQuantity === 0
    ) {
      setMovementError(
        "Enter a non-zero whole number. Use a positive number to add stock and a negative number to remove stock."
      );
      return;
    }

    if (!reason.trim()) {
      setMovementError("An adjustment reason is required.");
      return;
    }

    if (reason.trim().length > 500) {
      setMovementError("Reason cannot exceed 500 characters.");
      return;
    }

    if (selectedProduct.stock + adjustmentQuantity < 0) {
      setMovementError(
        "This adjustment would make the product stock negative."
      );
      return;
    }

    const token = localStorage.getItem("stockflow_auth_token");

    if (!token) {
      setMovementError("Your session has expired. Please log in again.");
      return;
    }

    setSaving(true);

    try {
      const response = await adjustProductStock(
        selectedProduct._id,
        {
          quantity: adjustmentQuantity,
          reason: reason.trim(),
        },
        token
      );

      setSelectedProduct(response.data);

      setQuantity("");
      setReason("");

      setActionMessage(response.message || "Stock adjusted successfully.");

      await Promise.all([
        refreshSelectedProduct(),
        refreshMovements(),
      ]);
    } catch (err) {
      setMovementError(
        err instanceof Error ? err.message : "Unable to adjust stock."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-7">
      <div>
        <p className="text-sm text-neutral-500">Stock management</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Inventory
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Monitor product stock, record adjustments and review stock history.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
          <div className="border-b border-neutral-200 p-5 dark:border-neutral-800">
            <h2 className="font-semibold">Products</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Select a product to manage its stock.
            </p>

            <form
              onSubmit={handleProductSearch}
              className="mt-4 flex gap-2"
            >
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name or SKU..."
                className="min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-neutral-500 dark:border-neutral-800 dark:bg-neutral-950"
              />
              <button
                type="submit"
                className="rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800"
              >
                Search
              </button>
            </form>
          </div>

          {error && (
            <div className="m-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}

          {productLoading ? (
            <p className="px-5 py-12 text-center text-sm text-neutral-500">
              Loading products...
            </p>
          ) : products.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-neutral-500">
              No products found.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {products.map((product) => {
                const isSelected = selectedProduct?._id === product._id;
                const isLowStock =
                  product.stock <= product.lowStockThreshold;

                return (
                  <button
                    key={product._id}
                    type="button"
                    onClick={() => selectProduct(product)}
                    className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition ${
                      isSelected
                        ? "bg-neutral-100 dark:bg-neutral-800"
                        : "hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {product.sku}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`text-sm font-semibold ${
                          isLowStock
                            ? "text-red-600 dark:text-red-400"
                            : ""
                        }`}
                      >
                        {product.stock} units
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {isLowStock ? "Low stock" : "In stock"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-4 dark:border-neutral-800">
            <p className="text-xs text-neutral-500">
              Page {productPage} of {productTotalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={productPage <= 1 || productLoading}
                onClick={() => setProductPage((page) => page - 1)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-neutral-800"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={
                  productPage >= productTotalPages || productLoading
                }
                onClick={() => setProductPage((page) => page + 1)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-neutral-800"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {!selectedProduct ? (
            <div className="flex min-h-72 items-center justify-center rounded-2xl border border-dashed border-neutral-300 p-8 text-center dark:border-neutral-700">
              <div>
                <h2 className="font-semibold">Select a product</h2>
                <p className="mt-2 text-sm text-neutral-500">
                  Choose a product from the list to see its stock and movement
                  history.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
                <p className="text-sm text-neutral-500">Selected product</p>
                <h2 className="mt-1 text-xl font-semibold">
                  {selectedProduct.name}
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  SKU: {selectedProduct.sku}
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
                    <p className="text-xs text-neutral-500">Current stock</p>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                      {selectedProduct.stock}
                    </p>
                  </div>

                  <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
                    <p className="text-xs text-neutral-500">Low-stock level</p>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                      {selectedProduct.lowStockThreshold}
                    </p>
                  </div>

                  <div className="rounded-xl bg-neutral-50 p-4 dark:bg-neutral-800/60">
                    <p className="text-xs text-neutral-500">Stock status</p>
                    <p
                      className={`mt-2 text-sm font-semibold ${
                        selectedProduct.stock <=
                        selectedProduct.lowStockThreshold
                          ? "text-red-600 dark:text-red-400"
                          : "text-green-700 dark:text-green-400"
                      }`}
                    >
                      {selectedProduct.stock <=
                      selectedProduct.lowStockThreshold
                        ? "Low stock"
                        : "Healthy"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
                <h2 className="font-semibold">Adjust stock</h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Use a positive number to add stock or a negative number to
                  remove stock.
                </p>

                <form
                  onSubmit={handleAdjustment}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Quantity adjustment *
                    </label>
                    <input
                      required
                      type="number"
                      step="1"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      placeholder="Example: 20 or -5"
                      className="w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                    />
                    <p className="mt-1 text-xs text-neutral-500">
                      Current stock: {selectedProduct.stock}
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Reason *
                    </label>
                    <textarea
                      required
                      maxLength={500}
                      rows={3}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      placeholder="Explain why this stock adjustment is required..."
                      className="w-full resize-y rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                    />
                    <p className="mt-1 text-right text-xs text-neutral-500">
                      {reason.length}/500
                    </p>
                  </div>

                  {movementError && (
                    <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                      {movementError}
                    </p>
                  )}

                  {actionMessage && (
                    <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/30 dark:text-green-300">
                      {actionMessage}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
                  >
                    {saving ? "Saving adjustment..." : "Adjust stock"}
                  </button>
                </form>
              </div>

              <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-neutral-800">
                  <div>
                    <h2 className="font-semibold">Movement history</h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Recorded changes for this product.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={movementLoading}
                    onClick={refreshMovements}
                    className="text-sm font-medium hover:underline disabled:opacity-50"
                  >
                    Refresh
                  </button>
                </div>

                {movementError && (
                  <p className="m-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                    {movementError}
                  </p>
                )}

                {movementLoading ? (
                  <p className="px-5 py-10 text-center text-sm text-neutral-500">
                    Loading movement history...
                  </p>
                ) : movements.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-neutral-500">
                    No inventory movements recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-neutral-50 text-xs uppercase text-neutral-500 dark:bg-neutral-950">
                        <tr>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="px-4 py-3 font-medium">Change</th>
                          <th className="px-4 py-3 font-medium">Stock</th>
                          <th className="px-4 py-3 font-medium">Performed by</th>
                          <th className="px-4 py-3 font-medium">Date</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                        {movements.map((movement) => (
                          <tr key={movement._id}>
                            <td className="whitespace-nowrap px-4 py-4">
                              <span
                                className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${movementStyles[movement.type]}`}
                              >
                                {formatMovementType(movement.type)}
                              </span>
                              {movement.reason && (
                                <p
                                  className="mt-1 max-w-40 truncate text-xs text-neutral-500"
                                  title={movement.reason}
                                >
                                  {movement.reason}
                                </p>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 font-medium tabular-nums">
                              {movement.quantity > 0 ? "+" : ""}
                              {movement.quantity}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-neutral-500">
                              {movement.previousStock} → {movement.newStock}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-neutral-500">
                              {movement.performedBy?.name ?? "Unknown"}
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-neutral-500">
                              {formatDate(movement.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-4 dark:border-neutral-800">
                  <p className="text-xs text-neutral-500">
                    Page {movementPage} of {movementTotalPages}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={movementPage <= 1 || movementLoading}
                      onClick={() =>
                        setMovementPage((page) => page - 1)
                      }
                      className="rounded-lg border border-neutral-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-neutral-800"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={
                        movementPage >= movementTotalPages ||
                        movementLoading
                      }
                      onClick={() =>
                        setMovementPage((page) => page + 1)
                      }
                      className="rounded-lg border border-neutral-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-neutral-800"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
