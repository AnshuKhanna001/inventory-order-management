
import { API_URL } from "./api";

// Preview request
export interface OrderPreviewRequest {
  items: {
    productId: string;
    quantity: number;
  }[];
}

// Preview response item
export interface OrderPreviewItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  acceptedQuantity: number;
  price: number;
  lineTotal: number;
}

// Preview response
export interface OrderPreviewResponse {
  success: boolean;
  data: {
    items: OrderPreviewItem[];
    unavailableItems: unknown[];
    totalAmount: number;
  };
}

// Confirmation request
export interface OrderConfirmRequest {
  items: {
    productId: string;
    requestedQuantity: number;
    acceptedQuantity: number;
    expectedPrice: number;
  }[];
}

// Confirmation response
export interface OrderConfirmResponse {
  success: boolean;
  message: string;
  data: Record<string, unknown>;
}

// Common API error handling
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data as T;
}

// Preview order
export async function previewOrder(
  payload: OrderPreviewRequest,
  token: string
): Promise<OrderPreviewResponse> {
  const response = await fetch(`${API_URL}/orders/preview`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<OrderPreviewResponse>(response);
}

// Confirm order
export async function confirmOrder(
  payload: OrderConfirmRequest,
  token: string
): Promise<OrderConfirmResponse> {
  const response = await fetch(`${API_URL}/orders/confirm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return handleResponse<OrderConfirmResponse>(response);
}
