import type { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import InventoryMovementModel from "../models/InventoryMovement.js";
import { pagination } from "../utils/pagination.js";

export const getProductInventoryMovements = async (
  req: Request,
  res: Response,
) => {
  try {
    const productId = req.params.id;

    if (!productId || !mongoose.isObjectIdOrHexString(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const requestedPage = Number(req.query.page ?? 1);
    const requestedLimit = Number(req.query.limit ?? 10);

    const paginationResult = pagination(requestedPage, requestedLimit);

    if (!paginationResult.success) {
      return res.status(400).json({
        success: false,
        message: paginationResult.message,
      });
    }

    const { page, limit, skip } = paginationResult.data;
    const product = await Product.findById(productId).select("_id name sku");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const filter = {
      product: product._id,
    };

    const [movements, totalRecords] = await Promise.all([
      InventoryMovementModel.find(filter)
        .populate("performedBy", "name")
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      InventoryMovementModel.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalRecords / limit);

    return res.status(200).json({
      success: true,
      data: movements,
      pagination: {
        totalRecords,
        currentPage: page,
        totalPages,
        limit,
      },
    });
  } catch (error) {
    console.error("Inventory movement history error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred while fetching inventory history.",
    });
  }
};
