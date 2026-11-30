// The super admin's whole-project summary: lifetime order numbers on top, then pages, orders in the
// system, products and the team. Presentational: the numbers come from GET /api/admin/overview.

const n = (v) => (v ?? 0).toLocaleString();
const money = (v) => `৳${Math.round(v ?? 0).toLocaleString()}`;

function Hero({ label, value, hint, loading }) {
  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 shadow-xl shadow-slate-200/40 dark:shadow-none">
      <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
        {loading ? <span className="inline-block h-8 w-20 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" /> : value}
      </p>
      {hint && <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

const TONE = { good: "text-emerald-600 dark:text-emerald-400", warn: "text-amber-600 dark:text-amber-400", bad: "text-rose-600 dark:text-rose-400" };

function Card({ title, lines, loading }) {
  return (
    <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5 shadow-xl shadow-slate-200/40 dark:shadow-none">
      <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-white">{title}</h3>
      <dl className="space-y-2">
        {lines.map(([label, value, tone]) => (
          <div key={label} className="flex items-center justify-between gap-3 text-sm">
            <dt className="font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
            <dd className={`font-extrabold ${TONE[tone] || "text-slate-900 dark:text-white"}`}>
              {loading ? <span className="inline-block h-4 w-8 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /> : n(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function OverviewCards({ data, loading, onOpenPage }) {
  const p = data?.pages || {}, o = data?.orders || {}, pr = data?.products || {}, t = data?.team || {};
  const sub = p.subscription || {}, live = o.in_system || {}, top = o.top_pages || [];
  return (
    <div className="space-y-6" data-testid="admin-overview">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-4">
        <Hero label="Orders completed" value={n(o.completed_total)} hint="All pages, all time" loading={loading} />
        <Hero label="Sales completed" value={money(o.sales_total)} hint="Total of those orders" loading={loading} />
        <Hero label="Satisfied customers" value={n(o.satisfied_customers)} hint="Different customers with a completed order" loading={loading} />
        <Hero label="Satisfied pages" value={`${n(p.satisfied)} / ${n(p.total)}`} hint={`Pages with a completed order · ${n(p.new_7_days)} new this week`} loading={loading} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Pages" loading={loading} lines={[
          ["Total pages", p.total], ["Facebook connected", p.meta_connected, "good"], ["Bot on", p.bot_on],
          ["Subscription active", sub.active, "good"], ["Grace period", sub.grace, "warn"],
          ["Halted", sub.halted, "bad"], ["No subscription", sub.inactive]]} />
        <Card title="Orders in the system now" loading={loading} lines={[
          ["Waiting for review", live.to_review, "warn"], ["Payment to fix", live.payment_to_fix, "warn"],
          ["Pre-orders", live.preorder], ["Confirmed, waiting for the sheet", live.confirmed_waiting_export, "good"]]} />
        <Card title="Products" loading={loading} lines={[
          ["Total", pr.total], ["Live", pr.live, "good"], ["In review", pr.in_review, "warn"], ["Failed", pr.failed, "bad"]]} />
        <Card title="Team and requests" loading={loading} lines={[
          ["Managers", t.managers], ["Manager requests waiting", t.manager_requests_pending, "warn"],
          ["Deletion requests waiting", t.deletion_requests_pending, "warn"]]} />
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-xl shadow-slate-200/40 dark:shadow-none">
        <div className="border-b border-slate-100 dark:border-slate-800/80 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Top pages by completed orders</h3>
        </div>
        {top.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm font-semibold text-slate-400 dark:text-slate-500">
            {loading ? "Loading…" : "No completed orders yet"}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {top.map((pg, i) => (
              <li key={pg.id}>
                <button type="button" onClick={() => onOpenPage?.(pg.id)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-3 text-left text-sm hover:bg-slate-50/80 dark:hover:bg-slate-800/30">
                  <span className="truncate font-bold text-slate-900 dark:text-white">{i + 1}. {pg.page_name || "Unnamed"}</span>
                  <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">
                    <b className="text-slate-900 dark:text-white">{n(pg.completed)}</b> orders · {n(pg.customers)} customers · {money(pg.sales)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
