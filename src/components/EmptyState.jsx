import { Link } from "react-router-dom";

/**
 * S3.M7 — shared empty-state block for every list view. Instead of a
 * blank table cell, show what the list is for and what to do next.
 *
 * Props:
 *   icon:    emoji or JSX (defaults to 📭)
 *   title:   short header
 *   body:    one-sentence description
 *   actionLabel + actionTo (React Router link)  OR
 *   actionLabel + actionOnClick (button)
 */
export default function EmptyState({
  icon = "📭",
  title,
  body,
  actionLabel,
  actionTo,
  actionOnClick,
}) {
  return (
    <div className="mx-auto max-w-md py-12 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-3xl dark:bg-gray-800">
        {icon}
      </div>
      {title && (
        <p className="mt-4 text-base font-semibold text-gray-800 dark:text-white/90">{title}</p>
      )}
      {body && (
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{body}</p>
      )}
      {actionLabel && (actionTo || actionOnClick) && (
        <div className="mt-5">
          {actionTo ? (
            <Link to={actionTo} className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              {actionLabel}
            </Link>
          ) : (
            <button onClick={actionOnClick} className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
