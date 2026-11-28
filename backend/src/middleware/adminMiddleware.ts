import type { Request, Response, NextFunction } from "express";
import Customer from "../models/Customer.js";

export const adminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const customerId = req.customerId;

    if (!customerId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
    }

    const customer = await Customer.findById(customerId).select("role");

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication account.",
      });
    }

    if (customer.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access is required.",
      });
    }

    return next();
  } catch (error) {
    console.error("Admin middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "An unexpected authorization error occurred.",
    });
  }
};