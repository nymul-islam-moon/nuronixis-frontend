import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import AssignSubscriptionModal from "../components/AssignSubscriptionModal";
import {
  fetchPage,
  fetchPages,
  registerPage,
  connectPageMeta,
  deletePage,
  fetchPageTokenInfo,
  bulkPageAction,
  adminResetPagePassword,
  fetchWebhookHealth,
  toggleConversationLog,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";

/* ── Helpers ── */
function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Returns the first failing LLM gate condition, or null if all clear.
 *  Mirrors the backend's _llm_gate_check in messenger.py — the bot only
 *  responds when admin has enabled LLM, Meta is connected, the page has an
 *  active subscription, AND the subscription hasn't passed its expiry
 *  (server_paid_until check so we don't have to wait for the daily sweep). */
function getLlmBlocker(page) {
  if (!page?.llm_enabled) return "LLM disabled by admin";
  if (!page?.is_meta_connected) return "Meta not connected";
  const state = page?.subscription_state;
  if (state == null) return "No subscription assigned";
  if (state === "inactive") return "Subscription inactive";
  if (state === "halted") return "Subscription halted";
  if (state === "grace") return "Subscription in grace period";
  if (page?.server_paid_until) {
    const expiry = new Date(page.server_paid_until).getTime();
    if (!Number.isNaN(expiry) && expiry < Date.now()) return "Subscription expired";
  } else if (page?.server_days_left != null && page.server_days_left <= 0) {
    return "Subscription expired";
  }
  return null;
}

/* ── Stat card ── */
function StatCard({ label, value, dot, loading }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
        {loading
          ? <span className="inline-block w-12 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          : value ?? 0}
      </p>
      {dot && <span className={`mt-2 inline-block w-1.5 h-1.5 rounded-full ${dot}`} />}
    </div>
  );
}

/* ── Meta connection badge ── */
function MetaBadge({ connected }) {
  return connected ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
      Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
      Pending
    </span>
  );
}

/* ── Skeleton rows ── */
function SkeletonRows({ cols = 8, rows = 5 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-b border-gray-100 dark:border-gray-800">
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} className="px-5 py-4 sm:px-6">
          <span className="inline-block h-4 w-full max-w-[120px] rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
        </td>
      ))}
    </tr>
  ));
}

/* ── Text input field ── */
function Field({ label, type = "text", value, onChange, placeholder, required, hint }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
      />
      {hint && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}

/* ── Numeric text field ── */
function NumField({ label, value, onChange, placeholder, hint, decimal }) {
  function handleKey(e) {
    const allowed = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Home", "End"];
    if (allowed.includes(e.key)) return;
    if (decimal && e.key === "." && !e.currentTarget.value.includes(".")) return;
    if (!/^\d$/.test(e.key)) e.preventDefault();
  }
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">{label}</label>
      <input
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        value={value}
        onChange={onChange}
        onKeyDown={handleKey}
        placeholder={placeholder}
        autoComplete="off"
        className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
      />
      {hint && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{hint}</p>}
    </div>
  );
}

/* ── Customer combobox (search-inside dropdown) ── */
/* ── Register Page Modal ── */
function RegisterModal({ onClose, onRegistered }) {
  const [form, setForm] = useState({
    page_username: "",
    page_password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = {
        page_username: form.page_username,
        page_password: form.page_password,
      };
      const result = await registerPage(payload);
      onRegistered(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Register Page</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Connect Meta credentials after registration.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1">
          <form id="register-page-form" onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
            )}

            {/* Page identity */}
            <div className="pt-1 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Page Details</p>
              <div className="space-y-4">
                <Field label="Page Username" value={form.page_username} onChange={set("page_username")} placeholder="myshopbd" required hint="Unique login username for the page operator." />
                <Field label="Page Password" type="password" value={form.page_password} onChange={set("page_password")} placeholder="Min. 6 characters" required />
                <p className="text-xs text-gray-500 dark:text-gray-400 italic">Business information will be set by the page owner after login.</p>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button type="submit" form="register-page-form" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
            {loading ? "Registering…" : "Register Page"}
          </button>
        </div>
      </div>
    </div>
  );
}


