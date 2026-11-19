import Avatar from "./Avatar";
import { clock } from "./messageParts";
import { RULE_STYLE } from "./RulesPanel";

// Left side: the customers who wrote in the last 24 hours, newest message first.
export default function CustomerList({ d }) {
  const { customers, loading, listError, selected, setSelected } = d;
  return (
    <div className="flex h-full flex-col" data-testid="customer-list">
      <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">Messages</h1>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">Customers who wrote in the last 24 hours</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && <p className="p-4 text-sm text-slate-500">Loading…</p>}
        {listError && <p className="p-4 text-sm text-rose-600">{listError}</p>}
        {!loading && !listError && customers.length === 0 && (
          <p className="p-4 text-sm text-slate-500 dark:text-slate-400">
            No customer has written in the last 24 hours. New messages appear here by themselves.
          </p>
        )}
        {customers.map((c) => (
          <button
            key={c.psid}
            onClick={() => setSelected(c.psid)}
            data-testid="customer-row"
            className={`flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors dark:border-slate-800 ${
              selected === c.psid ? "bg-brand-50 dark:bg-brand-500/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
            }`}
          >
            <Avatar customer={c} size={44} />
            <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-bold text-slate-900 dark:text-white">{c.label}</span>
              <span className="shrink-0 text-[11px] text-slate-400">{clock(c.last_message_at)}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="truncate text-xs text-slate-500 dark:text-slate-400">{c.last_message}</span>
              {(c.rules_on || []).map((k) => (
                <span key={k} data-testid={`badge-${k}`}
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold first-of-type:ml-auto ${RULE_STYLE[k]?.chip || ""}`}>
                  {RULE_STYLE[k]?.short || k}
                </span>
              ))}
            </div>
            </div>
          </button>
        ))}
      </div>
      <p className="border-t border-slate-100 px-4 py-2 text-[11px] leading-snug text-slate-400 dark:border-slate-800">
        A conversation disappears 24 hours after the customer's last message. For older history, open Messenger.
      </p>
    </div>
  );
}
