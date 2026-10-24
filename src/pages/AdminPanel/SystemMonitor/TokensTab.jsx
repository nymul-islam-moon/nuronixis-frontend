import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createOpsToken, deleteOpsToken, fetchOpsTokenAccessLog, fetchOpsTokens, fetchTesterPages, regenerateOpsToken, revokeOpsToken,
} from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import KebabMenu from "../../../components/KebabMenu";
import ViewModal from "../../../components/ViewModal";
import { ConfirmModal } from "../../../components/Modal";
import { ErrorAlert } from "../../../components/Alert";
import { copyText } from "../../../utils/copyText";
import { Card, Skeleton, btnGhost, btnPrimary, fmtAgo, fmtLeft, fmtTime, inputCls } from "./ui";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
export const HOUR_CHOICES = [1, 3, 6, 12, 24];

const STATUS = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  expired: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
  revoked: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};
const th = "px-3 py-2 font-bold text-slate-600 dark:text-slate-400";

export default function TokensTab() {
  return (
    <div className="space-y-6">
      <AccessTokens />
    </div>
  );
}

// ── Bot Tester access tokens: until when (hours) and how many calls ────────

function AccessTokens() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [shown, setShown] = useState(null);       // { name, token, scope } — shown once
  const [confirm, setConfirm] = useState(null);   // { kind, token }
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [auditFor, setAuditFor] = useState(null);

  const { data, isLoading, error } = useQuery({ queryKey: ["ops_tokens"], queryFn: fetchOpsTokens });
  const audit = useQuery({
    queryKey: ["ops_token_audit", auditFor?.id],
    queryFn: () => fetchOpsTokenAccessLog(auditFor.id),
    enabled: !!auditFor,
  });
  useAuthGuard(error || audit.error);
  const refresh = () => qc.invalidateQueries({ queryKey: ["ops_tokens"] });

  async function runConfirm() {
    setBusy(true); setActionError(null);
    try {
      const { kind, token } = confirm;
      if (kind === "regenerate") {
        const res = await regenerateOpsToken(token.id);
        setShown({ name: token.name, token: res.data.token, scope: res.data.scope, regenerated: true });
      } else if (kind === "revoke") {
        await revokeOpsToken(token.id);
      } else {
        await deleteOpsToken(token.id);
      }
      setConfirm(null);
      refresh();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const items = data?.items || [];
  const CONFIRM_TEXT = {
    regenerate: { title: "Regenerate this token?", subtitle: "The current token stops working immediately and the clock restarts", btn: "Regenerate", loading: "Regenerating…", tone: "warning" },
    revoke: { title: "Revoke this token?", subtitle: "It stops working immediately", btn: "Revoke", loading: "Revoking…", tone: "danger" },
    delete: { title: "Delete this token?", subtitle: "Its access history is deleted too", btn: "Delete", loading: "Deleting…", tone: "danger" },
  };
  const ct = confirm ? CONFIRM_TEXT[confirm.kind] : null;

  return (
    <Card
      title="Access tokens"
      subtitle="Tokens for live testing. A token is bound to one page and lets Claude ask the bot questions and run load tests as a test customer on that page only, for a few hours, optionally for a limited number of calls. Nothing goes to Meta and no real customer is touched. A token can do nothing else: it cannot read logs or errors and cannot log in to the admin panel. Share server errors and logs with Claude directly."
      action={<button className={btnPrimary} onClick={() => setCreating(true)}>+ New token</button>}
    >
      {isLoading ? <Skeleton rows={3} /> : error ? (
        <p className="text-sm text-rose-600">{error.message}</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">No tokens yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-left">
                <th className={th}>Name</th>
                <th className={th}>Scope</th>
                <th className={th}>Status</th>
                <th className={th}>Last used</th>
                <th className="px-3 py-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((t) => (
                <tr key={t.id} className="align-top">
                  <td className="px-3 py-2">
                    <p className="font-bold text-slate-800 dark:text-slate-200">{t.name}</p>
                    <p className="font-mono text-slate-400">{t.token_prefix}…</p>
                    <p className="text-slate-500 dark:text-slate-400" data-testid="token-page-name">{t.page_name ? `Page: ${t.page_name}` : "Any page (old token)"}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-600 dark:text-slate-300">
                    <span data-testid="token-scope">{t.scope === "qa" ? "QA" : "Tester"}</span>
                    <span className="block text-slate-400">{t.ttl_hours} h token</span>
                    <span className="block text-slate-400">
                      {t.max_calls != null ? `${t.calls_used} of ${t.max_calls} calls` : `${t.calls_used} calls · no limit`}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className={`rounded px-1.5 py-0.5 font-bold ${STATUS[t.status]}`}>{t.status}</span>
                    {t.status === "active" && <p className="mt-0.5 text-slate-400">{fmtLeft(t.expires_at)} · until {fmtTime(t.expires_at)}</p>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-500 dark:text-slate-400">
                    {fmtAgo(t.last_used_at)}{t.last_used_ip && <span className="block font-mono">{t.last_used_ip}</span>}
                  </td>
                  <td className="px-3 py-2">
                    <KebabMenu items={[
                      { label: "View", onClick: () => setAuditFor(t) },
                      { label: "Regenerate", onClick: () => { setActionError(null); setConfirm({ kind: "regenerate", token: t }); } },
                      { label: "Revoke", disabled: t.status === "revoked", onClick: () => { setActionError(null); setConfirm({ kind: "revoke", token: t }); } },
                      "divider",
                      { label: "Delete", danger: true, onClick: () => { setActionError(null); setConfirm({ kind: "delete", token: t }); } },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <CreateTokenModal
          onClose={() => setCreating(false)}
          onCreated={(res) => { setCreating(false); setShown({ name: res.name, token: res.token, scope: res.scope }); refresh(); }}
        />
      )}

      {shown && (
        <ViewModal title={shown.regenerated ? "New token" : "Token created"} subtitle={shown.name} onClose={() => setShown(null)}>
          <ShowOnce token={shown.token} />
        </ViewModal>
      )}

      {auditFor && (
        <ViewModal
          title={auditFor.name}
          subtitle={`${auditFor.token_prefix}…`}
          onClose={() => setAuditFor(null)}
          fields={[
            { label: "Status", value: auditFor.status },
            { label: "Scope", value: auditFor.scope === "qa" ? "QA (bot tests + panels, test data only)" : "Tester (bot tests only)" },
            { label: "Page", value: auditFor.page_name || "Any page (old token)" },
            { label: "Calls", value: auditFor.max_calls != null ? `${auditFor.calls_used} of ${auditFor.max_calls} used` : `${auditFor.calls_used} used (no limit)` },
            { label: "Lifetime", value: `${auditFor.ttl_hours} hours` },
            { label: "Created", value: fmtTime(auditFor.created_at) },
            { label: "Expires", value: `${fmtTime(auditFor.expires_at)} (${fmtLeft(auditFor.expires_at)})` },
            { label: "Last used", value: auditFor.last_used_at ? `${fmtTime(auditFor.last_used_at)} from ${auditFor.last_used_ip || "?"}` : "never" },
          ]}
        >
          <p className="mt-4 mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Recent calls</p>
          {audit.isLoading ? <Skeleton rows={2} /> : (audit.data?.items || []).length === 0 ? (
            <p className="text-xs text-slate-400">No calls yet.</p>
          ) : (
            <ul className="max-h-64 overflow-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {audit.data.items.map((a, i) => (
                <li key={i} className="flex justify-between gap-3 py-1.5">
                  <span className="font-mono text-slate-700 dark:text-slate-300 break-all">
                    {a.path}{a.grant_id && <span className="ml-1 rounded bg-slate-100 px-1 text-[10px] font-bold text-slate-500 dark:bg-slate-800">with grant</span>}
                  </span>
                  <span className="whitespace-nowrap text-slate-400">{fmtTime(a.at)} · {a.ip}</span>
                </li>
              ))}
            </ul>
          )}
        </ViewModal>
      )}

      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={runConfirm}
        title={ct?.title}
        subtitle={ct?.subtitle}
        message={confirm ? `Token "${confirm.token.name}" (${confirm.token.token_prefix}…)` : ""}
        confirmText={ct?.btn}
        loadingText={ct?.loading}
        tone={ct?.tone}
        loading={busy}
        error={actionError}
      />
    </Card>
  );
}

function CreateTokenModal({ onClose, onCreated }) {
  const [name, setName] = useState("");
  const [hours, setHours] = useState(6);
  const [maxCalls, setMaxCalls] = useState("");
  const [term, setTerm] = useState("");
  const [pageId, setPageId] = useState("");
  const [scope, setScope] = useState("qa");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const pagesQ = useQuery({ queryKey: ["token_pages", term], queryFn: () => fetchTesterPages(term) });
  const pageChoices = pagesQ.data?.items || [];

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const res = await createOpsToken({
        name: name.trim(), scope, expires_in_hours: hours, page_id: pageId,
        ...(maxCalls ? { max_calls: Number(maxCalls) } : {}),
      });
      onCreated(res.data);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ViewModal title="New access token" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4 pt-2">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
          Name
          <input autoFocus required maxLength={100} className={`${inputCls} mt-1 w-full`} placeholder="e.g. Claude" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Page this token may test
            <input className={`${inputCls} mt-1 w-full`} placeholder="Search by page name" value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          <select required data-testid="token-page" className={`${inputCls} w-full`} value={pageId} onChange={(e) => setPageId(e.target.value)}>
            <option value="">{pagesQ.isLoading ? "Loading…" : "Choose a page"}</option>
            {pageChoices.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
          Access
          <select data-testid="token-scope-select" className={`${inputCls} mt-1 w-full`} value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="qa">QA — bot tests + admin panel and this page's panel</option>
            <option value="tester">Tester — bot tests only</option>
          </select>
        </label>
        <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {scope === "qa" ? (
            <><strong>QA token</strong> — lets Claude ask the bot questions, run load tests and read the admin panel and the chosen page's panel. It can change test customers' orders and flags only; real customers, passwords, billing and Meta settings stay untouched.</>
          ) : (
            <><strong>Tester token</strong> — lets Claude ask the bot questions and run load tests as test customers on the chosen page only. It opens nothing else.</>
          )}
        </p>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
          Call limit (optional)
          <input type="number" min={1} max={1000} className={`${inputCls} mt-1 w-full`} placeholder="e.g. 30 — leave empty for no limit"
            value={maxCalls} onChange={(e) => setMaxCalls(e.target.value)} />
        </label>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
          Expires after
          <select className={`${inputCls} mt-1 w-full`} value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {HOUR_CHOICES.map((h) => <option key={h} value={h}>{h} {h === 1 ? "hour" : "hours"}</option>)}
          </select>
        </label>
        <ErrorAlert message={err} />
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button type="submit" className={btnPrimary} disabled={busy || !name.trim() || !pageId}>{busy ? "Creating…" : "Create token"}</button>
        </div>
      </form>
    </ViewModal>
  );
}

function ShowOnce({ token }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(token)) { setCopied(true); setTimeout(() => setCopied(false), 2000); }
  };
  return (
    <div className="space-y-3 pt-2">
      <p className="rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
        Copy this token now — it is shown only once. Lost it? Regenerate.
      </p>
      <div className="flex items-center gap-2">
        <code data-testid="new-token" className="flex-1 break-all rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 font-mono text-xs text-slate-800 dark:text-slate-200">{token}</code>
        <button className={btnGhost} onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      </div>
      <div>
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">Give this token to Claude with the page and the message to test</p>
        <code className="block break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-[11px] text-slate-200">
          curl -H "Authorization: Bearer {token}" {API}/api/ops/tester/pages?q=
        </code>
      </div>
    </div>
  );
}
