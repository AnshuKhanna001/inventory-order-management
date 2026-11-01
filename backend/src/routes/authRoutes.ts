import { Router } from "express";
import { userRegistration } from "../controllers/authController.js";

const authRouter = Router();


authRouter.post("/register",userRegistration);


export default authRouter;