/* ── Connect Meta Modal ── */
function ConnectMetaModal({ page, onClose, onConnected }) {
  const [form, setForm] = useState({
    meta_app_id: "",
    meta_app_secret: "",
    meta_page_access_token: "",
    meta_webhook_verify_token: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await connectPageMeta(page.id, form);
      onConnected(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">
              {page.is_meta_connected ? "Reconnect Meta" : "Connect Meta"}
            </h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              <span className="font-medium text-gray-600 dark:text-gray-300">{page.page_name || page.page_username}</span>
              {page.is_meta_connected
                ? " — replaces the stored credentials. Use this when the page access token has expired."
                : " — credentials verified live via Graph API."}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
          )}
          <Field label="App ID" value={form.meta_app_id} onChange={set("meta_app_id")} placeholder="2125980824799903" required hint="Meta Developer App ID — App Settings → Basic." />
          <Field label="App Secret" value={form.meta_app_secret} onChange={set("meta_app_secret")} placeholder="141495fe04…" required hint="App Settings → Basic → App Secret." />
          <Field label="Page Access Token" value={form.meta_page_access_token} onChange={set("meta_page_access_token")} placeholder="EAAe…" required hint="Must be a Page token, not a User token." />
          <Field label="Webhook Verify Token" value={form.meta_webhook_verify_token} onChange={set("meta_webhook_verify_token")} placeholder="my_secret_verify_token" required hint="Any secret string you set in Meta webhook config." />

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition-colors">
              {loading
                ? (page.is_meta_connected ? "Reconnecting…" : "Connecting…")
                : (page.is_meta_connected ? "Reconnect Meta" : "Connect Meta")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Delete Confirm Modal ── */
/* ── Generic notice modal — replaces browser alert() for admin feedback ── */
function NoticeModal({ notice, onClose }) {
  const toneStyles = {
    success: { ring: "bg-emerald-50 dark:bg-emerald-500/10", icon: "text-emerald-500", button: "bg-brand-500 hover:bg-brand-600" },
    error:   { ring: "bg-red-50 dark:bg-red-500/10",         icon: "text-red-500",     button: "bg-red-500 hover:bg-red-600" },
    info:    { ring: "bg-blue-50 dark:bg-blue-500/10",       icon: "text-blue-500",    button: "bg-brand-500 hover:bg-brand-600" },
  }[notice?.tone || "info"];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <div className="flex justify-center mb-4">
          <div className={`flex items-center justify-center w-12 h-12 rounded-full ${toneStyles.ring}`}>
            <svg className={`w-6 h-6 ${toneStyles.icon}`} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              {notice?.tone === "error" ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              ) : notice?.tone === "success" ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z" />
              )}
            </svg>
          </div>
        </div>
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">
          {notice?.title || "Notice"}
        </h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5 whitespace-pre-wrap break-words">
          {notice?.message}
        </p>
        <button
          onClick={onClose}
          className={`w-full h-11 rounded-lg text-sm font-medium text-white transition-colors ${toneStyles.button}`}
        >
          OK
        </button>
      </div>
    </div>
  );
}

