import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  CreditCard,
  HelpCircle,
  Mail,
  MapPin,
  ShieldCheck,
  Ticket,
} from "lucide-react";

function PageShell({ badge, title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#0D1017] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            {badge}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-4xl">{title}</h1>
          {subtitle && (
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">
              {subtitle}
            </p>
          )}
        </header>
        <div className="space-y-6">{children}</div>
      </div>
    </div>
  );
}

export function HelpPage() {
  const guides = [
    {
      icon: Ticket,
      title: "1. Chọn phim và suất chiếu",
      desc: "Truy cập trang Danh sách phim hoặc trang chủ, chọn phim đang chiếu và nhấn Đặt vé để xem lịch chiếu theo ngày và phòng.",
    },
    {
      icon: HelpCircle,
      title: "2. Chọn ghế real-time",
      desc: "Ghế bạn chọn sẽ được hệ thống giữ tạm trong 10 phút qua Socket.IO để tránh trùng lặp với người dùng khác.",
    },
    {
      icon: CreditCard,
      title: "3. Thanh toán qua VietQR",
      desc: "Mở ứng dụng ngân hàng để quét mã VietQR theo đúng số tiền và mã đơn hàng, sau đó xác nhận để nhận mã QR vé điện tử ngay lập tức.",
    },
    {
      icon: ShieldCheck,
      title: "4. Kiểm tra vé đã đặt",
      desc: "Vào mục Vé của tôi trên thanh điều hướng để xem lại lịch sử đặt vé và mã QR check-in tại rạp.",
    },
  ];

  return (
    <PageShell
      badge="Trung tâm trợ giúp"
      title="Hướng dẫn đặt vé trên TicketFlix"
      subtitle="Quy trình đặt vé trực tuyến nhanh chóng, minh bạch và giữ ghế theo thời gian thực."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {guides.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-[#2B3444] bg-[#171D29] p-5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F6C453]/15 text-[#F6C453]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-white/70">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6">
        <div>
          <h2 className="text-lg font-semibold">Vẫn cần hỗ trợ thêm?</h2>
          <p className="mt-1 text-sm text-white/70">
            Xem các câu hỏi thường gặp hoặc gửi yêu cầu trực tiếp cho chúng tôi.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/faq"
            className="rounded-xl border border-[#2B3444] bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            Xem FAQ
          </Link>
          <Link
            to="/contact"
            className="rounded-xl bg-[#F6C453] px-4 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            Liên hệ hỗ trợ
          </Link>
        </div>
      </div>
    </PageShell>
  );
}

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);
  const faqs = [
    {
      q: "Ghế được giữ trong bao lâu khi tôi đang thanh toán?",
      a: "Hệ thống giữ ghế tạm thời trong vòng 10 phút kể từ lúc bạn chọn ghế hoặc khởi tạo mã VietQR. Nếu quá thời gian này, ghế sẽ tự động mở lại cho khách hàng khác.",
    },
    {
      q: "Tôi có cần đăng nhập để đặt vé không?",
      a: "Có. Bạn cần đăng nhập để hệ thống lưu vé vào tài khoản, xuất mã QR check-in và hiển thị lịch sử giao dịch trong mục Vé của tôi.",
    },
    {
      q: "Thanh toán VietQR hoạt động như thế nào?",
      a: "Hệ thống tạo mã QR chuẩn Napas 247 với sẵn số tiền và nội dung chuyển khoản theo mã đơn hàng (TF...). Sau khi chuyển khoản và xác nhận, vé điện tử kèm mã QR sẽ được cấp ngay.",
    },
    {
      q: "Tôi có thể xem lại mã QR vé ở đâu?",
      a: "Bạn có thể truy cập mục Vé của tôi trên thanh menu và chọn chi tiết vé để xem mã QR bất kỳ lúc nào.",
    },
  ];

  return (
    <PageShell
      badge="FAQ"
      title="Câu hỏi thường gặp"
      subtitle="Giải đáp nhanh các thắc mắc phổ biến về đặt vé, giữ ghế và thanh toán."
    >
      <div className="space-y-3">
        {faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.q}
              className="overflow-hidden rounded-2xl border border-[#2B3444] bg-[#171D29]"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold transition hover:bg-white/5"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#F6C453] transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#2B3444] px-5 py-4 text-sm leading-6 text-white/75">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    setSubmitted(true);
    setForm({ name: "", email: "", message: "" });
  };

  return (
    <PageShell
      badge="Liên hệ"
      title="Kết nối với TicketFlix"
      subtitle="Gửi góp ý, báo lỗi hoặc liên hệ trao đổi về dự án."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6">
          <h2 className="text-xl font-semibold">Thông tin liên hệ</h2>
          <div className="space-y-3 text-sm text-white/80">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
              <span>Email hỗ trợ: support@ticketflix.vn</span>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
              <span>Địa chỉ: Quận Gò Vấp, TP. Hồ Chí Minh</span>
            </div>
          </div>
          <div className="border-t border-[#2B3444] pt-4 text-sm text-white/65">
            Dự án cá nhân phát triển bởi{" "}
            <a
              href="https://github.com/nhocbinhbo99/Book_Ticket_Movies"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#F6C453] hover:underline"
            >
              github.com/nhocbinhbo99
            </a>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6"
        >
          <h2 className="text-xl font-semibold">Gửi tin nhắn</h2>
          {submitted ? (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Đã ghi nhận phản hồi!</p>
                <p className="mt-1 text-emerald-200/80">
                  Cảm ơn bạn đã liên hệ. Chúng tôi sẽ phản hồi qua email trong thời gian sớm nhất.
                </p>
              </div>
            </div>
          ) : null}

          <div>
            <label htmlFor="contact-name" className="mb-1.5 block text-sm text-white/75">
              Họ và tên
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Nguyễn Văn A"
              className="w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-4 py-2.5 text-sm text-white outline-none focus:border-[#F6C453]"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="mb-1.5 block text-sm text-white/75">
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="ban@example.com"
              className="w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-4 py-2.5 text-sm text-white outline-none focus:border-[#F6C453]"
            />
          </div>

          <div>
            <label htmlFor="contact-msg" className="mb-1.5 block text-sm text-white/75">
              Nội dung
            </label>
            <textarea
              id="contact-msg"
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              placeholder="Nhập nội dung cần hỗ trợ..."
              className="w-full rounded-xl border border-[#2B3444] bg-[#0D1017] px-4 py-2.5 text-sm text-white outline-none focus:border-[#F6C453]"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#F6C453] px-5 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            Gửi tin nhắn
          </button>
        </form>
      </div>
    </PageShell>
  );
}

