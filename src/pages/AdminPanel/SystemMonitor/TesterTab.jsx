import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { askTester, deleteTesterData, fetchTesterPages, setTesterOrdersAllowed } from "../../../api";
import { useAuthGuard } from "../../../hooks/useAuthGuard";
import { ConfirmModal } from "../../../components/Modal";
import { ErrorAlert } from "../../../components/Alert";
import { Card, btnGhost, btnPrimary, inputCls } from "./ui";

// Admin → System Monitor → Bot Tester. Pick a page, type a message as a test
// customer, see the bot's reply and every step it took. Nothing is sent to Meta
// and no real customer is touched.

function newConversationId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function TesterTab() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(null);
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState([]);
  const [conversationId, setConversationId] = useState(newConversationId);
  const [engine, setEngine] = useState("");   // "" = server setting, "ai" = new AI engine, "classic" = current
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState(null);
  const [ordersAllowed, setOrdersAllowed] = useState(false);
  const [ordersBusy, setOrdersBusy] = useState(false);

  const pages = useQuery({
    queryKey: ["tester_pages", search],
    queryFn: () => fetchTesterPages(search),
    enabled: !page,
  });
  useAuthGuard(pages.error);

  async function send(e) {
    e.preventDefault();
    const text = message.trim();
    if (!text || !page) return;
    setBusy(true); setErr(null);
    try {
      const res = await askTester({
        page_id: page.id, message: text, conversation_id: conversationId,
        ...(engine ? { engine } : {}),
      });
      setTurns((t) => [...t, { text, ...res }]);
      setMessage("");
    } catch (e2) {
      if (e2.message === "UNAUTHORIZED") window.location.assign("/auth/admin-secure-panel");
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  function newConversation() {
    setTurns([]); setErr(null); setConversationId(newConversationId());
  }

  async function runDelete() {
    setDeleting(true);
    try {
      const res = await deleteTesterData();
      setDeleteMsg(`Deleted ${res.sessions_deleted} test conversation${res.sessions_deleted === 1 ? "" : "s"}.`);
      setConfirmDelete(false);
      setTurns([]); setConversationId(newConversationId());
    } catch (e) {
      setDeleteMsg(e.message);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card
        title="Ask the bot"
        subtitle="Ask the bot a question as a test customer on any page. It uses that page's real products and the real bot logic, but nothing is sent to Meta, no order is created and no real customer is touched. Test conversations are deleted after 24 hours."
        action={<button className={btnGhost} onClick={() => { setDeleteMsg(null); setConfirmDelete(true); }}>Delete all test data</button>}
      >
        {deleteMsg && <p className="mb-3 text-xs font-bold text-slate-600 dark:text-slate-300">{deleteMsg}</p>}

        {!page ? (
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">1. Choose a page</p>
            <input className={`${inputCls} w-full`} placeholder="Search by page name" value={search} onChange={(e) => setSearch(e.target.value)} />
            {pages.isLoading ? (
              <p className="text-xs text-slate-400">Loading…</p>
            ) : (pages.data?.items || []).length === 0 ? (
              <p className="text-xs text-slate-400">No pages found.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800">
                {pages.data.items.map((p) => (
                  <li key={p.id}>
                    <button className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => { setPage(p); setOrdersAllowed(!!p.orders_allowed); newConversation(); }}>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{p.name}</span>
                      <span className="text-xs text-slate-500">{p.live_products} live products</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Testing <span className="font-black">{page.name}</span> <span className="text-xs text-slate-500">({page.live_products} live products)</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                  Bot engine
                  <select
                    data-testid="tester-engine"
                    className={inputCls}
                    value={engine}
                    onChange={(e) => { setEngine(e.target.value); newConversation(); }}
                  >
                    <option value="">Server setting</option>
                    <option value="ai">New AI engine</option>
                    <option value="classic">Current engine</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                  <input
                    data-testid="tester-orders-allowed"
                    type="checkbox"
                    checked={ordersAllowed}
                    disabled={ordersBusy}
                    onChange={async (e) => {
                      const next = e.target.checked;
                      setOrdersBusy(true);
                      setErr(null);
                      try {
                        const res = await setTesterOrdersAllowed(page.id, next);
                        setOrdersAllowed(!!res.orders_allowed);
                      } catch (ex) {
                        setErr(ex.message);
                      } finally {
                        setOrdersBusy(false);
                      }
                    }}
                  />
                  Allow test orders on this page
                </label>
                <button className={btnGhost} onClick={newConversation}>New conversation</button>
                <button className={btnGhost} onClick={() => { setPage(null); newConversation(); }}>Change page</button>
              </div>
            </div>

            <div className="space-y-4">
              {turns.length === 0 && <p className="text-xs text-slate-400">Type a message below, for example a product name.</p>}
              {turns.map((t, i) => <Turn key={i} turn={t} />)}
            </div>

            <form onSubmit={send} className="flex gap-2">
              <input className={`${inputCls} flex-1`} maxLength={500} placeholder="Message to the bot, as a customer" value={message} onChange={(e) => setMessage(e.target.value)} autoFocus />
              <button type="submit" className={btnPrimary} disabled={busy || !message.trim()}>{busy ? "Asking…" : "Ask"}</button>
            </form>
            <ErrorAlert message={err} />
          </div>
        )}
      </Card>

      <ConfirmModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={runDelete}
        title="Delete all test data?"
        subtitle="Removes every Bot Tester conversation now. Real customers are not affected."
        message="All test conversations on every page"
        confirmText="Delete"
        loadingText="Deleting…"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}

function Turn({ turn }) {
  return (
    <div className="space-y-2">
      <div className="ml-auto max-w-[85%] rounded-2xl bg-brand-500 px-3 py-2 text-sm text-white">{turn.text}</div>
      <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-200">
        {turn.reply || <span className="text-slate-400">(no reply)</span>}
      </div>
      {turn.error && <p className="text-xs font-bold text-rose-600">{turn.error}</p>}
      <details className="text-xs">
        <summary className="cursor-pointer font-bold text-slate-500">
          What the bot did · {turn.engine ? `${turn.engine === "ai" ? "new AI" : "current"} engine · ` : ""}{(turn.trace || []).length} steps · ${Number(turn.cost_usd || 0).toFixed(4)}
        </summary>
        <ol className="mt-2 space-y-1.5">
          {(turn.trace || []).map((s, i) => {
            const { step, ...rest } = s;
            return (
              <li key={i} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 dark:border-slate-800 dark:bg-slate-900">
                <span className="font-black text-slate-700 dark:text-slate-300">{step}</span>
                <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11px] text-slate-500 dark:text-slate-400">{JSON.stringify(rest, null, 1)}</pre>
              </li>
            );
          })}
        </ol>
      </details>
    </div>
  );
}
