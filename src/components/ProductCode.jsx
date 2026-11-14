// The product's short code (what customers type in Messenger, like P111), shown before its name.
export default function ProductCode({ code, className = "" }) {
  if (!code) return null;
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300 ${className}`} title="Product code">
      P{code}
    </span>
  );
}
