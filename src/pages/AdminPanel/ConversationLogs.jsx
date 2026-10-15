import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import KebabMenu from "../../components/KebabMenu";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ConfirmModal, Modal, ModalHeader } from "../../components/Modal";
import { ErrorAlert } from "../../components/Alert";
import {
  fetchConversationLogs,
  fetchConversationEntries,
  deleteConversationLog,
  trimConversationLog,
  deleteAllConversationLogs,
  createOpsGrant,
  fetchOpsTokens,
} from "../../api";
import { copyText } from "../../utils/copyText";
import { fmtLeft } from "./SystemMonitor/ui";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const MAX_PICKED = 50;

function fmtTs(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function fmtCost(usd, bdt) {
  if (usd == null || usd === 0) return null;
  return (
    <span className="text-xs font-mono">
      <span className="text-green-700 dark:text-green-400">${usd.toFixed(5)}</span>
      <span className="text-slate-400 dark:text-slate-500 ml-1">/ ৳{(bdt || 0).toFixed(3)}</span>
    </span>
  );
}

function LlmCell({ used, costUsd, costBdt }) {
  if (used === true) {
    const cost = fmtCost(costUsd, costBdt);
    return (
      <div className="space-y-1">
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
          AI Used
        </span>
        {cost && <div>{cost}</div>}
      </div>
    );
  }
  if (used === false) {
    return <span className="text-xs text-slate-400 dark:text-slate-500">No AI</span>;
  }
  return <span className="text-slate-300 dark:text-slate-600">—</span>;
}

const KEEP_CHOICES = [5, 10, 20, 50];

function ConversationView({ pageId, psid, onBack, picked, onToggle, onRemoved }) {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["conv_entries", pageId, psid],
    queryFn: () => fetchConversationEntries(pageId, psid),
  });

  const conversations = data?.conversations ?? [];
  const full = picked.size >= MAX_PICKED;
  const [keep, setKeep] = useState(10);
  const [note, setNote] = useState("");
  const ticked = [...picked.values()].filter((c) => c.psid === psid).map((c) => c.mid);
  const removable = conversations.length - keep;

  // One confirmation for all three ways to delete: { mids } or { keep_last }
  const trim = useConfirmAction(async (req) => {
    const res = await trimConversationLog(pageId, psid, req.mids ? { mids: req.mids } : { keep_last: req.keep_last });
    if (req.mids) onRemoved(req.mids);
    else onRemoved(conversations.slice(0, Math.max(conversations.length - res.remaining_conversations, 0)).map((c) => c.mid).filter(Boolean));
    setNote(`Deleted ${res.removed_conversations} conversation(s); ${res.remaining_conversations} left.`);
    queryClient.invalidateQueries({ queryKey: ["conv_logs", pageId] });
    await queryClient.invalidateQueries({ queryKey: ["conv_entries", pageId, psid] });
    if (res.remaining_conversations === 0) onBack();
  });

  return (
    <div>
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all mb-4"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        All Sessions
      </button>

      <div className="mb-4">
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">PSID: {psid}</p>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {conversations.length} conversation(s). Tick the ones Claude may read — or delete the ones you do not need.
        </p>
        {conversations.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              data-testid="delete-ticked"
              disabled={ticked.length === 0}
              onClick={() => trim.open({ mids: ticked })}
              className="px-3 py-1.5 rounded-xl bg-red-100 hover:bg-red-200 dark:bg-red-500/20 dark:hover:bg-red-500/30 text-red-700 dark:text-red-400 text-xs font-bold transition-all disabled:opacity-40"
            >
              Delete ticked ({ticked.length})
            </button>
            <span className="text-xs text-slate-400">or</span>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              keep only the last
              <select data-testid="keep-n" value={keep} onChange={(e) => setKeep(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs">
                {KEEP_CHOICES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <button
              data-testid="keep-last"
              disabled={removable <= 0}
              onClick={() => trim.open({ keep_last: keep, count: removable })}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all disabled:opacity-40"
            >
              {removable > 0 ? `Delete older (${removable})` : "Nothing older to delete"}
            </button>
          </div>
        )}
        {note && <p data-testid="trim-note" className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ {note}</p>}
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-sm text-slate-400">Loading...</div>
      ) : isError ? (
        <div className="py-8 text-center text-sm text-red-500">Failed to load entries.</div>
      ) : conversations.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">No entries yet.</div>
      ) : (
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-sm">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <th className="px-4 py-3 w-10"></th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400">Time</th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 w-1/3">Customer Message</th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 w-1/3">Bot Response</th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 whitespace-nowrap">AI / Cost</th>
                <th className="px-4 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {conversations.map((conv, idx) => {
                const inbound = conv.items.find((e) => e.dir === "in");
                const outbound = [...conv.items].reverse().find((e) => e.dir === "out");
                const isPicked = !!conv.mid && picked.has(conv.mid);
                const noMid = !conv.mid;
                const blocked = !isPicked && full;
                return (
                  <tr key={conv.mid || idx} data-testid="conv-row" className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        autoComplete="off"
                        data-testid="conv-pick"
                        disabled={noMid || blocked}
                        title={noMid ? "Older message without a Meta id — it cannot be shared" : blocked ? `At most ${MAX_PICKED} conversations per access` : "Share with Claude"}
                        checked={isPicked}
                        onChange={() => onToggle({ page_id: pageId, psid, mid: conv.mid })}
                        className="rounded"
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">{fmtTs(conv.ts)}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                      {inbound ? <span className="whitespace-pre-wrap">{inbound.text}</span> : <span className="text-slate-300 dark:text-slate-600">—</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                      {outbound ? (
                        <div className="space-y-1">
                          <p className="whitespace-pre-wrap">{outbound.text}</p>
                          {outbound.path && (
                            <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-mono">{outbound.path}</span>
                          )}
                        </div>
                      ) : <span className="text-slate-300 dark:text-slate-600">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {outbound ? (
                        <LlmCell used={outbound.used_llm} costUsd={outbound.cost_usd} costBdt={outbound.cost_bdt} />
                      ) : <span className="text-slate-300 dark:text-slate-600">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <KebabMenu items={[
                        { label: "Delete", danger: true, disabled: noMid, onClick: () => trim.open({ mids: [conv.mid] }) },
                      ]} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmModal
        {...trim.modalProps}
        title="Delete conversations"
        confirmText="Delete"
        message={trim.target?.mids
          ? `Delete ${trim.target.mids.length} conversation(s) from this session? This cannot be undone.`
          : `Delete the ${trim.target?.count ?? 0} oldest conversation(s) and keep the last ${trim.target?.keep_last}? This cannot be undone.`}
      />
    </div>
  );
}

// ── Second token: the conversations Claude may read ────────────────────────

function CreateGrantModal({ conversations, onClose, onDone }) {
  const [label, setLabel] = useState("");
  const [tokenId, setTokenId] = useState("");
  const tokens = useQuery({ queryKey: ["ops_tokens"], queryFn: fetchOpsTokens });
  const choices = (tokens.data?.items || []).filter((t) => t.scope === "messages" && t.status === "active");
  const chosen = choices.find((t) => t.id === tokenId) || choices[0];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [made, setMade] = useState(null);
  const [copied, setCopied] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const res = await createOpsGrant({ label: label.trim() || null, token_id: chosen.id, conversations });
      setMade(res.data);
      onDone();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  const instructions = made ? [
    `API: ${API}`,
    `Headers on every call:`,
    `  Authorization: Bearer <your Messages access token>`,
    `  X-Conversation-Grant: ${made.token}`,
    `List the shared conversations:  GET /api/ops/messages`,
    `Read one (add ?logs=1 for its logs):  GET /api/ops/messages/{mid}?logs=1`,
    `Access ends when the Messages access token "${made.token_name}" ends (${made.expires_at}).`,
  ].join("\n") : "";

  async function copy(kind, text) {
    if (await copyText(text)) { setCopied(kind); setTimeout(() => setCopied(""), 2000); }
  }

  return (
    <Modal isOpen onClose={onClose} size="lg">
      <ModalHeader title={made ? "Access created" : "Create access for Claude"} onClose={onClose} />
      {made ? (
        <div className="space-y-3">
          <p className="rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            Copy this conversation grant now — it is shown only once.
          </p>
          <div className="flex items-center gap-2">
            <code data-testid="new-grant" className="flex-1 break-all rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2 font-mono text-xs text-slate-800 dark:text-slate-200">{made.token}</code>
            <button type="button" onClick={() => copy("token", made.token)} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">{copied === "token" ? "Copied" : "Copy"}</button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Claude needs both tokens: this grant and its Messages access token <strong>{made.token_name}</strong> (System Monitor → Access Tokens).
          </p>
          <pre data-testid="grant-instructions" className="whitespace-pre-wrap break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-[11px] text-slate-200">{instructions}</pre>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => copy("text", instructions)} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">{copied === "text" ? "Copied" : "Copy instructions"}</button>
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold">Done</button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Claude will be able to read <strong data-testid="grant-count">{conversations.length}</strong> conversation(s) — and nothing else.
          </p>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
            Label (optional)
            <input maxLength={100} className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" placeholder="e.g. Delivery complaints" value={label} onChange={(e) => setLabel(e.target.value)} />
          </label>
          {tokens.isLoading ? (
            <p className="text-xs text-slate-400">Loading access tokens…</p>
          ) : choices.length === 0 ? (
            <p data-testid="no-messages-token" className="rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              There is no active Messages access token. Create one in System Monitor → Access Tokens (scope Messages), then come back.
            </p>
          ) : (
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              Messages access token
              <select data-testid="grant-token" className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" value={chosen.id} onChange={(e) => setTokenId(e.target.value)}>
                {choices.map((t) => <option key={t.id} value={t.id}>{t.name} — {fmtLeft(t.expires_at)}</option>)}
              </select>
              <span className="mt-1 block text-[11px] font-normal text-slate-500 dark:text-slate-400">The access ends when this token does. No separate time to set.</span>
            </label>
          )}
          <ErrorAlert message={err} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">Cancel</button>
            <button type="submit" disabled={busy || conversations.length === 0 || !chosen} data-testid="grant-submit" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold disabled:opacity-50">{busy ? "Creating…" : "Create access"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default function ConversationLogs() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedPsid, setSelectedPsid] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [selected, setSelected] = useState(new Set());
  // Conversations ticked for Claude, kept across customers: mid -> {page_id, psid, mid}
  const [picked, setPicked] = useState(new Map());
  const [granting, setGranting] = useState(false);

  const togglePick = (conv) => {
    setPicked((prev) => {
      const next = new Map(prev);
      next.has(conv.mid) ? next.delete(conv.mid) : next.set(conv.mid, conv);
      return next;
    });
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["conv_logs", pageId],
    queryFn: () => fetchConversationLogs(pageId),
  });
  useAuthGuard(error);

  const items = data?.items ?? [];

  const deleteMut = useMutation({
    mutationFn: (psid) => deleteConversationLog(pageId, psid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conv_logs", pageId] });
      setSelected(new Set());
    },
  });

  const bulkDeleteMut = useMutation({
    mutationFn: () => deleteAllConversationLogs(pageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conv_logs", pageId] });
      setSelected(new Set());
      setBulkConfirm(false);
    },
  });

  const logDelete = useConfirmAction(async (psid) => {
    await deleteMut.mutateAsync(psid);
  });

  const selectedDelete = useConfirmAction(async () => {
    try {
      for (const psid of selected) {
        await deleteConversationLog(pageId, psid);
      }
    } finally {
      refetch();
    }
    setSelected(new Set());
  });

  const toggleSelect = (psid) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(psid) ? next.delete(psid) : next.add(psid);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === items.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(items.map((i) => i.psid)));
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-6xl pb-12">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
          <div>
            <button
              onClick={() => navigate(`/admin/pages/${pageId}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all mb-3"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Page Details
            </button>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Conversation Logs
            </h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Customer sessions with LLM usage and cost tracking.
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              A <strong>session</strong> is a customer's whole thread; a <strong>conversation</strong> is one exchange (their message and the bot's reply). Open a session, tick the conversations Claude may read, then choose <strong>Create access for Claude</strong>. Phone numbers and payment ids stay masked.
            </p>
          </div>
          {!selectedPsid && items.length > 0 && (
            <div className="flex gap-2 shrink-0">
              {selected.size > 0 && (
                <button
                  onClick={() => selectedDelete.open()}
                  className="px-4 py-2 bg-red-100 hover:bg-red-200 dark:bg-red-500/20 dark:hover:bg-red-500/30 text-red-700 dark:text-red-400 text-xs font-bold rounded-2xl transition-all"
                >
                  Delete Selected ({selected.size})
                </button>
              )}
              {!bulkConfirm ? (
                <button
                  onClick={() => setBulkConfirm(true)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl transition-all"
                >
                  Clear All Logs
                </button>
              ) : (
                <div className="flex gap-2 items-center">
                  <span className="text-xs text-red-600 dark:text-red-400 font-semibold">Sure?</span>
                  <button
                    onClick={() => bulkDeleteMut.mutate()}
                    disabled={bulkDeleteMut.isPending}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-2xl transition-all disabled:opacity-50"
                  >
                    {bulkDeleteMut.isPending ? "Clearing..." : "Yes, clear all"}
                  </button>
                  <button
                    onClick={() => setBulkConfirm(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {selectedPsid ? (
          <ConversationView
            pageId={pageId}
            psid={selectedPsid}
            onBack={() => setSelectedPsid(null)}
            picked={picked}
            onToggle={togglePick}
            onRemoved={(mids) => setPicked((prev) => { const next = new Map(prev); mids.forEach((m) => next.delete(m)); return next; })}
          />
        ) : isLoading ? (
          <div className="py-12 text-center text-sm text-slate-400">Loading logs...</div>
        ) : isError ? (
          <div className="py-12 text-center text-sm text-red-500">Failed to load logs.</div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-12 text-center shadow-sm">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No conversation logs yet.</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Enable conversation logging on the page details screen to start capturing messages.</p>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      autoComplete="off"
                      checked={selected.size === items.length && items.length > 0}
                      onChange={toggleAll}
                      className="rounded"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 dark:text-slate-400">Session (customer PSID)</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 dark:text-slate-400">Messages</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 dark:text-slate-400">Last Activity</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-slate-600 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item.psid} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        autoComplete="off"
                        checked={selected.has(item.psid)}
                        onChange={() => toggleSelect(item.psid)}
                        className="rounded"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setSelectedPsid(item.psid)}
                        className="font-mono text-xs text-brand-600 hover:text-brand-500 hover:underline"
                      >
                        {item.psid}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{item.message_count}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{fmtTs(item.last_activity)}</td>
                    <td className="px-4 py-3 text-right">
                      <KebabMenu items={[
                        { label: "View", onClick: () => setSelectedPsid(item.psid) },
                        "divider",
                        { label: "Delete", onClick: () => logDelete.open(item.psid), danger: true },
                      ]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {picked.size > 0 && (
        <div data-testid="pick-bar" className="fixed bottom-4 left-1/2 z-[100005] flex w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{picked.size} selected</span>
          <button onClick={() => setPicked(new Map())} className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white">Clear</button>
          <button onClick={() => setGranting(true)} data-testid="open-grant" className="whitespace-nowrap rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-500">Create access for Claude</button>
        </div>
      )}
      {granting && (
        <CreateGrantModal
          conversations={[...picked.values()]}
          onClose={() => setGranting(false)}
          onDone={() => setPicked(new Map())}
        />
      )}
      <ConfirmModal
        {...logDelete.modalProps}
        title="Delete Conversation Log"
        message={<>Delete the log for PSID <strong className="font-mono text-slate-900 dark:text-white">{logDelete.target}</strong>?</>}
      />
      <ConfirmModal
        {...selectedDelete.modalProps}
        title="Delete Selected Logs"
        confirmText={`Delete ${selected.size}`}
        message={`Delete ${selected.size} selected conversation log(s)?`}
      />
    </Layout>
  );
}
