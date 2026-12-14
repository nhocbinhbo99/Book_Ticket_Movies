import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, QrCode, Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getMyBookings, getStoredAuthToken } from "../services/bookings";

const paymentMethodLabel = {
  vietqr: "VietQR (Chuyển khoản 24/7)",
  momo: "MoMo",
  zalopay: "Ví điện tử (Demo)",
  visa: "Thẻ quốc tế (Demo)",
};

const statusLabel = {
  PAID: "Đã thanh toán",
  PENDING: "Đang chờ thanh toán",
  CANCELLED: "Đã hủy",
};

const formatCurrency = (amount = 0) =>
  `${Number(amount || 0).toLocaleString("vi-VN")}đ`;

const formatDateTime = (value) => {
  if (!value) return "Chưa cập nhật";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa cập nhật";

  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getShowtimeParts = (ticket) => {
  const { showtime } = ticket;
  if (!showtime?.startTime) {
    return { dateLabel: "Chưa cập nhật", timeLabel: "" };
  }

  const start = new Date(showtime.startTime);
  const end = showtime.endTime ? new Date(showtime.endTime) : null;

  if (Number.isNaN(start.getTime())) {
    return { dateLabel: "Chưa cập nhật", timeLabel: "" };
  }

  const dateLabel = start.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const startLabel = start.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endLabel =
    end && !Number.isNaN(end.getTime())
      ? end.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  return {
    dateLabel,
    timeLabel: `${startLabel}${endLabel ? ` - ${endLabel}` : ""}`,
  };
};

const formatShowtime = (ticket) => {
  const { dateLabel, timeLabel } = getShowtimeParts(ticket);
  return timeLabel ? `${dateLabel}, ${timeLabel}` : dateLabel;
};

const getSeatsList = (ticket) => {
  const selectedSeats = Array.isArray(ticket.selectedSeats)
    ? ticket.selectedSeats
    : [];
  return selectedSeats.length
    ? selectedSeats
    : (ticket.seats || []).map((seat) => seat.seatCode).filter(Boolean);
};

function Tickets() {
  const navigate = useNavigate();
  const { token, loading: authLoading } = useAuth();
  const authToken = token || getStoredAuthToken();
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    if (authLoading) return undefined;

    if (!authToken) {
      setTickets([]);
      setIsLoading(false);
      setError("");
      setAuthRequired(true);
      return undefined;
    }

    setAuthRequired(false);
    let ignore = false;

    const fetchTickets = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await getMyBookings(authToken);
        if (!ignore) {
          setTickets(Array.isArray(data?.bookings) ? data.bookings : []);
        }
      } catch (err) {
        if (!ignore) {
          const message =
            err.status === 401 || err.code === "AUTH_REQUIRED"
              ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
              : err.message || "Không thể tải danh sách vé của bạn.";
          setError(message);
          setAuthRequired(err.status === 401 || err.code === "AUTH_REQUIRED");
          setTickets([]);
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    fetchTickets();

    return () => {
      ignore = true;
    };
  }, [authLoading, authToken]);

  const openTicketDetail = (ticket) => {
    const { dateLabel, timeLabel } = getShowtimeParts(ticket);

    navigate("/my-ticket-detail", {
      state: {
        ...ticket,
        showtimeDate: dateLabel,
        showtimeTime: timeLabel,
        selectedSeats: ticket.selectedSeats || [],
        seatDetails: ticket.seats || [],
        totalPrice: ticket.totalAmount || ticket.totalPrice || 0,
      },
    });
  };

  if (authLoading || isLoading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-6 pt-28 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-[#F6C453] border-t-transparent" />
          <p className="text-sm text-white/70">Đang tải danh sách vé đã đặt…</p>
        </div>
      </div>
    );
  }

  if ((!authLoading && !authToken) || authRequired) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-28 text-white sm:px-6">
        <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <Ticket className="h-7 w-7" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            Quản lý đặt vé
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            Vui lòng đăng nhập để xem vé
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-white/65">
            {error || "Đăng nhập vào tài khoản TicketFlix để tra cứu lịch sử đặt vé và mã QR check-in tại rạp."}
          </p>
          <button
            type="button"
            onClick={() => navigate("/account")}
            className="mt-6 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            Đăng nhập / Đăng ký
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-24 text-white sm:px-6">
      <header className="mb-8 rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
          Quản lý đặt vé
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-4xl">Vé của tôi</h1>
        <p className="mt-2 text-sm text-white/65">
          Danh sách vé điện tử đã đặt kèm mã QR check-in tại quầy vé.
        </p>
      </header>

      {error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-sm text-red-100">
          {error}
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <Ticket className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold sm:text-2xl">Bạn chưa đặt vé nào</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/65">
            Khi bạn hoàn tất đặt vé, mã vé điện tử và thông tin suất chiếu sẽ được lưu tại đây.
          </p>
          <button
            type="button"
            onClick={() => navigate("/movie?status=now")}
            className="mt-6 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            Khám phá phim đang chiếu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {tickets.map((ticket) => {
            const status =
              statusLabel[ticket.status] || ticket.status || "Chưa cập nhật";
            const seatList = getSeatsList(ticket);
            const isPaid = ticket.status === "PAID";

            return (
              <article
                key={ticket.id || ticket.orderCode}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#2B3444] bg-[#171D29] transition hover:border-[#F6C453]/50"
              >
                <div>
                  <div className="border-b border-dashed border-[#2B3444] bg-[#0D1017]/50 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F6C453]">
                          Mã vé: {ticket.orderCode || "TF-PENDING"}
                        </p>
                        <h2 className="mt-1.5 line-clamp-2 text-xl font-bold text-white">
                          {ticket.movieTitle || "Chưa có tên phim"}
                        </h2>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                          isPaid
                            ? "border border-emerald-400/25 bg-[#0D1017]/80 text-emerald-300"
                            : "border border-amber-400/25 bg-[#0D1017]/80 text-amber-300"
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3.5 p-5 text-sm">
                    <div className="flex items-start gap-2.5 text-white/80">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
                      <div>
                        <span className="font-semibold text-white">
                          {ticket.cinemaName || "Rạp TicketFlix"}
                        </span>
                        {ticket.roomName ? ` · ${ticket.roomName}` : ""}
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 text-white/80">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
                      <span>{formatShowtime(ticket)}</span>
                    </div>

                    <div className="pt-1">
                      <p className="mb-1.5 text-xs text-white/55">Ghế đã đặt</p>
                      <div className="flex flex-wrap gap-1.5">
                        {seatList.length > 0 ? (
                          seatList.map((seatCode) => (
                            <span
                              key={seatCode}
                              className="rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs font-semibold tabular-nums text-white"
                            >
                              {seatCode}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-white/50">Chưa có</span>
                        )}
                      </div>
                    </div>

                    <TicketRow
                      label="Phương thức"
                      value={
                        paymentMethodLabel[ticket.paymentMethod] ||
                        ticket.paymentMethod ||
                        "VietQR"
                      }
                    />
                    <TicketRow
                      label="Thời gian đặt"
                      value={formatDateTime(ticket.createdAt)}
                    />
                  </div>
                </div>

                <div className="border-t border-[#2B3444] bg-[#0D1017]/40 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm text-white/60">Tổng thanh toán</span>
                    <span className="text-xl font-bold text-[#F6C453]">
                      {formatCurrency(ticket.totalAmount || ticket.totalPrice)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openTicketDetail(ticket)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F6C453] px-5 py-2.5 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
                  >
                    <QrCode className="h-4 w-4" />
                    <span>Xem mã QR & Chi tiết vé</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TicketRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 text-xs sm:text-sm">
      <span className="text-white/55">{label}</span>
      <span className="max-w-[240px] text-right font-medium text-white">
        {value}
      </span>
    </div>
  );
}

export default Tickets;
