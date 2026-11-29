import type { Request, Response } from "express";
import Product from "../models/Product.js";
import mongoose from "mongoose";
import { pagination } from "../utils/pagination.js";
import InventoryMovementModel from "../models/InventoryMovement.js";

const allowedFields = [
  "name",
  "description",
  "price",
  "costPrice",
  "category",
  "lowStockThreshold",
] as const;

export const createProduct = async (req: Request, res: Response) => {
  let session: mongoose.ClientSession | undefined;

  try {
    const productDetail = req.body;

    if (
      !productDetail ||
      typeof productDetail !== "object" ||
      Array.isArray(productDetail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object.",
      });
    }

    const allowedFields = [
      "name",
      "sku",
      "description",
      "price",
      "costPrice",
      "stock",
      "category",
      "lowStockThreshold",
    ];

    const unknownFields = Object.keys(productDetail).filter(
      (field) => !allowedFields.includes(field),
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Request contains unsupported fields.",
        fields: unknownFields,
      });
    }

    const errors: string[] = [];

    if (typeof productDetail.name !== "string" || !productDetail.name.trim()) {
      errors.push("Name is required.");
    }

    if (typeof productDetail.sku !== "string" || !productDetail.sku.trim()) {
      errors.push("SKU is required.");
    }

    if (
      typeof productDetail.category !== "string" ||
      !productDetail.category.trim()
    ) {
      errors.push("Category is required.");
    }

    if (
      typeof productDetail.price !== "number" ||
      !Number.isFinite(productDetail.price) ||
      productDetail.price < 0
    ) {
      errors.push("Price must be a valid non-negative number.");
    }

    if (
      productDetail.costPrice !== undefined &&
      (typeof productDetail.costPrice !== "number" ||
        !Number.isFinite(productDetail.costPrice) ||
        productDetail.costPrice < 0)
    ) {
      errors.push("Cost price must be a valid non-negative number.");
    }

    if (
      productDetail.stock !== undefined &&
      (!Number.isSafeInteger(productDetail.stock) || productDetail.stock < 0)
    ) {
      errors.push("Stock must be a non-negative integer.");
    }

    if (
      productDetail.lowStockThreshold !== undefined &&
      (!Number.isSafeInteger(productDetail.lowStockThreshold) ||
        productDetail.lowStockThreshold < 0)
    ) {
      errors.push("Low stock threshold must be a non-negative integer.");
    }

    if (
      productDetail.description !== undefined &&
      typeof productDetail.description !== "string"
    ) {
      errors.push("Description must be a string.");
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors,
      });
    }

    const activeSession = await mongoose.startSession();
    session = activeSession;

    const newProduct = await activeSession.withTransaction(async () => {
      const createdProduct = await Product.create(
        [
          {
            name: productDetail.name,
            sku: productDetail.sku,
            stock: productDetail.stock,
            category: productDetail.category,
            costPrice: productDetail.costPrice,
            price: productDetail.price,
            lowStockThreshold: productDetail.lowStockThreshold,
            description: productDetail.description,
          },
        ],
        { session: activeSession },
      );

      const product = createdProduct[0];
      if (!product) {
        throw new Error("Failed to create product.");
      }

      if (product.stock > 0) {
        await InventoryMovementModel.create(
          [
            {
              product: product._id,
              type: "initial_stock",
              quantity: product.stock,
              previousStock: 0,
              newStock: product.stock,
              performedBy: new mongoose.Types.ObjectId(req.customerId),
            },
          ],
          { session: activeSession },
        );
      }

      return product;
    });

    return res.status(201).json({
      success: true,
      data: newProduct,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        error: "Validation Error",
        message: error.message,
      });
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      const keyValue =
        "keyValue" in error &&
        typeof error.keyValue === "object" &&
        error.keyValue !== null
          ? error.keyValue
          : {};

      const duplicateField = Object.keys(keyValue)[0] ?? "field";

      return res.status(409).json({
        success: false,
        error: "Duplicate Value Error",
        message: `A product with that ${duplicateField} already exists.`,
      });
    }

    console.error("Error creating product:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while creating the product.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

export const getProducts = async (req: Request, res: Response) => {
  try {
    const rawPage = req.query.page;
    const rawLimit = req.query.limit;
    const search = req.query.search;

    if (
      (rawPage !== undefined && typeof rawPage !== "string") ||
      (rawLimit !== undefined && typeof rawLimit !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Page and limit must be single values.",
      });
    }

    const page = rawPage === undefined ? 1 : Number(rawPage);
    const requestedLimit = rawLimit === undefined ? 10 : Number(rawLimit);

    const response = pagination(page, requestedLimit);

    if (!response.success) {
      return res.status(400).json({
        success: false,
        message: response.message,
      });
    }

    const queryFilter: mongoose.QueryFilter<typeof Product> = {
      isActive: true,
    };

    if (typeof search === "string" && search.trim() !== "") {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const searchRegex = { $regex: escapedSearch, $options: "i" };
      queryFilter.$or = [{ name: searchRegex }, { sku: searchRegex }];
    }

    const totalProducts = await Product.countDocuments(queryFilter);

    const products = await Product.find(queryFilter)
      .sort({ _id: 1 })
      .skip(response.data.skip)
      .limit(response.data.limit);

    const totalPages = Math.ceil(totalProducts / response.data.limit);

    return res.status(200).json({
      success: true,
      pagination: {
        currentPage: response.data.page,
        limit: response.data.limit,
        totalProducts,
        totalPages,
        hasNextPage: response.data.page < totalPages,
        hasPreviousPage: response.data.page > 1 && totalPages > 0,
      },
      result: products,
    });
  } catch (error) {
    console.error("Error fetching  product:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while fetching products.",
    });
  }
};

