import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { siteOfferApi } from "../../../api";
import { ErrorAlert, SuccessAlert } from "../../../components/Alert";
import { card } from "../../../lib/uiClasses";
import Toggle from "../../../components/Toggle";

// Admin → Settings → Home page → Offer: one teaser line for new shops ("free messages"), in English and Bangla.
// Only the words; the real free messages are given with the top-up tool on the shop's page.

const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

export default function OfferTab() {
  const qc = useQueryClient();
  const { data, isLoading, error: loadError } = useQuery({ queryKey: ["admin-offer"], queryFn: siteOfferApi.get });
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  useEffect(() => { if (data) setForm({ enabled: data.enabled, text_en: data.text_en, text_bn: data.text_bn }); }, [data]);
  const max = data?.text_max || 160;

  const save = async (next = form) => {
    if (!next.text_en.trim() || !next.text_bn.trim()) return setError("Write the offer line in both English and Bangla.");
    setBusy(true); setError(null); setNotice(null);
    try {
      const out = await siteOfferApi.save(next);
      qc.setQueryData(["admin-offer"], out);
      qc.invalidateQueries({ queryKey: ["home-content"] });
      setNotice(out.enabled ? "Saved. The offer is shown on the home page and to new shops." : "Saved. The offer is not shown.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (loadError) return <ErrorAlert message={loadError.message} />;
  if (isLoading || !form) return <p className="text-sm text-slate-400">Loading…</p>;

  return (
    <div className="space-y-4" data-testid="offer-tab">
      <div className={`${card} flex flex-wrap items-center justify-between gap-4 p-4`}>
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">Show the welcome offer</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            A banner on the home page, and a card on the dashboard of shops in their first {data.new_shop_days} days.
          </p>
        </div>
        <Toggle checked={form.enabled} disabled={busy} testId="offer-switch" label="Show the offer"
          onChange={() => { const next = { ...form, enabled: !form.enabled }; setForm(next); save(next); }} />
      </div>

      {notice && <SuccessAlert message={notice} />}
      <ErrorAlert message={error || loadError?.message} />

      <div className={`${card} space-y-4 p-5`}>
        <label className="block space-y-1">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">English</span>
          <input className={input} value={form.text_en} maxLength={max} onChange={(e) => setForm({ ...form, text_en: e.target.value })} data-testid="offer-en" />
          <span className="block text-right text-[11px] text-slate-400">{form.text_en.length} / {max}</span>
        </label>
        <label className="block space-y-1" lang="bn">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">বাংলা</span>
          <input className={input} value={form.text_bn} maxLength={max} onChange={(e) => setForm({ ...form, text_bn: e.target.value })} data-testid="offer-bn" />
          <span className="block text-right text-[11px] text-slate-400">{form.text_bn.length} / {max}</span>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="max-w-lg text-[11px] text-slate-400">
            Only the words. Give the free messages yourself with Top up on the shop's page, and don't promise an amount here.
          </p>
          <button type="button" onClick={() => save()} disabled={busy} data-testid="offer-save"
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-500 disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}
