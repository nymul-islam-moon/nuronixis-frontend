import { useEffect, useState } from "react";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import Layout from "./Layout";
import KebabMenu from "./KebabMenu";
import Pagination from "./Pagination";
import { useAuthGuard } from "../hooks/useAuthGuard";

/* ── Formatters ── */
function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtPrice(cents) {
  return `${(cents / 100).toLocaleString("en-BD", { minimumFractionDigits: 2 })} BDT`;
}
function fmtNumber(n) { return (n ?? 0).toLocaleString("en-BD"); }
function parsePriceToCents(v) { const n = parseFloat(v); return isNaN(n) ? 0 : Math.round(n * 100); }

/* ── Small shared bits ── */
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

function Badge({ active }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-500">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" />Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 dark:bg-white/5 dark:text-gray-400">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />Inactive
    </span>
  );
}

function SkeletonRows({ cols, rows = 5 }) {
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

/* ── Field renderer ── */
function FormField({ field, value, onChange, isCreate }) {
  if (field.type === "toggle") {
    return (
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">{field.label}</label>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onChange(!value)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${value ? "bg-brand-500" : "bg-gray-200 dark:bg-gray-700"}`}
          >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${value ? "translate-x-5" : "translate-x-0"}`} />
          </button>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {value ? "Yes" : "No"}
          </span>
        </div>
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <div>
        <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">{field.label}</label>
        <textarea
          autoComplete="off"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          placeholder={field.placeholder}
          className="w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
        />
      </div>
    );
  }
  const numeric = field.type === "number" || field.type === "currency";
  const decimal = field.type === "currency";
  const readOnly = !isCreate && field.createOnly;
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
        {field.label}{field.required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type="text"
        inputMode={decimal ? "decimal" : numeric ? "numeric" : "text"}
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value;
          if (numeric && raw !== "" && field.max != null && Number(raw) > field.max) {
            onChange(String(field.max));
            return;
          }
          onChange(raw);
        }}
        placeholder={field.placeholder}
        required={field.required && !readOnly}
        readOnly={readOnly}
        autoComplete="off"
        className={`h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:placeholder:text-white/30 dark:focus:border-brand-800 ${readOnly ? "text-gray-400 dark:text-gray-500 cursor-not-allowed" : "text-gray-800 dark:text-white/90"}`}
      />
      {field.hint && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{field.hint}</p>}
    </div>
  );
}

/* ── Row modal (create / edit) ── */
function RowFormModal({ title, initial, fields, onClose, onSubmit, isCreate, formFooter }) {
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    for (const f of fields) {
      if (f.required && (isCreate || !f.createOnly)) {
        const v = form[f.name];
        if (v === "" || v === undefined || v === null) {
          setError(`${f.label} is required.`);
          return;
        }
      }
    }
    setLoading(true);
    try {
      const payload = {};
      for (const f of fields) {
        if (!isCreate && f.createOnly) continue;
        const raw = form[f.name];
        if (f.type === "currency") payload[f.name === "price" ? "price_cents" : (f.apiKey || f.name)] = parsePriceToCents(raw);
        else if (f.type === "number") payload[f.apiKey || f.name] = raw === "" ? undefined : parseInt(raw, 10);
        else if (f.type === "toggle") payload[f.name] = !!raw;
        else if (f.type === "textarea") payload[f.name] = raw?.trim() || null;
        else payload[f.name] = typeof raw === "string" ? raw.trim() : raw;
      }
      await onSubmit(payload);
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
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>
          )}
          {fields.map((f) => (
            <FormField key={f.name} field={f} isCreate={isCreate}
              value={form[f.name]}
              onChange={(v) => setForm((prev) => ({ ...prev, [f.name]: v }))} />
          ))}
          {formFooter && formFooter(form, (patch) => setForm((prev) => ({ ...prev, ...patch })))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="flex-1 h-11 rounded-lg bg-brand-500 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition-colors">
              {loading ? "Saving…" : isCreate ? "Create" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Delete confirm ── */
function DeleteModal({ label, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function handleDelete() {
    setError("");
    setLoading(true);
    try { await onConfirm(); } catch (err) { setError(err.message); setLoading(false); }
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
        <h3 className="text-center text-base font-semibold text-gray-800 dark:text-white/90 mb-1">Delete Row</h3>
        <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-5">
          Delete <span className="font-medium text-gray-700 dark:text-gray-300">{label}</span>?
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

const PAGE_SIZE = 20;

/* ── Main catalog page ── */
export default function CatalogPage({
  title, subtitle, api, queryKey,
  fields,
  columns,
  rowLabel,
  emptyMessage,
  addLabel = "Add",
  formFooter,          // optional (form, setValues) => JSX — injected below form fields
  rowDetails,          // optional (row) => JSX — adds a "View Details" kebab item + read-only modal
  minimal = false,     // small/rarely-changing lists — drop the repeated table-header
                        // title, status filter, sort dropdown, and search box
}) {
  const qc = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [deleteRow, setDeleteRow] = useState(null);
  const [detailsRow, setDetailsRow] = useState(null);
  // S5.M3 — client-side sort + active filter over the current page.
  const [sortBy, setSortBy] = useState("created_desc");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: pageData, isLoading, error } = useQuery({
    queryKey: [queryKey, offset, search],
    queryFn: () => api.list({ offset, limit: PAGE_SIZE, search }),
    placeholderData: keepPreviousData,
  });
  useAuthGuard(error);

  const rawRows = pageData?.items ?? [];
  const pagination = pageData?.pagination ?? { count: 0, offset, limit: PAGE_SIZE, has_next: false };
  const loading = isLoading;

  // S5.M3 — apply client-side filter + sort on top of the paginated slice.
  const rows = (() => {
    let out = statusFilter === "active" ? rawRows.filter((r) => r.is_active)
            : statusFilter === "inactive" ? rawRows.filter((r) => !r.is_active)
            : rawRows.slice();
    const cmp = {
      created_desc: (a, b) => (b.created_at || "").localeCompare(a.created_at || ""),
      created_asc:  (a, b) => (a.created_at || "").localeCompare(b.created_at || ""),
      price_asc:    (a, b) => (a.price_cents ?? 0) - (b.price_cents ?? 0),
      price_desc:   (a, b) => (b.price_cents ?? 0) - (a.price_cents ?? 0),
      name_asc:     (a, b) => (a.display_name || "").localeCompare(b.display_name || ""),
      name_desc:    (a, b) => (b.display_name || "").localeCompare(a.display_name || ""),
    }[sortBy];
    if (cmp) out.sort(cmp);
    return out;
  })();

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setOffset(0); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const currentPage = Math.floor(pagination.offset / PAGE_SIZE) + 1;
  function goToPage(page) { setOffset((page - 1) * PAGE_SIZE); }
  function invalidate() { qc.invalidateQueries({ queryKey: [queryKey] }); }

  // Build initial form values
  function initialFormFromRow(row) {
    const out = {};
    for (const f of fields) {
      if (f.type === "currency") {
        const key = f.apiKey || (f.name === "price" ? "price_cents" : f.name);
        out[f.name] = row ? (row[key] / 100).toString() : "";
      } else if (f.type === "number") {
        const key = f.apiKey || f.name;
        out[f.name] = row ? (row[key]?.toString() ?? "") : (f.default?.toString() ?? "");
      } else if (f.type === "toggle") {
        out[f.name] = row ? !!row[f.name] : (f.default ?? true);
      } else {
        out[f.name] = row ? (row[f.name] ?? "") : "";
      }
    }
    return out;
  }

  const tableCols = [...columns.map((c) => c.label), "Status", "Created", "Actions"];

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>}
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            {addLabel}
          </button>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total" value={loading ? null : pagination.count} dot="bg-orange-400" loading={loading} />
          <StatCard label="Active" value={loading ? null : rows.filter((r) => r.is_active).length} dot="bg-green-500" loading={loading} />
          <StatCard label="Inactive" value={loading ? null : rows.filter((r) => !r.is_active).length} dot="bg-gray-400" loading={loading} />
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              {!minimal && title}
              {!loading && (
                <span className={minimal ? "text-xs font-normal text-gray-400 dark:text-gray-500" : "ml-2 text-xs font-normal text-gray-400 dark:text-gray-500"}>
                  {pagination.count} {pagination.count === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            {!minimal && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-lg border border-gray-200 bg-transparent px-2 text-xs text-gray-800 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                >
                  <option value="all">All status</option>
                  <option value="active">Active only</option>
                  <option value="inactive">Inactive only</option>
                </select>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                        className="h-9 rounded-lg border border-gray-200 bg-transparent px-2 text-xs text-gray-800 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90">
                  <option value="created_desc">Newest first</option>
                  <option value="created_asc">Oldest first</option>
                  <option value="price_asc">Price low → high</option>
                  <option value="price_desc">Price high → low</option>
                  <option value="name_asc">Name A → Z</option>
                  <option value="name_desc">Name Z → A</option>
                </select>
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
                    placeholder="Search by name…"
                    autoComplete="off"
                    className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:ring-[3px] focus:ring-brand-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="max-w-full overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {tableCols.map((h) => (
                    <th key={h} className="px-5 py-3 sm:px-6 text-left">
                      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <SkeletonRows cols={tableCols.length} />
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={tableCols.length} className="px-5 py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                      {search ? `No rows match "${search}".` : emptyMessage}
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                      {columns.map((c) => (
                        <td key={c.label} className="px-5 py-4 sm:px-6">
                          {c.render(row)}
                        </td>
                      ))}
                      <td className="px-5 py-4 sm:px-6"><Badge active={row.is_active} /></td>
                      <td className="px-5 py-4 sm:px-6">
                        <span className="text-sm text-gray-500 dark:text-gray-400">{fmtDate(row.created_at)}</span>
                      </td>
                      <td className="px-5 py-4 sm:px-6">
                        <KebabMenu items={[
                          ...(rowDetails ? [{ label: "View Details", onClick: () => setDetailsRow(row) }, "divider"] : []),
                          { label: "Edit", onClick: () => setEditRow(row) },
                          "divider",
                          { label: "Delete", onClick: () => setDeleteRow(row), danger: true },
                        ]} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && (
            <Pagination
              currentPage={currentPage}
              totalItems={pagination.count}
              pageSize={PAGE_SIZE}
              onPageChange={goToPage}
            />
          )}
        </div>
      </div>

      {showCreate && (
        <RowFormModal
          title={`Create ${addLabel.replace(/^Add\s*/i, "") || "Row"}`}
          initial={initialFormFromRow(null)}
          fields={fields}
          isCreate
          formFooter={formFooter}
          onClose={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await api.create(payload);
            setShowCreate(false);
            setOffset(0);
            invalidate();
          }}
        />
      )}

      {editRow && (
        <RowFormModal
          title={`Edit ${rowLabel(editRow)}`}
          initial={initialFormFromRow(editRow)}
          fields={fields}
          isCreate={false}
          formFooter={formFooter}
          onClose={() => setEditRow(null)}
          onSubmit={async (payload) => {
            await api.update(editRow.id, payload);
            setEditRow(null);
            invalidate();
          }}
        />
      )}

      {deleteRow && (
        <DeleteModal
          label={rowLabel(deleteRow)}
          onClose={() => setDeleteRow(null)}
          onConfirm={async () => {
            await api.delete(deleteRow.id);
            setDeleteRow(null);
            invalidate();
          }}
        />
      )}

      {detailsRow && rowDetails && (
        <DetailsModal title={rowLabel(detailsRow)} onClose={() => setDetailsRow(null)}>
          {rowDetails(detailsRow)}
        </DetailsModal>
      )}
    </Layout>
  );
}

/* ── Read-only row details ── */
function DetailsModal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">{children}</div>
      </div>
    </div>
  );
}

export { fmtDate, fmtPrice, fmtNumber, Badge };
