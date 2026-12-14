import { Link } from "react-router-dom";
import { Code2, Database, QrCode, Radio, ShieldCheck, Ticket } from "lucide-react";

function AboutUs() {
  const highlights = [
    {
      icon: Radio,
      title: "Giữ ghế real-time (Socket.IO)",
      desc: "Đồng bộ trạng thái ghế đang chọn giữa nhiều người dùng theo thời gian thực với bộ đếm giữ chỗ 10 phút.",
    },
    {
      icon: QrCode,
      title: "Thanh toán VietQR & Vé QR điện tử",
      desc: "Tạo mã VietQR động theo từng đơn hàng, đối soát trạng thái phía backend và cấp mã QR vé điện tử check-in.",
    },
    {
      icon: Database,
      title: "Kiến trúc Full-stack MERN",
      desc: "Frontend React 19 + Tailwind CSS kết hợp Express, MongoDB/Mongoose, JWT Auth và tích hợp dữ liệu phim TMDB.",
    },
    {
      icon: ShieldCheck,
      title: "Kiểm soát xung đột đặt vé",
      desc: "Backend tính giá vé chuẩn theo loại ghế (Thường, VIP, Ghế đôi) và khóa trùng lặp ghế trước khi phát hành vé.",
    },
  ];

  return (
    <div className="min-h-screen px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Hero */}
        <section className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-7 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            Giới thiệu dự án
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            TicketFlix - Nền tảng đặt vé xem phim trực tuyến
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-white/75 sm:text-base">
            TicketFlix là nền tảng đặt vé xem phim trực tuyến được xây dựng nhằm mang đến trải nghiệm đặt vé rạp chiếu phim hiện đại: tra cứu lịch chiếu, chọn ghế theo thời gian thực, thanh toán VietQR và quản lý vé điện tử.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/movie"
              className="inline-flex items-center gap-2 rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              <Ticket className="h-4 w-4" />
              Khám phá phim đang chiếu
            </Link>
            <a
              href="https://github.com/nhocbinhbo99/Book_Ticket_Movies"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-[#2B3444] bg-white/5 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
            >
              <Code2 className="h-4 w-4 text-[#F6C453]" />
              Mã nguồn trên GitHub
            </a>
          </div>
        </section>

        {/* Architecture & Features */}
        <section className="grid gap-4 sm:grid-cols-2">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-white/70">{item.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Contact CTA */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold">Thông tin liên hệ & Hỗ trợ</h2>
            <p className="mt-1 text-sm text-white/70">
              Email:{" "}
              <a
                href="mailto:congblade92@gmail.com"
                className="font-medium text-[#F6C453] hover:underline"
              >
                congblade92@gmail.com
              </a>{" "}
              · Quận Gò Vấp, TP. Hồ Chí Minh
            </p>
          </div>
          <Link
            to="/contact"
            className="rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            Liên hệ ngay
          </Link>
        </section>
      </div>
    </div>
  );
}

export default AboutUs;