export const getProductById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: id,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }
    return res.status(200).json({
      success: true,
      result: product,
    });
  } catch (error) {
    console.error("Error fetching  product:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while fetching the product.",
    });
  }
};

export const updateProductById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const productDetail = req.body;
    const updates: Record<string, unknown> = {};

    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    if (
      productDetail === null ||
      typeof productDetail !== "object" ||
      Array.isArray(productDetail)
    ) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const unknownFields = Object.keys(req.body).filter(
      (field) =>
        !allowedFields.includes(field as (typeof allowedFields)[number]),
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Request contains unsupported fields.",
        fields: unknownFields,
      });
    }

    for (const field of allowedFields) {
      if (Object.hasOwn(productDetail, field)) {
        updates[field] = productDetail[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: id, isActive: true },
      updates,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }
    return res.status(200).json({
      success: true,
      result: updatedProduct,
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        error: "Validation Error",
        message: error.message,
      });
    }
    console.error("Error updating  product:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while updating the product.",
    });
  }
};

export const deleteProductById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const deletedProduct = await Product.findOneAndUpdate(
      { _id: id, isActive: true },
      { isActive: false },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!deletedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deactivated successfully",
      result: deletedProduct,
    });
  } catch (error) {
    console.error("Error deleting product:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while deleting the product.",
    });
  }
};

export const adjustProductStock = async (req: Request, res: Response) => {
  let session: mongoose.ClientSession | undefined;

  try {
    const customerId = req.customerId;
    const productId = req.params.id;
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object.",
      });
    }

    const allowedFields = ["quantity", "reason"];

    const unknownFields = Object.keys(body).filter(
      (field) => !allowedFields.includes(field),
    );

    if (unknownFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Request contains unsupported fields.",
        fields: unknownFields,
      });
    }

    const { quantity, reason } = body;

    if (!customerId || !mongoose.isObjectIdOrHexString(customerId)) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    if (!productId || !mongoose.isObjectIdOrHexString(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (
      typeof quantity !== "number" ||
      !Number.isSafeInteger(quantity) ||
      quantity === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a non-zero integer.",
      });
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "A reason is required and must not exceed 500 characters.",
      });
    }

    const customerObjectId = new mongoose.Types.ObjectId(customerId);

    const activeSession = await mongoose.startSession();
    session = activeSession;

    const result = await activeSession.withTransaction(async () => {
      const product = await Product.findOne({
        _id: productId,
        isActive: true,
      }).session(activeSession);

      if (!product) {
        return { type: "notFound" as const };
      }

      const previousStock = product.stock;
      const newStock = previousStock + quantity;

      if (newStock < 0) {
        return { type: "insufficientStock" as const };
      }

      if (!Number.isSafeInteger(newStock)) {
        return { type: "invalidStock" as const };
      }

      const stockUpdate = await Product.updateOne(
        {
          _id: productId,
          stock: previousStock,
          isActive: true,
        },
        {
          $inc: {
            stock: quantity,
          },
        },
        {
          session: activeSession,
        },
      );

      if (stockUpdate.matchedCount !== 1) {
        throw new Error("Product stock changed during adjustment.");
      }

      const movementRecords = [
        {
          product: product._id,
          type: "adjustment" as const,
          quantity,
          previousStock,
          newStock,
          performedBy: customerObjectId,
          reason: reason.trim(),
        },
      ];

      await InventoryMovementModel.insertMany(movementRecords, {
        session: activeSession,
      });

      const updatedProduct =
        await Product.findById(productId).session(activeSession);

      return {
        type: "success" as const,
        product: updatedProduct,
      };
    });

    if (result?.type === "notFound") {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (result?.type === "insufficientStock") {
      return res.status(409).json({
        success: false,
        message: "Insufficient stock for this adjustment.",
      });
    }

    if (result?.type === "invalidStock") {
      return res.status(400).json({
        success: false,
        message: "Resulting stock exceeds the allowed integer range.",
      });
    }

    if (!result || result.type !== "success") {
      throw new Error("Inventory adjustment failed.");
    }

    return res.status(200).json({
      success: true,
      message: "Inventory adjusted successfully.",
      data: result.product,
    });
  } catch (error) {
    console.error("Inventory adjustment error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while adjusting inventory.",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};
