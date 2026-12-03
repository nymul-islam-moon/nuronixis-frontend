import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDeletePageProduct, useUpdatePageProduct } from "./usePageProducts";
import { useServerTable } from "./useServerTable";
import { updateProductSelling, fetchMySubscription, fetchList } from "../api";

// Data, filters, dialogs and actions behind the "My Products" screen.
export function usePageProductsScreen() {
  // One page of PRODUCTS (each with its options) per request; search, the selling filter and paging run on the server.
  const table = useServerTable({
    name: "page-products",
    fetcher: (params, opts) => fetchList("/api/page/products/groups", params, { ...opts, kind: "page" }),
    defaults: { sort: "created_at", order: "desc", filters: { selling: "" } },
  });
  const loading = table.isLoading;
  const invalidate = table.refresh;
  const sellingFilter = table.filters.selling || "all";
  const setSellingFilter = (v) => table.setFilter("selling", v === "all" ? "" : v);
  const search = table.search;
  const setSearchText = table.setSearch;
  const page = table.page;
  const setPage = table.setPage;
  const deleteProduct = useDeletePageProduct();
  const { data: subscription } = useQuery({
    queryKey: ["my_subscription"],
    queryFn: fetchMySubscription,
  });
  const canDelete = !!subscription?.delete_button_enabled;
  const updateProduct = useUpdatePageProduct();

  const [holdTarget, setHoldTarget] = useState(null);
  const [holding, setHolding] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ price: "", discount_price: "", stock: "", post_link: "" });
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState(null);
  const [expanded, setExpanded] = useState(() => new Set());     // products whose options are open
  const [showAll, setShowAll] = useState(() => new Set());       // products showing every option despite a search
  const setSearch = (v) => { setSearchText(v); setShowAll(new Set()); };
  const showAllOptions = (key) => { setShowAll((s) => new Set(s).add(key)); setExpanded((s) => new Set(s).add(key)); };
  const toggleExpanded = (key) => setExpanded((s) => { const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n; });

  const openEdit = (product) => {
    setEditTarget(product);
    setEditForm({
      price: product.price ?? "",
      discount_price: product.discount_price ?? "",
      stock: product.stock ?? "",
      post_link: product.post_link ?? "",
    });
    setEditError(null);
  };

  const handleEditSave = async () => {
    if (!editTarget) return;
    if (editForm.stock === "" || editForm.stock === null || Number(editForm.stock) < 0 || !Number.isInteger(Number(editForm.stock))) {
      setEditError("Quantity is required — a whole number, 0 or more.");
      return;
    }
    const patch = {};
    if (editForm.price !== "" && editForm.price !== null) patch.price = Number(editForm.price);
    if (editForm.discount_price !== "" && editForm.discount_price !== null) patch.discount_price = Number(editForm.discount_price);
    patch.stock = Number(editForm.stock);
    if (editForm.post_link && editForm.post_link.trim()) patch.post_link = editForm.post_link.trim();

    const effectivePrice = patch.price ?? editTarget.price;
    const effectiveDiscount = patch.discount_price ?? editTarget.discount_price;
    if (effectiveDiscount != null && effectivePrice != null && Number(effectiveDiscount) >= Number(effectivePrice)) {
      setEditError("Discount price must be less than the regular price");
      return;
    }

    setSaving(true);
    setEditError(null);
    try {
      const result = await updateProduct(editTarget.id, patch);
      const promoted = result?.data?.promoted_preorders ?? 0;
      const notified = result?.data?.notified_customers ?? 0;
      const suffix = (promoted > 0 ? ` ${promoted} pending order(s) promoted to review.` : "")
        + (notified > 0 ? ` ${notified} waiting customer(s) told it's back in stock.` : "");
      setEditTarget(null);
      setActionMsg({ type: "success", text: `✅ Updated "${editTarget.product_name}".${suffix}` });
      invalidate();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // `product` is one row, or a whole product ({ product_name, rows }) whose rows all change.
  const applySelling = async (product, saleStatus) => {
    try {
      let notified = 0;
      for (const row of product.rows || [product]) {
        const result = await updateProductSelling(row.id, saleStatus);
        notified += result?.notified_customers ?? 0;
      }
      setActionMsg({
        type: "success",
        text: saleStatus === "hold"
          ? `⏸️ "${product.product_name}" is on hold — customers and the bot won't see it.`
          : `✅ "${product.product_name}" is selling again.${notified > 0 ? ` ${notified} waiting customer(s) notified.` : ""}`,
      });
      invalidate();
    } catch (err) {
      setActionMsg({ type: "error", text: err.message });
    }
  };

  // Hold asks first (it hides the product from customers); Continue applies directly.
  const handleSellingChange = (product, saleStatus) => {
    if (saleStatus === (product.sale_status || "continue")) return;
    if (saleStatus === "hold") setHoldTarget(product);
    else applySelling(product, saleStatus);
  };

  const handleHoldConfirm = async () => {
    if (!holdTarget) return;
    setHolding(true);
    await applySelling(holdTarget, "hold");
    setHolding(false);
    setHoldTarget(null);
  };

  const isHeld = (p) => (p.sale_status || "continue") === "hold";
  const isOut = (p) => p.stock === 0;           // stock out means exactly 0 (the bot says stock out, or offers a pre-order)

  // The server returns products with all their options. A search that names an option ("5kg") shows the product
  // with only the matching options open under it ("Show all options" brings the rest) — that only decides which
  // of the already-loaded options to draw; it never filters or slices the list.
  const q = table.q;
  const groups = table.rows.map((g) => ({ ...g, hasOptions: g.rows.length > 1 }));
  const paginated = groups;
  const filtered = { length: table.total };
  const narrowed = (g) => !!q && !g.parent_matches && !showAll.has(g.key);
  const sellingMatches = (r) => r.selling_match !== false;
  const visibleRows = (g) => g.rows.filter((r) => sellingMatches(r) && (!narrowed(g) || r.matches));
  const isOpen = (g) => expanded.has(g.key) || (g.hasOptions && (narrowed(g) || (sellingFilter !== "all" && visibleRows(g).length < g.rows.length)));

  // A whole product: hold asks first, continue applies directly; delete removes every option of it.
  const handleGroupSelling = (g, saleStatus) => {
    const rows = g.rows.filter((r) => (r.sale_status || "continue") !== saleStatus);
    if (!rows.length) return;
    const target = { product_name: g.rows.length > 1 ? `${g.name} (all ${g.rows.length} options)` : g.name, rows,
                     pending_order_qty: rows.reduce((s, r) => s + (r.pending_order_qty || 0), 0) };
    if (saleStatus === "hold") setHoldTarget(target);
    else applySelling(target, saleStatus);
  };
  const deleteGroup = (g) => setDeleteTarget({ product_name: `${g.name} and all ${g.rows.length} of its options`, rows: g.rows });

  // Stat cards and filter badges: totals for the whole catalog, counted by the server.
  const serverCounts = table.meta.counts || {};
  const productCounts = { total: serverCounts.total, live: serverCounts.live, hold: serverCounts.hold };
  const counts = serverCounts;

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionMsg(null);
    const name = deleteTarget.product_name;
    try {
      for (const row of deleteTarget.rows || [deleteTarget]) await deleteProduct(row.id);
      setDeleteTarget(null);
      setActionMsg({ type: "success", text: `✅ "${name}" deleted successfully.` });
      invalidate();
    } catch (err) {
      setActionMsg({ type: "error", text: `❌ ${err.message}` });
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleteProduct, invalidate]);

  return {
    table, products: table.rows, loading, invalidate, deleteProduct, subscription, canDelete, updateProduct, search, setSearch, sellingFilter, setSellingFilter, holdTarget, setHoldTarget, holding, setHolding, page, setPage, selectedProduct, setSelectedProduct, deleteTarget, setDeleteTarget, deleting, setDeleting, actionMsg, setActionMsg, editTarget, setEditTarget, editForm, setEditForm, saving, setSaving, editError, setEditError, openEdit, handleEditSave, applySelling, handleSellingChange, handleHoldConfirm, isHeld, isOut, filtered, paginated, counts, productCounts, handleDeleteConfirm,
    isOpen, toggleExpanded, handleGroupSelling, deleteGroup, visibleRows, showAllOptions,
  };
}
