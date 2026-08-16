import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../components/Layout";
import ApprovalProgressBar from "../components/ApprovalProgressBar";
import { useApprovalJobs } from "../context/ApprovalJobContext";
import {
  approveUpload,
  bulkApproveUploads,
  fetchPages,
  fetchPendingUploads,
  rejectUpload,
} from "../api";
import { useAuthGuard } from "../hooks/useAuthGuard";
import { logError, logInfo } from "../logger";

const ITEMS_PER_PAGE = 10;

// ── Searchable page combobox ──────────────────────────────────────────────────
function PageCombobox({ pages, uploadsByPage, jobs, value, onChange }) {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pagesWithUploads = pages.filter((p) => (uploadsByPage[p.id]?.length || 0) > 0 || jobs[p.id]);

  const filtered = pagesWithUploads.filter((p) => {
    if (!search.trim()) return true;
    const name = (p.page_name || p.page_username || "").toLowerCase();
    return name.includes(search.toLowerCase());
  });

  const selectedPage  = pages.find((p) => p.id === value);
  const selectedName  = selectedPage ? (selectedPage.page_name?.trim() || selectedPage.page_username) : "Select a page…";
  const selectedCount = value ? (uploadsByPage[value]?.length || 0) : 0;

  return (
    <div ref={ref} className="relative w-full sm:w-80">
      <button
        type="button"
        onClick={() => { setOpen((o) => !o); setSearch(""); }}
        className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none focus:ring-[3px] focus:ring-blue-500/10 ${
          open
            ? "border-blue-400 dark:border-blue-600 bg-white dark:bg-gray-900"
            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-blue-300 dark:hover:border-blue-700"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {value && jobs[value] && <span className="flex-shrink-0">⏳</span>}
          <span className={`truncate font-medium ${value ? "text-gray-800 dark:text-white/90" : "text-gray-400 dark:text-gray-500"}`}>
            {selectedName}
          </span>
          {value && (
            <span className="flex-shrink-0 text-xs font-normal text-gray-400 dark:text-gray-500">
              ({selectedCount} pending)
            </span>
          )}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 dark:border-gray-800">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pages…"
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-white/90 placeholder:text-gray-400 focus:outline-none focus:border-blue-300 dark:focus:border-blue-700"
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-4 py-4 text-xs text-center text-gray-400 dark:text-gray-500">No pages found</p>
            ) : (
              filtered.map((p) => {
                const name    = p.page_name?.trim() || p.page_username;
                const count   = uploadsByPage[p.id]?.length || 0;
                const active  = value === p.id;
                const hasJob  = !!jobs[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { onChange(p.id); setOpen(false); setSearch(""); }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-left text-sm transition-colors ${
                      active
                        ? "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {hasJob && <span className="flex-shrink-0 text-sm">⏳</span>}
                      <span className="truncate font-medium">{name}</span>
                    </span>
                    <span className={`flex-shrink-0 text-xs ${active ? "text-blue-500 dark:text-blue-400" : "text-gray-400 dark:text-gray-500"}`}>
                      {count} pending
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, dot, loading, sub }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      <p className="text-3xl font-bold text-gray-800 dark:text-white/90">
        {loading
          ? <span className="inline-block w-16 h-7 rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          : value}
      </p>
      {sub && !loading && <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{sub}</p>}
      {dot && <span className={`mt-2 inline-block w-1.5 h-1.5 rounded-full ${dot}`} />}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
// Translate backend "Cannot X product in 'STATUS' status" errors into
// something an admin can act on. Everything else falls through as-is.
function friendlyActionError(rawMessage) {
  const stale = /Cannot (approve|reject) product in '(\w+)' status/.exec(rawMessage || "");
  if (stale) {
    const [, action, status] = stale;
    if (status === "approved") {
      return "This product is already being processed. Refresh the list to see current pending items.";
    }
    if (status === "rejected") {
      return "This product has already been rejected. Refresh the list to see current pending items.";
    }
    if (status === "live" || status === "enriching") {
      return "This product is already live or enriching. Refresh the list to see current pending items.";
    }
    return `This product is in '${status}' status and can no longer be ${action}d. Refresh the list.`;
  }
  return rawMessage || "Unknown error";
}

export default function AdminProductUploadReview() {
  useAuthGuard("admin");

  const { startJob, jobs } = useApprovalJobs();
  const queryClient = useQueryClient();

  // Optimistically drop the given upload IDs from the cached pending list
  // so the row disappears immediately, before the delayed refetch runs.
  // Prevents a second click on a row that was just approved/rejected.
  const dropFromPendingCache = (uploadIds) => {
    const idSet = new Set(uploadIds);
    queryClient.setQueryData(["pending-uploads"], (old) => {
      if (!old?.data) return old;
      return { ...old, data: old.data.filter((u) => !idSet.has(u.id)) };
    });
  };

  const [selectedPageId, setSelectedPageId]     = useState(null);
  const [searchQuery, setSearchQuery]           = useState("");
  const [currentPage, setCurrentPage]           = useState(1);
  const [activeModal, setActiveModal]           = useState(null);
  const [selectedUpload, setSelectedUpload]     = useState(null);
  const [rejectionReason, setRejectionReason]   = useState("");
  const [actionMsg, setActionMsg]               = useState({ type: "", text: "" });
  const [actionInProgress, setActionInProgress] = useState(false);

  const { data: pagesData } = useQuery({ queryKey: ["pages"], queryFn: fetchPages });
  const { data: uploadsData, isLoading, refetch: refetchUploads } = useQuery({
    queryKey: ["pending-uploads"],
    queryFn: () => fetchPendingUploads(0, 10000),
  });

  const pages   = pagesData?.items ?? [];
  const uploads = uploadsData?.data ?? [];

  const uploadsByPage = uploads.reduce((acc, u) => {
    if (!acc[u.page_id]) acc[u.page_id] = [];
    acc[u.page_id].push(u);
    return acc;
  }, {});

  // Auto-select first page with pending uploads on initial load
  useEffect(() => {
    if (!selectedPageId && uploads.length > 0) {
      const firstPageId = Object.keys(uploadsByPage)[0];
      if (firstPageId) setSelectedPageId(firstPageId);
    }
  }, [uploads.length]);

  const getPageName = (pageId) => {
    const p = pages.find((p) => p.id === pageId);
    if (!p) return "Unknown";
    return p.page_name?.trim() || p.page_username || "Unknown";
  };

  const pageUploadsRaw = selectedPageId ? (uploadsByPage[selectedPageId] || []) : [];

  let filteredUploads = pageUploadsRaw;
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filteredUploads = filteredUploads.filter(
      (u) =>
        (u.product_name || "").toLowerCase().includes(q) ||
        (u.category     || "").toLowerCase().includes(q) ||
        (u.description  || "").toLowerCase().includes(q),
    );
  }

  const totalPages  = Math.ceil(filteredUploads.length / ITEMS_PER_PAGE);
  const startIndex  = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageUploads = filteredUploads.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const summaryStats = {
    totalPending:  pageUploadsRaw.length,
    totalTokens:   pageUploadsRaw.reduce((s, u) => s + (u.estimated_tokens || 0), 0),
    totalCostUsd:  pageUploadsRaw.reduce((s, u) => s + (u.estimated_cost_usd || 0), 0),
    totalCostBdt:  pageUploadsRaw.reduce((s, u) => s + (u.estimated_cost_bdt || 0), 0),
  };

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handlePageSelect = (pageId) => {
    setSelectedPageId(pageId);
    setCurrentPage(1);
    setSearchQuery("");
    setActionMsg({ type: "", text: "" });
  };

  const handleApprove = async (upload) => {
    logInfo("[ADMIN REVIEW] Single approve initiated", { uploadId: upload.id, pageId: upload.page_id });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const result = await approveUpload(upload.id, {});
      const jobId  = result.data.job_id;
      logInfo("[ADMIN REVIEW] Approve job started", { uploadId: upload.id, jobId });
      startJob(upload.page_id, jobId, 1, getPageName(upload.page_id));
      // Optimistically drop the row so a second click can't hit the stale
      // list before refetch. Backend has already set submission_status=approved.
      dropFromPendingCache([upload.id]);
      setActionMsg({ type: "success", text: "✅ Approval started — track progress below." });
      setActiveModal(null);
      setSelectedUpload(null);
      setTimeout(() => refetchUploads(), 3000);
    } catch (err) {
      logError("[ADMIN REVIEW] Approve failed", { uploadId: upload.id, error: err.message });
      setActionMsg({ type: "error", text: "❌ " + friendlyActionError(err.message) });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleReject = async (uploadId) => {
    if (!rejectionReason?.trim()) {
      setActionMsg({ type: "error", text: "❌ Rejection reason is required" });
      return;
    }
    logInfo("[ADMIN REVIEW] Reject initiated", { uploadId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      await rejectUpload(uploadId, { rejection_reason: rejectionReason });
      logInfo("[ADMIN REVIEW] Reject successful", { uploadId });
      // Optimistically drop the row so a second click can't hit the stale list.
      dropFromPendingCache([uploadId]);
      setActionMsg({ type: "success", text: "✗ Rejected. Page owner will be notified." });
      setRejectionReason("");
      await refetchUploads();
      setTimeout(() => {
        setActiveModal(null);
        setSelectedUpload(null);
        setActionMsg({ type: "", text: "" });
      }, 1500);
    } catch (err) {
      logError("[ADMIN REVIEW] Reject failed", { uploadId, error: err.message });
      setActionMsg({ type: "error", text: "❌ " + friendlyActionError(err.message) });
    } finally {
      setActionInProgress(false);
    }
  };

  const handleApproveAll = async () => {
    if (filteredUploads.length === 0) {
      setActionMsg({ type: "error", text: "❌ No products to approve" });
      return;
    }
    logInfo("[ADMIN REVIEW] Bulk approve initiated", { count: filteredUploads.length, pageId: selectedPageId });
    setActionInProgress(true);
    setActionMsg({ type: "", text: "" });
    try {
      const uploadIds = filteredUploads.map((u) => u.id);
      const result    = await bulkApproveUploads(uploadIds);
      const jobId     = result.data.job_id;
      const pName     = selectedPageId ? getPageName(selectedPageId) : "All pages";
      logInfo("[ADMIN REVIEW] Bulk approve job started", { jobId, count: uploadIds.length });
      startJob(selectedPageId, jobId, uploadIds.length, pName);
      // Optimistically drop the whole batch so nothing in this set can be
      // clicked again before the delayed refetch lands.
      dropFromPendingCache(uploadIds);
      setActionMsg({ type: "success", text: `✅ Approval started for ${uploadIds.length} products — track progress below.` });
      setTimeout(() => refetchUploads(), 3000);
    } catch (err) {
      logError("[ADMIN REVIEW] Bulk approve failed to start", { error: err.message });
      setActionMsg({ type: "error", text: `❌ Failed to start: ${friendlyActionError(err.message)}` });
    } finally {
      setActionInProgress(false);
    }
  };

  const selectedPageName = selectedPageId ? getPageName(selectedPageId) : null;
  const hasActiveJob = selectedPageId && !!jobs[selectedPageId];

  return (
    <Layout>
      <div className="mx-auto max-w-screen-2xl space-y-6">

        {/* ── Header ── */}
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white/90">Product Review</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Review and approve submissions for enrichment and publishing.
          </p>
        </div>

        {/* ── Stat cards (4 columns) ── */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Pending Submissions"
            value={isLoading ? null : summaryStats.totalPending}
            dot="bg-amber-400"
            loading={isLoading}
            sub={selectedPageName ? `for ${selectedPageName}` : undefined}
          />
          <StatCard
            label="Total Tokens"
            value={isLoading ? null : summaryStats.totalTokens.toLocaleString()}
            dot="bg-blue-500"
            loading={isLoading}
          />
          <StatCard
            label="Est. Cost (USD)"
            value={isLoading ? null : `$${summaryStats.totalCostUsd.toFixed(4)}`}
            dot="bg-green-500"
            loading={isLoading}
          />
          <StatCard
            label="Est. Cost (BDT)"
            value={isLoading ? null : `৳${summaryStats.totalCostBdt.toFixed(2)}`}
            dot="bg-purple-500"
            loading={isLoading}
          />
        </div>

        {/* ── Page selector + Approve All ── */}
        <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] px-5 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Select Page</p>
              <PageCombobox
                pages={pages}
                uploadsByPage={uploadsByPage}
                jobs={jobs}
                value={selectedPageId}
                onChange={handlePageSelect}
              />
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2">
              {selectedPageId && pageUploadsRaw.length > 0 && (
                <button
                  onClick={handleApproveAll}
                  disabled={actionInProgress}
                  className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-green-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Approve All ({pageUploadsRaw.length}) for {selectedPageName}
                </button>
              )}
              {hasActiveJob && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  ⏳ A job is running for this page — new approvals will queue alongside it.
                </p>
              )}
            </div>
          </div>

          {/* Inline feedback */}
          {actionMsg.text && (
            <div className={`mt-3 px-4 py-3 rounded-xl text-sm font-medium ${
              actionMsg.type === "success"
                ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                : actionMsg.type === "error"
                ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                : "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400"
            }`}>
              {actionMsg.text}
            </div>
          )}
        </div>

        {/* ── Table card ── */}
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">

          {/* Table toolbar — search only */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
              Submissions
              {!isLoading && selectedPageId && (
                <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                  {filteredUploads.length} {filteredUploads.length === 1 ? "result" : "results"}
                </span>
              )}
            </h3>
            <div className="relative w-full sm:w-72">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Search product, category…"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                className="h-9 w-full rounded-lg border border-gray-200 bg-transparent py-2 pl-9 pr-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-300 focus:ring-[3px] focus:ring-blue-500/10 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-blue-800"
              />
            </div>
          </div>

          {/* Progress bar for selected page */}
          {selectedPageId && jobs[selectedPageId] && (
            <ApprovalProgressBar pageId={selectedPageId} pageName={selectedPageName} />
          )}

          {/* Table */}
          <div className="max-w-full overflow-x-auto">
            {!selectedPageId ? (
              <div className="py-16 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
                  <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Select a page above to review its submissions</p>
              </div>
            ) : isLoading ? (
              <div className="py-12 text-center text-sm text-gray-400 dark:text-gray-500">Loading products…</div>
            ) : filteredUploads.length === 0 && hasActiveJob && !searchQuery ? (
              <div className="py-14 text-center px-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-500/10 mb-4">
                  <span className="text-xl">⏳</span>
                </div>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">All products approved — enrichment in progress</p>
                <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500 max-w-xs mx-auto">
                  Products leave the pending queue the moment approval is triggered. The progress bar above is tracking the LLM enrichment running in the background.
                </p>
              </div>
            ) : filteredUploads.length === 0 ? (
              <div className="py-12 text-center">
                {searchQuery ? (
                  <p className="text-sm text-gray-400 dark:text-gray-500">
                    No products match "{searchQuery}". Clear the search to see all pending submissions.
                  </p>
                ) : (
                  <>
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-3xl dark:bg-gray-800">📥</div>
                    <p className="text-base font-semibold text-gray-800 dark:text-white/90">Nothing to review</p>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      All caught up. New submissions from page owners will appear here for approval.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    {["Product", "Category", "Price", "Tokens", "Cost USD", "Cost BDT", "Actions"].map((h) => (
                      <th key={h} className="px-5 py-3 sm:px-6 text-left">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {pageUploads.map((upload) => {
                    const totalTokens = (upload.tokens_input || 0) + (upload.tokens_output || 0);
                    return (
                      <tr key={upload.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                        {/* Product */}
                        <td className="px-5 py-4 sm:px-6">
                          <div>
                            <p className="text-sm font-medium text-gray-800 dark:text-white/90 leading-snug">
                              {upload.product_name}
                            </p>
                            {!upload.is_valid && (
                              <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                                <span className="w-1 h-1 rounded-full bg-red-500 inline-block" />
                                Invalid
                              </span>
                            )}
                          </div>
                        </td>
                        {/* Category */}
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm text-gray-600 dark:text-gray-300">{upload.category || "—"}</span>
                        </td>
                        {/* Price */}
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                            {upload.price ? `৳${Math.round(upload.price)}` : "—"}
                          </span>
                        </td>
                        {/* Tokens */}
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                            {(totalTokens || upload.estimated_tokens || 0).toLocaleString()}
                            {!totalTokens && upload.estimated_tokens && (
                              <span className="ml-1 text-xs font-normal opacity-60">est.</span>
                            )}
                          </span>
                        </td>
                        {/* Cost USD */}
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                            ${((upload.cost_usd || upload.estimated_cost_usd) || 0).toFixed(5)}
                            {!upload.cost_usd && upload.estimated_cost_usd && (
                              <span className="ml-1 text-xs font-normal opacity-60">est.</span>
                            )}
                          </span>
                        </td>
                        {/* Cost BDT */}
                        <td className="px-5 py-4 sm:px-6">
                          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                            ৳{((upload.cost_bdt || upload.estimated_cost_bdt) || 0).toFixed(4)}
                            {!upload.cost_bdt && upload.estimated_cost_bdt && (
                              <span className="ml-1 text-xs font-normal opacity-60">est.</span>
                            )}
                          </span>
                        </td>
                        {/* Actions */}
                        <td className="px-5 py-4 sm:px-6">
                          <button
                            onClick={() => { setSelectedUpload(upload); setActiveModal("detail"); }}
                            className="px-3 py-1.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-medium transition-colors whitespace-nowrap"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Showing {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, filteredUploads.length)} of {filteredUploads.length}
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((p) => p - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 transition-colors"
                >
                  ← Prev
                </button>
                {(() => {
                  const delta = 2;
                  const range = [];
                  for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) range.push(i);
                  const items = [1];
                  if (range[0] > 2) items.push("…");
                  items.push(...range);
                  if (range[range.length - 1] < totalPages - 1) items.push("…");
                  if (totalPages > 1) items.push(totalPages);
                  return items.map((p, idx) =>
                    p === "…" ? (
                      <span key={`e${idx}`} className="px-2 py-1.5 text-sm text-gray-400 dark:text-gray-500 select-none">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setCurrentPage(p)}
                        className={`min-w-[2rem] px-3 py-1.5 rounded-lg text-sm transition-colors ${
                          currentPage === p
                            ? "bg-blue-600 text-white"
                            : "border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  );
                })()}
                <button
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 transition-colors"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Detail modal ── */}
        {activeModal === "detail" && selectedUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-sm w-full max-h-[85vh] overflow-y-auto mx-4 p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white leading-snug">{selectedUpload.product_name}</h2>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">ID: {selectedUpload.id.slice(0, 8)}…</p>
                </div>
                <button
                  onClick={() => { setActiveModal(null); setSelectedUpload(null); setRejectionReason(""); setActionMsg({ type: "", text: "" }); }}
                  className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {selectedUpload.category && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                    <p className="text-gray-400 dark:text-gray-500 mb-1">Category</p>
                    <p className="font-semibold text-gray-900 dark:text-white truncate">{selectedUpload.category}</p>
                  </div>
                )}
                {selectedUpload.price && (
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                    <p className="text-gray-400 dark:text-gray-500 mb-1">Price</p>
                    <p className="font-semibold text-gray-900 dark:text-white">৳{selectedUpload.price}</p>
                  </div>
                )}
              </div>

              {/* Validation badge */}
              <div className={`px-3 py-2 rounded-xl text-xs font-medium ${
                selectedUpload.is_valid
                  ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                  : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
              }`}>
                {selectedUpload.is_valid ? "✅ Valid submission" : (
                  <>
                    <span>❌ Validation errors:</span>
                    <ul className="mt-1 space-y-0.5 font-normal">
                      {selectedUpload.validation_errors?.map((err, i) => (
                        <li key={i}>• {err.field}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              {/* Cost info */}
              <div className="bg-blue-50 dark:bg-blue-500/10 px-3 py-2 rounded-xl text-xs">
                {(() => {
                  const actualTokens  = (selectedUpload.tokens_input || 0) + (selectedUpload.tokens_output || 0);
                  const tokens        = actualTokens || selectedUpload.estimated_tokens || 0;
                  const costUsd       = selectedUpload.cost_usd || selectedUpload.estimated_cost_usd || 0;
                  const costBdt       = selectedUpload.cost_bdt || selectedUpload.estimated_cost_bdt || 0;
                  const est           = !actualTokens && selectedUpload.estimated_tokens;
                  return (
                    <p className="text-blue-800 dark:text-blue-200">
                      🔢 {tokens.toLocaleString()} tokens{est ? " (est.)" : ""}&ensp;·&ensp;
                      💵 ${costUsd.toFixed(4)}&ensp;·&ensp;💱 ৳{costBdt.toFixed(2)}
                    </p>
                  );
                })()}
              </div>

              {/* Inline message */}
              {actionMsg.text && (
                <div className={`px-3 py-2 rounded-xl text-xs font-medium ${
                  actionMsg.type === "error"
                    ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
                    : "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
                }`}>
                  {actionMsg.text}
                </div>
              )}

              {/* Reject reason */}
              <div>
                <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block mb-1.5">
                  Rejection reason <span className="text-gray-400">(required to reject)</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  placeholder="Provide reason for rejection…"
                  className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-[3px] focus:ring-red-500/10 focus:border-red-300 dark:focus:border-red-800 resize-none"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleApprove(selectedUpload)}
                  disabled={actionInProgress}
                  className="flex-1 h-10 rounded-xl bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors shadow-sm"
                >
                  ✅ Approve
                </button>
                <button
                  onClick={() => handleReject(selectedUpload.id)}
                  disabled={actionInProgress || !rejectionReason.trim()}
                  className="flex-1 h-10 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm"
                >
                  ❌ Reject
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}
