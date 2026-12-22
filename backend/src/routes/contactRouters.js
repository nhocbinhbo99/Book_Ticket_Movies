import express from "express";
import rateLimit from "express-rate-limit";
import { submitContactMessage } from "../controllers/contactControllers.js";

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.",
  },
});

router.post("/", contactLimiter, submitContactMessage);

export default router;
