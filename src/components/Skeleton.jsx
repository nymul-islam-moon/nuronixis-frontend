export function SkeletonBar({ className = "" }) {
  return <div className={`h-4 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse ${className}`} />;
}

export function SkeletonText({ lines = 1, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={i === lines - 1 ? "w-3/4" : "w-full"}>
          <SkeletonBar />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRow({ cells = 6, className = "" }) {
  return (
    <tr className={className}>
      {Array.from({ length: cells }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <SkeletonBar />
        </td>
      ))}
    </tr>
  );
}

export function SkeletonRows({ count = 5, cells = 6, className = "" }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonRow key={i} cells={cells} className={className} />
      ))}
    </>
  );
}
