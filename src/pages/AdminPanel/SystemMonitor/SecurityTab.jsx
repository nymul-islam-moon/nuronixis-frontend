import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  allowIp, blockIp, disallowIp, fetchAllowedIps, fetchBlockedIps, fetchSecurityEvents,
  fetchSecurityOverview, unblockIp, updateSecuritySettings,
} from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { ConfirmModal } from "../../../components/Modal";
import { ErrorAlert } from "../../../components/Alert";
import { Card, Skeleton, Tile, btnGhost, btnPrimary, fmtAgo, fmtTime, inputCls } from "./ui";

// N68 — brute-force protection: 5 failed sign-ins from one IP block it for good
// (until unblocked here). Allowlisted IPs are never blocked.
const KIND_LABEL = {
  login_failed: "Failed sign-in",
  blocked: "IP blocked",
  unblocked: "IP unblocked",
  allowlisted: "Allowlisted",
  allowlist_removed: "Allowlist removed",
  account_locked: "Account locked 30 min",
  account_locked_refused: "Locked account tried",
};
const KIND_STYLE = {
  blocked: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  login_failed: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  account_locked: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  unblocked: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  allowlisted: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
};
const th = "px-3 py-2 text-left font-bold text-slate-600 dark:text-slate-400";

export default function SecurityTab() {
  const qc = useQueryClient();
  const overview = useQuery({ queryKey: ["sec_overview"], queryFn: fetchSecurityOverview, refetchInterval: 30_000 });
  const blocked = useQuery({ queryKey: ["sec_blocked"], queryFn: fetchBlockedIps, refetchInterval: 30_000 });
  const allowed = useQuery({ queryKey: ["sec_allowed"], queryFn: fetchAllowedIps });
  const [kind, setKind] = useState("");
  const events = useQuery({ queryKey: ["sec_events", kind], queryFn: () => fetchSecurityEvents(100, kind), refetchInterval: 30_000 });
  useAuthGuard(overview.error || blocked.error);

  const [confirm, setConfirm] = useState(null);   // { kind: "unblock"|"disallow", ip }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const refresh = () => ["sec_overview", "sec_blocked", "sec_allowed", "sec_events"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  async function runConfirm() {
    setBusy(true); setErr(null);
    try {
      if (confirm.kind === "unblock") await unblockIp(confirm.ip);
      else await disallowIp(confirm.ip);
      setConfirm(null); refresh();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const o = overview.data || {};
  return (
    <div className="space-y-6">
      <Card title="Security" subtitle={`Every failed sign-in counts against the visitor's IP. After ${o.max_failed_logins ?? 5} failures the IP is blocked for good — every page and API answers "blocked" until you unblock it here. Allowlisted IPs are never blocked.`}>
        {overview.isLoading ? <Skeleton rows={1} /> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="Blocked IPs" value={o.blocked ?? 0} tone={o.blocked ? "down" : undefined} />
            <Tile label="Failed sign-ins (24 h)" value={o.failed_logins_24h ?? 0} />
            <Tile label="Blocks (24 h)" value={o.blocks_24h ?? 0} />
            <Tile label="Allowlisted" value={o.allowlisted ?? 0} />
          </div>
        )}
        {o.your_ip && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Your IP right now: <span data-testid="your-ip" className="font-mono font-bold text-slate-700 dark:text-slate-200">{o.your_ip}</span></p>}
      </Card>

      <BlockedCard query={blocked} onUnblock={(ip) => { setErr(null); setConfirm({ kind: "unblock", ip }); }} onChanged={refresh} yourIp={o.your_ip} />
      <AllowCard query={allowed} yourIp={o.your_ip} onRemove={(ip) => { setErr(null); setConfirm({ kind: "disallow", ip }); }} onChanged={refresh} />
      <SettingsCard current={o.max_failed_logins} onChanged={refresh} />

      <Card title="Security log" subtitle="Last 100 events, newest first. Kept for 30 days."
        action={
          <select aria-label="Event type" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">All events</option>
            {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        }>
        {events.isLoading ? <Skeleton rows={4} /> : (events.data?.items || []).length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Nothing yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <th className={th}>When</th><th className={th}>Event</th><th className={th}>IP</th><th className={th}>Account</th><th className={th}>Detail</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {events.data.items.map((e, i) => (
                  <tr key={i} data-testid="sec-event">
                    <td className="px-3 py-2 whitespace-nowrap text-slate-500">{fmtTime(e.at)}</td>
                    <td className="px-3 py-2"><span className={`rounded px-1.5 py-0.5 font-bold ${KIND_STYLE[e.kind] || "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{KIND_LABEL[e.kind] || e.kind}</span></td>
                    <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{e.ip || "—"}{e.country && <span className="ml-1 text-slate-400">{e.country}</span>}</td>
                    <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{e.username || "—"}</td>
                    <td className="px-3 py-2 text-slate-500 dark:text-slate-400">{e.detail || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        title={confirm?.kind === "unblock" ? "Unblock this IP?" : "Remove from the allowlist?"}
        subtitle={confirm?.kind === "unblock" ? "It can use the site and try to sign in again" : "It can be blocked again after failed sign-ins"}
        message={confirm?.ip || ""}
        confirmText={confirm?.kind === "unblock" ? "Unblock" : "Remove"}
        loadingText="Working…"
        tone="warning"
        loading={busy}
        error={err}
      />
    </div>
  );
}

function BlockedCard({ query, onUnblock, onChanged, yourIp }) {
  const [ip, setIp] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try { await blockIp(ip.trim(), note.trim()); setIp(""); setNote(""); onChanged(); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  const items = query.data?.items || [];
  return (
    <Card title="Blocked IPs" subtitle="Blocked automatically after repeated failed sign-ins, or by hand. Blocks never expire on their own.">
      <form onSubmit={submit} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input className={inputCls} placeholder="IP to block, e.g. 203.0.113.5" value={ip} onChange={(e) => setIp(e.target.value)} required />
        <input className={inputCls} placeholder="Note (optional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit" className={btnPrimary + " justify-center"} disabled={busy || !ip.trim() || ip.trim() === yourIp}>{busy ? "Blocking…" : "Block IP"}</button>
      </form>
      <ErrorAlert message={err} />
      {query.isLoading ? <Skeleton rows={2} /> : items.length === 0 ? (
        <p data-testid="no-blocked" className="py-6 text-center text-sm text-slate-400">No blocked IPs.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <th className={th}>IP</th><th className={th}>Reason</th><th className={th}>Last account tried</th><th className={th}>Blocked</th><th className="px-3 py-2" />
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((b) => (
                <tr key={b.ip} data-testid="blocked-row" className="align-top">
                  <td className="px-3 py-2">
                    <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{b.ip}</p>
                    {b.country && <p className="text-slate-400">{b.country}</p>}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                    {b.reason}{b.source === "admin" && b.note ? ` — ${b.note}` : ""}
                    {b.last_path && <p className="font-mono text-slate-400">{b.last_path}</p>}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{b.last_username || "—"}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-slate-500">{fmtAgo(b.blocked_at)}<p className="text-slate-400">{fmtTime(b.blocked_at)}</p></td>
                  <td className="px-3 py-2 text-right">
                    <button className={btnGhost} onClick={() => onUnblock(b.ip)} data-testid="unblock">Unblock</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function AllowCard({ query, yourIp, onRemove, onChanged }) {
  const [ip, setIp] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  async function add(value, n) {
    setBusy(true); setErr(null);
    try { await allowIp(value, n); setIp(""); setNote(""); onChanged(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const items = query.data?.items || [];
  const mine = yourIp && items.some((a) => a.ip === yourIp);
  return (
    <Card title="Allowlist" subtitle="Trusted IPs (your office, your home). They are never blocked, never locked out and skip the human check."
      action={yourIp && !mine ? <button className={btnGhost} disabled={busy} onClick={() => add(yourIp, "Added from the admin panel")} data-testid="allow-mine">Add my IP</button> : null}>
      <form onSubmit={(e) => { e.preventDefault(); add(ip.trim(), note.trim()); }} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input className={inputCls} placeholder="IP to trust" value={ip} onChange={(e) => setIp(e.target.value)} required />
        <input className={inputCls} placeholder="Note (optional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit" className={btnGhost + " justify-center"} disabled={busy || !ip.trim()}>Add to allowlist</button>
      </form>
      <ErrorAlert message={err} />
      {query.isLoading ? <Skeleton rows={1} /> : items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">No trusted IPs yet. Add yours so you can never be locked out.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {items.map((a) => (
            <li key={a.ip} data-testid="allowed-row" className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{a.ip}</span>
                {a.ip === yourIp && <span className="ml-2 rounded bg-emerald-50 px-1.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">you</span>}
                {a.note && <span className="block text-xs text-slate-400 break-words">{a.note}</span>}
              </span>
              <button className={btnGhost} onClick={() => onRemove(a.ip)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function SettingsCard({ current, onChanged }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  async function save(e) {
    e.preventDefault();
    setBusy(true); setErr(null); setMsg(null);
    try { await updateSecuritySettings(Number(value)); setMsg("Saved."); setValue(""); onChanged(); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  return (
    <Card title="Settings" subtitle="How many failed sign-ins from one IP before it is blocked for good.">
      <form onSubmit={save} className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Failed attempts before block (3–20)
          <input type="number" min={3} max={20} className={inputCls + " mt-1 block w-32"} placeholder={String(current ?? 5)}
            value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <button type="submit" className={btnPrimary} disabled={busy || !value}>{busy ? "Saving…" : "Save"}</button>
        {msg && <span className="text-xs font-bold text-emerald-600">{msg}</span>}
      </form>
      <ErrorAlert message={err} />
    </Card>
  );
}
