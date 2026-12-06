import type { Request, Response } from "express";
import {
  orderPreviewValidator,
  orderConfirmValidator,
} from "../validators/orderValidator.js";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import OrderModel from "../models/Order.js";
import Customer from "../models/Customer.js";
import Order from "../models/Order.js";
import { pagination } from "../utils/pagination.js";
import InventoryMovementModel from "../models/InventoryMovement.js";
const orderStatuses = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

class OrderConflictError extends Error {}
class OrderAuthenticationError extends Error {}
class MissingOrderProductError extends Error {}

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

export const orderConfirm = async (req: Request, res: Response) => {
  let session: mongoose.ClientSession | undefined;
  try {
    const validation = orderConfirmValidator(req.body);
    const customerId = req.customerId;

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const items = validation.data.items;
    const productIds = items.map((item) => {
      return item.productId;
    });

    if (!mongoose.isObjectIdOrHexString(customerId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }
    const customerObjectId = new mongoose.Types.ObjectId(customerId);

    const activeSession = await mongoose.startSession();
    session = activeSession;

    const order = await activeSession.withTransaction(async () => {
      const customer =
        await Customer.findById(customerObjectId).session(activeSession);
      if (!customer) {
        throw new OrderAuthenticationError(
          "Customer account no longer exists.",
        );
      }

      const products = await Product.find({
        _id: { $in: productIds },
        isActive: true,
      })
        .select("_id name price stock")
        .session(activeSession);

      if (products.length !== productIds.length) {
        throw new OrderConflictError("One or more products are unavailable.");
      }

      const productsById = new Map(
        products.map((product) => [product._id.toString(), product]),
      );

      for (const item of items) {
        const product = productsById.get(item.productId);
        if (!product) {
          throw new OrderConflictError(
            "One or more products are unavailable. Please generate a new preview.",
          );
        }

        if (product.price !== item.expectedPrice) {
          throw new OrderConflictError(
            "Product price has changed. Please generate a new preview.",
          );
        }

        if (product.stock < item.acceptedQuantity) {
          throw new OrderConflictError(
            "Insufficient stock available. Please generate a new preview.",
          );
        }
      }

      const orderItems = items.map((item) => {
        const product = productsById.get(item.productId)!;

        return {
          product: product._id,
          productName: product.name,
          requestedQuantity: item.requestedQuantity,
          quantity: item.acceptedQuantity,
          price: product.price,
        };
      });

      const totalAmount = orderItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      );

      for (const item of items) {
        const stockUpdate = await Product.updateOne(
          {
            _id: item.productId,
            isActive: true,
            price: item.expectedPrice,
            stock: { $gte: item.acceptedQuantity },
          },
          {
            $inc: {
              stock: -item.acceptedQuantity,
            },
          },
          { session: activeSession },
        );

        if (stockUpdate.matchedCount !== 1) {
          throw new OrderConflictError(
            "Product availability has changed. Please generate a new preview.",
          );
        }
      }

      const createdOrders = await OrderModel.create(
        [
          {
            customer: customerObjectId,
            items: orderItems,
            totalAmount,
            status: "pending",
          },
        ],
        { session: activeSession },
      );

      const createdOrder = createdOrders[0];
      if (!createdOrder) {
        throw new Error("Order creation did not return a created order.");
      }

      const movementRecords = items.map((item) => {
        const product = productsById.get(item.productId)!;

        return {
          product: product._id,
          type: "sale" as const,
          quantity: -item.acceptedQuantity,
          previousStock: product.stock,
          newStock: product.stock - item.acceptedQuantity,
          performedBy: customerObjectId,
          order: createdOrder._id,
        };
      });

      await InventoryMovementModel.insertMany(movementRecords, {
        session: activeSession,
      });

      return createdOrder;
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      data: order,
    });
  } catch (error) {
    console.error("Order confirmation error:", error);

    if (error instanceof OrderConflictError) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    if (error instanceof OrderAuthenticationError) {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    if (error instanceof Error) {
      return res.status(500).json({
        success: false,
        message: "An unexpected error occurred while confirming the order.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while confirming the order.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

export const getOrdersByCustomerId = async (req: Request, res: Response) => {
  try {
    const rawPage = req.query.page;
    const rawLimit = req.query.limit;

    if (
      (rawPage !== undefined && typeof rawPage !== "string") ||
      (rawLimit !== undefined && typeof rawLimit !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be single values.",
      });
    }

    const requestedPage = rawPage === undefined ? 1 : Number(rawPage);
    const requestedLimit = rawLimit === undefined ? 10 : Number(rawLimit);

    const customerId = req.customerId;
    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const response = pagination(requestedPage, requestedLimit);
    if (!response.success) {
      return res.status(400).json({
        success: false,
        message: response.message,
      });
    }

    const totalOrders = await OrderModel.countDocuments({
      customer: customerId,
    });

    const totalPages = Math.ceil(totalOrders / response.data.limit);

    const customerOrders = await OrderModel.find({
      customer: customerId,
    })
      .sort({ createdAt: -1, _id: -1 })
      .skip(response.data.skip)
      .limit(response.data.limit);

    return res.status(200).json({
      success: true,
      pagination: {
        currentPage: response.data.page,
        limit: response.data.limit,
        totalOrders,
        totalPages,
        hasNextPage: response.data.page < totalPages,
        hasPreviousPage: response.data.page > 1 && totalPages > 0,
      },
      result: customerOrders,
    });
  } catch (error) {
    console.error("Error fetching  order:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while fetching order.",
    });
  }
};

export const getOrderById = async (req: Request, res: Response) => {
  try {
    const customerId = req.customerId;
    const orderId = req.params.id;

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    if (!orderId || !mongoose.isObjectIdOrHexString(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await OrderModel.findOne({
      _id: orderId,
      customer: customerId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order fetched successfully.",
      data: order,
    });
  } catch (error) {
    console.error("Error fetching order:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while fetching the order.",
    });
  }
};

export const cancelOrder = async (req: Request, res: Response) => {
  let session: mongoose.ClientSession | undefined;
  try {
    const customerId = req.customerId;
    const orderId = req.params.id;

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    if (!orderId || !mongoose.isObjectIdOrHexString(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const activeSession = await mongoose.startSession();
    session = activeSession;

    const result = await activeSession.withTransaction(async () => {
      const cancelledOrder = await OrderModel.findOneAndUpdate(
        {
          _id: orderId,
          customer: customerId,
          status: { $in: ["pending", "processing"] },
        },
        {
          $set: { status: "cancelled" },
        },
        {
          new: true,
          session: activeSession,
        },
      );

      if (!cancelledOrder) {
        const existingOrder = await OrderModel.findOne({
          _id: orderId,
          customer: customerId,
        }).session(activeSession);

        if (!existingOrder) {
          return { type: "notFound" as const };
        }

        return { type: "conflict" as const };
      }

      const movementRecords = [];

      for (const item of cancelledOrder.items) {
        const previousProduct = await Product.findOneAndUpdate(
          { _id: item.product },
          { $inc: { stock: item.quantity } },
          {
            new: false,
            session: activeSession,
          },
        );

        if (!previousProduct) {
          throw new MissingOrderProductError(
            "A product associated with this order no longer exists.",
          );
        }

        const previousStock = previousProduct.stock;
        const newStock = previousStock + item.quantity;

        movementRecords.push({
          product: previousProduct._id,
          type: "cancellation" as const,
          quantity: item.quantity,
          previousStock,
          newStock,
          performedBy: new mongoose.Types.ObjectId(customerId),
          order: cancelledOrder._id,
        });
      }

      await InventoryMovementModel.insertMany(movementRecords, {
        session: activeSession,
      });

      return {
        type: "cancelled" as const,
        order: cancelledOrder,
      };
    });

    if (result?.type === "notFound") {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (result?.type === "conflict") {
      return res.status(409).json({
        success: false,
        message: "This order cannot be cancelled in its current status.",
      });
    }

    if (!result || result.type !== "cancelled") {
      throw new Error("Order cancellation transaction failed.");
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: result.order,
    });
  } catch (error) {
    if (error instanceof MissingOrderProductError) {
      return res.status(409).json({
        success: false,
        message: "Unable to cancel this order because a product is missing.",
      });
    }

    console.error("Error cancelling order:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while cancelling the order.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const orderId = req.params.id;
    const status = req.body?.status;

    if (!orderId || !mongoose.isObjectIdOrHexString(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const allowedStatuses = ["processing", "shipped", "delivered"];

    if (typeof status !== "string" || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    const order = await OrderModel.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const allowedTransitions: Record<string, string[]> = {
      pending: ["processing"],
      processing: ["shipped"],
      shipped: ["delivered"],
    };

    if (!allowedTransitions[order.status]?.includes(status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot change order status from ${order.status} to ${status}.`,
      });
    }

    const updatedOrder = await OrderModel.findOneAndUpdate(
      {
        _id: orderId,
        status: order.status,
      },
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedOrder) {
      return res.status(409).json({
        success: false,
        message: "Order status has changed. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully.",
      data: updatedOrder,
    });
  } catch (error) {
    console.error("Order status update error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while updating order status.",
    });
  }
};

export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const allowedQueryParams = [
      "page",
      "limit",
      "status",
      "customerId",
      "sort",
    ];

    const queryKeys = Object.keys(req.query);

    const hasExtraParams = queryKeys.some(
      (key) => !allowedQueryParams.includes(key),
    );

    if (hasExtraParams) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters.",
      });
    }

    const pageValue = Number(req.query.page ?? 1);
    const limitValue = Number(req.query.limit ?? 10);

    const paginationResult = pagination(pageValue, limitValue);

    if (!paginationResult.success) {
      return res.status(400).json({
        success: false,
        message: paginationResult.message,
      });
    }

    const { page, limit, skip } = paginationResult.data;

    const status = req.query.status;
    const customerId = req.query.customerId;
    const sort = req.query.sort ?? "newest";

    if (
      status !== undefined &&
      (typeof status !== "string" ||
        !orderStatuses.includes(status as (typeof orderStatuses)[number]))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    if (
      customerId !== undefined &&
      (typeof customerId !== "string" ||
        !mongoose.isObjectIdOrHexString(customerId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    if (typeof sort !== "string" || !["newest", "oldest"].includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "Sort must be newest or oldest.",
      });
    }

    const filter: Record<string, unknown> = {};

    if (status) {
      filter.status = status;
    }

    if (customerId) {
      filter.customer = new mongoose.Types.ObjectId(customerId);
    }

    const sortOrder = sort === "newest" ? -1 : 1;

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .select("-__v")
        .populate("customer", "name email")
        .sort({ createdAt: sortOrder, _id: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalOrders / limit);

    return res.status(200).json({
      success: true,
      data: orders,
      pagination: {
        totalOrders,
        currentPage: page,
        totalPages,
        limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Get all orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};
