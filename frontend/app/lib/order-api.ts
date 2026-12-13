
import { API_URL } from "./api";

export interface OrderPreviewRequest {
  items: {
    productId: string;
    quantity: number;
  }[];
}

export interface OrderPreviewItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  acceptedQuantity: number;
  price: number;
  lineTotal: number;
}

export interface OrderPreviewResponse {
  success: boolean;
  message: string;
  data: {
    items: OrderPreviewItem[];
    unavailableItems: unknown[];
    totalAmount: number;
  };
}

export interface OrderConfirmRequest {
  items: {
    productId: string;
    requestedQuantity: number;
    acceptedQuantity: number;
    expectedPrice: number;
  }[];
}

export interface ConfirmedOrderItem {
  product: string;
  productName: string;
  requestedQuantity: number;
  quantity: number;
  price: number;
}

export interface ConfirmedOrder {
  _id: string;
  customer: string;
  items: ConfirmedOrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  __v?: number;
}

export interface OrderConfirmResponse {
  success: boolean;
  message: string;
  data: ConfirmedOrder;
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderPagination {
  currentPage: number;
  limit: number;
  totalOrders: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface OrderHistoryResponse {
  success: boolean;
  pagination: OrderPagination;
  result: ConfirmedOrder[];
}

export interface OrderDetailsResponse {
  success: boolean;
  message: string;
  data: ConfirmedOrder;
}

interface ApiErrorResponse {
  success: false;
  message: string;
}

async function handleResponse<T>(
  response: Response,
): Promise<T> {
  const body = await response.json().catch(() => null);

  if (!response.ok || !body?.success) {
    const error = body as ApiErrorResponse | null;

    throw new Error(
      error?.message || "Something went wrong.",
    );
  }

  return body as T;
}

async function authRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
    },
  });

  return handleResponse<T>(response);
}

// Generate order preview.
export function previewOrder(
  payload: OrderPreviewRequest,
  token: string,
): Promise<OrderPreviewResponse> {
  return authRequest<OrderPreviewResponse>(
    "/orders/preview",
    token,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// Confirm order.
export function confirmOrder(
  payload: OrderConfirmRequest,
  token: string,
): Promise<OrderConfirmResponse> {
  return authRequest<OrderConfirmResponse>(
    "/orders/confirm",
    token,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

// Fetch customer's order history.
export function getMyOrders(
  token: string,
  page = 1,
  limit = 10,
): Promise<OrderHistoryResponse> {
  return authRequest<OrderHistoryResponse>(
    `/orders?page=${page}&limit=${limit}`,
    token,
  );
}

// Fetch individual order details.
export function getOrderById(
  id: string,
  token: string,
): Promise<OrderDetailsResponse> {
  return authRequest<OrderDetailsResponse>(
    `/orders/${encodeURIComponent(id)}`,
    token,
  );
}

// Cancel an order.
export function cancelOrder(
  id: string,
  token: string,
): Promise<OrderDetailsResponse> {
  return authRequest<OrderDetailsResponse>(
    `/orders/${encodeURIComponent(id)}/cancel`,
    token,
    {
      method: "POST",
    },
  );
}
