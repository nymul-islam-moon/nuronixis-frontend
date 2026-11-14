import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteInboxChat, fetchInbox, fetchInboxChat, pauseInboxBot, resumeInboxBot, sendInboxReply } from "../api";

export const PAUSE_OPTIONS = [15, 30, 60, 120];           // minutes; 30 is the default
const REFRESH_MS = 3000;

// The live Messages screen: the customers who wrote in the last 24 hours, the open chat, and what the owner does.
export function useInbox() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState(null);          // the open customer's psid
  const [draft, setDraft] = useState("");
  const [pauseMinutes, setPauseMinutes] = useState(30);
  const [error, setError] = useState("");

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

  const send = run((text) => sendInboxReply(selected, text), () => setDraft(""));
  const pause = run(() => pauseInboxBot(selected, pauseMinutes));
  const resume = run(() => resumeInboxBot(selected));
  const remove = run(() => deleteInboxChat(selected), () => setSelected(null));

  return {
    customers: customersQ.data?.customers ?? [],
    loading: customersQ.isLoading,
    listError: customersQ.error?.message || "",
    selected, setSelected: (psid) => { setSelected(psid); setError(""); setDraft(""); },
    chat: chatQ.data || null,
    chatGone: !!selected && chatQ.isError,               // the 24 hours passed: the customer is gone
    chatLoading: !!selected && chatQ.isLoading,
    draft, setDraft, pauseMinutes, setPauseMinutes, error,
    sendReply: () => draft.trim() && send.mutate(draft.trim()),
    sending: send.isPending,
    pauseBot: () => pause.mutate(),
    resumeBot: () => resume.mutate(),
    deleteChat: () => remove.mutate(),
  };
}
