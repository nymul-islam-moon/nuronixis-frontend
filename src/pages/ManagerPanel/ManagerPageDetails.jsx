import { useQuery, useQueryClient } from "@tanstack/react-query";
import ProductCode from "../../components/ProductCode";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import PageAvatar from "../../components/PageAvatar";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { managerPage, managerSetPageBot, managerPageConnection, managerPageProducts, managerPackages, managerRequests, managerSendRequest } from "../../api";
import { card, inputCls, primaryBtn, ghostBtn, dangerBtn, Field, Modal, Badge, KIND_LABEL, dateOnly, requestSummary } from "./ui";

const METHODS = [["bkash", "bKash"], ["nagad", "Nagad"], ["rocket", "Rocket"], ["bank", "Bank transfer"], ["cash", "Cash"]];
const PAGE = 20;

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-slate-600 dark:text-slate-400 shrink-0">{label}</span>
      <span className="font-semibold text-slate-900 dark:text-white text-right min-w-0">{children}</span>
    </div>
  );
}

// The payment part both money requests share.
function PaymentFields({ f, set }) {
  return (
    <>
      <Field label="How did the customer pay?">
        <select value={f.payment_method} onChange={(e) => set({ ...f, payment_method: e.target.value })} className={inputCls} data-testid="pay-method">
          {METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>
      {f.payment_method !== "cash" && (
        <Field label="Transaction ID" hint="The admin checks it against the payment before approving. Each ID can be used once.">
          <input autoComplete="off" value={f.payment_ref} onChange={(e) => set({ ...f, payment_ref: e.target.value })} className={inputCls} data-testid="pay-ref" />
        </Field>
      )}
      <Field label="Amount paid (BDT)"><input type="number" min="1" value={f.amount_paid_bdt} onChange={(e) => set({ ...f, amount_paid_bdt: e.target.value })} className={inputCls} data-testid="pay-amount" /></Field>
      <Field label="Note (optional)"><input autoComplete="off" maxLength={200} value={f.note} onChange={(e) => set({ ...f, note: e.target.value })} className={inputCls} /></Field>
    </>
  );
}

// Manager → one of their Pages: connection, subscription, products (read only) and the requests they can send.
export default function ManagerPageDetails() {
  const { pageId } = useParams();
  const qc = useQueryClient();
  const page = useQuery({ queryKey: ["manager-page", pageId], queryFn: () => managerPage(pageId), refetchInterval: 30_000 });
  useAuthGuard(page.error);
  const [offset, setOffset] = useState(0);
  const prods = useQuery({ queryKey: ["manager-page-products", pageId, offset], queryFn: () => managerPageProducts(pageId, offset, PAGE), keepPreviousData: true });
  const packs = useQuery({ queryKey: ["manager-packages"], queryFn: managerPackages });
  const reqs = useQuery({ queryKey: ["manager-requests"], queryFn: managerRequests, refetchOnMount: "always" });
  const [modal, setModal] = useState(null);       // "subscription_assign" | "subscription_topup" | "page_delete"
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [botBusy, setBotBusy] = useState(false);
  const [conn, setConn] = useState(null);          // result of the live connection check
  const [checking, setChecking] = useState(false);

  const checkConnection = async () => {
    setChecking(true); setConn(null);
    try { setConn((await managerPageConnection(pageId)).data); }
    catch (e) { setConn({ status: "error", message: e.message || "Could not check the connection." }); }
    finally { setChecking(false); }
  };

  const p = page.data;
  const sub = p?.subscription;
  const pending = (reqs.data || []).filter((r) => r.page_id === pageId && r.status === "pending");
  const pendingKinds = new Set(pending.map((r) => r.kind));

  function openModal(kind) {
    setError(null);
    setForm({ payment_method: "bkash", payment_ref: "", amount_paid_bdt: "", note: "", bundle_pack_code: packs.data?.[0]?.code || "", messages: "" });
    setModal(kind);
  }
  const chosen = (packs.data || []).find((x) => x.code === form.bundle_pack_code);

  async function send() {
    setBusy(true); setError(null);
    try {
      let data;
      if (modal === "subscription_assign") {
        data = { bundle_pack_code: form.bundle_pack_code, payment_method: form.payment_method, payment_ref: form.payment_ref, amount_paid_bdt: Number(form.amount_paid_bdt), note: form.note };
      } else if (modal === "subscription_topup") {
        data = { messages: Number(form.messages), payment_method: form.payment_method, payment_ref: form.payment_ref, amount_paid_bdt: Number(form.amount_paid_bdt), note: form.note };
      } else {
        data = { note: form.note };
      }
      await managerSendRequest(pageId, modal, data);
      setNotice("Request sent. The super admin will review it; see My Requests for the answer.");
      setModal(null);
      qc.invalidateQueries({ queryKey: ["manager-requests"] });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const items = prods.data?.items || [];
  const total = prods.data?.total || 0;

  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div>
          <Link to="/manager/pages" className="text-xs font-bold text-slate-500 hover:underline">← Back to Pages</Link>
          <div className="mt-3 flex items-center gap-4">
            <PageAvatar name={p?.page_name || p?.page_username} url={p?.profile_picture_url} className="w-14 h-14 rounded-2xl" textClass="text-xl" />
            <div className="min-w-0">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">{p?.page_name || p?.page_username || "Page"}</h1>
              <p className="font-mono text-xs text-slate-500">{p?.page_username}</p>
            </div>
          </div>
        </div>
        <SuccessAlert message={notice} />
        <ErrorAlert message={page.error && page.error.message} />

        {p && (
          <>
            <section className={`${card} p-5 space-y-3`} data-testid="manager-bot-card">
              <h2 className="text-base font-black text-slate-900 dark:text-white">Bot</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400" data-testid="manager-bot-message">
                {p.bot?.active ? "The bot is answering this page's customers."
                  : p.bot?.message || "The bot is not active: the plan is not active or Facebook is not connected."}
              </p>
              {(p.bot?.active || p.bot?.off_by?.includes("manager")) && (
                <button type="button" disabled={botBusy} className={ghostBtn} data-testid="manager-bot-switch"
                  onClick={async () => {
                    setBotBusy(true);
                    try { await managerSetPageBot(pageId, !p.bot.off_by.includes("manager")); await page.refetch(); }
                    catch (e) { setError(e.message); } finally { setBotBusy(false); }
                  }}>
                  {p.bot?.off_by?.includes("manager") ? "Turn bot on" : "Turn bot off"}
                </button>
              )}
            </section>

            <section className={`${card} p-5 space-y-3`} data-testid="meta-card">
              <h2 className="text-base font-black text-slate-900 dark:text-white">Meta Connection</h2>
              <Row label="Status"><Badge value={p.is_meta_connected ? "active" : "pending"} label={p.is_meta_connected ? "Connected" : "Not connected"} /></Row>
              {p.is_meta_connected && <Row label="Meta Page ID"><span className="font-mono text-xs">{p.meta_page_id}</span></Row>}
              {p.is_meta_connected && (
                <Row label="Business">
                  {p.business
                    ? <span className="inline-flex items-center gap-2">{p.business.name}<Badge value={p.business.verification_status === "verified" ? "active" : "none"} label={p.business.verification_status === "verified" ? "Verified" : (p.business.verification_status || "unknown")} /></span>
                    : <span className="text-xs font-medium text-slate-500">Not owned by a Business Portfolio</span>}
                </Row>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={checkConnection} disabled={checking} className={ghostBtn} data-testid="check-connection">
                  {checking ? "Checking…" : "Check connection"}
                </button>
                {conn && (
                  <span className={`text-xs font-bold ${conn.status === "healthy" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`} data-testid="connection-result">
                    {conn.status === "healthy" ? "Healthy — " : ""}{conn.message}
                  </span>
                )}
              </div>
              {!p.is_meta_connected && <p className="text-xs text-slate-500 dark:text-slate-400">The Page owner connects their Facebook Page from their own dashboard (Connect Facebook Page).</p>}
            </section>

            <section className={`${card} p-5 space-y-3`} data-testid="subscription-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black text-slate-900 dark:text-white">Subscription</h2>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => openModal("subscription_assign")} disabled={pendingKinds.has("subscription_assign")} className={primaryBtn} data-testid="req-assign">
                    {pendingKinds.has("subscription_assign") ? "Plan request pending" : "Request a plan"}
                  </button>
                  <button type="button" onClick={() => openModal("subscription_topup")} disabled={pendingKinds.has("subscription_topup")} className={ghostBtn} data-testid="req-topup">
                    {pendingKinds.has("subscription_topup") ? "Top-up pending" : "Request a top-up"}
                  </button>
                </div>
              </div>
              <Row label="State"><Badge value={sub.state} /></Row>
              <Row label="Package">{sub.pack || "—"}</Row>
              <Row label="Paid until">{dateOnly(sub.paid_until)}</Row>
              <Row label="Days left">{sub.days_left}</Row>
              <Row label="Products">{sub.products_used} / {sub.products_total}</Row>
              <Row label="Messages left">{sub.messages_left}</Row>
              {pending.length > 0 && (
                <ul className="mt-2 space-y-1" data-testid="pending-list">
                  {pending.map((r) => <li key={r.id} className="text-xs text-amber-700 dark:text-amber-300">Waiting for approval: {KIND_LABEL[r.kind]} — {requestSummary(r)}</li>)}
                </ul>
              )}
            </section>

            <section className={`${card} p-5`}>
              <h2 className="text-base font-black text-slate-900 dark:text-white">Products <span className="ml-1 text-xs font-semibold text-slate-400">{total}</span></h2>
              {items.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400" data-testid="no-products">No products yet. The owner adds them from their own panel.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                      <tr>{["Product", "Category", "Price", "Stock", "Status"].map((h) => <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {items.map((x) => (
                        <tr key={x.id} data-testid="product-row">
                          <td className="px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white"><ProductCode code={x.code} className="mr-1.5" />{x.name}</td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">{x.category || "—"}</td>
                          <td className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300">{x.discount_price != null ? <>৳{x.discount_price} <s className="opacity-50">৳{x.price}</s></> : `৳${x.price ?? "—"}`}</td>
                          <td className="px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300">{x.stock}</td>
                          <td className="px-4 py-2.5"><Badge value={x.status === "live" ? "active" : "none"} label={x.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {total > PAGE && (
                <div className="mt-3 flex items-center justify-between">
                  <button type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))} className={ghostBtn}>Previous</button>
                  <span className="text-xs text-slate-500">{offset + 1}–{Math.min(offset + PAGE, total)} of {total}</span>
                  <button type="button" disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)} className={ghostBtn}>Next</button>
                </div>
              )}
            </section>

            <section className={`${card} border-rose-200 p-5 dark:border-rose-900/60`}>
              <h2 className="text-sm font-black text-rose-600 dark:text-rose-400">Delete this Page</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">You cannot delete a Page yourself. Send a request; the super admin decides.</p>
              <button type="button" onClick={() => openModal("page_delete")} disabled={pendingKinds.has("page_delete")} className={`${dangerBtn} mt-3`} data-testid="req-delete">
                {pendingKinds.has("page_delete") ? "Deletion request pending" : "Request deletion"}
              </button>
            </section>
          </>
        )}
      </div>

      {modal && (
        <Modal title={KIND_LABEL[modal]} onClose={() => setModal(null)} footer={
          <>
            <button type="button" onClick={() => setModal(null)} className={ghostBtn}>Cancel</button>
            <button type="button" onClick={send} disabled={busy} className={modal === "page_delete" ? dangerBtn : primaryBtn} data-testid="send-request">{busy ? "Sending…" : "Send request"}</button>
          </>
        }>
          <ErrorAlert message={error} />
          {modal === "subscription_assign" && (
            <>
              <Field label="Package">
                <select value={form.bundle_pack_code} onChange={(e) => setForm({ ...form, bundle_pack_code: e.target.value })} className={inputCls} data-testid="pack-select">
                  {(packs.data || []).map((x) => <option key={x.code} value={x.code}>{x.name} — ৳{x.price_bdt}, {x.duration_days} days</option>)}
                </select>
              </Field>
              {chosen && <p className="text-xs font-medium text-slate-500 dark:text-slate-400">The Page gets all {chosen.max_products} products of this package and can use as many as it needs.</p>}
              <PaymentFields f={form} set={setForm} />
            </>
          )}
          {modal === "subscription_topup" && (
            <>
              <Field label="Messages to add"><input type="number" min="1" value={form.messages} onChange={(e) => setForm({ ...form, messages: e.target.value })} className={inputCls} data-testid="topup-messages" /></Field>
              <PaymentFields f={form} set={setForm} />
            </>
          )}
          {modal === "page_delete" && (
            <Field label="Why should this Page be deleted?" hint="The super admin reads this. Deleting removes the Page and all its data for good.">
              <input autoComplete="off" maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={inputCls} data-testid="delete-note" />
            </Field>
          )}
        </Modal>
      )}
    </Layout>
  );
}
