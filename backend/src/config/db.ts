import mongoose from "mongoose";
import { env } from "./env.js";

const MONGO_URI = env.MONGO_URI;

if (!MONGO_URI) {
  throw new Error("MONGO_URI is not defined in .env");
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    if (error instanceof Error) {
      console.error(`Database connection error: ${error.message}`);
    } else {
      console.error("Unknown database connection error", error);
    }
    process.exit(1);
  }
};

export default connectDB;
