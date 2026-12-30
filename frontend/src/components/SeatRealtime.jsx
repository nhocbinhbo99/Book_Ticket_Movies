import { useLanguage } from "../context/LanguageContext";
import { cn } from "../lib/utils";

function getRowLabel(index) {
  return String.fromCharCode(65 + index);
}

function getSeatType(rowLabel, cinemaData) {
  if ((cinemaData.coupleRows || []).includes(rowLabel)) return "COUPLE";
  if ((cinemaData.vipRows || []).includes(rowLabel)) return "VIP";
  return "STANDARD";
}

function getSeatPrice(rowLabel, cinemaData) {
  const prices = cinemaData.prices || {};
  const seatType = getSeatType(rowLabel, cinemaData);

  if (seatType === "COUPLE") return prices.couple || 0;
  if (seatType === "VIP") return prices.vip || 0;
  return prices.standard || 0;
}

export default function SeatRealtime({
  setSelectedSeat,
  selectedSeat,
  cinemaData,
  heldSeats,
  currentUserId,
  onSeatHold,
  onSeatUnhold,
}) {
  const { t, formatCurrency, translateSeatType } = useLanguage();
  const rows = Number(cinemaData?.rows) || 0;
  const seatPerRow = Number(cinemaData?.seatsPerRow) || 0;
  const soldSeatSet = new Set(cinemaData?.soldSeats || []);

  const handleSelectedSeat = (seatId) => {
    if (soldSeatSet.has(seatId)) return;

    const heldBy = heldSeats?.get(seatId);
    if (heldBy && heldBy.userId !== currentUserId) {
      return;
    }

    if (selectedSeat.includes(seatId)) {
      setSelectedSeat((prev) => prev.filter((seat) => seat !== seatId));
      if (onSeatUnhold) onSeatUnhold(seatId);
    } else {
      setSelectedSeat((prev) => [...prev, seatId]);
      if (onSeatHold) onSeatHold(seatId);
    }
  };

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="mx-auto flex w-max min-w-full flex-col items-center gap-2 sm:gap-2.5">
        {Array.from({ length: rows }).map((_, rowIndex) => {
          const rowLabel = getRowLabel(rowIndex);

          return (
            <div
              key={rowLabel}
              className="grid grid-cols-[20px_auto_20px] items-center gap-2 sm:grid-cols-[24px_auto_24px] sm:gap-3"
            >
              <span className="text-center text-xs font-semibold text-white/50">
                {rowLabel}
              </span>

              <div
                className="grid gap-1.5 sm:gap-2"
                style={{
                  gridTemplateColumns: `repeat(${seatPerRow}, minmax(30px, 36px))`,
                }}
              >
                {Array.from({ length: seatPerRow }).map((__, seatIndex) => {
                  const seatNumber = seatIndex + 1;
                  const seatId = `${rowLabel}${seatNumber}`;
                  const seatType = getSeatType(rowLabel, cinemaData);
                  const isSoldSeat = soldSeatSet.has(seatId);
                  const isSelected = selectedSeat.includes(seatId);

                  const heldInfo = heldSeats?.get(seatId);
                  const isHeldByOthers =
                    heldInfo && heldInfo.userId !== currentUserId;
                  const remainingMinutes = heldInfo
                    ? Math.max(
                        1,
                        Math.ceil((heldInfo.expiresAt - Date.now()) / 60000),
                      )
                    : 0;
                  const seatTooltip = isHeldByOthers
                    ? t("seat.heldByOther", { minutes: remainingMinutes })
                    : `${seatId} - ${translateSeatType(seatType)} - ${formatCurrency(getSeatPrice(rowLabel, cinemaData))}`;

                  return (
                    <button
                      type="button"
                      key={seatId}
                      className={cn(
                        "flex h-8 w-full items-center justify-center rounded-t-lg rounded-b-sm text-[10px] font-semibold transition sm:h-9 sm:text-[11px]",
                        isSoldSeat &&
                          "cursor-not-allowed bg-slate-700/70 text-white/30",
                        isHeldByOthers &&
                          "cursor-not-allowed border border-amber-400/70 bg-amber-400/20 text-amber-300",
                        isSelected &&
                          "bg-[#F6C453] text-[#0D1017] shadow-[0_0_0_2px_rgba(246,196,83,0.35)]",
                        !isSoldSeat &&
                          !isSelected &&
                          !isHeldByOthers &&
                          seatType === "STANDARD" &&
                          "border border-emerald-500/75 bg-[#171D29] text-white/90 hover:border-emerald-400 hover:bg-emerald-500/15",
                        !isSoldSeat &&
                          !isSelected &&
                          !isHeldByOthers &&
                          seatType === "VIP" &&
                          "border border-rose-500/80 bg-[#171D29] text-white/90 hover:border-rose-400 hover:bg-rose-500/15",
                        !isSoldSeat &&
                          !isSelected &&
                          !isHeldByOthers &&
                          seatType === "COUPLE" &&
                          "border border-pink-500/80 bg-pink-500/20 text-pink-200 hover:bg-pink-500/35",
                      )}
                      disabled={isSoldSeat || isHeldByOthers}
                      title={seatTooltip}
                      onClick={() => handleSelectedSeat(seatId)}
                    >
                      {seatId}
                    </button>
                  );
                })}
              </div>

              <span className="text-center text-xs font-semibold text-white/50">
                {rowLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
