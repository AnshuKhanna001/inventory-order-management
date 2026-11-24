import mongoose from "mongoose";

type OrderPreviewItem = {
  productId: string;
  quantity: number;
};

type OrderConfirmItem = {
  productId: string;
  requestedQuantity: number;
  acceptedQuantity: number;
  expectedPrice: number;
};

type ValidationResult =
  | { success: false; message: string }
  | { success: true; data: { items: OrderPreviewItem[] } };

type OrderConfirmValidationResult =
  | { success: false; message: string }
  | { success: true; data: { items: OrderConfirmItem[] } };

export const orderPreviewValidator = (data: unknown): ValidationResult => {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      success: false,
      message: "Request body must be a JSON object.",
    };
  }

  const bodyKey = Object.keys(data);
  const body = data as Record<string, unknown>;
  const allowedFields = ["items"];

  if (bodyKey.length === 0) {
    return {
      success: false,
      message: "Request body cannot be empty.",
    };
  }

  if (!Object.hasOwn(body, "items")) {
    return {
      success: false,
      message: "The 'items' field is required.",
    };
  }

  const hasExtraFields = bodyKey.some((key) => !allowedFields.includes(key));

  if (hasExtraFields) {
    return {
      success: false,
      message: "Only the 'items' field is allowed.",
    };
  }

  const items = body.items;

  if (!Array.isArray(items) || items.length === 0) {
    return {
      success: false,
      message: "'items' must be a non-empty array.",
    };
  }

  const allowedItemFields = ["productId", "quantity"];
  const seenProductIds = new Set<string>();
  const validatedItems: OrderPreviewItem[] = [];

  for (const item of items as unknown[]) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return {
        success: false,
        message: "Each item must be a JSON object.",
      };
    }

    const itemKeys = Object.keys(item);
    const itemBody = item as Record<string, unknown>;

    const hasExtraItemsFields = itemKeys.some(
      (key) => !allowedItemFields.includes(key),
    );

    if (hasExtraItemsFields) {
      return {
        success: false,
        message:
          "Only 'productId' and 'quantity' fields are allowed in each item.",
      };
    }

    const hasMissingFields = allowedItemFields.some(
      (field) => !Object.hasOwn(item, field),
    );

    if (hasMissingFields) {
      return {
        success: false,
        message: "Both 'productId' and 'quantity' fields are required.",
      };
    }

    const productId = itemBody.productId;

    if (
      typeof productId !== "string" ||
      !mongoose.isObjectIdOrHexString(productId)
    ) {
      return {
        success: false,
        message: "Each productId must be a valid MongoDB ObjectId.",
      };
    }

    const quantity = itemBody.quantity;

    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return {
        success: false,
        message: "Quantity must be a positive integer.",
      };
    }

    const normalizedProductId = productId.toLowerCase();

    if (seenProductIds.has(normalizedProductId)) {
      return {
        success: false,
        message: "Duplicate products are not allowed.",
      };
    }

    seenProductIds.add(normalizedProductId);

    validatedItems.push({
      productId: normalizedProductId,
      quantity,
    });
  }

  return {
    success: true,
    data: {
      items: validatedItems,
    },
  };
};

export const orderConfirmValidator = (
  data: unknown,
): OrderConfirmValidationResult => {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return {
      success: false,
      message: "Request body must be a JSON object.",
    };
  }

  const bodyKey = Object.keys(data);
  const body = data as Record<string, unknown>;
  const allowedFields = ["items"];

  if (bodyKey.length === 0) {
    return {
      success: false,
      message: "Request body cannot be empty.",
    };
  }

  if (!Object.hasOwn(body, "items")) {
    return {
      success: false,
      message: "The 'items' field is required.",
    };
  }

  const hasExtraFields = bodyKey.some((key) => !allowedFields.includes(key));

  if (hasExtraFields) {
    return {
      success: false,
      message: "Only the 'items' field is allowed.",
    };
  }

  const items = body.items;

  if (!Array.isArray(items) || items.length === 0) {
    return {
      success: false,
      message: "'items' must be a non-empty array.",
    };
  }

  const allowedItemFields = [
    "productId",
    "requestedQuantity",
    "acceptedQuantity",
    "expectedPrice",
  ];
  const seenProductIds = new Set<string>();
  const validatedItems: OrderConfirmItem[] = [];

  for (const item of items as unknown[]) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return {
        success: false,
        message: "Each item must be a JSON object.",
      };
    }

    const itemKeys = Object.keys(item);
    const itemBody = item as Record<string, unknown>;

    const hasExtraItemsFields = itemKeys.some(
      (key) => !allowedItemFields.includes(key),
    );

    if (hasExtraItemsFields) {
      return {
        success: false,
        message:
          "Only 'productId', 'requestedQuantity', 'acceptedQuantity' and 'expectedPrice' fields are allowed in each item.",
      };
    }

    const hasMissingFields = allowedItemFields.some(
      (field) => !Object.hasOwn(item, field),
    );

    if (hasMissingFields) {
      return {
        success: false,
        message: "All four item fields are required.",
      };
    }

    const productId = itemBody.productId;

    if (
      typeof productId !== "string" ||
      !mongoose.isObjectIdOrHexString(productId)
    ) {
      return {
        success: false,
        message: "Each productId must be a valid MongoDB ObjectId.",
      };
    }

    const requestedQuantity = itemBody.requestedQuantity;
    const acceptedQuantity = itemBody.acceptedQuantity;
    const expectedPrice = itemBody.expectedPrice;

    if (
      typeof requestedQuantity !== "number" ||
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity <= 0 ||
      typeof acceptedQuantity !== "number" ||
      !Number.isInteger(acceptedQuantity) ||
      acceptedQuantity <= 0 ||
      typeof expectedPrice !== "number" ||
      !Number.isFinite(expectedPrice) ||
      expectedPrice < 0
    ) {
      return {
        success: false,
        message: "Invalid quantity or expected price.",
      };
    }

    if (acceptedQuantity > requestedQuantity) {
      return {
        success: false,
        message: "acceptedquantity cannot exceed requestedquantity",
      };
    }

    const normalizedProductId = productId.toLowerCase();

    if (seenProductIds.has(normalizedProductId)) {
      return {
        success: false,
        message: "Duplicate products are not allowed.",
      };
    }

    seenProductIds.add(normalizedProductId);

    validatedItems.push({
      productId: normalizedProductId,
      requestedQuantity,
      acceptedQuantity,
      expectedPrice,
    });
  }

  return {
    success: true,
    data: {
      items: validatedItems,
    },
  };
};
