export default function SlotBar({ d }) {
  const { slotsPurchased, occupiedSlots, noPlan, capReached } = d;
  return (
    <>
  {/* Plan slot bar */}
  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
    <div className="flex items-center justify-between mb-2">
      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Product Slots</span>
      <span className={`text-sm font-bold ${capReached ? "text-rose-500" : "text-emerald-600 dark:text-emerald-400"}`}>
        {noPlan ? "No plan active" : `${occupiedSlots} / ${slotsPurchased} used`}
      </span>
    </div>
    {!noPlan && (
      <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-2 rounded-full transition-all ${capReached ? "bg-rose-500" : "bg-emerald-500"}`}
          style={{ width: `${Math.min(100, (occupiedSlots / slotsPurchased) * 100)}%` }}
        />
      </div>
    )}
    {noPlan && (
      <p className="text-xs text-gray-400 mt-1">Contact admin to activate your subscription.</p>
    )}
  </div>
    </>
  );
}
