import { StatCard } from "../AdminProductUploadReviewParts";

export default function ReviewStats({ d }) {
  const { selectedPageId, isLoading, uploadsByPage, filteredGroups, summaryStats, selectedPageName } = d;
  return (
    <>
  {/* ── Stat cards ── */}
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>:last-child]:col-span-2 sm:[&>:last-child]:col-span-1">
    <StatCard
      label="Awaiting Review"
      value={isLoading ? null : summaryStats.totalPending}
      dot="bg-amber-400"
      loading={isLoading}
      sub={selectedPageName ? `for ${selectedPageName}` : "across all pages"}
    />
    <StatCard
      label="Pages with Pending"
      value={isLoading ? null : Object.keys(uploadsByPage).length}
      dot="bg-blue-500"
      loading={isLoading}
    />
    <StatCard
      label="Showing"
      value={isLoading ? null : filteredGroups.length}
      dot="bg-gray-400"
      loading={isLoading}
      sub={selectedPageId ? "filtered results" : "select a page to filter"}
    />
  </div>
    </>
  );
}
