import { Link } from "react-router-dom";
import { useAdminAccess } from "../hooks/useAdminAccess";
import BrandLogo from "./BrandLogo";

// Wraps the admin login page and every /admin/* page (N69). When the admin IP
// lock is on and this visitor's IP is not on the list, shows a plain notice.
export default function AdminAccessGuard({ children }) {
  const access = useAdminAccess();
  if (access === null) return <div className="min-h-screen bg-gray-50 dark:bg-gray-900" />;
  if (access.locked && !access.allowed) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <BrandLogo className="mx-auto mb-6 h-14 w-14 rounded-full shadow-sm" />
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Not available from this network</h1>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            The admin area can only be opened from approved networks. If you are the administrator, use your usual connection.
          </p>
          <Link to="/" className="mt-6 inline-block text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">Back to home</Link>
        </div>
      </div>
    );
  }
  return children;
}
