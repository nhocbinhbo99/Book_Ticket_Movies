import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Clock, Copy, QrCode, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { createBooking, getStoredAuthToken } from "../services/bookings";
import {
  confirmVietQROrder,
  createVietQROrder,
} from "../services/paymentService";

function formatRemaining(ms) {
  if (ms <= 0) return "00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export default function PaymentPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { token, user, loading: authLoading } = useAuth();
  const { t, formatCurrency, translatePaymentMethod, localizeError } = useLanguage();
  const authToken = token || getStoredAuthToken();

  const booking = state || {};

  const {
    movieTitle,
    poster,
    cinemaName,
    cinemaId,
    screenId,
    roomName,
    showtime,
    showtimeDate,
    showtimeTime,
    showtimeId,
    selectedSeats = [],
    seatDetails = [],
    totalPrice = 0,
    paymentMethod = "vietqr",
  } = booking;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreatingQR, setIsCreatingQR] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [vietqrOrder, setVietqrOrder] = useState(null);
  const [copiedField, setCopiedField] = useState("");
  const [remainingMs, setRemainingMs] = useState(10 * 60 * 1000);
  const hasInitializedQrRef = useRef(false);

  const methodDisplay = translatePaymentMethod(paymentMethod);

  const initVietQROrder = useCallback(async () => {
    if (!authToken || !showtimeId || selectedSeats.length === 0) return;
    setIsCreatingQR(true);
    setBookingError("");

    try {
      const order = await createVietQROrder(
        {
          showtimeId,
          movieTitle,
          cinemaId,
          cinemaName,
          screenId,
          roomName,
          selectedSeats,
          seats: seatDetails,
          paymentMethod: "vietqr",
          customerName: user?.fullName,
          email: user?.email,
          phone: user?.phone,
        },
        authToken,
      );
      setVietqrOrder(order);
    } catch (error) {
      setBookingError(
        localizeError(error.message, "payment.createQrError"),
      );
    } finally {
      setIsCreatingQR(false);
    }
  }, [
    authToken,
    showtimeId,
    selectedSeats,
    movieTitle,
    cinemaId,
    cinemaName,
    screenId,
    roomName,
    seatDetails,
    user?.fullName,
    user?.email,
    user?.phone,
    localizeError,
  ]);

  useEffect(() => {
    if (
      state &&
      !authLoading &&
      authToken &&
      paymentMethod === "vietqr" &&
      !vietqrOrder &&
      !hasInitializedQrRef.current
    ) {
      hasInitializedQrRef.current = true;
      initVietQROrder();
    }
  }, [state, authLoading, authToken, paymentMethod, vietqrOrder, initVietQROrder]);

  useEffect(() => {
    if (!vietqrOrder?.expiresAt) return undefined;
    const target = new Date(vietqrOrder.expiresAt).getTime();

    const updateTimer = () => {
      setRemainingMs(Math.max(0, target - Date.now()));
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [vietqrOrder?.expiresAt]);

  const handleCopy = (label, value) => {
    navigator.clipboard?.writeText(String(value || ""));
    setCopiedField(label);
    setTimeout(() => setCopiedField(""), 1800);
  };

  const handleCompletePayment = async () => {
    if (!authToken) {
      setBookingError(t("payment.loginRequiredTitle"));
      return;
    }

    setIsSubmitting(true);
    setBookingError("");

    try {
      if (paymentMethod === "vietqr") {
        if (!vietqrOrder?.orderCode) {
          await initVietQROrder();
          return;
        }
        const confirmed = await confirmVietQROrder(
          vietqrOrder.orderCode,
          authToken,
        );

        navigate("/my-ticket-detail", {
          state: {
            ...state,
            ...confirmed,
            poster,
            paymentMethod: "vietqr",
            selectedSeats: confirmed.selectedSeats || selectedSeats,
            seatDetails: confirmed.seats || seatDetails,
            totalPrice: confirmed.totalAmount ?? totalPrice,
            ticketQrDataUrl: confirmed.ticketQrDataUrl,
          },
        });
        return;
      }

      // Demo flow for card / e-wallet
      const result = await createBooking(
        {
          showtimeId,
          movieTitle,
          cinemaId,
          cinemaName,
          screenId,
          roomName,
          selectedSeats,
          seats: seatDetails,
          totalPrice,
          paymentMethod,
          customerName: user?.fullName,
          email: user?.email,
          phone: user?.phone,
        },
        authToken,
      );
      const savedBooking = result.booking || {};

      navigate("/my-ticket-detail", {
        state: {
          ...state,
          ...savedBooking,
          poster,
          paymentMethod,
          selectedSeats: savedBooking.selectedSeats || selectedSeats,
          seatDetails: savedBooking.seats || seatDetails,
          totalPrice: savedBooking.totalPrice ?? totalPrice,
          ticketQrDataUrl: savedBooking.ticketQrDataUrl,
        },
      });
    } catch (error) {
      const soldSeats = error.payload?.soldSeats;
      setBookingError(
        error.status === 401 || error.code === "AUTH_REQUIRED"
          ? t("payment.loginRequiredTitle")
          : soldSeats?.length
          ? t("payment.seatsTakenError", { seats: soldSeats.join(", ") })
          : localizeError(error.message, "payment.completePaymentError"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-white">
        <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl">
          <h1 className="text-3xl font-bold">{t("payment.noDataTitle")}</h1>
          <p className="mt-3 text-white/70">{t("payment.noDataDesc")}</p>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-6 rounded-2xl bg-white px-6 py-3 font-semibold text-[#4F46E5] transition hover:scale-[1.02]"
          >
            {t("payment.goHome")}
          </button>
        </div>
      </div>
    );
  }

  if (!authLoading && !authToken) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-white">
        <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl">
          <h1 className="text-3xl font-bold">{t("payment.loginRequiredTitle")}</h1>
          <p className="mt-3 text-white/70">{t("payment.loginRequiredDesc")}</p>
          <button
            type="button"
            onClick={() => navigate("/account")}
            className="mt-6 rounded-2xl bg-white px-6 py-3 font-semibold text-[#4F46E5] transition hover:scale-[1.02]"
          >
            {t("header.authButton")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Header */}
        <div className="mb-8 rounded-[28px] border border-white/10 bg-gradient-to-r from-[#1b2033] via-[#151a2c] to-[#0f1322] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
          <p className="text-sm uppercase tracking-[0.35em] text-white/40">
            {t("payment.pageKicker")}
          </p>
          <h1 className="mt-2 text-4xl font-bold">{t("payment.pageTitle")}</h1>
          <p className="mt-2 text-white/60">{t("payment.pageSubtitle")}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left */}
          <div className="space-y-6 lg:col-span-2">
            {/* Movie + ticket info */}
            <div className="rounded-[28px] border border-white/10 bg-[#111624] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.28)]">
              <p className="mb-5 text-sm uppercase tracking-[0.3em] text-white/40">
                {t("payment.ticketInfo")}
              </p>

              <div className="flex flex-col gap-6 md:flex-row">
                <div className="shrink-0">
                  {poster ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w500${poster}`}
                      alt={movieTitle}
                      className="h-[280px] w-[190px] rounded-[24px] object-cover shadow-xl"
                    />
                  ) : (
                    <div className="flex h-[280px] w-[190px] items-center justify-center rounded-[24px] bg-white/10 text-white/50">
                      {t("common.noImage")}
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <h2 className="text-3xl font-bold uppercase leading-snug">
                    {movieTitle}
                  </h2>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <InfoCard
                      label={t("payment.roomCode")}
                      value={screenId}
                      fallback={t("common.none")}
                    />
                    <InfoCard
                      label={t("payment.cinema")}
                      value={cinemaName}
                      fallback={t("common.none")}
                    />
                    <InfoCard
                      label={t("payment.cinemaCode")}
                      value={cinemaId}
                      fallback={t("common.none")}
                    />
                    <InfoCard
                      label={t("payment.screeningRoom")}
                      value={roomName}
                      fallback={t("common.none")}
                    />
                    <InfoCard
                      label={t("payment.screeningDate")}
                      value={showtimeDate}
                      fallback={t("common.none")}
                    />
                    <InfoCard
                      label={t("payment.showtime")}
                      value={showtimeTime || showtime}
                      fallback={t("common.updating")}
                    />
                  </div>

                  <div className="mt-5 rounded-2xl bg-white/5 p-4">
                    <p className="mb-3 font-semibold text-white/80">
                      {t("payment.selectedSeats")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedSeats.length > 0 ? (
                        selectedSeats.map((seat) => (
                          <span
                            key={seat}
                            className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-[#4F46E5]"
                          >
                            {seat}
                          </span>
                        ))
                      ) : (
                        <p className="text-white/50">{t("payment.noSeats")}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment method */}
            <div className="rounded-[28px] border border-white/10 bg-[#111624] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.28)]">
              <p className="mb-5 text-sm uppercase tracking-[0.3em] text-white/40">
                {t("payment.paymentMethod")}
              </p>

              <div className="rounded-2xl border border-[#6366F1]/20 bg-gradient-to-r from-[#6366F1]/15 to-[#7C3AED]/10 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold">
                      {methodDisplay || t("common.notSelected")}
                    </p>
                    <p className="mt-1 text-sm text-white/60">
                      {t("payment.chosenMethodHint")}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/10 px-4 py-2 text-sm font-medium">
                    {methodDisplay || "N/A"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right */}
          <div className="space-y-6">
            {/* Summary */}
            <div className="rounded-[28px] border border-white/10 bg-[#111624] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.28)]">
              <p className="mb-5 text-sm uppercase tracking-[0.3em] text-white/40">
                {t("payment.orderSummary")}
              </p>

              <div className="space-y-4 text-sm">
                <SummaryRow label={t("payment.screenLabel")} value={screenId || "N/A"} />
                <SummaryRow label={t("payment.movieName")} value={movieTitle} />
                <SummaryRow
                  label={t("payment.showtimeId")}
                  value={showtimeId || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.cinema")}
                  value={cinemaName || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.room")}
                  value={roomName || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.screeningDate")}
                  value={showtimeDate || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.showtime")}
                  value={showtimeTime || showtime || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.seatQuantity")}
                  value={t("common.seatsCount", { count: selectedSeats.length })}
                />
                <SummaryRow
                  label={t("payment.seatsLabel")}
                  value={selectedSeats.join(", ") || t("common.none")}
                />
                <SummaryRow
                  label={t("payment.payVia")}
                  value={methodDisplay || t("common.notSelected")}
                />
              </div>

              <div className="my-5 border-t border-white/10" />

              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-white/70">
                  {t("payment.totalPrice")}
                </span>
                <span className="text-3xl font-bold text-yellow-400">
                  {formatCurrency(vietqrOrder?.totalAmount ?? totalPrice)}
                </span>
              </div>
            </div>

            {/* Payment block */}
            <div className="rounded-3xl border border-[#2B3444] bg-[#171D29] p-6 text-center shadow-xl">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
                {t("payment.payOrderTitle")}
              </p>

              {paymentMethod === "vietqr" ? (
                <div className="space-y-4">
                  {vietqrOrder?.expiresAt && (
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1017] px-3.5 py-1.5 text-xs font-semibold tabular-nums text-white">
                      <Clock className="h-3.5 w-3.5 text-[#F6C453]" />
                      <span>
                        {t("payment.seatHoldLeft")} {formatRemaining(remainingMs)}
                      </span>
                    </div>
                  )}

                  {isCreatingQR ? (
                    <div className="mx-auto flex h-56 w-56 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0D1017] p-4">
                      <div className="mb-3 h-10 w-10 animate-spin rounded-full border-2 border-[#F6C453] border-t-transparent" />
                      <p className="text-xs text-white/70">{t("payment.creatingQr")}</p>
                    </div>
                  ) : vietqrOrder?.vietqrUrl ? (
                    <>
                      <div className="mx-auto w-56 overflow-hidden rounded-2xl bg-white p-2 shadow-lg">
                        <img
                          src={vietqrOrder.vietqrUrl}
                          alt={t("payment.qrAlt", { code: vietqrOrder.orderCode })}
                          className="h-auto w-full rounded-xl object-contain"
                        />
                      </div>

                      <div className="space-y-2 rounded-2xl border border-[#2B3444] bg-[#0D1017]/80 p-3.5 text-left text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/60">{t("payment.bank")}</span>
                          <span className="font-semibold text-white">
                            {vietqrOrder.bankInfo?.bankName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/60">{t("payment.accountNo")}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy("acc", vietqrOrder.bankInfo?.accountNo)}
                            className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#F6C453]"
                          >
                            <span>{vietqrOrder.bankInfo?.accountNo}</span>
                            {copiedField === "acc" ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-white/50" />
                            )}
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/60">{t("payment.transferNote")}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy("code", vietqrOrder.orderCode)}
                            className="inline-flex items-center gap-1.5 font-bold text-[#F6C453]"
                          >
                            <span>{vietqrOrder.orderCode}</span>
                            {copiedField === "code" ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-white/60">{t("payment.qrHint")}</p>
                    </>
                  ) : (
                    <div className="mx-auto flex h-44 w-full flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0D1017] p-4">
                      <QrCode className="mb-2 h-10 w-10 text-[#F6C453]" />
                      <p className="text-xs text-white/70">{t("payment.qrInitFailed")}</p>
                      <button
                        type="button"
                        onClick={initVietQROrder}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#F6C453] px-3.5 py-2 text-xs font-semibold text-[#0D1017]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {t("payment.regenerateQr")}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-2xl border border-[#2B3444] bg-[#0D1017] text-[#F6C453]">
                    <QrCode className="h-12 w-12" />
                  </div>
                  <p className="text-sm text-white/70">
                    {t("payment.demoModeDesc", {
                      method: methodDisplay || t("payment.paymentMethod"),
                    })}
                  </p>
                </div>
              )}

              <div className="mt-6 grid gap-3">
                {bookingError && (
                  <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-100">
                    {bookingError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="rounded-2xl border border-[#2B3444] bg-white/5 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
                >
                  {t("payment.backToSeats")}
                </button>

                <button
                  type="button"
                  disabled={
                    isSubmitting ||
                    isCreatingQR ||
                    (paymentMethod === "vietqr" && remainingMs <= 0)
                  }
                  onClick={handleCompletePayment}
                  className={`rounded-2xl px-6 py-3 font-semibold transition ${
                    isSubmitting ||
                    isCreatingQR ||
                    (paymentMethod === "vietqr" && remainingMs <= 0)
                      ? "cursor-not-allowed bg-white/10 text-white/40"
                      : "bg-[#F6C453] text-[#0D1017] hover:bg-[#f7cf6e]"
                  }`}
                >
                  {isSubmitting
                    ? t("payment.confirming")
                    : paymentMethod === "vietqr"
                    ? t("payment.confirmVietqr")
                    : t("payment.confirmPayment")}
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
    <div className="rounded-2xl bg-white/5 p-4">
      <p className="text-sm text-white/50">{label}</p>
      <p className="mt-1 font-semibold text-white">{value || fallback}</p>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="shrink-0 text-white/55">{label}</span>
      <span className="min-w-0 max-w-[200px] break-all text-right font-medium text-white">
        {value}
      </span>
    </div>
  );
}
