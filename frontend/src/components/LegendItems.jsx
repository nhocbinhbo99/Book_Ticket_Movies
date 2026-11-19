export default function LegendItems({
  color = "",
  label,
  border = false,
  borderColor = "",
  price = "",
}) {
  return (
    <div className="flex items-center gap-2 text-xs text-white/80">
      <div
        className={`h-4 w-4 shrink-0 rounded-t-md rounded-b-sm ${
          border ? `border-2 ${borderColor} bg-[#171D29]` : color
        }`}
      />
      <span>
        {label}
        {price ? <span className="ml-1 text-white/50">({price})</span> : null}
      </span>
    </div>
  );
}
