import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import authRouter from "./routes/authRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import adminOrderRouter from "./routes/adminOrderRouter.js";

const PORT = process.env.PORT

const app = express();
app.use(express.json());


app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/products", productRoutes);
app.use("/api/orders",orderRouter);
app.use("/api/admin/orders", adminOrderRouter);

try {
  await connectDB();
  app.listen(PORT, async () => {
    console.log(`App is running on PORT ${PORT}`);
  });
} catch (error) {
  if (error instanceof Error) {
    console.error(`Database connection error: ${error.message}`);
  } else {
    console.error("Unknown database connection error", error);
  }
  process.exit(1);
}
