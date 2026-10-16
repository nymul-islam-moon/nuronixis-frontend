const btnBase =
  "px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 disabled:opacity-50 transition-colors";

export default function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  hasNext,
  hasPrev,
}) {
  const numbered = typeof totalItems === "number";

  if (numbered) {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (totalPages <= 1) return null;

    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, totalItems);

    const delta = 2;
    const range = [];
    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
      range.push(i);
    }
    const items = [1];
    if (range[0] > 2) items.push("…");
    items.push(...range);
    if (range[range.length - 1] < totalPages - 1) items.push("…");
    if (totalPages > 1) items.push(totalPages);

    return (
      <div className="px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Showing {startIndex + 1}–{endIndex} of {totalItems}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={btnBase}
          >
            ← Prev
          </button>
          {items.map((p, idx) =>
            p === "…" ? (
              <span key={`e${idx}`} className="px-2 py-1.5 text-sm text-gray-400 dark:text-gray-500 select-none">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-[2rem] px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  currentPage === p
                    ? "bg-brand-500 text-white"
                    : "border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                }`}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={btnBase}
          >
            Next →
          </button>
        </div>
      </div>
    );
  }

  if (!hasPrev && !hasNext) return null;

  return (
    <div className="px-5 py-4 sm:px-6 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-4 flex-wrap">
      <p className="text-sm text-gray-500 dark:text-gray-400">Page {currentPage}</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!hasPrev}
          className={btnBase}
        >
          ← Prev
        </button>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!hasNext}
          className={btnBase}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
