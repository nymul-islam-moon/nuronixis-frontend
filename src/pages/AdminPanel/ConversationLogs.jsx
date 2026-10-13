import { useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import KebabMenu from "../../components/KebabMenu";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { ConfirmModal } from "../../components/Modal";
import {
  fetchConversationLogs,
  fetchConversationEntries,
  deleteConversationLog,
  deleteAllConversationLogs,
} from "../../api";
import { copyText } from "../../utils/copyText";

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

function ConversationView({ pageId, psid, code, onBack, onCopy }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["conv_entries", pageId, psid],
    queryFn: () => fetchConversationEntries(pageId, psid),
  });

  const entries = data?.items ?? [];

  // Pair "in" and "out" entries into turns
  const turns = [];
  let i = 0;
  while (i < entries.length) {
    const e = entries[i];
    if (e.dir === "in") {
      const next = entries[i + 1];
      if (next && next.dir === "out") {
        turns.push({ inbound: e, outbound: next });
        i += 2;
      } else {
        turns.push({ inbound: e, outbound: null });
        i += 1;
      }
    } else {
      turns.push({ inbound: null, outbound: e });
      i += 1;
    }
  }

  return (
    <div>
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all mb-4"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        All Conversations
      </button>

      <div className="mb-4">
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">PSID: {psid}</p>
        {code && (
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Conversation ID:</span>
            <span data-testid="conv-code" className="font-mono font-bold text-slate-700 dark:text-slate-200">{code}</span>
            <button
              onClick={() => onCopy(code)}
              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 transition-all"
            >
              Copy ID
            </button>
          </p>
        )}
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {turns.length} turn(s) · {entries.filter((e) => e.dir === "in").length} message(s) · {entries.filter((e) => e.dir === "out").length} reply(ies)
        </p>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-sm text-slate-400">Loading...</div>
      ) : isError ? (
        <div className="py-8 text-center text-sm text-red-500">Failed to load entries.</div>
      ) : turns.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">No entries yet.</div>
      ) : (
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 overflow-hidden shadow-sm">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 w-1/4">Time</th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 w-1/3">Customer Message</th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 w-1/3">Bot Response</th>
                <th className="px-4 py-3 text-left font-bold text-slate-600 dark:text-slate-400 whitespace-nowrap">AI / Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {turns.map((turn, idx) => (
                <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {fmtTs(turn.inbound?.ts || turn.outbound?.ts)}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {turn.inbound ? (
                      <span className="whitespace-pre-wrap">{turn.inbound.text}</span>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {turn.outbound ? (
                      <div className="space-y-1">
                        <p className="whitespace-pre-wrap">{turn.outbound.text}</p>
                        {turn.outbound.path && (
                          <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-mono">
                            {turn.outbound.path}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {turn.outbound ? (
                      <LlmCell
                        used={turn.outbound.used_llm}
                        costUsd={turn.outbound.cost_usd}
                        costBdt={turn.outbound.cost_bdt}
                      />
                    ) : (
                      <span className="text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ConversationLogs() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedPsid, setSelectedPsid] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [copiedNote, setCopiedNote] = useState("");
  const copiedTimer = useRef(null);

  async function copyConversationId(code) {
    const ok = await copyText(code);
    setCopiedNote(ok ? `Copied ${code}` : `Could not copy — select it manually: ${code}`);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopiedNote(""), 4000);
  }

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
              Per-customer message history with LLM usage and cost tracking.
            </p>
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
              Each customer has a <strong>Conversation ID</strong>. Give it to a System Monitor token holder (for example Claude) to let them read that one conversation, with phone numbers and payment ids masked.
            </p>
            {copiedNote && (
              <p data-testid="copied-note" className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">✓ {copiedNote}</p>
            )}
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
            code={items.find((i) => i.psid === selectedPsid)?.code}
            onBack={() => setSelectedPsid(null)}
            onCopy={copyConversationId}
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
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 dark:text-slate-400">Customer (PSID)</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-slate-600 dark:text-slate-400">Conversation ID</th>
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
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">{item.code || "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{item.message_count}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{fmtTs(item.last_activity)}</td>
                    <td className="px-4 py-3 text-right">
                      <KebabMenu items={[
                        { label: "View", onClick: () => setSelectedPsid(item.psid) },
                        { label: "Copy ID", onClick: () => copyConversationId(item.code), disabled: !item.code },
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
