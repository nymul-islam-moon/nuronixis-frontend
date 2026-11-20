import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  disconnectCustomersSheet, fetchCustomersSheet, fetchSchedulers, getCustomersSheetConnectUrl, runScheduler, updateScheduler,
} from "../api";

// Console → System → Schedulers: the scheduled jobs, their settings and the Customers Google Sheet.
export function useSchedulers() {
  const qc = useQueryClient();
  const jobsQ = useQuery({ queryKey: ["schedulers"], queryFn: fetchSchedulers, refetchInterval: 30_000 });
  const sheetQ = useQuery({ queryKey: ["customers-sheet"], queryFn: fetchCustomersSheet });
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  async function act(key, fn, done) {
    setBusy(key); setError(null); setNotice(null);
    try {
      const r = await fn();
      qc.invalidateQueries({ queryKey: ["schedulers"] });
      qc.invalidateQueries({ queryKey: ["customers-sheet"] });
      if (done) setNotice(done(r));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  return {
    jobs: jobsQ.data?.items || [], retention: jobsQ.data?.retention || [], redis: jobsQ.data?.redis || [],
    loading: jobsQ.isLoading, loadError: jobsQ.error?.message,
    sheet: sheetQ.data, busy, notice, error, setNotice, setError,
    save: (key, body) => act(`save:${key}`, () => updateScheduler(key, body), () => "Schedule saved."),
    runNow: (key) => act(`run:${key}`, () => runScheduler(key), () => "Started. The result shows here in a minute."),
    connectSheet: () => act("connect", async () => { window.location.href = await getCustomersSheetConnectUrl(); }),
    disconnectSheet: () => act("disconnect", disconnectCustomersSheet,
      () => "Customers sheet disconnected. The spreadsheet stays in your Google Drive."),
  };
}
