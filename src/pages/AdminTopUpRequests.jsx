import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import { useAuthGuard } from "../hooks/useAuthGuard";
import {
  listAllTopUpRequests, approveTopUpRequest, rejectTopUpRequest,
  fetchPages,
} from "../api";

const PAGE_SIZE = 50;
const STATUS_OPTIONS = ["", "pending", "approved", "rejected", "cancelled"];
const STATUS_STYLES = {
  pending:   "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  approved:  "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300",
  rejected:  "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
  cancelled: "bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-300",
};

function taka(cents) {
  if (cents == null) return "—";
  return `৳${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}


function ReviewModal({ open, mode, request, onClose, onConfirm, submitting }) {
  const [note, setNote] = useState("");
  if (!open) return null;
  const title = mode === "approve" ? "Approve top-up request" : "Reject top-up request";
  const confirmLabel = mode === "approve" ? "Approve & record purchase" : "Reject";
  const confirmClass = mode === "approve"
    ? "bg-green-600 hover:bg-green-700"
    : "bg-red-600 hover:bg-red-700";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90 mb-3">{title}</h3>
        <dl className="mb-4 grid grid-cols-2 gap-2 text-sm">
          <dt className="text-gray-500 dark:text-gray-400">SKU type</dt>
          <dd className="text-gray-800 dark:text-white/90">{request.sku_type}</dd>
          <dt className="text-gray-500 dark:text-gray-400">Amount</dt>
          <dd className="text-gray-800 dark:text-white/90">{taka(request.amount_paid_cents)}</dd>
          <dt className="text-gray-500 dark:text-gray-400">Method</dt>
          <dd className="text-gray-800 dark:text-white/90">{request.payment_method}</dd>
          {request.payment_ref && (<>
            <dt className="text-gray-500 dark:text-gray-400">Reference</dt>
            <dd className="font-mono text-xs text-gray-800 dark:text-white/90">{request.payment_ref}</dd>
          </>)}
          {request.payment_note && (<>
            <dt className="text-gray-500 dark:text-gray-400">Merchant note</dt>
            <dd className="text-gray-800 dark:text-white/90">{request.payment_note}</dd>
          </>)}
        </dl>
        <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Admin note (optional)</label>
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder={mode === "approve" ? "e.g. verified via bKash statement" : "Reason merchant will see"}
                  className="mb-4 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-400 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"/>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={submitting}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
            Cancel
          </button>
          <button onClick={() => onConfirm({ admin_note: note || null })}
                  disabled={submitting}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 ${confirmClass}`}>
            {submitting ? "…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}


export default function AdminTopUpRequests() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("pending");
  const [pageId, setPageId] = useState("");
  const [offset, setOffset] = useState(0);
  const [modal, setModal] = useState(null); // { mode, request }
  const [flash, setFlash] = useState(null);

  const listQ = useQuery({
    queryKey: ["admin-topup-requests", status, pageId, offset],
    queryFn: () => listAllTopUpRequests({ status, page_id: pageId, offset, limit: PAGE_SIZE }),
    keepPreviousData: true,
  });
  const pagesQ = useQuery({ queryKey: ["admin-pages-for-topup"], queryFn: fetchPages });
  const pagesList = pagesQ.data?.items ?? [];

  useAuthGuard(listQ.error, pagesQ.error);

  const pageDisplay = (pid) => {
    const p = pagesList.find((x) => x.id === pid);
    return p ? (p.page_name || p.page_username || pid) : pid;
  };

  const approveMut = useMutation({
    mutationFn: ({ id, body }) => approveTopUpRequest(id, body),
    onSuccess: () => {
      setFlash({ kind: "ok", text: "Request approved and purchase recorded." });
      setModal(null);
      qc.invalidateQueries({ queryKey: ["admin-topup-requests"] });
    },
    onError: (e) => setFlash({ kind: "err", text: e.message || "Approval failed." }),
  });
  const rejectMut = useMutation({
    mutationFn: ({ id, body }) => rejectTopUpRequest(id, body),
    onSuccess: () => {
      setFlash({ kind: "ok", text: "Request rejected." });
      setModal(null);
      qc.invalidateQueries({ queryKey: ["admin-topup-requests"] });
    },
    onError: (e) => setFlash({ kind: "err", text: e.message || "Rejection failed." }),
  });

  const items = listQ.data?.items ?? [];
  const total = listQ.data?.total ?? 0;

  const runModal = (body) => {
    if (!modal) return;
    if (modal.mode === "approve") approveMut.mutate({ id: modal.request.id, body });
    else rejectMut.mutate({ id: modal.request.id, body });
  };

  const setFilter = (patch) => {
    setOffset(0);
    if ("status"  in patch) setStatus(patch.status);
    if ("pageId"  in patch) setPageId(patch.pageId);
  };

  return (
    <Layout>
      <div className="mx-auto max-w-[1400px] space-y-5">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">Top-up Requests</h2>

        {flash && (
          <div className={`rounded-lg border px-4 py-3 text-sm ${
            flash.kind === "ok"
              ? "border-green-200 bg-green-50 text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300"
              : "border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
          }`}>{flash.text}</div>
        )}

        <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Status</label>
              <select value={status} onChange={(e) => setFilter({ status: e.target.value })}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || "all"}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">Page</label>
              <select value={pageId} onChange={(e) => setFilter({ pageId: e.target.value })}
                      className="min-w-[220px] rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                <option value="">All pages</option>
                {pagesList.map((p) => (
                  <option key={p.id} value={p.id}>{p.page_name || p.page_username}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {listQ.isFetching ? "Loading…" : `${total} request(s)`}
            </span>
            {total > PAGE_SIZE && (
              <div className="flex items-center gap-2">
                <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">← Newer</button>
                <span className="text-xs text-gray-500">{offset + 1}–{Math.min(offset + PAGE_SIZE, total)}</span>
                <button disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)}
                        className="rounded border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">Older →</button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400">
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Page</th>
                  <th className="px-4 py-3">SKU type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && !listQ.isFetching ? (
                  <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">No requests match these filters.</td></tr>
                ) : items.map((r) => (
                  <tr key={r.id} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-800 dark:text-white/90">{pageDisplay(r.page_id)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.sku_type}</td>
                    <td className="px-4 py-3 text-gray-800 dark:text-white/90">{taka(r.amount_paid_cents)}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{r.payment_method}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500 dark:text-gray-400">{r.payment_ref || <span className="text-gray-400">—</span>}</td>
                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300 max-w-[220px] truncate" title={r.payment_note || ""}>{r.payment_note || <span className="text-gray-400">—</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[r.status] || ""}`}>{r.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {r.status === "pending" ? (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => setModal({ mode: "approve", request: r })}
                                  className="rounded bg-green-600 px-2 py-1 text-xs font-medium text-white hover:bg-green-700">
                            Approve
                          </button>
                          <button onClick={() => setModal({ mode: "reject", request: r })}
                                  className="rounded bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700">
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400" title={r.admin_note || ""}>
                          {r.reviewed_at ? new Date(r.reviewed_at).toLocaleString() : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <ReviewModal open mode={modal.mode} request={modal.request}
                     onClose={() => setModal(null)}
                     onConfirm={runModal}
                     submitting={approveMut.isPending || rejectMut.isPending}/>
      )}
    </Layout>
  );
}
