import { Link } from "react-router-dom";
import { useShopDashboard } from "../../hooks/useShopDashboard";
import { ago } from "../AdminPanel/AiApi/statusMeta";

// The shop home: one box per panel. Each box has one headline number (what needs you first) and a few short
// lines; a line that needs action is coloured. Every box opens its panel.

const TONE = {
  plain: "text-slate-700 dark:text-slate-200",
  warn: "text-amber-700 dark:text-amber-300",
  bad: "text-rose-700 dark:text-rose-300",
  good: "text-emerald-700 dark:text-emerald-300",
};
const DOT = { plain: "bg-slate-300 dark:bg-slate-600", warn: "bg-amber-500", bad: "bg-rose-500", good: "bg-emerald-500" };

const ICONS = {
  products: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  orders: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  messages: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
  account: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
};

/** A line: label, value, tone when it needs attention. Zero values stay plain. */
const line = (label, value, tone = "plain", to = null) => ({ label, value, tone: value ? tone : "plain", to });

function Box({ id, title, to, headline, headlineLabel, headlineTone = "plain", lines, footer, loading }) {
  return (
    <div className="flex flex-col rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60" data-testid={`summary-${id}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="rounded-xl bg-brand-500/10 p-2 text-brand-600 dark:text-brand-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d={ICONS[id]} /></svg>
          </span>
          <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-white">{title}</h3>
        </div>
        <Link to={to} className="rounded-lg px-2 py-1 text-xs font-bold text-brand-600 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10">Open →</Link>
      </div>

      <div className="mt-4">
        {loading ? <span className="inline-block h-9 w-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /> : (
          <p className={`text-4xl font-black tracking-tight tabular-nums ${headline ? TONE[headlineTone] : "text-slate-900 dark:text-white"}`} data-testid={`summary-${id}-headline`}>{headline ?? 0}</p>
        )}
        <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">{headlineLabel}</p>
      </div>

      <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100 text-xs dark:divide-slate-800 dark:border-slate-800">
        {lines.map((l) => {
          const body = (
            <>
              <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400"><span className={`h-1.5 w-1.5 rounded-full ${DOT[l.tone]}`} />{l.label}</span>
              <span className={`font-extrabold tabular-nums ${TONE[l.tone]}`}>{loading ? "–" : l.value ?? 0}</span>
            </>
          );
          return (
            <li key={l.label}>
              {l.to ? <Link to={l.to} className="flex items-center justify-between py-2 hover:text-brand-600">{body}</Link>
                : <div className="flex items-center justify-between py-2">{body}</div>}
            </li>
          );
        })}
      </ul>
      {footer && !loading && <p className="mt-auto pt-3 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{footer}</p>}
    </div>
  );
}

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : null);
const daysLeft = (hours) => (hours == null ? null : hours <= 0 ? "Ended" : hours < 24 ? `${Math.ceil(hours)} h left` : `${Math.floor(hours / 24)} days left`);

export default function ShopSummary({ subscription, messagesRemaining, hoursUntilExpiry, expired, metaConnected }) {
  const { data, loading, error } = useShopDashboard();
  const p = data?.products || {}, o = data?.orders || {}, m = data?.messages || {};
  const reasons = (p.rejected_reasons || []).map((r) => `${r.reason}${r.count > 1 ? ` (${r.count})` : ""}`).join(" · ");

  return (
    <section className="space-y-3">
      {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Box id="products" title="Products" to="/shop/products" loading={loading}
          headline={p.live} headlineLabel="Live and selling now" headlineTone="good"
          lines={[
            line("Uploaded", p.total),
            line("Waiting for review", p.in_review, "warn", "/shop/products/upload"),
            line("On hold", p.on_hold, "warn", "/shop/products?selling=hold"),
            line("Stock out", p.out_of_stock, "bad", "/shop/products?selling=out"),
            line("Rejected", p.rejected, "bad", "/shop/products/upload"),
            ...(p.failed ? [line("Failed (admin retries)", p.failed, "bad")] : []),
          ]}
          footer={p.rejected ? `Rejected because: ${reasons}` : "Counted as products: a product with options counts once."} />

        <Box id="orders" title="Orders" to="/shop/orders" loading={loading}
          headline={o.to_review} headlineLabel="Orders waiting for your review" headlineTone="warn"
          lines={[
            line("Payment to fix", o.payment_to_fix, "warn"),
            line("Pre-orders", o.preorder),
            line("Approved (waiting for the sheet)", o.approved, "good"),
            line("Cancelled", o.cancelled),
            line("Completed, all time", o.completed_total, "good"),
            line("Customers served, all time", o.customers_total, "good"),
          ]}
          footer={o.sheet_connected
            ? `Google Sheet connected${o.last_export_at ? ` · last export ${ago(o.last_export_at)}` : ""}. Orders move to it every night.`
            : "Google Sheet not connected: orders stay here. Connect it on Orders."} />

        <Box id="messages" title="Messages" to="/shop/messages" loading={loading}
          headline={m.need_reply} headlineLabel="Waiting for a reply (customer wrote last)" headlineTone="warn"
          lines={[
            line("Open conversations", m.conversations),
            line("Being answered now", m.in_queue),
            line("Waiting for you", m.waiting, "bad", "/shop/waiting"),
            line("Slow replies", m.slow, "warn"),
            line("Stop replies", m.stop, "warn"),
          ]}
          footer={m.connected === false ? "Facebook Page not connected." : "Only open chats count: messages end 24 h after the customer's last one."} />

        <Box id="account" title="Plan" to="/shop/plan" loading={loading && !subscription}
          headline={messagesRemaining} headlineLabel="Bot replies left on your plan"
          headlineTone={expired || messagesRemaining === 0 ? "bad" : messagesRemaining <= 10 ? "warn" : "plain"}
          lines={[
            line("Plan", expired ? "Ended" : daysLeft(hoursUntilExpiry) ?? cap(subscription?.subscription_state) ?? "—", expired ? "bad" : "plain"),
            line("Facebook Page", metaConnected ? "Connected" : "Not connected", metaConnected ? "good" : "bad"),
          ]} />
      </div>
    </section>
  );
}
