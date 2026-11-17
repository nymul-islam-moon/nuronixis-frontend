import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteInboxChat, fetchInbox, fetchInboxChat, markInboxSeen, pauseInboxBot, resumeInboxBot, sendInboxReply, sendInboxTyping } from "../api";

export const PAUSE_OPTIONS = [15, 30, 60, 120];           // minutes; 30 is the default
const REFRESH_MS = 3000;
const TYPING_EVERY_MS = 4000;    // Messenger keeps "typing…" up for about 20 s; one signal every few seconds is enough
const TYPING_IDLE_MS = 3000;     // no key for this long: the owner stopped typing

const quiet = (p) => p.catch(() => {});   // typing and seen are best effort: never an error on screen

// The live Messages screen: the customers who wrote in the last 24 hours, the open chat, and what the owner does.
export function useInbox() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState(null);          // the open customer's psid
  const [draft, setDraftState] = useState("");
  const [pauseMinutes, setPauseMinutes] = useState(30);
  const [error, setError] = useState("");
  const [outbox, setOutbox] = useState([]);                 // messages on their way: { id, psid, text, at, status }

  const customersQ = useQuery({ queryKey: ["inbox"], queryFn: fetchInbox, refetchInterval: REFRESH_MS });
  const chatQ = useQuery({
    queryKey: ["inbox-chat", selected], queryFn: () => fetchInboxChat(selected),
    enabled: !!selected, refetchInterval: REFRESH_MS, retry: false,
  });

  const refresh = () => { qc.invalidateQueries({ queryKey: ["inbox"] }); qc.invalidateQueries({ queryKey: ["inbox-chat"] }); };
  const run = (fn, onDone) => useMutation({
    mutationFn: fn,
    onSuccess: (data) => { setError(""); onDone?.(data); refresh(); },
    onError: (e) => setError(e.message),
  });

  // ── "typing…" for the customer while the owner types ──
  const typing = useRef({ psid: null, lastOn: 0, idle: null });
  const stopTyping = () => {
    const t = typing.current;
    clearTimeout(t.idle);
    if (t.psid && t.lastOn) quiet(sendInboxTyping(t.psid, false));
    typing.current = { psid: null, lastOn: 0, idle: null };
  };
  const setDraft = (text) => {
    setDraftState(text);
    if (!selected) return;
    if (!text.trim()) { stopTyping(); return; }
    const t = typing.current;
    if (t.psid !== selected) { stopTyping(); typing.current.psid = selected; }
    const now = Date.now();
    if (now - typing.current.lastOn >= TYPING_EVERY_MS) {
      typing.current.lastOn = now;
      quiet(sendInboxTyping(selected, true));
    }
    clearTimeout(typing.current.idle);
    typing.current.idle = setTimeout(stopTyping, TYPING_IDLE_MS);
  };
  useEffect(() => stopTyping, [selected]);   // switching chats or leaving the screen ends "typing…"

  // ── the customer's messages are Seen once the owner has the chat open ──
  const messages = chatQ.data?.messages ?? [];
  const lastCustomerAt = [...messages].reverse().find((m) => m.who === "customer")?.at;
  useEffect(() => {
    if (selected && lastCustomerAt) quiet(markInboxSeen(selected));
  }, [selected, lastCustomerAt]);

  // ── sending: shown at once as "Sending…", then the server's copy (Sent), or "Not sent" with Retry ──
  const deliver = (item) => {
    setOutbox((o) => o.map((x) => (x.id === item.id ? { ...x, status: "sending" } : x)));
    sendInboxReply(item.psid, item.text)
      .then(async () => {
        setError("");
        await qc.invalidateQueries({ queryKey: ["inbox-chat", item.psid] });
        qc.invalidateQueries({ queryKey: ["inbox"] });
        setOutbox((o) => o.filter((x) => x.id !== item.id));
      })
      .catch((e) => {
        setError(e.message);
        setOutbox((o) => o.map((x) => (x.id === item.id ? { ...x, status: "failed" } : x)));
      });
  };
  const sendReply = () => {
    const text = draft.trim();
    if (!text || !selected) return;
    clearTimeout(typing.current.idle);
    typing.current = { psid: null, lastOn: 0, idle: null };   // a sent message ends "typing…" in Messenger by itself
    const item = { id: `local-${Date.now()}`, psid: selected, text, at: Date.now() / 1000, status: "sending" };
    setOutbox((o) => [...o, item]);
    setDraftState("");
    deliver(item);
  };

  const pause = run(() => pauseInboxBot(selected, pauseMinutes));
  const resume = run(() => resumeInboxBot(selected));
  const remove = run(() => deleteInboxChat(selected), () => setSelected(null));

  return {
    customers: customersQ.data?.customers ?? [],
    loading: customersQ.isLoading,
    listError: customersQ.error?.message || "",
    selected, setSelected: (psid) => { setSelected(psid); setError(""); setDraftState(""); },
    chat: chatQ.data || null,
    chatGone: !!selected && chatQ.isError,               // the 24 hours passed: the customer is gone
    chatLoading: !!selected && chatQ.isLoading,
    draft, setDraft, pauseMinutes, setPauseMinutes, error,
    outbox: outbox.filter((x) => x.psid === selected),
    sendReply,
    retry: (item) => deliver(item),
    discard: (item) => setOutbox((o) => o.filter((x) => x.id !== item.id)),
    pauseBot: () => pause.mutate(),
    resumeBot: () => resume.mutate(),
    deleteChat: () => remove.mutate(),
  };
}
