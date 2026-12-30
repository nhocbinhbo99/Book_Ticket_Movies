import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { checkPaymentStatus } from "../services/paymentService";
import { useLanguage } from "../context/LanguageContext";

export default function PaymentResult() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const resultCode = searchParams.get("resultCode");
  const { t, formatCurrency, localizeError } = useLanguage();

  const [status, setStatus] = useState("loading"); // loading | success | failed | unknown
  const [bookingInfo, setBookingInfo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchStatus() {
      if (!orderId) {
        setStatus("unknown");
        return;
      }

      try {
        const data = await checkPaymentStatus(orderId);
        setBookingInfo(data);
        if (data.status === "PAID" || data.paymentStatus === "PAID") {
          setStatus("success");
        } else if (data.status === "CANCELLED" || data.paymentStatus === "FAILED") {
          setStatus("failed");
        } else if (resultCode !== null) {
          setStatus(resultCode === "0" ? "success" : "failed");
        } else {
          setStatus("unknown");
        }
      } catch (err) {
        setError(localizeError(err.message, "paymentResult.checkStatusError"));
        if (resultCode !== null) {
          setStatus(resultCode === "0" ? "success" : "failed");
        } else {
          setStatus("unknown");
        }
      }
    }

    fetchStatus();
  }, [orderId, resultCode, localizeError]);

  return (
    <div className="flex min-h-screen items-center justify-center px-6 text-white">
      <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl">
        {status === "loading" && (
          <>
            <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-white/20 border-t-white" />
            <h1 className="text-2xl font-bold">{t("paymentResult.checkingTitle")}</h1>
            <p className="mt-3 text-white/60">{t("paymentResult.checkingDesc")}</p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/20">
              <svg
                className="h-10 w-10 text-green-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-emerald-400">
              {t("paymentResult.successTitle")}
            </h1>
            <p className="mt-3 text-white/70">{t("paymentResult.successDesc")}</p>
            {bookingInfo && (
              <div className="mt-5 space-y-2 rounded-2xl border border-[#2B3444] bg-[#0D1017]/70 p-4 text-left text-sm">
                {bookingInfo.orderCode && (
                  <div className="flex justify-between">
                    <span className="text-white/50">{t("paymentResult.orderCode")}</span>
                    <span className="font-semibold text-[#F6C453]">
                      {bookingInfo.orderCode}
                    </span>
                  </div>
                )}
                {bookingInfo.movieTitle && (
                  <div className="flex justify-between">
                    <span className="text-white/50">{t("paymentResult.movie")}</span>
                    <span className="font-semibold">{bookingInfo.movieTitle}</span>
                  </div>
                )}
                {bookingInfo.selectedSeats?.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-white/50">{t("paymentResult.seats")}</span>
                    <span className="font-semibold">
                      {bookingInfo.selectedSeats.join(", ")}
                    </span>
                  </div>
                )}
                {bookingInfo.totalAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-white/50">{t("paymentResult.total")}</span>
                    <span className="font-semibold text-[#F6C453]">
                      {formatCurrency(bookingInfo.totalAmount)}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div className="mt-6 grid gap-3">
              <button
                type="button"
                onClick={() => navigate("/ticket")}
                className="rounded-xl bg-[#F6C453] px-6 py-3 font-semibold text-[#0D1017] transition hover:bg-[#f7cf6e]"
              >
                {t("paymentResult.viewMyTickets")}
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                {t("payment.goHome")}
              </button>
            </div>
          </>
        )}

        {status === "failed" && (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20">
              <svg
                className="h-10 w-10 text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-red-400">
              {t("paymentResult.failedTitle")}
            </h1>
            <p className="mt-3 text-white/70">{t("paymentResult.failedDesc")}</p>
            {error && <p className="mt-3 text-sm text-red-300/70">{error}</p>}
            <div className="mt-6 grid gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-2xl bg-white px-6 py-3 font-semibold text-[#4F46E5] transition hover:scale-[1.02]"
              >
                {t("common.retry")}
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                {t("payment.goHome")}
              </button>
            </div>
          </>
        )}

        {status === "unknown" && (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/[0.06]">
              <svg
                className="h-10 w-10 text-[#F6C453]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v2m0 4h.01M12 3a9 9 0 100 18A9 9 0 0012 3z"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-yellow-400">
              {t("paymentResult.unknownTitle")}
            </h1>
            <p className="mt-3 text-white/70">{t("paymentResult.unknownDesc")}</p>
            {error && <p className="mt-3 text-sm text-red-300/70">{error}</p>}
            <div className="mt-6 grid gap-3">
              <button
                type="button"
                onClick={() => navigate("/ticket")}
                className="rounded-2xl bg-white px-6 py-3 font-semibold text-[#4F46E5] transition hover:scale-[1.02]"
              >
                {t("paymentResult.viewMyTickets")}
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="rounded-2xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                {t("payment.goHome")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
