# Changelog — TicketFlix Portfolio Upgrade

## [2026-11-19] — Hoàn thiện luồng đặt vé, thanh toán VietQR & nâng cấp UI/UX

### Thanh toán VietQR & Vé điện tử QR (Backend & Frontend)
- Thay thế luồng MoMo Sandbox bằng **VietQR (Napas 247)** + đối soát đơn hàng phía backend:
  - `POST /api/payment/create-vietqr-order`: Kiểm tra xung đột ghế (DB + Socket `heldSeatsMap`), tính tổng tiền chuẩn phía server, tạo `Booking` trạng thái `PENDING` kèm mã QR thanh toán và thời hạn giữ ghế 10 phút.
  - `POST /api/payment/confirm-vietqr/:orderCode`: Xác thực chủ sở hữu & hạn giữ ghế, phát hành `Ticket` trạng thái `PAID`, sinh mã QR vé điện tử (`qrcode`), xóa ghế giữ tạm và phát sự kiện `seat:sold` qua Socket.IO.
  - `GET /api/payment/check-status/:orderId`: Hỗ trợ tra cứu theo cả `orderCode` và `momoOrderId`.
- Cập nhật `PaymentPage.jsx`, `PaymentPopup.jsx`, `MyTicketDetail.jsx`, `paymentService.js` hiển thị mã VietQR, thông tin chuyển khoản kèm nút sao chép, đồng hồ đếm ngược 10 phút và mã QR vé điện tử ngay sau khi xác nhận.

### Đặt vé & Chọn ghế Real-time (`TiketBooking.jsx`, `showtimesControllers.js`)
- Khắc phục lỗi Socket.IO bị ngắt và kết nối lại mỗi khi đổi suất chiếu; tách logic tải lịch chiếu khỏi trạng thái tải TMDB và bổ sung nút **Thử lại** khi lỗi.
- Bổ sung danh sách ghế đang được giữ (`heldSeats`) vào API `GET /api/showtimes/:showtimeId/seats`.
- Sửa triệt để lỗi tràn ngang trên mobile (`390px` → không còn cuộn ngang toàn trang), bổ sung thanh tóm tắt cố định ở đáy màn hình mobile và Việt hóa toàn bộ nhãn/trạng thái.

### Điều hướng, Trang hỗ trợ & Thương hiệu cá nhân
- Bổ sung `ScrollToTop` khi chuyển route; hỗ trợ query `?status=now|upcoming` cho trang `/movie` và sửa link "Xem tất cả" trên trang chủ.
- Tạo đầy đủ các trang hỗ trợ & pháp lý: `/help`, `/faq`, `/contact`, `/terms`, `/privacy`, `/payment-policy`; tách quy định thanh toán khỏi trang checkout `/payment`.
- Cập nhật `Header.jsx` (trạng thái đang tìm kiếm / không có kết quả, tự đóng & xóa state khi chuyển trang, `aria-label` & `aria-expanded` cho menu mobile).
- Cập nhật `Footer.jsx` và `AboutUs.jsx` theo thông tin dự án cá nhân của **nhocbinhbo99**, gỡ bỏ dữ liệu demo cũ (`adam@gmail.com`, mã sinh viên, ưu đãi hết hạn 2024, chữ/số giả lập).
- Tinh gọn giao diện trên `Banner.jsx`, `Home.jsx`, `Movie.jsx`, `MovieDetail.jsx`, `CinemaNews.jsx`, `Account.jsx` theo hệ màu thống nhất (`#0D1017`, `#171D29`, `#F6C453`), bỏ emoji trang trí dư thừa và lỗi lồng `<button>` trong `<Link>`.
