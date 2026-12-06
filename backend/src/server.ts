import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import authRouter from "./routes/authRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import adminOrderRouter from "./routes/adminOrderRouter.js";
import { authLimiter } from "./middleware/rateLimiter.js";
import cors from "cors";
import { env } from "./config/env.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";
import swaggerUi from "swagger-ui-express";
import { swaggerPublicDocument } from "./config/swaggerPublic.js";
import { swaggerAdminDocument } from "./config/swaggerAdmin.js";

const PORT = env.PORT;

const app = express();
app.use(
  cors({
    origin: env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
  });
});

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRouter);
app.use("/api/admin/orders", adminOrderRouter);
app.use(
  "/api-docs/public",
  swaggerUi.serveFiles(swaggerPublicDocument),
  swaggerUi.setup(swaggerPublicDocument),
);

app.use(
  "/api-docs/admin",
  swaggerUi.serveFiles(swaggerAdminDocument),
  swaggerUi.setup(swaggerAdminDocument),
);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
  });
});

app.use(errorMiddleware);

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
