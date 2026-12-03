import DataTable from "../../../components/DataTable";
import KebabMenu from "../../../components/KebabMenu";
import ApprovalProgressBar from "../../../components/ApprovalProgressBar";
import { priceRange, variantLabel } from "../../../utils/variants";

// One page of the chosen page's submissions at a time; search and paging run on the server.
export default function UploadsTable({ d }) {
  const { table, groups, jobs, selectedPageId, setActiveModal, setSelectedUpload, selectedPageName, hasActiveJob } = d;
  const keyOf = (row) => `${row.page_id}:${row.group_key}`;
  const byKey = new Map(table.rows.map((row, i) => [keyOf(row), groups[i]]));

  const columns = [
    { key: "product", header: "Product", render: (row) => {
      const g = byKey.get(keyOf(row));
      if (!g) return null;
      return (
        <div data-testid="review-product">
          <p className="text-sm font-medium text-gray-800 dark:text-white/90 leading-snug">
            {g.code ? <span className="mr-1.5 text-xs font-bold text-blue-600 dark:text-blue-400">P{g.code}</span> : null}
            {g.name}
          </p>
          {g.isVariant && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {g.rows.length} variant{g.rows.length === 1 ? "" : "s"}: {g.rows.map(variantLabel).join(" · ")}
            </p>
          )}
        </div>
      );
    } },
    { key: "price", header: "Price", render: (row) => {
      const g = byKey.get(keyOf(row));
      return g ? <span className="text-sm font-medium text-gray-800 dark:text-white/90">{priceRange(g)}</span> : null;
    } },
    { key: "actions", header: "Actions", render: (row) => {
      const g = byKey.get(keyOf(row));
      return g ? <KebabMenu items={[{ label: "View", onClick: () => { setSelectedUpload({ ...g.first, _group: g.rows }); setActiveModal("detail"); } }]} /> : null;
    } },
  ];

  if (!selectedPageId) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] py-16 text-center">
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {d.isLoading ? "Loading…" : "Nothing to review. New submissions from page owners will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {jobs[selectedPageId] && <ApprovalProgressBar pageId={selectedPageId} pageName={selectedPageName} />}
      <DataTable
        table={table}
        columns={columns}
        title="Submissions"
        searchPlaceholder="Search product, category…"
        rowKey={keyOf}
        empty={hasActiveJob
          ? { icon: "⏳", title: "All products approved — enrichment in progress", body: "Products leave the pending queue the moment approval is triggered. The progress bar above tracks the enrichment running in the background." }
          : { icon: "📥", title: "Nothing to review", body: "All caught up. New submissions from page owners will appear here for approval." }}
      />
    </div>
  );
}
