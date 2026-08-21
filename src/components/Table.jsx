export function Table({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-x-auto ${className}`}>
      <table className="w-full">
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children, className = "" }) {
  return (
    <thead className={`border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400 bg-gray-50/50 dark:bg-white/[0.02] ${className}`}>
      <tr>{children}</tr>
    </thead>
  );
}

export function TableHeadCell({ children, className = "" }) {
  return (
    <th className={`px-6 py-3 font-semibold text-xs uppercase tracking-wide text-gray-600 dark:text-gray-300 ${className}`}>
      {children}
    </th>
  );
}

export function TableBody({ children, className = "" }) {
  return (
    <tbody className={className}>
      {children}
    </tbody>
  );
}

export function TableRow({ children, className = "", hover = true }) {
  return (
    <tr className={`border-b border-gray-100 dark:border-gray-800 ${hover ? "hover:bg-gray-50 dark:hover:bg-gray-800/50" : ""} ${className}`}>
      {children}
    </tr>
  );
}

export function TableCell({ children, className = "" }) {
  return (
    <td className={`px-6 py-3 text-sm text-gray-900 dark:text-white whitespace-nowrap ${className}`}>
      {children}
    </td>
  );
}
