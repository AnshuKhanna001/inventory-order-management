import { Router } from "express";
import { userLogin, userRegistration } from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const authRouter = Router();

authRouter.post("/register", userRegistration);
authRouter.post("/login", userLogin);
authRouter.get("/me", authMiddleware, (req, res) => {
  return res.status(200).json({
    success: true,
    customerId: req.customerId,
  });
});

export default authRouter;
