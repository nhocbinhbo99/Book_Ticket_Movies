**TicketFlix** là dự án xây dựng hệ thống đặt vé xem phim trực tuyến hiện đại, đầy đủ tính năng, phục vụ cho Bài tập lớn cuối kỳ môn học phát triển giao diện Web với React. Dự án tích hợp các công nghệ mới nhất như React 19, Tailwind CSS v4, và kết nối cổng thanh toán trực tuyến ví điện tử MoMo.

 **Link Deploy chính thức:** [ticketflix.me](https://ticketflix.me)

---

##  Các Tính Năng Nổi Bật

###  Giao Diện Người Dùng (Frontend)
- **Trang chủ sống động**: Banner trình chiếu các phim hot, tích hợp hiệu ứng ánh sáng động (LightRays) tương tác với di chuyển chuột.
- **Tìm kiếm & Bộ lọc nâng cao**: Tìm phim nhanh chóng theo từ khóa, lọc theo thể loại, ngày chiếu hoặc trạng thái phim.
- **Chi tiết phim chi tiết**: Cung cấp đầy đủ thông tin từ nội dung, dàn diễn viên (Cast), điểm đánh giá từ cộng đồng và trailer trực quan từ YouTube.
- **Trang đặt vé chuyên nghiệp**: Sơ đồ ghế ngồi trực quan phân chia theo các hạng ghế (Standard, VIP, Double) cùng trạng thái ghế theo thời gian thực.
- **Danh sách phim yêu thích**: Lưu trữ và quản lý danh sách các bộ phim yêu thích của từng cá nhân.
- **Bảo mật & Xác thực**: Đăng ký, đăng nhập tài khoản bằng JWT. Hỗ trợ đăng nhập nhanh qua Google OAuth 2.0.
- **Lịch sử & Chi tiết vé đặt**: Xem danh sách vé đã mua kèm theo mã vạch (Barcode) định danh phục vụ check-in tại quầy.

###  Máy Chủ & Xử Lý Dữ Liệu (Backend)
- **Kiến trúc MVC**: Hệ thống mã nguồn sạch sẽ, tách biệt rõ ràng giữa Routes, Controllers, Models, Middlewares và Services.
- **Tích hợp Ví MoMo (Sandbox)**: Quy trình tạo đơn hàng, callback (webhook) và kiểm tra trạng thái thanh toán từ MoMo hoàn chỉnh và bảo mật.
- **Bảo mật tối đa**: Mã hóa mật khẩu người dùng với `bcryptjs`, quản lý phiên đăng nhập an toàn bằng JWT.
- **Giới hạn yêu cầu (Rate Limiting)**: Chống Spam API thanh toán và tra cứu thông tin với `express-rate-limit`.

---

##  Công Nghệ Sử Dụng

### Frontend
- **Framework chính**: React 19 (Sử dụng Vite để khởi tạo dự án nhanh)
- **Định tuyến (Routing)**: React Router v7
- **Giao diện & Styling**: Tailwind CSS, Shadcn UI, Base UI, Lucide React (Icons)
- **Hiệu ứng & Hoạt ảnh**: Framer Motion, Motion
- **Xác thực**: Google OAuth (`@react-oauth/google`)

### Backend
- **Nền tảng**: Node.js & Express
- **Cơ sở dữ liệu**: MongoDB & Mongoose ODM
- **Xác thực & Mã hóa**: JSON Web Token (JWT) & BcryptJS
- **Gửi Email**: Nodemailer & EmailJS
- **Giám sát & Log**: Morgan

---

## 📂 Cấu Trúc Dự Án

Dự án được chia làm 2 phần độc lập:
- `/frontend`: Mã nguồn giao diện React
- `/backend`: Mã nguồn server Express và kết nối cơ sở dữ liệu

```text
Book_Ticket_Movies/
├── backend/
│   ├── src/
│   │   ├── config/          # Cấu hình DB và các kết nối
│   │   ├── controllers/     # Logic xử lý API
│   │   ├── middleware/      # Kiểm tra quyền, xác thực JWT, rate limits
│   │   ├── models/          # Các schema cơ sở dữ liệu MongoDB
│   │   ├── routes/          # Các endpoint API định tuyến
│   │   ├── seed/            # Scripts nạp dữ liệu mẫu
│   │   ├── services/        # Logic nghiệp vụ bổ sung
│   │   └── server.js        # File khởi động Server chính
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/          # Hình ảnh, font chữ tĩnh
│   │   ├── components/      # UI Components dùng chung (Header, Footer, Seat,...)
│   │   ├── context/         # Quản lý state toàn cục
│   │   ├── pages/           # Các trang chính (Home, MovieDetail, Booking, Account,...)
│   │   ├── services/        # Gọi API đến TMDB và Backend
│   │   ├── utils/           # Helper functions
│   │   ├── App.jsx          # Cấu hình router & layout chính
│   │   └── main.jsx
│   ├── .env.development
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

##  Hướng Dẫn Cài Đặt và Chạy Local

### 1. Chuẩn Bị
- Đã cài đặt **Node.js** (Khuyến nghị phiên bản 18 trở lên).
- Tài khoản cơ sở dữ liệu **MongoDB Atlas** hoặc cài đặt MongoDB cục bộ.
- Tài khoản phát triển **The Movie Database (TMDB)** để lấy API Key.

### 2. Cài Đặt Backend
Di chuyển vào thư mục backend và cài đặt các dependencies:
```bash
cd backend
npm install
```

#### Nạp Dữ Liệu Mẫu (Seeding Data)
Hãy chạy các lệnh sau để khởi tạo dữ liệu mẫu cho hệ thống:
```bash
# Nạp danh sách rạp chiếu và phòng chiếu
npm run seed:cinemas

# Nạp suất chiếu mẫu
npm run seed:showtimes
```

#### Khởi Chạy Backend
Chạy server ở chế độ phát triển (Development mode với Nodemon):
```bash
npm run dev
```
Server backend sẽ chạy tại: `http://localhost:5001`

---

### 3. Cài Đặt Frontend
Di chuyển vào thư mục frontend và cài đặt các dependencies:
```bash
cd ../frontend
npm install
```

Tạo file `.env.development` trong thư mục `frontend/` và điền cấu hình API của bạn:
```env
VITE_API_KEY=your_tmdb_api_key_here
VITE_IMG_URL=https://image.tmdb.org/t/p/w500
VITE_API_BASE_URL=http://localhost:5001
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here.apps.googleusercontent.com
```

#### Khởi Chạy Frontend
Chạy ứng dụng React bằng Vite:
```bash
npm run dev
```

