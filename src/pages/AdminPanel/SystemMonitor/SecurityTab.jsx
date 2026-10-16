import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  allowIp, disallowIp, fetchAllowedIps, fetchSecurityEvents,
  fetchSecurityOverview, updateSecuritySettings,
} from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { ConfirmModal } from "../../../components/Modal";
import { ErrorAlert } from "../../../components/Alert";
import { Card, Skeleton, Tile, btnGhost, btnPrimary, fmtTime, inputCls } from "./ui";

// N69 — nobody is blocked for good. Repeated failed sign-ins make that visitor
// wait (15 min, then 1 h, then 24 h). The admin IP list + lock decides which
// networks may open the admin area at all.
const KIND_LABEL = {
  login_failed: "Failed sign-in",
  cooldown: "Wait started",
  wait_refused: "Tried during a wait",
  account_locked: "Account locked 30 min",
  ip_listed: "IP added to list",
  ip_unlisted: "IP removed from list",
  lock_on: "Admin lock ON",
  lock_off: "Admin lock OFF",
};
const KIND_STYLE = {
  cooldown: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  login_failed: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  account_locked: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  ip_listed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  lock_on: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
};
const TIMERS = [
  { value: "", label: "Permanent" },
  { value: "1", label: "1 hour" },
  { value: "4", label: "4 hours" },
  { value: "24", label: "24 hours" },
];
const th = "px-3 py-2 text-left font-bold text-slate-600 dark:text-slate-400";

export default function SecurityTab() {
  const qc = useQueryClient();
  const overview = useQuery({ queryKey: ["sec_overview"], queryFn: fetchSecurityOverview, refetchInterval: 30_000 });
  const allowed = useQuery({ queryKey: ["sec_allowed"], queryFn: fetchAllowedIps, refetchInterval: 60_000 });
  const [kind, setKind] = useState("");
  const events = useQuery({ queryKey: ["sec_events", kind], queryFn: () => fetchSecurityEvents(100, kind), refetchInterval: 30_000 });
  useAuthGuard(overview.error || allowed.error);

  const [confirm, setConfirm] = useState(null);   // { kind: "disallow"|"lock", ip?, on? }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const refresh = () => ["sec_overview", "sec_allowed", "sec_events"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  async function runConfirm() {
    setBusy(true); setErr(null);
    try {
      if (confirm.kind === "disallow") await disallowIp(confirm.ip);
      else await updateSecuritySettings({ admin_ip_lock: confirm.on });
      setConfirm(null); refresh();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  const o = overview.data || {};
  return (
    <div className="space-y-6">
      <Card title="Security" subtitle={`Nobody is blocked for good. After ${o.max_failed_logins ?? 5} failed sign-ins on one account, that visitor must wait 15 minutes (then 1 hour, then 24 hours for repeats). Only sign-in waits; the rest of the site keeps working.`}>
        {overview.isLoading ? <Skeleton rows={1} /> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile label="Admin IP lock" value={o.admin_ip_lock ? "ON" : "Off"} tone={o.admin_ip_lock ? undefined : "down"} />
            <Tile label="Listed IPs" value={o.listed_ips ?? 0} />
            <Tile label="Failed sign-ins (24 h)" value={o.failed_logins_24h ?? 0} />
            <Tile label="Waits started (24 h)" value={o.waits_24h ?? 0} />
          </div>
        )}
        {o.your_ip && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Your IP right now: <span data-testid="your-ip" className="font-mono font-bold text-slate-700 dark:text-slate-200">{o.your_ip}</span></p>}
      </Card>

      <LockCard overview={o} onToggle={(on) => { setErr(null); setConfirm({ kind: "lock", on }); }} />
      <AllowCard query={allowed} yourIp={o.your_ip} lockOn={o.admin_ip_lock} onRemove={(ip) => { setErr(null); setConfirm({ kind: "disallow", ip }); }} onChanged={refresh} />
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
        title={confirm?.kind === "lock" ? (confirm.on ? "Turn the admin IP lock ON?" : "Turn the admin IP lock OFF?") : "Remove from the admin IP list?"}
        subtitle={confirm?.kind === "lock"
          ? (confirm.on ? "Only the listed IPs can open the admin area" : "Anyone can open the admin login again")
          : "It can no longer open the admin area while the lock is on"}
        message={confirm?.kind === "lock" ? `Your IP right now: ${o.your_ip || ""}` : (confirm?.ip || "")}
        confirmText={confirm?.kind === "lock" ? (confirm.on ? "Turn ON" : "Turn OFF") : "Remove"}
        loadingText="Working…"
        tone="warning"
        loading={busy}
        error={err}
      />
    </div>
  );
}

