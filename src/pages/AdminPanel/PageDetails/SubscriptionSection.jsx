import { APP_NAME, SubStatePill, fmtBdt, fmtDate, fmtN } from "../PageDetailsParts";

export default function SubscriptionSection({ d }) {
  const { llmToggling, costSummary, page, adminOff, subscriptionState, serverPaidUntil, serverDaysLeft, productSlotsUsed, productSlotsPurchased, messagesRemaining, bundle, messagesUsed, costPerMessage, messagesCostBdt, canEnableLLM, handleToggleLlm } = d;
  return (
    <>
      {/* Subscription */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 sm:p-6 shadow-sm">
        <h2 className="text-base font-black text-slate-900 dark:text-white mb-5">Subscription</h2>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-400">State</span>
            <SubStatePill state={subscriptionState} />
          </div>

          {bundle && (
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Bundle Pack</span>
              <span className="text-xs font-bold text-slate-900 dark:text-white">{bundle.name}</span>
            </div>
          )}

          {serverPaidUntil && (
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Paid Until</span>
              <span className="text-xs font-mono text-slate-900 dark:text-white">{fmtDate(serverPaidUntil)}</span>
            </div>
          )}

          {serverDaysLeft !== null && (
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Days Remaining</span>
              <span className={`text-sm font-extrabold ${serverDaysLeft <= 5 ? "text-red-600 dark:text-red-400" : serverDaysLeft <= 14 ? "text-amber-600 dark:text-amber-400" : "text-green-600 dark:text-green-400"}`}>
                {serverDaysLeft} days
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Products Used</p>
              <p className="text-xl font-black text-slate-900 dark:text-white">
                {productSlotsUsed}
                {productSlotsPurchased > 0 && (
                  <span className="text-sm font-semibold text-slate-400 dark:text-slate-500"> / {productSlotsPurchased}</span>
                )}
              </p>
              {productSlotsPurchased > 0 && (
                <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: `${Math.min(100, (productSlotsUsed / productSlotsPurchased) * 100)}%` }}
                  />
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Messages Left</p>
              <p className="text-xl font-black text-slate-900 dark:text-white">
                {messagesRemaining !== null ? messagesRemaining.toLocaleString() : "—"}
              </p>
              {bundle?.messages_total > 0 && messagesRemaining !== null && (
                <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all"
                    style={{ width: `${Math.min(100, (messagesRemaining / bundle.messages_total) * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* LLM status — manual on/off. Enabling needs Meta connected +
              active subscription (enforced server-side); disabling is
              always allowed and takes effect on the next message.
              Badge reflects whether the bot will ACTUALLY reply
              (llm_enabled AND eligible) — the switch reflects the
              admin's manual setting on its own, so a page that's
              manually on but currently ineligible (e.g. subscription
              lapsed) shows the switch on but the badge "Inactive". */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              <span className="font-semibold text-slate-700 dark:text-slate-300">{APP_NAME}</span>
              <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                canEnableLLM && page.bot_active
                  ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
              }`}>
                {canEnableLLM && page.bot_active ? "Active" : "Inactive"}
              </span>
              {page.bot_message && (
                <p className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400" data-testid="bot-off-message">{page.bot_message}</p>
              )}
            </div>
            <button
              onClick={handleToggleLlm}
              disabled={llmToggling}
              className="relative shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="admin-bot-switch"
              title={adminOff ? `Remove the admin's off switch for ${APP_NAME}` : `Turn off ${APP_NAME} for this page`}
            >
              <div className={`block h-7 w-14 rounded-full transition-colors duration-200 ${
                !adminOff ? "bg-brand-500" : "bg-slate-200 dark:bg-slate-700"
              }`} />
              <div className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-in-out ${
                !adminOff ? "translate-x-7" : "translate-x-0"
              }`} />
            </button>
          </div>

          {!canEnableLLM && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-800 p-3">
              <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 mb-2">{APP_NAME} requirements not met</p>
              <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <li className={`flex items-center gap-1.5 ${page.is_meta_connected ? "opacity-40 line-through" : ""}`}>
                  {page.is_meta_connected ? "✓" : "✗"} Meta must be connected
                </li>
                <li className={`flex items-center gap-1.5 ${subscriptionState === "active" ? "opacity-40 line-through" : ""}`}>
                  {subscriptionState === "active" ? "✓" : "✗"} Subscription must be active
                </li>
              </ul>
            </div>
          )}

          {/* Product enrichment cost — this subscription period */}
          {costSummary && costSummary.subscription_period_id && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                Product Cost (this subscription period)
              </p>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-1.5 text-slate-600 dark:text-slate-400">Total ({costSummary.product_count} product{costSummary.product_count === 1 ? "" : "s"})</td>
                    <td className="py-1.5 text-right font-bold text-slate-900 dark:text-white">{fmtBdt(costSummary.total_cost_bdt)}</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-600 dark:text-slate-400">Highest cost row</td>
                    <td className="py-1.5 text-right font-bold text-red-600 dark:text-red-400">
                      {fmtBdt(costSummary.max_cost_bdt)}
                      {costSummary.max_product_name && (
                        <span className="block font-normal text-slate-400 dark:text-slate-500">{costSummary.max_product_name}</span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 text-slate-600 dark:text-slate-400">Lowest cost row</td>
                    <td className="py-1.5 text-right font-bold text-green-600 dark:text-green-400">
                      {fmtBdt(costSummary.min_cost_bdt)}
                      {costSummary.min_product_name && (
                        <span className="block font-normal text-slate-400 dark:text-slate-500">{costSummary.min_product_name}</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Message cost — worst-case ceiling, not a live measurement.
              See message_cost_service.py: bounded by the input length
              cap + each call site's output cap, so this is a real
              number, never a hidden/unknowable one. */}
          {messagesUsed !== null && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                Message Cost (this subscription period, worst case)
              </p>
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-1.5 text-slate-600 dark:text-slate-400">
                      {fmtN(messagesUsed)} message{messagesUsed === 1 ? "" : "s"} used × {fmtBdt(costPerMessage)}
                    </td>
                    <td className="py-1.5 text-right font-bold text-slate-900 dark:text-white">
                      {fmtBdt(messagesCostBdt)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                Ceiling cost, not a live measurement — bounded by the message-length cap and each
                LLM call's output limit, so actual spend per message is always at or below this.
              </p>
            </div>
          )}

          {/* What they paid vs what it actually cost — profit at a glance */}
          {bundle?.price_bdt != null && (costSummary || messagesCostBdt !== null) && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              {(() => {
                const paid = bundle.price_bdt;
                const cost = (costSummary?.total_cost_bdt ?? 0) + (messagesCostBdt ?? 0);
                const profit = paid - cost;
                return (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      Paid {fmtBdt(paid)} — cost so far {fmtBdt(cost)}
                    </span>
                    <span className={`text-sm font-black ${profit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                      {profit >= 0 ? "+" : ""}{fmtBdt(profit)}
                    </span>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
