
import { API_URL } from "./api";
import type { OrderStatus } from "./order-api";

// --------------------
// Shared API handling
// --------------------

interface ApiErrorResponse {
  success: false;
  message: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);

  if (!response.ok || !body?.success) {
    const error = body as ApiErrorResponse | null;
    throw new Error(error?.message || "Something went wrong.");
  }

  return body as T;
}

async function adminRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  return handleResponse<T>(response);
}

// --------------------
// Product management
// --------------------

export interface AdminProduct {
  _id: string;
  name: string;
  sku: string;
  description?: string;
  price: number;
  costPrice?: number;
  stock: number;
  category: string;
  lowStockThreshold: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductPagination {
  currentPage: number;
  limit: number;
  totalProducts: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdminProductsResponse {
  success: boolean;
  result: AdminProduct[];
  pagination: ProductPagination;
}

export interface ProductCreatePayload {
  name: string;
  sku: string;
  description?: string;
  price: number;
  costPrice?: number;
  stock?: number;
  category: string;
  lowStockThreshold?: number;
}

export interface ProductUpdatePayload {
  name?: string;
  description?: string;
  price?: number;
  costPrice?: number;
  category?: string;
  lowStockThreshold?: number;
}

export interface ProductResponse {
  success: boolean;
  message?: string;
  result?: AdminProduct;
  data?: AdminProduct;
}

export function getAdminProducts(
  token: string,
  page = 1,
  limit = 10,
  search = "",
): Promise<AdminProductsResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  // Existing backend returns active products only.
  return adminRequest<AdminProductsResponse>(
    `/products?${params.toString()}`,
    token,
  );
}

export function createProduct(
  payload: ProductCreatePayload,
  token: string,
): Promise<ProductResponse> {
  return adminRequest<ProductResponse>("/products", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateProduct(
  id: string,
  payload: ProductUpdatePayload,
  token: string,
): Promise<ProductResponse> {
  return adminRequest<ProductResponse>(
    `/products/${encodeURIComponent(id)}`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function deactivateProduct(
  id: string,
  token: string,
): Promise<ProductResponse> {
  return adminRequest<ProductResponse>(
    `/products/${encodeURIComponent(id)}`,
    token,
    { method: "DELETE" },
  );
}

// --------------------
// Admin order management
// --------------------

export interface AdminOrderCustomer {
  _id: string;
  name: string;
  email: string;
}

export interface AdminOrderItem {
  product: string;
  productName: string;
  requestedQuantity: number;
  quantity: number;
  price: number;
}

export interface AdminOrder {
  _id: string;
  customer: AdminOrderCustomer;
  items: AdminOrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrderPagination {
  totalOrders: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdminOrdersResponse {
  success: boolean;
  data: AdminOrder[];
  pagination: AdminOrderPagination;
}

export interface AdminOrderResponse {
  success: boolean;
  message: string;
  data: AdminOrder;
}

export interface AdminOrderFilters {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  customerId?: string;
  sort?: "newest" | "oldest";
}

export function getAdminOrders(
  token: string,
  filters: AdminOrderFilters = {},
): Promise<AdminOrdersResponse> {
  const params = new URLSearchParams({
    page: String(filters.page ?? 1),
    limit: String(filters.limit ?? 10),
    sort: filters.sort ?? "newest",
  });

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.customerId) {
    params.set("customerId", filters.customerId);
  }

  return adminRequest<AdminOrdersResponse>(
    `/admin/orders?${params.toString()}`,
    token,
  );
}

export function updateAdminOrderStatus(
  id: string,
  status: "processing" | "shipped" | "delivered",
  token: string,
): Promise<AdminOrderResponse> {
  return adminRequest<AdminOrderResponse>(
    `/admin/orders/${encodeURIComponent(id)}/status`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
}

// --------------------
// Inventory management
// --------------------

export interface StockAdjustmentPayload {
  quantity: number;
  reason: string;
}

export interface StockAdjustmentResponse {
  success: boolean;
  message: string;
  data: AdminProduct;
}

export type InventoryMovementType =
  | "initial_stock"
  | "sale"
  | "cancellation"
  | "adjustment";

export interface InventoryMovement {
  _id: string;
  product: string;
  type: InventoryMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  performedBy: {
    _id: string;
    name: string;
  };
  order?: string;
  reason?: string;
  createdAt: string;
}

export interface MovementPagination {
  totalRecords: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}

export interface InventoryMovementsResponse {
  success: boolean;
  data: InventoryMovement[];
  pagination: MovementPagination;
}

export function adjustProductStock(
  id: string,
  payload: StockAdjustmentPayload,
  token: string,
): Promise<StockAdjustmentResponse> {
  return adminRequest<StockAdjustmentResponse>(
    `/products/${encodeURIComponent(id)}/stock`,
    token,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function getInventoryMovements(
  productId: string,
  token: string,
  page = 1,
  limit = 10,
): Promise<InventoryMovementsResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return adminRequest<InventoryMovementsResponse>(
    `/products/${encodeURIComponent(productId)}/inventory-movements?${params.toString()}`,
    token,
  );
}