function LockCard({ overview, onToggle }) {
  const on = !!overview.admin_ip_lock;
  const mineListed = !!overview.your_ip_listed;
  return (
    <Card title="Admin IP lock" subtitle="When ON, the admin login and every admin page open only from the IPs on the list below. The public site, page-owner login and the Messenger bot are not affected.">
      <div className="flex flex-wrap items-center gap-3">
        <span data-testid="lock-state" className={`rounded px-2 py-1 text-xs font-bold ${on ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"}`}>{on ? "ON" : "OFF"}</span>
        <button className={on ? btnGhost : btnPrimary} data-testid="lock-toggle" disabled={!on && !mineListed} onClick={() => onToggle(!on)}>
          {on ? "Turn lock OFF" : "Turn lock ON"}
        </button>
        {!on && !mineListed && <span className="text-xs text-slate-500 dark:text-slate-400">Add your own IP to the list first so you cannot lock yourself out.</span>}
      </div>
    </Card>
  );
}

function AllowCard({ query, yourIp, lockOn, onRemove, onChanged }) {
  const [ip, setIp] = useState("");
  const [note, setNote] = useState("");
  const [hours, setHours] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  async function add(value, n, h) {
    setBusy(true); setErr(null);
    try { await allowIp(value, n, h ? Number(h) : null); setIp(""); setNote(""); setHours(""); onChanged(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const items = query.data?.items || [];
  const mine = yourIp && items.some((a) => a.ip === yourIp);
  return (
    <Card title="Admin IP list" subtitle="IPs that may open the admin area while the lock is on (your home PC, an office). Listed IPs are also never made to wait and skip the human check. Give a guest network a timer so it removes itself."
      action={yourIp && !mine ? <button className={btnGhost} disabled={busy} onClick={() => add(yourIp, "Added from the admin panel", "")} data-testid="allow-mine">Add my IP</button> : null}>
      <form onSubmit={(e) => { e.preventDefault(); add(ip.trim(), note.trim(), hours); }} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
        <input className={inputCls} placeholder="IP address, e.g. 203.0.113.5" value={ip} onChange={(e) => setIp(e.target.value)} required />
        <input className={inputCls} placeholder="Note (optional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        <select aria-label="How long" className={inputCls} value={hours} onChange={(e) => setHours(e.target.value)}>
          {TIMERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button type="submit" className={btnGhost + " justify-center"} disabled={busy || !ip.trim()}>Add to list</button>
      </form>
      <ErrorAlert message={err} />
      {query.isLoading ? <Skeleton rows={1} /> : items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-400">No IPs yet. Add your home PC, then turn the lock on.</p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {items.map((a) => (
            <li key={a.ip} data-testid="allowed-row" className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{a.ip}</span>
                {a.ip === yourIp && <span className="ml-2 rounded bg-emerald-50 px-1.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">you</span>}
                <span className="ml-2 text-xs text-slate-400">{a.expires_at ? `until ${fmtTime(a.expires_at)}` : "permanent"}</span>
                {a.note && <span className="block text-xs text-slate-400 break-words">{a.note}</span>}
              </span>
              <button className={btnGhost} disabled={lockOn && a.ip === yourIp} title={lockOn && a.ip === yourIp ? "Turn the lock off first" : undefined} onClick={() => onRemove(a.ip)}>Remove</button>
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
    try { await updateSecuritySettings({ max_failed_logins: Number(value) }); setMsg("Saved."); setValue(""); onChanged(); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  return (
    <Card title="Settings" subtitle="How many failed sign-ins from one IP on one account before that visitor has to wait.">
      <form onSubmit={save} className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Failed attempts before a wait (3–20)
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
