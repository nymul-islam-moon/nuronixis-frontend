import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { siteReviewApi } from "../../../api";
import PageAvatar from "../../../components/PageAvatar";
import { ErrorAlert, SuccessAlert } from "../../../components/Alert";
import { ConfirmModal, Modal, ModalHeader } from "../../../components/Modal";
import { card } from "../../../lib/uiClasses";

// Admin → Settings → Home page → Reviews: shop owners' reviews of Nuronixis. View, fix spelling (the words stay
// the owner's), publish or hide, delete; plus the switch for the home page section. The section shows only when
// the switch is on and enough reviews are published.

const btn = "rounded-xl px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-40";
const ghost = `${btn} border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800`;
const STATUS = {
  waiting: ["Waiting", "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"],
  published: ["Published", "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"],
  hidden: ["Hidden", "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"],
};
const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
const starLine = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

function StatusPill({ status }) {
  const [label, cls] = STATUS[status] || STATUS.waiting;
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${cls}`}>{label}</span>;
}

export default function ReviewsTab() {
  const qc = useQueryClient();
  const { data, isLoading, error: loadError } = useQuery({ queryKey: ["admin-reviews"], queryFn: siteReviewApi.list });
  const items = data?.items || [];
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);       // { id, text }
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const run = async (fn, done) => {
    setBusy(true); setError(null); setNotice(null);
    try {
      const out = await fn();
      await qc.invalidateQueries({ queryKey: ["admin-reviews"] });
      qc.invalidateQueries({ queryKey: ["home-content"] });
      if (done) setNotice(done);
      return out || true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const publishToggle = (r) => run(() => siteReviewApi.setStatus(r.id, r.status === "published" ? "hidden" : "published"),
    r.status === "published" ? "Review hidden." : "Review published.");
  const saveText = async () => {
    const out = await run(() => siteReviewApi.fixText(editing.id, editing.text), "Review saved.");
    if (out) { setEditing(null); if (viewing?.id === out.id) setViewing(out); }
  };

  const enabled = !!data?.enabled;
  const need = Math.max(0, (data?.min_to_show || 3) - (data?.published || 0));

  return (
    <div className="space-y-4" data-testid="reviews-tab">
      <div className={`${card} flex flex-wrap items-center justify-between gap-4 p-4`}>
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">Show reviews on the home page</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400" data-testid="reviews-home-state">
            {!enabled ? "Off. The home page shows no reviews."
              : data?.shown_on_home ? `On. ${data.published} published review${data.published === 1 ? " is" : "s are"} on the home page.`
                : `On, but the section stays hidden until ${need} more review${need === 1 ? " is" : "s are"} published (at least ${data?.min_to_show || 3}).`}
          </p>
        </div>
        <button type="button" role="switch" aria-checked={enabled} disabled={busy || isLoading} data-testid="reviews-switch"
          onClick={() => run(() => siteReviewApi.setEnabled(!enabled), enabled ? "Reviews are off." : "Reviews are on.")}
          className={`relative h-7 w-12 rounded-full transition-colors disabled:opacity-50 ${enabled ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-700"}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${enabled ? "left-6" : "left-1"}`} />
        </button>
      </div>

      {notice && <SuccessAlert message={notice} />}
      <ErrorAlert message={!editing ? error || loadError?.message : null} />

      <div className={`${card} hidden overflow-x-auto md:block`}>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="px-4 py-3">Shop</th><th className="px-4 py-3">Review</th><th className="px-4 py-3 w-28">Status</th><th className="px-4 py-3 w-64 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>}
            {!isLoading && items.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No reviews yet. Shop owners write them from their panel.</td></tr>}
            {items.map((r) => (
              <tr key={r.id} data-testid="review-row">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <PageAvatar name={r.shop_name} url={r.photo_url || r.page_picture} className="h-9 w-9 rounded-full" textClass="text-sm" />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">{r.shop_name}</p>
                      <p className="text-[11px] text-slate-400">{day(r.updated_at)}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="text-amber-500" aria-label={`${r.stars} stars`}>{starLine(r.stars)}</p>
                  <p className="line-clamp-2 max-w-md text-xs text-slate-600 dark:text-slate-300">{r.text}</p>
                </td>
                <td className="px-4 py-3"><StatusPill status={r.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button type="button" className={ghost} onClick={() => setViewing(r)} data-testid="review-view">View</button>
                    <button type="button" className={ghost} onClick={() => { setError(null); setEditing({ id: r.id, text: r.text }); }} data-testid="review-edit">Edit</button>
                    <button type="button" disabled={busy} onClick={() => publishToggle(r)} data-testid="review-publish"
                      className={r.status === "published" ? ghost : `${btn} bg-emerald-600 text-white hover:bg-emerald-500`}>
                      {r.status === "published" ? "Hide" : "Publish"}
                    </button>
                    <button type="button" className={`${btn} border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10`} onClick={() => setDeleting(r)} data-testid="review-delete">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden" data-testid="reviews-cards">
        {isLoading && <p className="px-1 py-6 text-center text-sm text-slate-400">Loading…</p>}
        {!isLoading && items.length === 0 && <p className="px-1 py-6 text-center text-sm text-slate-400">No reviews yet. Shop owners write them from their panel.</p>}
        {items.map((r) => (
          <div key={r.id} data-testid="review-card" className={`${card} space-y-3 p-4`}>
            <div className="flex items-center gap-3">
              <PageAvatar name={r.shop_name} url={r.photo_url || r.page_picture} className="h-9 w-9 shrink-0 rounded-full" textClass="text-sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-slate-900 dark:text-white">{r.shop_name}</p>
                <p className="text-[11px] text-slate-400">{day(r.updated_at)}</p>
              </div>
              <StatusPill status={r.status} />
            </div>
            <div>
              <p className="text-amber-500" aria-label={`${r.stars} stars`}>{starLine(r.stars)}</p>
              <p className="line-clamp-3 text-xs text-slate-600 dark:text-slate-300">{r.text}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button type="button" className={ghost} onClick={() => setViewing(r)}>View</button>
              <button type="button" className={ghost} onClick={() => { setError(null); setEditing({ id: r.id, text: r.text }); }}>Edit</button>
              <button type="button" disabled={busy} onClick={() => publishToggle(r)}
                className={r.status === "published" ? ghost : `${btn} bg-emerald-600 text-white hover:bg-emerald-500`}>
                {r.status === "published" ? "Hide" : "Publish"}
              </button>
              <button type="button" className={`${btn} border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10`} onClick={() => setDeleting(r)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} size="lg">
        <ModalHeader title="Review" onClose={() => setViewing(null)} />
        {viewing && (
          <div className="space-y-4" data-testid="review-view-modal">
            <div className="flex items-center gap-4">
              <PageAvatar name={viewing.shop_name} url={viewing.photo_url || viewing.page_picture} className="h-16 w-16 rounded-2xl" textClass="text-xl" />
              <div>
                <p className="font-black text-slate-900 dark:text-white">{viewing.shop_name}</p>
                <p className="text-lg text-amber-500">{starLine(viewing.stars)}</p>
                <p className="text-[11px] text-slate-400">{viewing.photo_url ? "Own photo" : "Page picture (no photo uploaded)"} · {day(viewing.updated_at)}</p>
              </div>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">{viewing.text}</p>
            <div className="flex items-center gap-2"><StatusPill status={viewing.status} />
              {viewing.edited_by_admin && <span className="text-[11px] text-slate-400">Spelling fixed by you</span>}
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={!!editing} onClose={() => !busy && setEditing(null)} size="lg">
        <ModalHeader title="Fix spelling" onClose={() => !busy && setEditing(null)} />
        {editing && (
          <div className="space-y-2">
            <textarea value={editing.text} onChange={(e) => setEditing({ ...editing, text: e.target.value })} maxLength={600} data-testid="review-edit-text"
              className="min-h-[150px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
            <p className="text-[11px] text-slate-400">Only small spelling fixes. The words, the stars and the photo stay the shop owner's.</p>
          </div>
        )}
        <div className="mt-4"><ErrorAlert message={editing ? error : null} /></div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={ghost} onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
          <button type="button" onClick={saveText} disabled={busy} data-testid="review-edit-save"
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-500 disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        </div>
      </Modal>

      <ConfirmModal isOpen={!!deleting} onClose={() => !busy && setDeleting(null)} loading={busy}
        title="Delete this review?" confirmText="Delete"
        message={deleting && <>The review of “{deleting.shop_name}” will be removed. The shop owner can write a new one.</>}
        onConfirm={async () => { if (await run(() => siteReviewApi.remove(deleting.id), "Review deleted.")) setDeleting(null); }} />
    </div>
  );
}
