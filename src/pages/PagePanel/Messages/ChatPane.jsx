import { useEffect, useRef } from "react";
import Avatar from "./Avatar";
import { WRITERS, clock } from "./messageParts";
import RulesPanel from "./RulesPanel";

// Under the page's last message: Sending… / Sent, as in Messenger. "Sent" means Meta accepted it.
function Status({ status, onRetry, onDiscard }) {
  if (status === "sending") return <div className="mt-0.5 text-right text-[10px] text-slate-400" data-testid="msg-status">🕓 Sending…</div>;
  if (status === "failed") {
    return (
      <div className="mt-0.5 flex justify-end gap-2 text-[10px] font-bold text-rose-600" data-testid="msg-status">
        <span>Not sent</span>
        <button type="button" onClick={onRetry} className="underline">Retry</button>
        <button type="button" onClick={onDiscard} className="text-slate-400 underline">Remove</button>
      </div>
    );
  }
  return <div className="mt-0.5 text-right text-[10px] text-slate-400" data-testid="msg-status">✓ Sent</div>;
}

function Bubble({ m, customer, status, onRetry, onDiscard }) {
  const w = WRITERS[m.who] || WRITERS.customer;
  const right = w.side === "right";
  return (
    <div className={`flex items-end gap-2 ${right ? "justify-end" : "justify-start"}`} data-testid="bubble" data-who={m.who}>
      {!right && <Avatar customer={customer} size={28} />}
      <div className="max-w-[80%]">
        <div className={`mb-0.5 text-[10px] font-semibold text-slate-400 ${right ? "text-right" : ""}`}>
          {w.label} · {clock(m.at)}
        </div>
        <div className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${w.bubble} ${status === "sending" ? "opacity-60" : ""}`}>{m.text}</div>
        {status && <Status status={status} onRetry={onRetry} onDiscard={onDiscard} />}
      </div>
    </div>
  );
}

const DELETE_WARNING = "Delete everything about this customer? Their messages, cart and rules are removed; their orders "
  + "are kept. Their next message starts as a new customer.";

// Right side: the open chat. Top bar: the customer and Delete. Below: the rules panel (beside the messages on wide
// screens, folded above them on small ones) and the messages with the reply box.
export default function ChatPane({ d }) {
  const { selected, setSelected, chat, chatGone, chatLoading, draft, setDraft,
    error, sendReply, outbox, retry, discard, setRule, ruleBusy, deleteChat } = d;
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [chat?.messages?.length, outbox.length, selected]);

  if (!selected) {
    return <div className="flex h-full items-center justify-center p-8 text-sm text-slate-500 dark:text-slate-400">Choose a customer to see the conversation.</div>;
  }
  if (chatGone) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-sm text-slate-500">
        This conversation is gone: customers disappear 24 hours after their last message.
        <button onClick={() => setSelected(null)} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-700">Back</button>
      </div>
    );
  }
  if (chatLoading || !chat) return <div className="p-8 text-sm text-slate-500">Loading…</div>;
  // The page's own last message (not the customer's) gets the "Sent" mark, as in Messenger.
  const lastSent = chat.messages.reduce((at, m, i) => (m.who !== "customer" && m.mid ? i : at), -1);
  const lastIsPage = lastSent === chat.messages.length - 1;

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="chat-pane">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <button onClick={() => setSelected(null)} className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 lg:hidden">← Back</button>
        <Avatar customer={chat} size={40} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{chat.label}</div>
          <div className="text-[11px] text-slate-400">Disappears at {clock(chat.expires_at)} (24 hours after their last message)</div>
        </div>
        <div className="group relative">
          <button onClick={() => window.confirm(DELETE_WARNING) && deleteChat()} data-testid="delete-chat"
            aria-describedby="delete-note"
            className="rounded-lg px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10">Delete</button>
          <div id="delete-note" role="tooltip" data-testid="delete-note"
            className="pointer-events-none invisible absolute right-0 top-full z-20 mt-2 w-64 rounded-xl bg-slate-900 px-3 py-2 text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 dark:bg-slate-700">
            <span className="font-bold">Start fresh with this customer.</span> Deletes the conversation and resets all
            rules. Their next message is treated as a new customer. Orders are kept.
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
      <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-slate-100 p-4 xl:block dark:border-slate-800">
        <h2 className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Rules</h2>
        <RulesPanel rules={chat.rules} setRule={setRule} busy={ruleBusy} />
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <details className="border-b border-slate-100 px-4 py-2 xl:hidden dark:border-slate-800" data-testid="rules-toggle">
        <summary className="cursor-pointer text-xs font-bold text-slate-600 dark:text-slate-300">
          Rules · {(chat.rules || []).filter((r) => r.on).map((r) => r.title).join(", ") || "none on"}
        </summary>
        <div className="pt-3"><RulesPanel rules={chat.rules} setRule={setRule} busy={ruleBusy} /></div>
      </details>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {chat.messages.map((m, i) => (
          <Bubble key={`${m.mid || i}-${m.at}`} m={m} customer={chat}
            status={i === lastSent && lastIsPage && !outbox.length ? "sent" : null} />
        ))}
        {outbox.map((o) => (
          <Bubble key={o.id} m={{ who: "owner_panel", text: o.text, at: o.at }} customer={chat} status={o.status}
            onRetry={() => retry(o)} onDiscard={() => discard(o)} />
        ))}
        <div ref={end} />
      </div>

      {error && <p className="px-4 pb-1 text-xs text-rose-600">{error}</p>}
      <form onSubmit={(e) => { e.preventDefault(); sendReply(); }} className="flex gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
        <input
          value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder="Write a reply…" data-testid="reply-input"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button type="submit" disabled={!draft.trim()} data-testid="reply-send"
          className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Send</button>
      </form>
      </div>
      </div>
    </div>
  );
}
