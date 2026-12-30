import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, QrCode, Ticket } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function MyTicketDetail() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const {
    t,
    formatCurrency,
    translateSeatType,
    translatePaymentMethod,
  } = useLanguage();

  const ticket = state || {};

  const {
    movieTitle,
    poster,
    cinemaName,
    screenId,
    roomName,
    showtime,
    showtimeDate,
    showtimeTime,
    showtimeId,
    selectedSeats = [],
    seatDetails = [],
    totalPrice = 0,
    paymentMethod,
    orderCode,
    ticketQrDataUrl,
  } = ticket;

  const [qrCode, setQrCode] = useState(ticketQrDataUrl || null);
  const [qrLoading, setQrLoading] = useState(!ticketQrDataUrl);
  const [qrError, setQrError] = useState(false);

  useEffect(() => {
    if (ticketQrDataUrl) {
      setQrCode(ticketQrDataUrl);
      setQrLoading(false);
      return;
    }
    if (!orderCode) {
      setQrLoading(false);
      return;
    }

    const fetchQR = async () => {
      try {
        const token =
          localStorage.getItem("token") ||
          localStorage.getItem("authToken") ||
          "";
        const apiUrl =
          (import.meta.env.VITE_API_URL || "").replace(/\/$/, "") ||
          ((import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")
            ? `${(import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "")}/api`
            : "/api");
        const res = await fetch(`${apiUrl}/bookings/${orderCode}/qr`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = await res.json();
        if (res.ok && data.qr) {
          setQrCode(data.qr);
        } else {
          setQrError(true);
        }
      } catch {
        setQrError(true);
      } finally {
        setQrLoading(false);
      }
    };

    fetchQR();
  }, [orderCode, ticketQrDataUrl]);

  const displaySeatDetails =
    seatDetails.length > 0
      ? seatDetails
      : selectedSeats.map((seatCode) => ({ seatCode }));

  if (!state) {
    return (
      <div className="min-h-screen px-4 pt-24 text-white sm:px-6">
        <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center">
          <div className="w-full rounded-3xl border border-[#2B3444] bg-[#171D29] p-8 text-center">
            <Ticket className="mx-auto mb-3 h-10 w-10 text-[#F6C453]" />
            <h1 className="text-2xl font-bold sm:text-3xl">
              {t("ticketDetail.noDataTitle")}
            </h1>
            <p className="mt-2 text-sm text-white/65">
              {t("ticketDetail.noDataDesc")}
            </p>
            <button
              type="button"
              onClick={() => navigate("/ticket")}
              className="mt-6 rounded-xl bg-[#F6C453] px-6 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
            >
              {t("ticketDetail.goToTickets")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 pt-24 text-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#2B3444] bg-[#171D29] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
              {t("ticketDetail.kicker")}
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              {t("ticketDetail.pageTitle")}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/ticket")}
            className="inline-flex items-center gap-2 rounded-xl border border-[#2B3444] bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t("ticketDetail.backToList")}</span>
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                {t("ticketDetail.showtimeInfo")}
              </p>

              <div className="flex flex-col gap-6 md:flex-row">
                {poster ? (
                  <div className="shrink-0">
                    <img
                      src={`https://image.tmdb.org/t/p/w500${poster}`}
                      alt={movieTitle}
                      className="h-[260px] w-[180px] rounded-2xl object-cover shadow-xl"
                    />
                  </div>
                ) : null}

                <div className="flex-1">
                  <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                    {movieTitle}
                  </h2>

                  <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                    <InfoCard
                      label={t("ticketDetail.cinema")}
                      value={cinemaName}
                      fallback={t("common.updating")}
                    />
                    <InfoCard
                      label={t("ticketDetail.room")}
                      value={roomName}
                      fallback={t("common.updating")}
                    />
                    <InfoCard
                      label={t("ticketDetail.date")}
                      value={showtimeDate}
                      fallback={t("common.updating")}
                    />
                    <InfoCard
                      label={t("ticketDetail.showtime")}
                      value={showtimeTime || showtime}
                      fallback={t("common.updating")}
                    />
                  </div>

                  <div className="mt-5 rounded-2xl border border-[#2B3444] bg-[#0D1017]/60 p-4">
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-white/60">
                      {t("ticketDetail.bookedSeats")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {displaySeatDetails.map((seat) => (
                        <span
                          key={seat.seatCode}
                          className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold tabular-nums text-white"
                        >
                          {seat.seatCode}
                          {seat.seatType ? ` · ${translateSeatType(seat.seatType)}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* QR E-Ticket Card */}
            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                {t("ticketDetail.qrSectionTitle")}
              </p>

              <div className="rounded-2xl border border-dashed border-[#F6C453]/40 bg-[#0D1017] p-6">
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
                  <div className="text-center sm:text-left">
                    <p className="text-xs text-white/55">{t("ticketDetail.orderCode")}</p>
                    <p className="mt-1 text-2xl font-bold tracking-wide text-[#F6C453]">
                      {orderCode || "TF-VERIFIED"}
                    </p>

                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{t("ticketDetail.verifiedBadge")}</span>
                    </div>

                    <p className="mt-3 max-w-xs text-xs leading-5 text-white/60">
                      {t("ticketDetail.qrInstruction")}
                    </p>
                  </div>

                  <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-2xl bg-white p-3 shadow-lg">
                    {qrLoading ? (
                      <div className="h-full w-full animate-pulse rounded-xl bg-gray-200" />
                    ) : qrError || !qrCode ? (
                      <div className="text-center text-xs text-gray-600">
                        <QrCode className="mx-auto mb-1 h-8 w-8 text-gray-400" />
                        <span>
                          {t("ticketDetail.ticketCodeFallback", { code: orderCode })}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={qrCode}
                        alt={t("ticketDetail.qrAlt", { code: orderCode })}
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                {t("ticketDetail.txSummary")}
              </p>

              <div className="space-y-3.5 text-sm">
                <SummaryRow label={t("ticketDetail.movieName")} value={movieTitle} />
                <SummaryRow
                  label={t("payment.cinema")}
                  value={cinemaName || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.room")}
                  value={roomName || screenId || t("common.none")}
                />
                <SummaryRow
                  label={t("ticketDetail.date")}
                  value={showtimeDate || t("common.none")}
                />
                <SummaryRow
                  label={t("ticketDetail.showtime")}
                  value={showtimeTime || showtime || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.seatsLabel")}
                  value={selectedSeats.join(", ") || t("common.none")}
                />
                <SummaryRow
                  label={t("ticketDetail.quantity")}
                  value={t("common.seatsCount", { count: selectedSeats.length })}
                />
                <SummaryRow
                  label={t("tickets.methodLabel")}
                  value={translatePaymentMethod(paymentMethod || "vietqr")}
                />
                <SummaryRow
                  label={t("ticketDetail.orderIdLabel")}
                  value={orderCode || showtimeId || t("common.none")}
                />
              </div>

              <div className="my-5 border-t border-[#2B3444]" />

              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-white/75">
                  {t("tickets.totalPayment")}
                </span>
                <span className="text-2xl font-bold text-[#F6C453]">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                {t("ticketDetail.notesTitle")}
              </p>

              <ul className="space-y-2.5 text-xs leading-5 text-white/70 sm:text-sm">
                <li>• {t("ticketDetail.note1")}</li>
                <li>• {t("ticketDetail.note2")}</li>
                <li>
                  • {t("ticketDetail.note3Prefix")}{" "}
                  <a
                    href="mailto:congblade92@gmail.com"
                    className="text-[#F6C453] hover:underline"
                  >
                    congblade92@gmail.com
                  </a>
                  .
                </li>
              </ul>

              <div className="mt-6 grid gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="rounded-xl bg-[#F6C453] px-5 py-3 text-sm font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
                >
                  {t("payment.goHome")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value, fallback }) {
  return (
    <div className="rounded-2xl border border-[#2B3444] bg-[#0D1017]/60 p-3.5">
      <p className="text-xs text-white/55">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value || fallback}</p>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-white/55">{label}</span>
      <span className="max-w-[180px] text-right font-medium text-white">
        {value}
      </span>
    </div>
  );
}
