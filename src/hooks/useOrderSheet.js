import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { disconnectOrderSheet, fetchOrderSheet, fetchOrdersFromSheet, getOrderSheetConnectUrl } from "../api";

// The shop's Google Sheet for order records: status, connect / disconnect, and Fetch (unconfirmed orders
// and preorders back from the sheet).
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
    fetchBack: () => run("fetch", async () => {
      const r = await fetchOrdersFromSheet();
      qc.invalidateQueries({ queryKey: ["page-orders"] });
      return r;
    }),
  };
}
