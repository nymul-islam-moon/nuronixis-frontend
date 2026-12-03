import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import DataTable from "../../components/DataTable";
import PagePicker from "../../components/PagePicker";
import { fetchList, fetchProductCostSummary, bulkProductAction } from "../../api";
import { useConfirmAction } from "../../hooks/useConfirmAction";
import { useServerTable } from "../../hooks/useServerTable";
import { ConfirmModal } from "../../components/Modal";
import ViewModal from "../../components/ViewModal";
import KebabMenu from "../../components/KebabMenu";

const statBox = "rounded-lg border border-gray-200 dark:border-gray-800 p-4";

// The products of ONE page, a page of them at a time (search, sort and paging run on the server).
function PageProducts({ pageId }) {
  const queryClient = useQueryClient();
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [viewProduct, setViewProduct] = useState(null);
  const [actionMsg, setActionMsg] = useState({ type: "", text: "" });

  const table = useServerTable({
    name: `admin-products:${pageId}`,
    fetcher: (params, opts) => fetchList(`/api/admin/pages/${pageId}/products`, params, opts),
    defaults: { sort: "created_at", order: "desc" },
    urlSync: false,
  });
  const products = table.rows;

  const { data: costSummary } = useQuery({
    queryKey: ["cost-summary", pageId],
    queryFn: () => fetchProductCostSummary(pageId),
  });
  const cost = costSummary?.data;

  const toggleProductSelection = (productId) => {
    const next = new Set(selectedProducts);
    if (next.has(productId)) next.delete(productId); else next.add(productId);
    setSelectedProducts(next);
  };
  const allOnPage = products.length > 0 && products.every((p) => selectedProducts.has(p.id));
  const selectAllOnPage = () => setSelectedProducts(allOnPage ? new Set() : new Set(products.map((p) => p.id)));

  // S3.M2 — one call for delete/activate/deactivate; reports per-id results.
  const runBulk = async (action) => {
    if (selectedProducts.size === 0) return;
    setActionMsg({ type: "", text: "" });
    try {
      const result = await bulkProductAction(action, Array.from(selectedProducts));
      setActionMsg({
        type: result.failed_count > 0 ? "warn" : "success",
        text: `✅ ${result.succeeded_count} succeeded, ${result.failed_count} failed.`,
      });
      setSelectedProducts(new Set());
      table.refresh();
      queryClient.invalidateQueries({ queryKey: ["cost-summary", pageId] });
    } catch (err) {
      setActionMsg({ type: "error", text: `❌ ${err.message || "Bulk action failed."}` });
    }
  };

  const bulkDelete = useConfirmAction(() => runBulk("delete"));
  const bulkBtn = "px-3 py-1.5 bg-white dark:bg-gray-900 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition";

  const columns = [
    { key: "select", header: (
      <input autoComplete="off" type="checkbox" aria-label="Select all on this page" checked={allOnPage} onChange={selectAllOnPage}
        className="w-4 h-4 rounded border-gray-300 text-brand-600" />
    ), render: (product) => (
      <input autoComplete="off" type="checkbox" aria-label={`Select ${product.product_name}`} checked={selectedProducts.has(product.id)}
        onChange={() => toggleProductSelection(product.id)} className="w-4 h-4 rounded border-gray-300 text-brand-600" />
    ) },
    { key: "name", header: "Product", sort: "product_name", firstOrder: "asc",
      render: (p) => <span className="font-medium text-gray-900 dark:text-white">{p.product_name}</span> },
    { key: "price", header: "Price", sort: "price", firstOrder: "asc", headClassName: "text-right", className: "text-right",
      render: (p) => (p.price != null ? `${p.price} BDT` : "—") },
    { key: "stock", header: "Stock", sort: "stock", firstOrder: "asc", headClassName: "text-right", className: "text-right",
      render: (p) => p.stock ?? "—" },
    { key: "cost", header: "AI cost", sort: "cost_usd", headClassName: "text-right", className: "text-right",
      render: (p) => `$${Number(p.cost_usd || 0).toFixed(4)}` },
    { key: "status", header: "Status", headClassName: "text-center", className: "text-center", render: (p) => (
      <span className={`text-xs px-2 py-1 rounded ${
        p.normalization_status === "ok"
          ? "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400"
          : "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400"
      }`}>{p.normalization_status === "ok" ? "✓" : "⏳"}</span>
    ) },
    { key: "actions", header: "Actions", headClassName: "text-right", className: "text-right",
      render: (p) => <KebabMenu items={[{ label: "View", onClick: () => setViewProduct(p) }]} /> },
  ];

  return (
    <div className="space-y-6">
      {cost && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className={statBox}>
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Products</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{cost.total_products}</p>
          </div>
          <div className={statBox}>
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Cost (USD)</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">${cost.total_cost_usd.toFixed(2)}</p>
          </div>
          <div className={statBox}>
            <p className="text-sm text-gray-600 dark:text-gray-400">Total Cost (BDT)</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">৳{cost.total_cost_bdt.toFixed(0)}</p>
          </div>
          <div className={statBox}>
            <p className="text-sm text-gray-600 dark:text-gray-400">Avg Cost/Product</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">${cost.avg_cost_per_product_usd.toFixed(3)}</p>
          </div>
        </div>
      )}

      {selectedProducts.size > 0 && (
        <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-lg p-4 flex flex-wrap items-center gap-3">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
            {selectedProducts.size} product{selectedProducts.size !== 1 ? "s" : ""} selected
          </p>
          <div className="ml-auto flex flex-wrap gap-2">
            <button onClick={() => runBulk("activate")} className={bulkBtn}>Activate (stock=1)</button>
            <button onClick={() => runBulk("deactivate")} className={bulkBtn}>Deactivate (stock=0)</button>
            <button onClick={() => bulkDelete.open()} className="px-3 py-1.5 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 transition">Delete</button>
          </div>
        </div>
      )}

      {actionMsg.text && (
        <div className={`p-4 rounded-lg text-sm ${
          actionMsg.type === "success"
            ? "bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400"
            : "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400"
        }`}>
          {actionMsg.text}
        </div>
      )}

      <DataTable
        table={table} columns={columns} title="Products" searchPlaceholder="Search products or categories…"
        empty={{ title: "No products yet" }}
      />

      {viewProduct && (
        <ViewModal
          title={viewProduct.product_name}
          subtitle={`ID: ${viewProduct.id}`}
          onClose={() => setViewProduct(null)}
          fields={[
            { label: "Category", value: viewProduct.category },
            { label: "Price", value: viewProduct.price != null ? `${viewProduct.price} BDT` : null },
            { label: "Stock", value: viewProduct.stock },
            { label: "Selling", value: viewProduct.sale_status === "hold" ? "On hold (hidden from customers)" : "Continue" },
            { label: "Description", value: viewProduct.description && <span className="whitespace-pre-wrap">{viewProduct.description}</span> },
            { label: "AI cost (USD)", value: `$${Number(viewProduct.cost_usd || 0).toFixed(4)}` },
            { label: "AI cost (BDT)", value: `৳${Number(viewProduct.cost_bdt || 0).toFixed(0)}` },
            { label: "Status", value: viewProduct.normalization_status === "ok" ? "Processed" : "Processing" },
            { label: "Created", value: viewProduct.created_at ? new Date(viewProduct.created_at).toLocaleString() : null },
          ]}
        />
      )}

      <ConfirmModal
        {...bulkDelete.modalProps}
        title="Delete Products"
        confirmText={`Delete ${selectedProducts.size}`}
        message={`Delete ${selectedProducts.size} product(s)?`}
      />
    </div>
  );
}

export default function AdminProductsList() {
  const [page, setPage] = useState(null);   // { id, page_name, page_username }

  return (
    <Layout>
      <div className="page-wrap">
        <div>
          <h1 className="page-title">Products &amp; Costs</h1>
          <p className="page-sub">What each page's products cost to enrich, per page.</p>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6">
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">Page</label>
            <PagePicker className="max-w-md" value={page?.id || ""} onChange={setPage} placeholder="Search for a page…" />
          </div>

          {page ? (
            <PageProducts key={page.id} pageId={page.id} />
          ) : (
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Choose a page to see its products and AI costs.
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
