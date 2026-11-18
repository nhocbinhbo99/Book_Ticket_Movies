# Changelog — TicketFlix Portfolio Upgrade

## [2026-11-19] — Đổi mới toàn diện hệ thống UI/UX (Cinema Design System)

- **Typography & Global Tokens (`index.html`, `index.css`):** Tích hợp font **Be Vietnam Pro** chuẩn tiếng Việt, thiết lập bảng màu rạp chiếu phim đồng nhất (`#0D1017` nền chính, `#171D29` thẻ/surface, `#2B3444` viền, `#F6C453` điểm nhấn vàng kim).
- **Floating Support Widget (`FloatingContact.jsx`):** Thay thế nút nổi tím neon + emoji `💬` bằng menu trợ giúp tối giản (`Headset`, `HelpCircle`, `MessageSquare`, `Mail`) dẫn trực tiếp tới `/help`, `/faq`, `/contact` và tránh đè lên thanh thanh toán mobile.
- **Chi tiết phim (`MovieDetail.jsx`):** Sửa lỗi hiển thị ngân sách/doanh thu USD của TMDB bị gắn nhầm đơn vị `₫` (chuyển sang định dạng USD `$` chuẩn xác và ẩn khi chưa công bố); thay toàn bộ emoji tab (`📖`, `🎭`, `💬`, `🎬`, `🎥`, `⭐`) và nút gradient vàng-đỏ bằng hệ icon `lucide-react` (`FileText`, `Users`, `MessageSquare`, `Film`, `User`, `Star`, `Play`).
- **Danh sách phim & Yêu thích (`Movie.jsx`, `Favorites.jsx`):** Chuẩn hóa card phim, bộ lọc, trạng thái rỗng (bỏ emoji `🤍`, `💔`, `🎬` và theme hồng neon rời rạc), loại bỏ cấu trúc `<button>` lồng trong `<Link>`.
- **Vé của tôi & Chi tiết vé (`Tickets.jsx`, `MyTicketDetail.jsx`, `PaymentResult.jsx`):** Thiết kế lại giao diện vé điện tử dạng thẻ boarding pass có đường cắt vé, khôi phục danh sách chip ghế đã đặt, chuẩn hóa toàn bộ nhãn tiếng Việt (bỏ `"My Tickets"`, `"Screen"`, `"BookingFlix"`, sửa `"Xuất chiếu"` → `"Suất chiếu"`).
- **Hồ sơ cá nhân & Tài khoản (`ProfilePage.jsx`, `Account.jsx`):** Thay thế toàn bộ 12+ emoji và các mảng màu neon xanh/tím/hồng bằng icon `lucide-react` và bảng màu `#0D1017` / `#171D29` / `#F6C453`; đạt **0 lỗi / 0 cảnh báo ESLint** trên toàn bộ frontend.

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
