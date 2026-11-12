import type { Request, Response } from "express";
import { orderPreviewValidator } from "../validators/orderValidator.js";
import Product from "../models/Product.js";

export const orderPreview = async (req: Request, res: Response) => {
  try {
    const orderValidation = orderPreviewValidator(req.body);

    if (!orderValidation.success) {
      return res.status(400).json({
        success: false,
        message: orderValidation.message,
      });
    }

    const items = orderValidation.data.items;
    const productIds = items.map((item) => {
      return item.productId;
    });

    const products = await Product.find({
      _id: { $in: productIds },
      isActive: true,
    }).select("name price stock");

    const foundProductIds = new Set(
      products.map((product) => product._id.toString()),
    );

    const unavailableProductIds = productIds.filter(
      (productId) => !foundProductIds.has(productId),
    );

    if (unavailableProductIds.length > 0) {
      return res.status(409).json({
        success: false,
        message: "One or more products are unavailable.",
      });
    }

    const productsById = new Map(
      products.map((product) => [product._id.toString(), product]),
    );

    const previewItems = items.map((item) => {
      const product = productsById.get(item.productId)!;
      const acceptedQuantity = Math.min(item.quantity, product.stock);
      return {
        productId: product._id.toString(),
        productName: product.name,
        requestedQuantity: item.quantity,
        acceptedQuantity,
        price: product.price,
        lineTotal: product.price * acceptedQuantity,
      };
    });

    const availableItems = previewItems.filter(
      (item) => item.acceptedQuantity > 0,
    );

    const unavailableItems = previewItems.filter(
      (item) => item.acceptedQuantity === 0,
    );

    const total = availableItems.reduce((sum, item) => sum + item.lineTotal, 0);

    if (availableItems.length === 0) {
      return res.status(409).json({
        success: false,
        message: "No products are currently available for ordering.",
        unavailableItems,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order preview generated successfully.",
      data: {
        items: availableItems,
        unavailableItems,
        totalAmount: total,
      },
    });
  } catch (error) {
    console.error("Order preview error:", error);

    return res.status(500).json({
      success: false,
      message:
        "An unexpected error occurred while generating the order preview.",
    });
  }
};
