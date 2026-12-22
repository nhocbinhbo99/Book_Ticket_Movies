# TicketFlix - Nền tảng đặt vé xem phim trực tuyến

**TicketFlix** là ứng dụng web full-stack (MERN + Socket.IO) cho phép người dùng tra cứu phim đang chiếu / sắp chiếu, xem lịch chiếu theo ngày, chọn ghế theo thời gian thực, thanh toán qua **VietQR (Napas 247)** và nhận **vé điện tử kèm mã QR**.

**Link Deploy chính thức:** [ticketflix.me](https://ticketflix.me)

> Đồ án học tập môn **ReactJS** - được nâng cấp và hoàn thiện bởi **Hoàng Phước Thành Công** ([nhocbinhbo99](https://github.com/nhocbinhbo99/Book_Ticket_Movies)).

---

## Tính năng chính

- **Khám phá & Tìm kiếm phim:** Tích hợp dữ liệu TMDB theo thời gian thực, phân loại *Đang chiếu / Sắp chiếu / Yêu thích / Gợi ý*, lọc theo thể loại và tìm kiếm nhanh ngay trên thanh điều hướng.
- **Đặt vé & Giữ ghế Real-time (Socket.IO):**
  - Tự động sinh và quản lý suất chiếu theo phòng chiếu, rạp và sơ đồ ghế (Thường, VIP, Ghế đôi).
  - Đồng bộ trạng thái ghế đang giữ giữa nhiều người dùng qua Socket.IO (`seat:hold`, `seat:unhold`, `seat:sold`) với thời gian giữ chỗ **10 phút**.
- **Thanh toán VietQR & Đối soát Backend:**
  - Khởi tạo đơn hàng `PENDING` ở backend với giá vé được tính chuẩn xác phía server.
  - Tạo mã QR chuyển khoản chuẩn Napas 247 (`img.vietqr.io`) kèm thông tin ngân hàng, nội dung chuyển khoản và đồng hồ đếm ngược giữ ghế.
  - Xác nhận thanh toán, kiểm tra xung đột ghế, phát hành vé `PAID` và sinh **mã QR vé điện tử** (`qrcode`).
- **Tài khoản & Vé của tôi:** Đăng ký / đăng nhập (JWT + bcrypt), đăng nhập Google OAuth, quản lý danh sách phim yêu thích và xem lại mã QR vé đã đặt.

---

## Công nghệ sử dụng

| Tầng | Công nghệ |
|---|---|
| **Frontend** | React 19, Vite 7, React Router 7, Tailwind CSS, Lucide Icons, Framer Motion, Socket.IO Client |
| **Backend** | Node.js, Express 4, MongoDB (Mongoose 9), Socket.IO, JWT, bcryptjs, QRCode, Express Rate Limit |
| **Dịch vụ ngoài** | TMDB API (dữ liệu phim), VietQR (`img.vietqr.io`), Google OAuth |

---

## Cấu trúc thư mục

```text
Book_Ticket_Movies/
├── backend/
│   ├── data/                # Dữ liệu mẫu sơ đồ phòng chiếu
│   ├── seed/                # Script seed phim, rạp, suất chiếu, tài khoản
│   ├── src/
│   │   ├── config/          # Kết nối MongoDB
│   │   ├── controllers/     # Logic Auth, Movies, Showtimes, Bookings, Payment (VietQR)
│   │   ├── middleware/      # Xác thực JWT
│   │   ├── models/          # Mongoose Schemas (User, Movie, Showtime, Booking, Ticket...)
│   │   ├── routes/          # Express API routes
│   │   ├── services/        # Room layout & showtime generation services
│   │   └── server.js        # Entry point + Socket.IO seat-hold server
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Header, Footer, Banner, SeatRealtime, PaymentPopup...
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Home, Movie, MovieDetail, TiketBooking, PaymentPage, MyTicketDetail, SupportPages...
│   │   ├── services/        # API clients (auth, movies, showtimes, bookings, paymentService)
│   │   └── App.jsx
│   └── package.json
├── CHANGELOG.md
└── README.md
```

---

## Hướng dẫn cài đặt & chạy Local

### 1. Clone repository

```bash
git clone https://github.com/nhocbinhbo99/Book_Ticket_Movies.git
cd Book_Ticket_Movies
```

### 2. Cài đặt & cấu hình Backend

```bash
cd backend
npm install
cp .env.example .env
```

Cập nhật các biến môi trường trong `backend/.env`:

```env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
VIETQR_BANK_ID=MB
VIETQR_BANK_NAME=MB Bank (Quân Đội)
VIETQR_ACCOUNT_NO=0901234567
VIETQR_ACCOUNT_NAME=TICKETFLIX CINEMA
```

Chạy backend:

```bash
npm run dev
```

*(Tuỳ chọn)* Seed dữ liệu mẫu:

```bash
npm run seed:cinemas
npm run seed:showtimes
```

### 3. Cài đặt & chạy Frontend

```bash
cd ../frontend
npm install
```

Tạo `frontend/.env` với cấu hình:

```env
VITE_API_KEY=your_tmdb_api_key
VITE_IMG_URL=https://image.tmdb.org/t/p/w500
VITE_API_BASE_URL=http://localhost:5001
VITE_SOCKET_URL=http://localhost:5001
```

Chạy frontend:

```bash
npm run dev
```

Truy cập ứng dụng tại `http://localhost:5173`.
