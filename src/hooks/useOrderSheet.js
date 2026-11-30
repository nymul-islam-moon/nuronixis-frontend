import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { clearConfirmedFromSheet, disconnectOrderSheet, fetchOrderSheet, getOrderSheetConnectUrl, syncOrderSheet } from "../api";

// The shop's Google Sheet for order records: status, connect / disconnect, Sync (finished orders go to the
// sheet, unconfirmed orders and preorders come back; a few times a day) and Clear sheet (empty the Confirmed
// tab, any time).
export function useOrderSheet() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["order-sheet"], queryFn: fetchOrderSheet, refetchInterval: 5 * 60_000 });
  const [busy, setBusy] = useState(null);

  async function run(name, fn) {
    setBusy(name);
    try {
      return await fn();
    } finally {
      setBusy(null);
      qc.invalidateQueries({ queryKey: ["order-sheet"] });
    }
  }

  return {
    sheet: q.data, loading: q.isLoading, busy,
    connect: () => run("connect", async () => { window.location.href = await getOrderSheetConnectUrl(); }),
    disconnect: () => run("disconnect", disconnectOrderSheet),
    clearConfirmed: () => run("clear", clearConfirmedFromSheet),
    sync: () => run("sync", async () => {
      const r = await syncOrderSheet();
      qc.invalidateQueries({ queryKey: ["page-orders"] });
      return r;
    }),
  };
}
