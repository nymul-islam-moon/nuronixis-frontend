import { ITEMS_PER_PAGE } from "../AdminProductUploadReviewParts";
import KebabMenu from "../../../components/KebabMenu";
import Pagination from "../../../components/Pagination";
import ApprovalProgressBar from "../../../components/ApprovalProgressBar";
import { priceRange } from "../../../utils/variants";
import { variantLabel } from "../../../utils/variants";

export default function UploadsTable({ d }) {
  const { filteredUploads, jobs, selectedPageId, searchQuery, setSearchQuery, currentPage, setCurrentPage, setActiveModal, setSelectedUpload, isLoading, filteredGroups, pageGroups, selectedPageName, hasActiveJob } = d;
  return (
    <>
  {/* ── Table card ── */}
  <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">

    {/* Table toolbar — search only */}
    <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-gray-100 dark:border-gray-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <h3 className="text-base font-semibold text-gray-800 dark:text-white/90">
        Submissions
        {!isLoading && selectedPageId && (
          <span className="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
            {filteredGroups.length} {filteredGroups.length === 1 ? "result" : "results"}
          </span>
        )}
      </h3>
      <div className="relative w-full sm:w-72">
        <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
        </span>
        <input autoComplete="off"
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
              {["Product", "Price", "Actions"].map((h) => (
                <th key={h} className="px-5 py-3 sm:px-6 text-left">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {pageGroups.map((g) => (
              <tr key={g.key} className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors" data-testid="review-product">
                {/* Product */}
                <td className="px-5 py-4 sm:px-6">
                  <p className="text-sm font-medium text-gray-800 dark:text-white/90 leading-snug">
                    {g.code ? <span className="mr-1.5 text-xs font-bold text-blue-600 dark:text-blue-400">#{g.code}</span> : null}
                    {g.name}
                  </p>
                  {g.isVariant && (
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {g.rows.length} variant{g.rows.length === 1 ? "" : "s"}: {g.rows.map(variantLabel).join(" · ")}
                    </p>
                  )}
                </td>
                {/* Price */}
                <td className="px-5 py-4 sm:px-6">
                  <span className="text-sm font-medium text-gray-800 dark:text-white/90">{priceRange(g)}</span>
                </td>
                {/* Actions */}
                <td className="px-5 py-4 sm:px-6">
                  <KebabMenu items={[{ label: "View", onClick: () => { setSelectedUpload({ ...g.first, _group: g.rows }); setActiveModal("detail"); } }]} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>

    {/* Pagination */}
    <Pagination
      currentPage={currentPage}
      totalItems={filteredGroups.length}
      pageSize={ITEMS_PER_PAGE}
      onPageChange={setCurrentPage}
    />
  </div>
    </>
  );
}
