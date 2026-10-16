import { useEffect, useState } from "react";
import { fetchAdminAccess } from "../api";

// N69 — may this visitor see the admin pages? The admin IP lock is enforced by
// the API; this only decides whether to show the pages or a "not available"
// screen. The answer is shared across navigations for 30 s. If the check
// itself fails we show the pages: the API still refuses everything.
let cached = null;
let cachedAt = 0;

export function useAdminAccess() {
  const fresh = cached && Date.now() - cachedAt < 30_000;
  const [state, setState] = useState(fresh ? cached : null);

  useEffect(() => {
    if (fresh) return undefined;
    let live = true;
    fetchAdminAccess()
      .then((d) => { cached = d; cachedAt = Date.now(); if (live) setState(d); })
      .catch(() => { if (live) setState({ locked: false, allowed: true }); });
    return () => { live = false; };
  }, [fresh]);

  return state;   // null while checking
}
