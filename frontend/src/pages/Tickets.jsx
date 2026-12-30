import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, QrCode, Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getMyBookings, getStoredAuthToken } from "../services/bookings";

const getShowtimeParts = (ticket, locale, updatingLabel) => {
  const { showtime } = ticket;
  if (!showtime?.startTime) {
    return { dateLabel: updatingLabel, timeLabel: "" };
  }

  const start = new Date(showtime.startTime);
  const end = showtime.endTime ? new Date(showtime.endTime) : null;

  if (Number.isNaN(start.getTime())) {
    return { dateLabel: updatingLabel, timeLabel: "" };
  }

  const dateLabel = start.toLocaleDateString(locale, {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const startLabel = start.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endLabel =
    end && !Number.isNaN(end.getTime())
      ? end.toLocaleTimeString(locale, {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  return {
    dateLabel,
    timeLabel: `${startLabel}${endLabel ? ` - ${endLabel}` : ""}`,
  };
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
  const {
    t,
    locale,
    formatCurrency,
    formatDateTime,
    translateStatus,
    translatePaymentMethod,
    localizeError,
  } = useLanguage();
  const authToken = token || getStoredAuthToken();
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorKeyOrMsg, setErrorKeyOrMsg] = useState("");
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    if (authLoading) return undefined;

    if (!authToken) {
      setTickets([]);
      setIsLoading(false);
      setErrorKeyOrMsg("");
      setAuthRequired(true);
      return undefined;
    }

    setAuthRequired(false);
    let ignore = false;

    const fetchTickets = async () => {
      setIsLoading(true);
      setErrorKeyOrMsg("");

      try {
        const data = await getMyBookings(authToken);
        if (!ignore) {
          setTickets(Array.isArray(data?.bookings) ? data.bookings : []);
        }
      } catch (err) {
        if (!ignore) {
          const isUnauth = err.status === 401 || err.code === "AUTH_REQUIRED";
          setErrorKeyOrMsg(
            isUnauth
              ? "SESSION_EXPIRED"
              : err.message || "LOAD_ERROR",
          );
          setAuthRequired(isUnauth);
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

  const resolvedError =
    errorKeyOrMsg === "SESSION_EXPIRED"
      ? t("tickets.sessionExpired")
      : errorKeyOrMsg === "LOAD_ERROR"
      ? t("tickets.loadError")
      : errorKeyOrMsg
      ? localizeError(errorKeyOrMsg, "tickets.loadError")
      : "";

  const formatShowtime = (ticket) => {
    const { dateLabel, timeLabel } = getShowtimeParts(
      ticket,
      locale,
      t("common.updating"),
    );
    return timeLabel ? `${dateLabel}, ${timeLabel}` : dateLabel;
  };

  const openTicketDetail = (ticket) => {
    const { dateLabel, timeLabel } = getShowtimeParts(
      ticket,
      locale,
      t("common.updating"),
    );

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
          <p className="text-sm text-white/70">{t("tickets.loading")}</p>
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
            {t("tickets.kicker")}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            {t("tickets.loginTitle")}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-white/65">
            {resolvedError || t("tickets.loginDesc")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/account")}
            className="mt-6 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            {t("header.authButton")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-24 text-white sm:px-6">
      <header className="mb-8 rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
          {t("tickets.kicker")}
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-4xl">
          {t("tickets.pageTitle")}
        </h1>
        <p className="mt-2 text-sm text-white/65">{t("tickets.pageSubtitle")}</p>
      </header>

      {resolvedError ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-sm text-red-100">
          {resolvedError}
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-[#F6C453] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <Ticket className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold sm:text-2xl">
            {t("tickets.emptyTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/65">
            {t("tickets.emptyDesc")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/movie?status=now")}
            className="mt-6 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
          >
            {t("tickets.exploreNow")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {tickets.map((ticket) => {
            const status = translateStatus(ticket.status);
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
                          {t("tickets.ticketCodePrefix")} {ticket.orderCode || "TF-PENDING"}
                        </p>
                        <h2 className="mt-1.5 line-clamp-2 text-xl font-bold text-white">
                          {ticket.movieTitle || t("tickets.defaultMovieTitle")}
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
                          {ticket.cinemaName || t("tickets.defaultCinema")}
                        </span>
                        {ticket.roomName ? ` · ${ticket.roomName}` : ""}
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 text-white/80">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#F6C453]" />
                      <span>{formatShowtime(ticket)}</span>
                    </div>

                    <div className="pt-1">
                      <p className="mb-1.5 text-xs text-white/55">
                        {t("tickets.bookedSeats")}
                      </p>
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
                          <span className="text-xs text-white/50">
                            {t("common.none")}
                          </span>
                        )}
                      </div>
                    </div>

                    <TicketRow
                      label={t("tickets.methodLabel")}
                      value={translatePaymentMethod(ticket.paymentMethod || "vietqr")}
                    />
                    <TicketRow
                      label={t("tickets.bookedAt")}
                      value={formatDateTime(ticket.createdAt, {
                        hour: "2-digit",
                        minute: "2-digit",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    />
                  </div>
                </div>

                <div className="border-t border-[#2B3444] bg-[#0D1017]/40 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-sm text-white/60">
                      {t("tickets.totalPayment")}
                    </span>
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
                    <span>{t("tickets.viewQrBtn")}</span>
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
