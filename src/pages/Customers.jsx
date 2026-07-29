import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { keepPreviousData } from "@tanstack/react-query";
import Layout from "../components/Layout";
import KebabMenu from "../components/KebabMenu";
import { useAuthGuard } from "../hooks/useAuthGuard";
import {
  fetchCustomer,
  fetchCustomerCounts,
  fetchCustomers,
  createCustomer,
  updateCustomer,
  activateCustomer,
  deactivateCustomer,
  resetCustomerPassword,
  deleteCustomer,
} from "../api";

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

/* ── Status badge ── */
function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
      Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inactive
    </span>
  );
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/* ── Skeleton rows ── */
function SkeletonRows({ cols = 6, rows = 5 }) {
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

/* ── Input field ── */
function Field({ label, type = "text", value, onChange, placeholder, required }) {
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
    </div>
  );
}

/* ── Create Modal ── */
function CreateModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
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
      const customer = await createCustomer({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone || undefined,
      });
      onCreated(customer);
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
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Add Customer</h2>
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
          <Field label="Full Name" value={form.name} onChange={set("name")} placeholder="John Doe" required />
          <Field label="Email" type="email" value={form.email} onChange={set("email")} placeholder="john@example.com" required />
          <Field label="Password" type="password" value={form.password} onChange={set("password")} placeholder="Min. 6 characters" required />
          <Field label="Phone" value={form.phone} onChange={set("phone")} placeholder="+880 1700 000000" />
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Edit Modal ── */
function EditModal({ customer, onClose, onUpdated }) {
  const [form, setForm] = useState({
    name: customer.name || "",
    email: customer.email || "",
    phone: customer.phone || "",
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
      const payload = {};
      if (form.name !== customer.name) payload.name = form.name;
      if (form.email !== customer.email) payload.email = form.email;
      if (form.phone !== (customer.phone || "")) payload.phone = form.phone || null;
      const updated = await updateCustomer(customer.id, payload);
      onUpdated(updated);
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
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Edit Customer</h2>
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
          <Field label="Full Name" value={form.name} onChange={set("name")} placeholder="John Doe" required />
          <Field label="Email" type="email" value={form.email} onChange={set("email")} placeholder="john@example.com" required />
          <Field label="Phone" value={form.phone} onChange={set("phone")} placeholder="+880 1700 000000" />
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Delete Confirm Modal ── */
function DeleteModal({ customer, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setError("");
    setLoading(true);
    try {
      await deleteCustomer(customer.id);
      onDeleted(customer.id);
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
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Delete Customer</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
          This will permanently delete <span className="font-medium text-gray-700 dark:text-gray-300">{customer.name}</span> and all their pages. This cannot be undone.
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

/* ── Reset Password Result Modal ── */
function ResetResultModal({ customer, newPassword, onClose }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(newPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6">
        <div className="flex justify-center mb-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-500/10">
            <svg className="w-6 h-6 text-brand-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 0 1 21.75 8.25Z" />
            </svg>
          </div>
        </div>
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Password Reset</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-4">
          New password for <span className="font-medium text-gray-700 dark:text-gray-300">{customer.name}</span>:
        </p>
        <div className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-4 py-3 mb-5">
          <code className="flex-1 text-sm font-mono text-gray-800 dark:text-white/90 break-all">{newPassword}</code>
          <button onClick={copy} className="text-gray-400 hover:text-brand-500 transition-colors flex-shrink-0" title="Copy">
            {copied ? (
              <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mb-4">Share this with the customer. It will not be shown again.</p>
        <button onClick={onClose} className="w-full h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 transition-colors">
          Done
        </button>
      </div>
    </div>
  );
}

/* ── Customer show modal ── */
function ShowModal({ customerId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCustomer(customerId)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [customerId]);

  function fmtDate(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">Customer Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {loading && (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-5 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          )}
          {error && <p className="text-sm text-red-500">{error}</p>}
          {data && (
            <>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Name",    value: data.name },
                  { label: "Email",   value: data.email },
                  { label: "Phone",   value: data.phone || "—" },
                  { label: "Status",  value: data.is_active ? "Active" : "Inactive" },
                  { label: "Joined",  value: fmtDate(data.created_at) },
                  { label: "Pages",   value: data.pages_count },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                    <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
                    <p className="text-sm font-medium text-gray-800 dark:text-white/90">{value}</p>
                  </div>
                ))}
              </div>
              {data.pages?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-3">Registered Pages</p>
                  <div className="space-y-2">
                    {data.pages.map((p) => (
                      <div key={p.id} className="flex items-center justify-between rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-white/90">{p.page_name || p.page_username}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 font-mono">{p.page_username}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.is_meta_connected ? "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400" : "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"}`}>
                            {p.is_meta_connected ? "Meta ✓" : "Meta Pending"}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.is_active ? "bg-green-50 text-green-600 dark:bg-green-500/15 dark:text-green-400" : "bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400"}`}>
                            {p.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <button onClick={onClose} className="w-full h-10 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 20;

/* ── Main page ── */
export default function Customers() {
  const qc = useQueryClient();

  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [showTarget, setShowTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetResult, setResetResult] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const { data: pageData, isLoading, error } = useQuery({
    queryKey: ["customers", offset, search],
    queryFn: () => fetchCustomers({ offset, limit: PAGE_SIZE, search }),
    placeholderData: keepPreviousData,
  });
  const { data: counts, error: countsError } = useQuery({
    queryKey: ["customer-counts"],
    queryFn: fetchCustomerCounts,
  });
  useAuthGuard(error, countsError);

  const customers  = pageData?.items ?? [];
  const pagination = pageData?.pagination ?? { count: 0, offset, limit: PAGE_SIZE, has_next: false };
  const loading    = isLoading;

  // Debounce search: update `search` (query key) 400ms after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setOffset(0); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const currentPage = Math.floor(pagination.offset / PAGE_SIZE) + 1;
  const totalPages  = Math.ceil(pagination.count / PAGE_SIZE) || 1;

  function goToPage(page) { setOffset((page - 1) * PAGE_SIZE); }

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["customers"] });
    qc.invalidateQueries({ queryKey: ["customer-counts"] });
  }

  async function handleToggleActive(customer) {
    setActionLoading(customer.id);
    try {
      await (customer.is_active ? deactivateCustomer(customer.id) : activateCustomer(customer.id));
      invalidate();
    } catch {
      // keep state
    } finally {
      setActionLoading(null);
    }
  }

  async function handleResetPassword(customer) {
    setActionLoading(customer.id);
    try {
      const result = await resetCustomerPassword(customer.id);
      setResetResult({ customer: result.customer, newPassword: result.new_password });
    } catch {
      // silent
    } finally {
      setActionLoading(null);
    }
  }

  function onCreated() { setShowCreate(false); setOffset(0); invalidate(); }
  function onUpdated()  { setEditTarget(null); invalidate(); }
  function onDeleted()  { setDeleteTarget(null); invalidate(); }

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Page header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Customers</h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage all registered customers and their access.</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Customer
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total Customers" value={counts?.total} dot="bg-brand-500" loading={loading} />
          <StatCard label="Active" value={counts?.active} dot="bg-green-500" loading={loading} />
          <StatCard label="Inactive" value={counts?.inactive} dot="bg-gray-400" loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          {/* Table header row: title + search */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Customer List
              {!loading && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {pagination.count} {pagination.count === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            {/* Search input */}
            <div className="relative w-full sm:w-64">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, phone…"
                autoComplete="off"
                className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          <div className="max-w-full overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {["Name", "Email", "Phone", "Status", "Joined", "Actions"].map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={6} rows={5} />
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search ? `No customers match "${search}".` : 'No customers yet. Click "Add Customer" to create one.'}
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      {/* Name */}
                      <td className="px-5 py-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
                            <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                              {(c.name || "?")[0].toUpperCase()}
                            </span>
                          </div>
                          <span className="text-sm font-medium text-gray-800 dark:text-white/90">{c.name}</span>
                        </div>
                      </td>
                      {/* Email */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{c.email}</span>
                      </td>
                      {/* Phone */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{c.phone || "—"}</span>
                      </td>
                      {/* Status */}
                      <td className="px-5 py-4 sm:px-6">
                        <Badge active={c.is_active} />
                      </td>
                      {/* Joined */}
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{fmtDate(c.created_at)}</span>
                      </td>
                      {/* Actions */}
                      <td className="px-5 py-4 sm:px-6">
                        <KebabMenu items={[
                          { label: "View Details",    onClick: () => setShowTarget(c) },
                          "divider",
                          { label: "Edit",            onClick: () => setEditTarget(c) },
                          { label: "Reset Password",  onClick: () => handleResetPassword(c), disabled: actionLoading === c.id },
                          { label: c.is_active ? "Deactivate" : "Activate", onClick: () => handleToggleActive(c), disabled: actionLoading === c.id },
                          "divider",
                          { label: "Delete",          onClick: () => setDeleteTarget(c), danger: true },
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination footer */}
          {!loading && pagination.count > PAGE_SIZE && (
            <div className="flex items-center justify-between px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Page <span className="font-medium text-gray-700 dark:text-gray-300">{currentPage}</span> of{" "}
                <span className="font-medium text-gray-700 dark:text-gray-300">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-white/5 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                  </svg>
                  Prev
                </button>
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={!pagination.has_next}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-white/5 transition-colors"
                >
                  Next
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showTarget && <ShowModal customerId={showTarget.id} onClose={() => setShowTarget(null)} />}
      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreated={onCreated} />}
      {editTarget && <EditModal customer={editTarget} onClose={() => setEditTarget(null)} onUpdated={onUpdated} />}
      {deleteTarget && <DeleteModal customer={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={onDeleted} />}
      {resetResult && <ResetResultModal customer={resetResult.customer} newPassword={resetResult.newPassword} onClose={() => setResetResult(null)} />}
    </Layout>
  );
}
