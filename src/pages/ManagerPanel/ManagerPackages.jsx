import { useQuery } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { ErrorAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { managerPackages } from "../../api";
import { card } from "./ui";

// Manager → Subscription packages: the plans a customer can buy, as a plain table (no costs or margins).
export default function ManagerPackages() {
  const q = useQuery({ queryKey: ["manager-packages"], queryFn: managerPackages });
  useAuthGuard(q.error);
  const items = q.data || [];
  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Subscription Packages</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">What you can sell. To sell one, open a Page and send an assign request after you receive the payment.</p>
        </div>
        <div className={`${card} p-4 sm:p-6`}>
          {q.isLoading ? <div className="py-10 text-center text-sm text-slate-400">Loading…</div>
            : q.isError ? <ErrorAlert message={q.error.message} />
            : items.length === 0 ? <div className="py-10 text-center text-sm text-slate-400" data-testid="no-packages">No packages are available yet.</div>
            : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <tr>{["Package", "Price", "Days", "Messages", "Products (up to)", "About"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300">{h}</th>))}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {items.map((p) => (
                      <tr key={p.code} data-testid="package-row">
                        <td className="px-4 py-3 text-sm font-bold text-slate-900 dark:text-white">{p.name}</td>
                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">৳{p.price_bdt}</td>
                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{p.duration_days}</td>
                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{p.base_messages}</td>
                        <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{p.max_products}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{p.description || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </div>
    </Layout>
  );
}
