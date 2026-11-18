import logo from "../assets/logo.png";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="mt-10 border-t border-[#2B3444] bg-[#0D1017] text-gray-300">
      {/* TOP */}
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-10 md:flex-row">
        {/* LOGO + DESC */}
        <div className="md:w-1/3">
          <div className="mb-4 flex items-center gap-3">
            <img src={logo} alt="TicketFlix" className="h-14 w-14 object-contain" />
            <span className="text-2xl font-semibold text-white">
              TicketFlix
            </span>
          </div>
          <p className="text-sm leading-6 text-gray-400">
            Nền tảng đặt vé xem phim trực tuyến với sơ đồ ghế real-time, thanh toán VietQR và vé điện tử QR tiện lợi.
          </p>
        </div>

        {/* COLUMNS */}
        <div className="grid grid-cols-2 gap-8 md:w-2/3 md:grid-cols-3">
          {/* GIỚI THIỆU */}
          <div>
            <h3 className="mb-3 font-semibold text-[#F6C453]">
              Giới thiệu
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="transition hover:text-[#F6C453]">Về TicketFlix</Link></li>
              <li><Link to="/movie" className="transition hover:text-[#F6C453]">Danh sách phim</Link></li>
              <li><Link to="/news" className="transition hover:text-[#F6C453]">Tin điện ảnh</Link></li>
            </ul>
          </div>

          {/* HỖ TRỢ */}
          <div>
            <h3 className="mb-3 font-semibold text-[#F6C453]">
              Hỗ trợ
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/help" className="transition hover:text-[#F6C453]">Trung tâm trợ giúp</Link></li>
              <li><Link to="/contact" className="transition hover:text-[#F6C453]">Liên hệ</Link></li>
              <li><Link to="/faq" className="transition hover:text-[#F6C453]">Câu hỏi thường gặp</Link></li>
            </ul>
          </div>

          {/* ĐIỀU KHOẢN */}
          <div>
            <h3 className="mb-3 font-semibold text-[#F6C453]">
              Điều khoản
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/terms" className="transition hover:text-[#F6C453]">Điều khoản sử dụng</Link></li>
              <li><Link to="/privacy" className="transition hover:text-[#F6C453]">Chính sách bảo mật</Link></li>
              <li><Link to="/payment-policy" className="transition hover:text-[#F6C453]">Quy định thanh toán</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {/* CONTACT + REPO */}
      <div className="border-t border-[#2B3444]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-sm md:flex-row">
          <div>
            <span className="text-[#F6C453]">Địa chỉ:</span> Quận Gò Vấp, TP.HCM
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://github.com/nhocbinhbo99/Book_Ticket_Movies"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-[#2B3444] bg-[#171D29] px-4 py-1.5 text-xs font-medium text-white transition hover:border-[#F6C453] hover:text-[#F6C453]"
            >
              GitHub · nhocbinhbo99
            </a>
          </div>

          <div>
            <span className="text-[#F6C453]">Email:</span> support@ticketflix.vn
          </div>
        </div>
      </div>

      {/* BOTTOM */}
      <div className="pb-5 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} TicketFlix · Portfolio project by nhocbinhbo99
      </div>
    </footer>
  );
}

export default Footer;