export function TermsPage() {
  return (
    <PageShell
      badge="Pháp lý"
      title="Điều khoản sử dụng"
      subtitle="Quy định chung khi sử dụng nền tảng đặt vé trực tuyến TicketFlix."
    >
      <div className="space-y-5 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 text-sm leading-7 text-white/80">
        <section>
          <h2 className="text-lg font-semibold text-white">1. Phạm vi dịch vụ</h2>
          <p className="mt-1">
            TicketFlix cung cấp công cụ tra cứu lịch chiếu, chọn ghế theo thời gian thực và đặt vé xem phim trực tuyến.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">2. Trách nhiệm tài khoản</h2>
          <p className="mt-1">
            Người dùng chịu trách nhiệm bảo mật thông tin đăng nhập và kiểm tra kỹ tên phim, ngày giờ chiếu, rạp và vị trí ghế trước khi xác nhận thanh toán.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">3. Thời gian giữ ghế</h2>
          <p className="mt-1">
            Ghế đã chọn được giữ tạm tối đa 10 phút. Đơn hàng chưa hoàn tất thanh toán sau thời gian này sẽ tự động hủy để giải phóng ghế.
          </p>
        </section>
      </div>
    </PageShell>
  );
}

export function PrivacyPage() {
  return (
    <PageShell
      badge="Bảo mật"
      title="Chính sách bảo mật"
      subtitle="Cách TicketFlix thu thập, sử dụng và bảo vệ thông tin cá nhân của bạn."
    >
      <div className="space-y-5 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 text-sm leading-7 text-white/80">
        <section>
          <h2 className="text-lg font-semibold text-white">1. Dữ liệu thu thập</h2>
          <p className="mt-1">
            Chúng tôi chỉ lưu trữ thông tin cần thiết để xác thực tài khoản và xuất vé điện tử: họ tên, email, số điện thoại (nếu có) và lịch sử đặt vé.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">2. Bảo vệ mật khẩu & phiên đăng nhập</h2>
          <p className="mt-1">
            Mật khẩu được băm một chiều bằng bcrypt trước khi lưu trữ. Phiên làm việc được xác thực bằng JSON Web Token (JWT).
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">3. Liên hệ về quyền riêng tư</h2>
          <p className="mt-1">
            Mọi yêu cầu chỉnh sửa hoặc xóa dữ liệu tài khoản vui lòng gửi về email{" "}
            <span className="font-semibold text-[#F6C453]">support@ticketflix.vn</span>.
          </p>
        </section>
      </div>
    </PageShell>
  );
}

export function PaymentPolicyPage() {
  return (
    <PageShell
      badge="Thanh toán"
      title="Quy định thanh toán"
      subtitle="Thông tin về phương thức thanh toán, đối soát đơn hàng và quy định vé điện tử."
    >
      <div className="space-y-5 rounded-2xl border border-[#2B3444] bg-[#171D29] p-6 text-sm leading-7 text-white/80">
        <section>
          <h2 className="text-lg font-semibold text-white">1. Phương thức hỗ trợ</h2>
          <p className="mt-1">
            TicketFlix hỗ trợ thanh toán qua mã VietQR (chuẩn Napas 247) và các phương thức mô phỏng (ví điện tử, thẻ quốc tế) phục vụ kiểm thử luồng đặt vé.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">2. Xác nhận giao dịch & xuất vé</h2>
          <p className="mt-1">
            Sau khi thanh toán được xác nhận, hệ thống khóa ghế vĩnh viễn cho suất chiếu đó và cấp mã QR vé điện tử duy nhất cho từng đơn hàng.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">3. Chính sách hoàn / đổi vé</h2>
          <p className="mt-1">
            Vé đã xuất thành công không hỗ trợ hoàn hủy trực tuyến sau khi giao dịch hoàn tất. Vui lòng kiểm tra kỹ thông tin suất chiếu trước khi thanh toán.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
