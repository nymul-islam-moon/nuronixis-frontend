export default function SlotBar({ d }) {
  const { slotsPurchased, occupiedSlots, slotsRemaining, noPlan, capReached, waitingGroups, overPlan } = d;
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
    {!noPlan && waitingGroups > 0 && (
      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2" data-testid="slot-waiting">
        {waitingGroups} product{waitingGroups !== 1 ? "s" : ""} waiting to be sent for review · {slotsRemaining} slot{slotsRemaining !== 1 ? "s" : ""} free
      </p>
    )}
    {!noPlan && overPlan && (
      <div className="mt-3 px-4 py-3 rounded-xl text-sm font-medium border bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400" data-testid="slot-over-plan">
        You have {waitingGroups - slotsRemaining} more product{waitingGroups - slotsRemaining !== 1 ? "s" : ""} than free slots.
        Only your plan's quantity can be sent for review. If a variant has a misspelled name it counts as a separate
        product: edit it and use the exact same name as its product. Or delete products you do not need.
      </div>
    )}
    {noPlan && (
      <p className="text-xs text-gray-400 mt-1">Contact admin to activate your subscription.</p>
    )}
  </div>
    </>
  );
}
