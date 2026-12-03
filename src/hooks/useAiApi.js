import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { activateAiKey, checkAiKey, deactivateAiKey, clearAiErrors, createAiKey, deleteAiKey, fetchList, updateAiKey } from "../api";
import { useServerTable } from "./useServerTable";

// Everything the AI API screen needs: the keys, the error list and the actions on them.
export function useAiApi() {
  const qc = useQueryClient();
  const keysT = useServerTable({
    name: "ai-api-keys", urlSync: false,
    fetcher: (params, opts) => fetchList("/api/admin/ai-api", params, opts),
    defaults: { sort: "created_at", order: "asc" },
  });
  const errorsT = useServerTable({
    name: "ai-api-errors", urlSync: false,
    fetcher: (params, opts) => fetchList("/api/admin/ai-api/errors", params, opts),
    defaults: { sort: "last_seen", order: "desc" },
  });

  const [busyId, setBusyId] = useState(null);      // the row being checked / activated / deleted
  const [checkingId, setCheckingId] = useState(null);   // the row whose Check button is asking OpenAI
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);        // {mode: "add"} | {mode: "edit", row} | {mode: "delete", row}

  const refresh = () => {
    keysT.refresh();
    errorsT.refresh();
    qc.invalidateQueries({ queryKey: ["ai-api-health"] });
  };

  async function run(id, fn, done) {
    setBusyId(id); setError(null); setNotice(null);
    try { const r = await fn(); refresh(); done?.(r); } catch (e) { setError(e.message); refresh(); } finally { setBusyId(null); }
  }
  async function save(fn, done) {
    setSaving(true); setError(null);
    try { const r = await fn(); refresh(); setModal(null); done?.(r); } catch (e) { setError(e.message); } finally { setSaving(false); }
  }

  return {
    keysT, errorsT,
    busyId, checkingId, saving, error, notice, modal, setModal, setError,
    // The only place in the app that asks OpenAI whether a key works.
    check: (row) => { setCheckingId(row.id); return run(row.id, () => checkAiKey(row.id)).finally(() => setCheckingId(null)); },
    activate: (row) => run(row.id, () => activateAiKey(row.id), () => setNotice(`${row.label} is now the active key.`)),
    deactivate: (row) => run(row.id, () => deactivateAiKey(row.id), () => setNotice(`${row.label} is off. The bot uses no AI until you turn a key on.`)),
    remove: (row) => run(row.id, () => deleteAiKey(row.id), () => { setModal(null); setNotice(`${row.label} deleted.`); }),
    add: (form) => save(() => createAiKey(form), () => setNotice("Key added. Press Check to test it, then turn it on.")),
    edit: (row, body) => save(() => updateAiKey(row.id, body), () => setNotice("Key updated.")),
    clearErrors: () => run("errors", () => clearAiErrors(), () => setNotice("Error list cleared.")),
  };
}
