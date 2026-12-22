import emailjs from "@emailjs/nodejs";

const EMAILJS_SERVICE_ID = "service_ff12r76";
const EMAILJS_TEMPLATE_ID = "template_wuuw3vd";
const EMAILJS_PUBLIC_KEY = "lVCKZxrge7eRFt03I";
const EMAILJS_PRIVATE_KEY = "lwgZ9bWXe2W21P-XhcSt3";

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const sendEmail = async (options) => {
  console.log("📧 Đang chuẩn bị gửi email đến:", options.email);

  // HTML Template
  const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #071226; color: #ffffff; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 40px auto; background: linear-gradient(to bottom right, #0b1630, #12305d); border: 1px solid rgba(234, 179, 8, 0.3); border-radius: 16px; overflow: hidden; box-shadow: 0 4px 30px rgba(0,0,0,0.5); }
        .header { background-color: #0c1830; padding: 24px; text-align: center; border-bottom: 2px solid #eab308; }
        .header h1 { margin: 0; color: #eab308; font-size: 28px; letter-spacing: 2px; }
        .content { padding: 32px 24px; line-height: 1.6; color: #e2e8f0; }
        .otp-box { text-align: center; margin: 32px 0; }
        .otp-code { display: inline-block; background-color: rgba(255, 255, 255, 0.1); border: 2px dashed #eab308; padding: 16px 32px; font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #eab308; border-radius: 12px; }
        .footer { background-color: #050b17; padding: 16px; text-align: center; font-size: 14px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h1>TICKETFLIX</h1></div>
        <div class="content">
          <h2 style="color: #ffffff;">Yêu cầu Đặt Lại Mật Khẩu</h2>
          <p>Chào bạn,</p>
          <p>Chúng tôi nhận được yêu cầu khôi phục mật khẩu cho tài khoản TicketFlix của bạn. Vui lòng sử dụng mã OTP gồm 6 chữ số dưới đây để hoàn tất quá trình thiết lập mật khẩu mới.</p>
          <div class="otp-box"><div class="otp-code">${options.otp}</div></div>
          <p style="color: #fca5a5; font-size: 14px; text-align: center;">⚠️ Mã OTP này chỉ có hiệu lực trong vòng 15 phút.</p>
          <p>Nếu bạn không thực hiện yêu cầu này, xin vui lòng bỏ qua email này hoặc liên hệ ngay với bộ phận hỗ trợ của TicketFlix để bảo đảm an toàn cho tài khoản của bạn.</p>
          <br />
          <p>Trân trọng,<br><strong style="color: #eab308; font-size: 16px;">Đội ngũ TicketFlix Support</strong></p>
        </div>
        <div class="footer"><p>&copy; ${new Date().getFullYear()} TicketFlix. All rights reserved.</p></div>
      </div>
    </body>
    </html>
  `;

  const templateParams = {
    to_email: options.email,
    subject: "TicketFlix - Khôi Phục Mật Khẩu Khách Hàng",
    html_message: htmlTemplate
  };

  try {
    const response = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      {
        publicKey: EMAILJS_PUBLIC_KEY,
        privateKey: EMAILJS_PRIVATE_KEY,
      }
    );

    console.log("✅ Email đã gửi SIÊU MƯỢT qua EmailJS SDK đến:", options.email, "Status:", response.status);
  } catch (error) {
    console.error("❌ Lỗi gửi email qua EmailJS:", error);
    // Throw error with clean message
    throw new Error(error.text || error.message || "Lỗi không xác định từ EmailJS");
  }
};

export const sendContactEmail = async ({ name, email, message }) => {
  const targetEmail = process.env.SUPPORT_EMAIL || "congblade92@gmail.com";
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessageHtml = escapeHtml(message).replace(/\r?\n/g, "<br />");

  const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #071226; color: #ffffff; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 32px auto; background: #0b1630; border: 1px solid rgba(246, 196, 83, 0.35); border-radius: 16px; overflow: hidden; }
        .header { background-color: #0c1830; padding: 20px 24px; border-bottom: 2px solid #F6C453; }
        .header h1 { margin: 0; color: #F6C453; font-size: 22px; letter-spacing: 1px; }
        .content { padding: 24px; line-height: 1.6; color: #e2e8f0; }
        .meta { margin: 0 0 16px; padding: 14px 16px; background: rgba(255, 255, 255, 0.05); border-radius: 10px; }
        .meta p { margin: 4px 0; }
        .msg-box { padding: 16px; background: rgba(255, 255, 255, 0.04); border-left: 3px solid #F6C453; border-radius: 8px; }
        .footer { background-color: #050b17; padding: 14px; text-align: center; font-size: 13px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h1>TICKETFLIX - LIEN HE HO TRO</h1></div>
        <div class="content">
          <div class="meta">
            <p><strong>Nguoi gui:</strong> ${safeName}</p>
            <p><strong>Email:</strong> <a href="mailto:${safeEmail}" style="color: #F6C453;">${safeEmail}</a></p>
          </div>
          <p style="margin: 0 0 8px;"><strong>Noi dung:</strong></p>
          <div class="msg-box">${safeMessageHtml}</div>
        </div>
        <div class="footer"><p>&copy; ${new Date().getFullYear()} TicketFlix Support</p></div>
      </div>
    </body>
    </html>
  `;

  const templateParams = {
    to_email: targetEmail,
    subject: `[TicketFlix Contact] Tin nhan moi tu ${name}`,
    html_message: htmlTemplate,
  };

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams, {
      publicKey: EMAILJS_PUBLIC_KEY,
      privateKey: EMAILJS_PRIVATE_KEY,
    });
  } catch (error) {
    throw new Error(error.text || error.message || "Lỗi không xác định từ EmailJS");
  }
};

export default sendEmail;
