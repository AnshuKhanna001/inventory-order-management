
"use client";

import { useEffect, useState } from "react";
import type { AdminProduct, ProductCreatePayload, ProductUpdatePayload } from "../../lib/admin-api";
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deactivateProduct,
} from "../../lib/admin-api";

type FormValues = {
  name: string;
  sku: string;
  description: string;
  price: string;
  costPrice: string;
  stock: string;
  category: string;
  lowStockThreshold: string;
};

type FormSubmitEvent = {
  preventDefault: () => void;
};

const emptyForm: FormValues = {
  name: "",
  sku: "",
  description: "",
  price: "",
  costPrice: "",
  stock: "0",
  category: "",
  lowStockThreshold: "5",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<AdminProduct | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);

  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("stockflow_auth_token");

        if (!token) {
          throw new Error("Your session has expired. Please log in again.");
        }

        const response = await getAdminProducts(token, page, 10, search);

        if (!active) return;

        setProducts(response.result);
        setTotalProducts(response.pagination.totalProducts);
        setTotalPages(Math.max(response.pagination.totalPages, 1));
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load products."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchProducts();

    return () => {
      active = false;
    };
  }, [page, search]);

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("stockflow_auth_token");

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await getAdminProducts(token, page, 10, search);

      setProducts(response.result);
      setTotalProducts(response.pagination.totalProducts);
      setTotalPages(Math.max(response.pagination.totalPages, 1));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(product: AdminProduct) {
    setEditingProduct(product);

    setForm({
      name: product.name,
      sku: product.sku,
      description: product.description ?? "",
      price: String(product.price),
      costPrice:
        product.costPrice !== undefined ? String(product.costPrice) : "",
      stock: String(product.stock),
      category: product.category,
      lowStockThreshold: String(product.lowStockThreshold),
    });

    setActionError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setActionError("");
  }

  function updateField(field: keyof FormValues, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormSubmitEvent) {
    event.preventDefault();
    setActionError("");

    const price = Number(form.price);
    const costPrice =
      form.costPrice.trim() === "" ? undefined : Number(form.costPrice);
    const lowStockThreshold = Number(form.lowStockThreshold);

    if (!form.name.trim() || !form.category.trim()) {
      setActionError("Product name and category are required.");
      return;
    }

    if (!editingProduct && !form.sku.trim()) {
      setActionError("SKU is required.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setActionError("Enter a valid selling price greater than zero.");
      return;
    }

    if (
      costPrice !== undefined &&
      (!Number.isFinite(costPrice) || costPrice < 0)
    ) {
      setActionError("Enter a valid cost price.");
      return;
    }

    if (
      !Number.isSafeInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      setActionError("Low-stock threshold must be a non-negative integer.");
      return;
    }

    const token = localStorage.getItem("stockflow_auth_token");

    if (!token) {
      setActionError("Your session has expired. Please log in again.");
      return;
    }

    setSaving(true);

    try {
      if (editingProduct) {
        const payload: ProductUpdatePayload = {
          name: form.name.trim(),
          description: form.description.trim(),
          price,
          category: form.category.trim(),
          lowStockThreshold,
        };

        if (costPrice !== undefined) {
          payload.costPrice = costPrice;
        }

        await updateProduct(editingProduct._id, payload, token);
      } else {
        const stock = Number(form.stock);

        if (!Number.isSafeInteger(stock) || stock < 0) {
          setActionError("Initial stock must be a non-negative integer.");
          return;
        }

        const payload: ProductCreatePayload = {
          name: form.name.trim(),
          sku: form.sku.trim(),
          description: form.description.trim(),
          price,
          category: form.category.trim(),
          stock,
          lowStockThreshold,
        };

        if (costPrice !== undefined) {
          payload.costPrice = costPrice;
        }

        await createProduct(payload, token);
      }

      setModalOpen(false);
      setEditingProduct(null);
      setForm(emptyForm);

      await loadProducts();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(product: AdminProduct) {
    const confirmed = window.confirm(
      `Deactivate "${product.name}"? It will no longer appear in the customer store.`
    );

    if (!confirmed) return;

    setActionError("");

    try {
      const token = localStorage.getItem("stockflow_auth_token");

      if (!token) {
        throw new Error("Your session has expired. Please log in again.");
      }

      await deactivateProduct(product._id, token);

      if (products.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await loadProducts();
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to deactivate product."
      );
    }
  }

  function handleSearch(event: FormSubmitEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  return (
    <section className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-neutral-500">Catalog management</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Products
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Manage your product catalog and availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          + Add product
        </button>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search product name or SKU..."
            className="min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-800 dark:bg-neutral-900"
          />
          <button
            type="submit"
            className="rounded-xl border border-neutral-200 px-4 py-3 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800"
          >
            Search
          </button>
        </form>

        <p className="text-sm text-neutral-500">
          {totalProducts.toLocaleString("en-IN")} active products
        </p>
      </div>

      {actionError && !modalOpen && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {actionError}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <p>{error}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        {loading ? (
          <p className="px-6 py-16 text-center text-sm text-neutral-500">
            Loading products...
          </p>
        ) : products.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-medium">No products found</p>
            <p className="mt-2 text-sm text-neutral-500">
              Try another search or add a new product.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-950">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">SKU</th>
                  <th className="px-5 py-4 font-medium">Category</th>
                  <th className="px-5 py-4 font-medium">Price</th>
                  <th className="px-5 py-4 font-medium">Stock</th>
                  <th className="px-5 py-4 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {products.map((product) => {
                  const lowStock =
                    product.stock <= product.lowStockThreshold;

                  return (
                    <tr key={product._id}>
                      <td className="min-w-52 px-5 py-4">
                        <p className="font-medium">{product.name}</p>
                        <p className="mt-1 max-w-xs truncate text-xs text-neutral-500">
                          {product.description || "No description"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-neutral-500">
                        {product.sku}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {product.category}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {formatCurrency(product.price)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={
                            lowStock
                              ? "font-medium text-red-600 dark:text-red-400"
                              : "text-neutral-700 dark:text-neutral-300"
                          }
                        >
                          {product.stock}
                        </span>

                        {lowStock && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            Low stock
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="font-medium hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeactivate(product)}
                            className="font-medium text-red-600 hover:underline dark:text-red-400"
                          >
                            Deactivate
                          </button>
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

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">
                  {editingProduct ? "Edit product" : "Create product"}
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  {editingProduct
                    ? "Update product information."
                    : "Add a new product to your catalog."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
                className="rounded-lg px-3 py-1 text-xl text-neutral-500 hover:bg-neutral-100 disabled:opacity-50 dark:hover:bg-neutral-800"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Product name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    SKU *
                  </label>
                  <input
                    required
                    disabled={Boolean(editingProduct)}
                    value={form.sku}
                    onChange={(event) =>
                      updateField("sku", event.target.value)
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 disabled:bg-neutral-100 disabled:text-neutral-500 dark:border-neutral-700 dark:disabled:bg-neutral-800"
                  />
                  {editingProduct && (
                    <p className="mt-1 text-xs text-neutral-500">
                      SKU cannot be changed after creation.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Selling price *
                  </label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      updateField("price", event.target.value)
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Cost price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.costPrice}
                    onChange={(event) =>
                      updateField("costPrice", event.target.value)
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Category *
                  </label>
                  <input
                    required
                    value={form.category}
                    onChange={(event) =>
                      updateField("category", event.target.value)
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Low-stock threshold
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.lowStockThreshold}
                    onChange={(event) =>
                      updateField("lowStockThreshold", event.target.value)
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                  />
                </div>

                {!editingProduct && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Initial stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.stock}
                      onChange={(event) =>
                        updateField("stock", event.target.value)
                      }
                      className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  className="w-full resize-y rounded-xl border border-neutral-200 bg-transparent px-3 py-3 text-sm outline-none focus:border-neutral-500 dark:border-neutral-700"
                />
              </div>

              {actionError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {actionError}
                </p>
              )}

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-neutral-200 pt-5 sm:flex-row dark:border-neutral-800">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-medium disabled:opacity-50 dark:border-neutral-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save changes"
                      : "Create product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}