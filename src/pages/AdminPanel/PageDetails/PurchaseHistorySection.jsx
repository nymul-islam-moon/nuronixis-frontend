import SubscriptionHistory from "../../../components/SubscriptionHistory";

export default function PurchaseHistorySection({ d }) {
  const { isLoading, isError, subHistory, historyLoading, historyError, page } = d;
  return (
    <>
      {/* Lifetime Subscription Purchase History — every plan this
          page has ever bought, not just the current period. */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 sm:p-6 shadow-sm">
        <h2 className="text-base font-black text-slate-900 dark:text-white mb-5">
          Subscription Purchase History
        </h2>
        <SubscriptionHistory
          data={subHistory}
          isLoading={historyLoading}
          isError={historyError}
          emptyLabel="This page hasn't bought a subscription yet."
        />
      </div>
    </>
  );
}
