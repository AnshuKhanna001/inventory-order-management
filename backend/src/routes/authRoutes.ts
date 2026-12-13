import { Router } from "express";
import { userLogin, userRegistration } from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import Customer from "../models/Customer.js";

const authRouter = Router();

authRouter.post("/register", userRegistration);
authRouter.post("/login", userLogin);
authRouter.get("/me", authMiddleware, async (req, res) => {
  try {
    const customer = await Customer.findById(req.customerId).select(
      "_id name email role"
    );

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication account.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        role: customer.role,
      },
    });
  } catch (error) {
    console.error("Get authenticated customer error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch authenticated customer.",
    });
  }
});

export default authRouter;
