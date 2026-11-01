import type { Request, Response } from "express";
import Customer from "../models/Customer.js";
import mongoose from "mongoose";
import { validateRegistration } from "../validators/authValidator.js";
import {
  normalizeName,
  normalizeEmail,
  hashPassword,
} from "../utils/authUtils.js";

export const userRegistration = async (req: Request, res: Response) => {
  try {
    const userDetail = req.body;

    const validation = validateRegistration(userDetail);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const {
      name: rawName,
      email: rawEmail,
      password: plainPassword,
    } = validation.data;

    const name = normalizeName(rawName);
    const email = normalizeEmail(rawEmail);

    const emailExists = await Customer.exists({ email });

    if (emailExists) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    const password = await hashPassword(plainPassword);

    const registration = await Customer.create({
      name,
      email,
      password,
    });

    return res.status(201).json({
      success: true,
      data: {
        id: registration._id,
        name: registration.name,
        email: registration.email,
      },
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        success: false,
        error: "Validation Error",
        message: "One or more customer fields are invalid.",
      });
    }

    // Handle duplicate key error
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
        message: `A customer with that ${duplicateField} already exists.`,
      });
    }

    console.error("Error creating customer:", error);

    return res.status(500).json({
      success: false,
      error: "Server Error",
      message: "An unexpected error occurred while creating the customer.",
    });
  }
};
