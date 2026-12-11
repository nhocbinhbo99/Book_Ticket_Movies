import { sendContactEmail } from "../utils/sendEmail.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const submitContactMessage = async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";

  if (!name || name.length > 100) {
    return res.status(400).json({ message: "Vui lòng nhập họ tên hợp lệ (tối đa 100 ký tự)." });
  }
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({ message: "Vui lòng nhập địa chỉ email hợp lệ." });
  }
  if (!message || message.length > 2000) {
    return res.status(400).json({ message: "Vui lòng nhập nội dung (tối đa 2000 ký tự)." });
  }

  try {
    await sendContactEmail({ name, email, message });
    return res.status(200).json({
      message: "Đã gửi tin nhắn thành công. Chúng tôi sẽ phản hồi sớm nhất.",
    });
  } catch (error) {
    console.error("Failed to send contact message:", error.message);
    return res.status(500).json({
      message: "Không thể gửi tin nhắn lúc này. Vui lòng gửi trực tiếp tới congblade92@gmail.com.",
    });
  }
};
