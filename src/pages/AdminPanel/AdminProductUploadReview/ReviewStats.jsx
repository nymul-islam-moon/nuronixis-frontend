import { StatCard } from "../AdminProductUploadReviewParts";

// Counts come from the server (the whole queue), not from the rows on screen.
export default function ReviewStats({ d }) {
  const { selectedPageId, isLoading, totals, table, selectedPageName } = d;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>:last-child]:col-span-2 sm:[&>:last-child]:col-span-1">
      <StatCard
        label="Awaiting Review"
        value={isLoading ? null : totals.total_pending ?? 0}
        dot="bg-amber-400"
        loading={isLoading}
        sub={selectedPageName ? `for ${selectedPageName}` : "across all pages"}
      />
      <StatCard
        label="Pages with Pending"
        value={isLoading ? null : totals.pages_with_pending ?? 0}
        dot="bg-blue-500"
        loading={isLoading}
      />
      <StatCard
        label="Showing"
        value={isLoading ? null : table.total}
        dot="bg-gray-400"
        loading={isLoading}
        sub={selectedPageId ? (table.q ? "matching your search" : "all of this page") : "select a page to filter"}
      />
    </div>
  );
}