function DeleteModal({ page, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setError("");
    setLoading(true);
    try {
      await deletePage(page.id);
      onDeleted(page.id);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <div className="flex justify-center mb-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10">
            <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
          </div>
        </div>
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Delete Page</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
          This will permanently delete <span className="font-medium text-gray-700 dark:text-gray-300">{page.page_name || page.page_username}</span> and all its data. This cannot be undone.
        </p>
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
        )}
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button onClick={handleDelete} disabled={loading} className="flex-1 h-11 rounded-lg bg-red-500 text-sm font-medium text-white hover:bg-red-600 disabled:opacity-60 transition-colors">
            {loading ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Page details modal (comprehensive admin view) ── */
function _Section({ title, children }) {
  return (
    <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.02] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.03]">
        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{title}</p>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function _Cell({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-0.5">{label}</p>
      <p className="text-sm text-gray-800 dark:text-white/90 break-all">{value ?? "—"}</p>
    </div>
  );
}

function ShowModal({ pageId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tokenInfo, setTokenInfo] = useState(null);
  const [tokenChecking, setTokenChecking] = useState(false);
  const [tokenError, setTokenError] = useState("");

  useEffect(() => {
    fetchPage(pageId)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [pageId]);

  function handleCheckToken() {
    setTokenChecking(true);
    setTokenError("");
    setTokenInfo(null);
    fetchPageTokenInfo(pageId)
      .then(setTokenInfo)
      .catch((err) => setTokenError(err.message))
      .finally(() => setTokenChecking(false));
  }

  function fmtExpiry(info) {
    if (info.is_permanent) return "Never expires";
    if (!info.expires_at) return "Unknown";
    return new Date(info.expires_at * 1000).toLocaleDateString("en-GB", {
      day: "2-digit", month: "short", year: "numeric",
    });
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  const sub = data?.subscription;
  const cat = data?.catalog;
  const orders = data?.orders;
  const bp = data?.business_profile;
  const purchases = data?.purchases || [];
  const blocker = data ? getLlmBlocker({
    llm_enabled: data.llm_enabled,
    is_meta_connected: data.is_meta_connected,
    subscription_state: sub?.state,
    server_paid_until: sub?.server_paid_until,
    server_days_left: sub?.server_days_left,
  }) : null;

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Page Details</h2>
            {data && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {data.page_name || data.page_username} · {data.page_username}
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {loading && (
            <div className="space-y-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-16 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          {data && (
            <>
              {/* Overview */}
              <_Section title="Overview">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-3">
                  <_Cell label="Page Name" value={data.page_name || "—"} />
                  <_Cell label="Username" value={data.page_username} />
                  <_Cell label="Registered" value={fmtDate(data.created_at)} />
                  <_Cell label="Meta Page ID" value={data.meta_page_id || "—"} />
                  <_Cell label="Meta" value={data.is_meta_connected ? "Connected" : "Pending"} />
                  <_Cell label="LLM Toggle" value={data.llm_enabled ? "Enabled" : "Disabled"} />
                  <_Cell label="Conversation Log" value={data.conversation_log_enabled ? "Enabled" : "Disabled"} />
                  <_Cell
                    label="Page URL"
                    value={data.page_url ? (
                      <a href={data.page_url} target="_blank" rel="noopener noreferrer" className="text-brand-500 hover:underline">
                        {data.page_url.replace(/^https?:\/\//, "")}
                      </a>
                    ) : "—"}
                  />
                </div>
                <div className="mt-4 rounded-lg border border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center gap-3 bg-gray-50 dark:bg-white/[0.02]">
                  <div className={`w-2.5 h-2.5 rounded-full ${blocker ? "bg-amber-400" : "bg-emerald-500"}`} />
                  <p className={`text-sm font-medium ${blocker ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                    LLM Status: {blocker ? `Blocked — ${blocker}` : "Running"}
                  </p>
                </div>
              </_Section>

              {/* Subscription + BundlePack */}
              <_Section title="Subscription">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-3">
                  <_Cell label="State" value={sub?.state ? sub.state.charAt(0).toUpperCase() + sub.state.slice(1) : "Not assigned"} />
                  <_Cell label="Catalog Status" value={sub?.catalog_status || "—"} />
                  <_Cell label="Server Days Left" value={sub?.server_days_left != null ? `${sub.server_days_left} days` : "—"} />
                  <_Cell label="Server Paid Until" value={fmtDate(sub?.server_paid_until)} />
                  <_Cell label="Messages Left" value={sub?.messages_remaining != null ? Number(sub.messages_remaining).toLocaleString() : "—"} />
                  <_Cell label="Messages Depleted" value={fmtDate(sub?.messages_depleted_at)} />
                  <_Cell label="Product Slots" value={`${sub?.product_slots_used ?? 0} / ${sub?.product_slots_purchased ?? 0}`} />
                  <_Cell label="Slider Selection" value={sub?.selected_products ?? "—"} />
                  <_Cell label="Grace Started" value={fmtDate(sub?.grace_started_at)} />
                </div>
                <div className="mt-4">
                  <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Bundle Pack</p>
                  {sub?.bundle_pack ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] p-4">
                      <_Cell label="Name" value={sub.bundle_pack.name} />
                      <_Cell label="Code" value={sub.bundle_pack.code} />
                      <_Cell label="Price" value={`৳${sub.bundle_pack.price_bdt}`} />
                      <_Cell label="Trial?" value={sub.bundle_pack.is_trial ? "Yes" : "No"} />
                      <_Cell label="Duration" value={`${sub.bundle_pack.duration_days} days`} />
                      <_Cell label="Max Products" value={sub.bundle_pack.max_products} />
                      <_Cell label="Base Messages" value={Number(sub.bundle_pack.base_messages).toLocaleString()} />
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400 italic">No bundle pack assigned.</p>
                  )}
                </div>
              </_Section>

              {/* Catalog stats */}
              <_Section title="Catalog & Cost">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                  <_Cell label="Products Total" value={cat?.products_count ?? 0} />
                  <_Cell label="Products Live" value={cat?.live_products_count ?? 0} />
                  <_Cell label="Enrichment BDT" value={`৳${Number(cat?.enrichment_cost_bdt ?? 0).toFixed(4)}`} />
                  <_Cell label="Enrichment USD" value={`$${Number(cat?.enrichment_cost_usd ?? 0).toFixed(6)}`} />
                </div>
              </_Section>

              {/* Orders */}
              <_Section title="Orders">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                  <_Cell label="Total" value={orders?.total ?? 0} />
                  {orders?.by_status && Object.entries(orders.by_status).map(([status, count]) => (
                    <_Cell key={status} label={status.replace(/_/g, " ")} value={count} />
                  ))}
                </div>
              </_Section>

              {/* Business profile */}
              <_Section title="Business Profile">
                {bp ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-3">
                      <_Cell label="Address" value={bp.address || "—"} />
                      <_Cell label="Delivery Charge" value={bp.delivery_charge_default != null ? `৳${Number(bp.delivery_charge_default).toFixed(2)}` : "—"} />
                      <_Cell label="COD" value={bp.cod_enabled ? "Enabled" : "Disabled"} />
                      <_Cell label="Max Delivery Days" value={bp.max_delivery_days ?? "—"} />
                      <_Cell label="Return Policy" value={bp.return_policy || "—"} />
                    </div>
                    {(bp.business_types || []).length > 0 && (
                      <div className="mt-3">
                        <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Business Types</p>
                        <div className="flex flex-wrap gap-1.5">
                          {bp.business_types.map((t) => (
                            <span key={t} className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">{t}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {(bp.accepted_payment_methods || []).length > 0 && (
                      <div className="mt-3">
                        <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1.5">Payment Methods</p>
                        <div className="flex flex-wrap gap-1.5">
                          {bp.accepted_payment_methods.map((m, i) => (
                            <span key={i} className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                              {(m.method || "").toUpperCase()}{m.number ? `: ${m.number}` : ""}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">No business profile filled out yet.</p>
                )}
              </_Section>

              {/* Purchase history */}
              <_Section title={`Purchase History (${purchases.length})`}>
                {purchases.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">No purchases recorded.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="text-gray-500 dark:text-gray-400">
                        <tr>
                          <th className="text-left py-2 pr-3">Date</th>
                          <th className="text-left py-2 pr-3">SKU</th>
                          <th className="text-right py-2 pr-3">Amount</th>
                          <th className="text-left py-2 pr-3">Method</th>
                          <th className="text-right py-2 pr-3">Slots</th>
                          <th className="text-right py-2 pr-3">Messages</th>
                          <th className="text-right py-2">Server days</th>
                        </tr>
                      </thead>
                      <tbody className="text-gray-700 dark:text-gray-300">
                        {purchases.map((pu) => (
                          <tr key={pu.id} className="border-t border-gray-100 dark:border-gray-800">
                            <td className="py-2 pr-3">{fmtDate(pu.created_at)}</td>
                            <td className="py-2 pr-3">{pu.sku_type}</td>
                            <td className="py-2 pr-3 text-right">৳{Number(pu.amount_paid_bdt).toFixed(2)}</td>
                            <td className="py-2 pr-3">{pu.payment_method}</td>
                            <td className="py-2 pr-3 text-right">{pu.granted_product_slots}</td>
                            <td className="py-2 pr-3 text-right">{Number(pu.granted_messages).toLocaleString()}</td>
                            <td className="py-2 text-right">{pu.granted_server_days}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </_Section>

              {/* Meta token */}
              {data.is_meta_connected && (
                <_Section title="Meta Token">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Inspect the stored Meta page access token.</p>
                    <button
                      onClick={handleCheckToken}
                      disabled={tokenChecking}
                      className="text-xs font-medium px-3 py-1 rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-60"
                    >
                      {tokenChecking ? "Checking…" : "Check Token"}
                    </button>
                  </div>
                  {tokenError && <p className="text-xs text-red-500">{tokenError}</p>}
                  {tokenInfo && (
                    <div className="flex flex-wrap gap-2 mt-1">
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400">{tokenInfo.type}</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${tokenInfo.is_valid ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400" : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400"}`}>
                        {tokenInfo.is_valid ? "Valid" : "Expired / Invalid"}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${tokenInfo.is_permanent ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400" : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"}`}>
                        {fmtExpiry(tokenInfo)}
                      </span>
                    </div>
                  )}
                </_Section>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800">
          <button onClick={onClose} className="w-full h-10 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Reset-password result modal (S2.M2 pivoted) ── */
/* ── Reset Password Confirm Modal ── */
function ResetPasswordConfirmModal({ page, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setError("");
    setLoading(true);
    try {
      await onConfirm(page);
    } catch (err) {
      setError(err.message || "Password reset failed.");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <div className="flex justify-center mb-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-500/10">
            <svg className="w-6 h-6 text-amber-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1.001.43-1.563A6 6 0 1 1 21.75 8.25Z" />
            </svg>
          </div>
        </div>
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Reset Password</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
          Generate a new password for <span className="font-medium text-gray-700 dark:text-gray-300">{page.page_name || page.page_username}</span>. Every browser currently logged in as this page will be signed out immediately.
        </p>
        {error && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
        )}
        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors disabled:opacity-60">
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={loading} className="flex-1 h-11 rounded-lg bg-amber-500 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-60 transition-colors">
            {loading ? "Resetting…" : "Reset password"}
          </button>
        </div>
      </div>
    </div>
  );
}


function ResetPasswordModal({ page, result, onClose }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(result.new_password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Password reset</h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              <span className="font-medium text-gray-600 dark:text-gray-300">{page.page_name || page.page_username}</span> — every existing session for this page has been invalidated.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            ⚠️ This is the only time the new password will be shown. Copy it now and hand it to the page owner.
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">New password</label>
            <div className="flex gap-2">
              <input readOnly value={result.new_password}
                     className="flex-1 font-mono rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white/90"/>
              <button onClick={copy}
                      className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
            <p><span className="font-medium text-gray-700 dark:text-gray-300">Page:</span> {result.page_username}</p>
            <p><span className="font-medium text-gray-700 dark:text-gray-300">Session generation:</span> {result.session_epoch}</p>
          </div>
          <button onClick={onClose}
                  className="mt-2 w-full h-11 rounded-lg bg-gray-100 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}


/* ── Main page ── */
export default function Pages() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [showTarget, setShowTarget] = useState(null);
  const [connectMetaTarget, setConnectMetaTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMsg, setBulkMsg] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [resetResult, setResetResult] = useState(null);
  const [resetConfirmTarget, setResetConfirmTarget] = useState(null);
  const [assignTarget, setAssignTarget] = useState(null);
  const [notice, setNotice] = useState(null); // { title, message, tone: "success" | "error" | "info" }

  const { data: pagesData, isLoading, error } = useQuery({
    queryKey: ["pages"],
    queryFn: fetchPages,
  });
  useAuthGuard(error);

  const pages = pagesData?.items ?? [];
  const loading = isLoading;

  const filtered = pages.filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      p.page_name?.toLowerCase().includes(q) ||
      p.page_username?.toLowerCase().includes(q)
    );
  });

  const counts = {
    total: pages.length,
    connected: pages.filter((p) => p.is_meta_connected).length,
    pending: pages.filter((p) => !p.is_meta_connected).length,
  };

  function invalidate() { qc.invalidateQueries({ queryKey: ["pages"] }); }

  function onRegistered()        { setShowRegister(false); invalidate(); }
  function onMetaConnected()     { setConnectMetaTarget(null); invalidate(); }
  function onDeleted()           { setDeleteTarget(null); invalidate(); }

  function triggerReset(page) {
    setResetConfirmTarget(page);
  }

  async function performReset(page) {
    // Called from ResetPasswordConfirmModal; throws on failure so the
    // modal can render the error inline (matches DeleteModal's behaviour).
    const result = await adminResetPagePassword(page.id);
    setResetConfirmTarget(null);
    setResetTarget(page);
    setResetResult(result);
  }

  async function handleToggleConversationLog(page) {
    try {
      const result = await toggleConversationLog(page.id);
      qc.invalidateQueries({ queryKey: ["pages"] });
      const displayName = page.page_name || page.page_username;
      setNotice(
        result.conversation_log_enabled
          ? {
              tone: "success",
              title: "Conversation log enabled",
              message: `Every inbound and outbound message on ${displayName} will now be written to backend/logs/${page.page_username}/{psid}/conversation.log.`,
            }
          : {
              tone: "info",
              title: "Conversation log disabled",
              message: `No new messages will be recorded for ${displayName}. Existing log files stay on disk.`,
            }
      );
    } catch (err) {
      setNotice({
        tone: "error",
        title: "Toggle failed",
        message: err.message || "Failed to toggle conversation log.",
      });
    }
  }

  async function checkWebhookHealth(page) {
    try {
      const result = await fetchWebhookHealth(page.id);
      const label = {
        healthy: "✅ Healthy",
        missing_messages_field: "⚠️ Subscribed but not on 'messages' field",
        not_subscribed: "❌ Not subscribed",
        not_connected: "ℹ️ Meta not connected yet",
        error: "❌ Meta call failed",
      }[result.status] || result.status;
      const fields = result.subscribed_fields?.length ? `\nSubscribed fields: ${result.subscribed_fields.join(", ")}` : "";
      alert(`${label}\n\n${result.message}${fields}`);
    } catch (err) {
      alert(err.message || "Webhook health check failed.");
    }
  }

  // ── Bulk selection helpers (S3.M1) ──
  const filteredIds = filtered.map((p) => p.id);
  const allVisibleSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedIds.has(id));
  function toggleId(id) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  }
  function toggleAllVisible() {
    const next = new Set(selectedIds);
    if (allVisibleSelected) filteredIds.forEach((id) => next.delete(id));
    else filteredIds.forEach((id) => next.add(id));
    setSelectedIds(next);
  }
  function clearSelection() { setSelectedIds(new Set()); }
  async function runBulk(action, confirmPrompt) {
    if (selectedIds.size === 0) return;
    if (confirmPrompt && !confirm(confirmPrompt.replace("{n}", selectedIds.size))) return;
    setBulkBusy(true);
    setBulkMsg(null);
    try {
      const result = await bulkPageAction(action, Array.from(selectedIds));
      setBulkMsg({
        type: result.failed_count > 0 ? "warn" : "success",
        text: `${result.succeeded_count} succeeded, ${result.failed_count} failed.`,
      });
      clearSelection();
      invalidate();
    } catch (err) {
      setBulkMsg({ type: "error", text: err.message || "Bulk action failed." });
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Pages</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Register and manage Facebook pages for your customers.</p>
          </div>
          <button
            onClick={() => setShowRegister(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Register Page
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Pages" value={counts.total} dot="bg-brand-500" loading={loading} />
          <StatCard label="Meta Connected" value={counts.connected} dot="bg-blue-500" loading={loading} />
          <StatCard label="Meta Pending" value={counts.pending} dot="bg-amber-400" loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Table header: title + search */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Page List
              {!loading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {filtered.length} {filtered.length === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            <div className="relative w-full sm:w-64">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, username…"
                autoComplete="off"
                className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          {/* Bulk action bar (S3.M1) */}
          {selectedIds.size > 0 && (
            <div className="mx-5 my-3 flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 dark:border-blue-800 dark:bg-blue-500/10">
              <span className="text-sm font-medium text-blue-800 dark:text-blue-300">
                {selectedIds.size} selected
              </span>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <button disabled={bulkBusy}
                        onClick={() => runBulk("enable_llm")}
                        className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-700 dark:bg-gray-900 dark:text-blue-300">
                  Enable LLM
                </button>
                <button disabled={bulkBusy}
                        onClick={() => runBulk("disable_llm")}
                        className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-700 dark:bg-gray-900 dark:text-blue-300">
                  Disable LLM
                </button>
                <button disabled={bulkBusy}
                        onClick={() => runBulk("delete", "Delete {n} pages? This cascades to business profiles and cannot be undone.")}
                        className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-700 dark:bg-gray-900 dark:text-red-300">
                  Delete
                </button>
                <button onClick={clearSelection}
                        className="rounded-lg px-3 py-1.5 text-xs text-blue-700 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-500/20">
                  Clear
                </button>
              </div>
            </div>
          )}
          {bulkMsg && (
            <div className={`mx-5 my-2 rounded-lg px-3 py-2 text-xs ${
              bulkMsg.type === "success" ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300" :
              bulkMsg.type === "warn"    ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" :
                                           "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
            }`}>{bulkMsg.text}</div>
          )}

          <div className="max-w-full overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <th className="px-5 py-3 sm:px-6 text-left w-10">
                    <input type="checkbox"
                           checked={allVisibleSelected}
                           onChange={toggleAllVisible}
                           aria-label="Select all"
                           className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
                  </th>
                  {["Business", "Username", "Meta", "Page Link", "Registered", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={7} rows={5} />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search
                        ? `No pages match "${search}".`
                        : 'No pages yet. Click "Register Page" to add one.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4 sm:px-6">
                        <input type="checkbox"
                               checked={selectedIds.has(p.id)}
                               onChange={() => toggleId(p.id)}
                               aria-label={`Select ${p.page_name || p.page_username}`}
                               className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
                      </td>
                      {/* Business name */}
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center">
                            <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253M3 12c0 .778.099 1.533.284 2.253" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90">{p.page_name || "—"}</p>
                          </div>
                        </div>
                      </td>
                      {/* Username */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm font-mono text-gray-600 dark:text-gray-300">{p.page_username}</span>
                      </td>
                      {/* Meta status */}
                      <td className="px-5 py-4 sm:px-6">
                        <MetaBadge connected={p.is_meta_connected} />
                      </td>
                      {/* Page link */}
                      <td className="px-5 py-4 sm:px-6">
                        {p.page_url ? (
                          <a
                            href={p.page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-brand-500 hover:text-brand-600 underline max-w-[220px] inline-block truncate align-bottom"
                            title={p.page_url}
                          >
                            {p.page_url.replace(/^https?:\/\//, "")}
                          </a>
                        ) : (
                          <span className="text-sm text-gray-400 dark:text-gray-500">—</span>
                        )}
                      </td>
                      {/* Date */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{fmtDate(p.created_at)}</span>
                      </td>
                      {/* Actions */}
                      <td className="px-5 py-4 sm:px-6">
                        <KebabMenu items={[
                          { label: "View Details",    onClick: () => setShowTarget(p) },
                          { label: "Assign Bundle Pack", onClick: () => setAssignTarget(p) },
                          "divider",
                          ...(!p.is_meta_connected
                              ? [{ label: "Connect Meta", onClick: () => setConnectMetaTarget(p) }]
                              : [
                                  { label: "Reconnect Meta", onClick: () => setConnectMetaTarget(p) },
                                  { label: "Check Webhook Health", onClick: () => checkWebhookHealth(p) },
                                ]),
                          {
                            label: p.conversation_log_enabled ? "Disable Conversation Log" : "Enable Conversation Log",
                            onClick: () => handleToggleConversationLog(p),
                          },
                          { label: "Reset Password", onClick: () => triggerReset(p) },
                          { label: "Delete", onClick: () => setDeleteTarget(p), danger: true },
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showTarget && <ShowModal pageId={showTarget.id} onClose={() => setShowTarget(null)} />}
      {showRegister && <RegisterModal onClose={() => setShowRegister(false)} onRegistered={onRegistered} />}
      {connectMetaTarget && (
        <ConnectMetaModal
          page={connectMetaTarget}
          onClose={() => setConnectMetaTarget(null)}
          onConnected={onMetaConnected}
        />
      )}
      {deleteTarget && (
        <DeleteModal
          page={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={onDeleted}
        />
      )}
      {resetConfirmTarget && (
        <ResetPasswordConfirmModal
          page={resetConfirmTarget}
          onClose={() => setResetConfirmTarget(null)}
          onConfirm={performReset}
        />
      )}
      {resetResult && resetTarget && (
        <ResetPasswordModal
          page={resetTarget}
          result={resetResult}
          onClose={() => { setResetResult(null); setResetTarget(null); }}
        />
      )}
      {notice && <NoticeModal notice={notice} onClose={() => setNotice(null)} />}
      {assignTarget && (
        <AssignSubscriptionModal
          pageId={assignTarget.id}
          pageName={assignTarget.page_name || assignTarget.page_username}
          onClose={() => setAssignTarget(null)}
          onSuccess={() => { setAssignTarget(null); invalidate(); }}
        />
      )}
    </Layout>
  );
}
