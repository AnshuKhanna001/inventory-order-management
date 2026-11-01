import { Router } from "express";
import { userLogin, userRegistration } from "../controllers/authController.js";

const authRouter = Router();

authRouter.post("/register", userRegistration);
authRouter.post("/login", userLogin);

export default authRouter;
