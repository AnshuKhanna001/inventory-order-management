import "dotenv/config";
import mongoose from "mongoose";
import Customer from "../models/Customer.js";
import { hashPassword, normalizeEmail } from "../utils/authUtils.js";

const createAdmin = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!mongoUri || !name || !email || !password) {
      throw new Error("Required environment variables are missing.");
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      throw new Error("Password must be at least 8 characters and no more than 72 UTF-8 bytes.");
    }

    await mongoose.connect(mongoUri);

    const normalizedEmail = normalizeEmail(email);

    const existingAdmin = await Customer.findOne({
      email: normalizedEmail,
    });

    if (existingAdmin) {
      throw new Error("An account with this email already exists.");
    }

    const hashedPassword = await hashPassword(password);

    const admin = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin created successfully:", {
      id: admin._id.toString(),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    });
  } catch (error) {
    console.error("Admin creation failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

await createAdmin();