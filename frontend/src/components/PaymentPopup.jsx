import React, { useEffect, useState } from "react";
import { QrCode, CreditCard, Wallet, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function PaymentPopup({
  isOpen,
  onClose,
  onConfirm,
  movieTitle,
  cinemaName,
  roomName,
  showtime,
  selectedSeats = [],
  totalPrice = 0,
}) {
  const [selectedMethod, setSelectedMethod] = useState("vietqr");
  const { t, formatCurrency } = useLanguage();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const paymentMethods = [
    {
      id: "vietqr",
      name: t("payment.methods.vietqr.name"),
      desc: t("payment.methods.vietqr.desc"),
      Icon: QrCode,
    },
    {
      id: "zalopay",
      name: t("payment.methods.zalopay.name"),
      desc: t("payment.methods.zalopay.desc"),
      Icon: Wallet,
    },
    {
      id: "visa",
      name: t("payment.methods.visa.name"),
      desc: t("payment.methods.visa.desc"),
      Icon: CreditCard,
    },
  ];

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/75 px-4 py-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-popup-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#2B3444] bg-[#171D29] text-white shadow-2xl"
      >
        {/* Header */}
        <div className="relative border-b border-[#2B3444] bg-[#0D1017]/60 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("payment.popupCloseAria")}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-red-500"
          >
            <X className="h-5 w-5" />
          </button>

          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F6C453]">
            {t("payment.popupKicker")}
          </p>
          <h2 id="payment-popup-title" className="mt-1 text-2xl font-bold sm:text-3xl">
            {t("payment.popupTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-white/65">
            {t("payment.popupSubtitle")}
          </p>
        </div>

        {/* Body */}
        <div className="grid gap-6 p-6 md:grid-cols-2">
          {/* Left */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="mb-3 text-xs uppercase tracking-[0.25em] text-white/40">
                {t("payment.ticketInfo")}
              </p>

              <h3 className="text-xl font-bold leading-snug text-white">
                {movieTitle}
              </h3>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-white/60">{t("payment.cinema")}</span>
                  <span className="text-right font-medium">{cinemaName}</span>
                </div>

                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-white/60">{t("payment.room")}</span>
                  <span className="text-right font-medium">{roomName}</span>
                </div>

                <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-white/60">{t("payment.showtime")}</span>
                  <span className="text-right font-medium">
                    {showtime || t("common.updating")}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <span className="text-white/60">{t("payment.selectedSeats")}</span>
                  <div className="flex max-w-[220px] flex-wrap justify-end gap-2">
                    {selectedSeats.length > 0 ? (
                      selectedSeats.map((seat) => (
                        <span
                          key={seat}
                          className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-[#4F46E5]"
                        >
                          {seat}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-white/50">
                        {t("payment.noSeats")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#4F46E5]/20 bg-gradient-to-r from-[#4F46E5]/15 to-[#7C3AED]/10 p-4">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-white/80">
                  {t("payment.totalPayment")}
                </span>
                <span className="text-3xl font-bold text-yellow-400">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* Right */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="mb-3 text-xs uppercase tracking-[0.25em] text-white/40">
                {t("payment.paymentMethod")}
              </p>

              <div className="space-y-3">
                {paymentMethods.map((method) => {
                  const active = selectedMethod === method.id;
                  const IconComponent = method.Icon;

                  return (
                    <button
                      type="button"
                      key={method.id}
                      onClick={() => setSelectedMethod(method.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-white/30 bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                          : "border-[#2B3444] bg-white/5 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-[#F6C453]">
                            <IconComponent className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-semibold text-white">
                              {method.name}
                            </p>
                            <p className="text-xs text-white/60 sm:text-sm">
                              {method.desc}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`h-5 w-5 shrink-0 rounded-full border-2 ${
                            active
                              ? "border-[#F6C453] bg-[#F6C453]"
                              : "border-white/30"
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/80">
              {t("payment.popupNotePrefix")}{" "}
              <span className="font-semibold">
                "{t("payment.popupNoteHighlight")}"
              </span>
              {t("payment.popupNoteSuffix")}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t border-white/10 bg-white/[0.03] px-6 py-5 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-white/15 bg-white/5 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
          >
            {t("common.back")}
          </button>

          <button
            type="button"
            disabled={selectedSeats.length === 0}
            onClick={() =>
              onConfirm({
                paymentMethod: selectedMethod,
              })
            }
            className={`flex-1 rounded-2xl px-5 py-3 font-semibold transition ${
              selectedSeats.length === 0
                ? "cursor-not-allowed bg-white/10 text-white/40"
                : "bg-[#F6C453] text-[#0D1017] hover:bg-[#f7cf6e]"
            }`}
          >
            {t("payment.continuePayment")}
          </button>
        </div>
      </div>
    </div>
  );
}
