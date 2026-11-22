import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePageProducts, useDeletePageProduct, useUpdatePageProduct } from "./usePageProducts";
import { updateProductSelling, fetchMySubscription } from "../api";
import { PAGE_SIZE } from "../pages/PagePanel/PageProductsParts";
import { countProducts, groupProducts, valueLabel } from "../utils/productGroups";
import { matchesCode } from "../components/ProductCode";

// Data, filters, dialogs and actions behind the "My Products" screen.
export function usePageProductsScreen() {
  const { products, isLoading: loading, invalidate } = usePageProducts();
  const deleteProduct = useDeletePageProduct();
  const { data: subscription } = useQuery({
    queryKey: ["my_subscription"],
    queryFn: fetchMySubscription,
  });
  const canDelete = !!subscription?.delete_button_enabled;
  const updateProduct = useUpdatePageProduct();

  const [search, setSearchText] = useState("");
  // ?filter=out (or hold / continue) opens the list filtered, e.g. from the dashboard's "Out of stock" line
  const [sellingFilter, setSellingFilter] = useState(() => {
    const f = new URLSearchParams(window.location.search).get("filter");
    return ["continue", "hold", "out"].includes(f) ? f : "all";
  });
  const [holdTarget, setHoldTarget] = useState(null);
  const [holding, setHolding] = useState(false);
  const [page, setPage] = useState(1);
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

  // One table row per product; its options (variants) open under it. Search, the selling filter, the counts and
  // the pages all work on products. A search that names an option ("5kg") opens the product at that option.
  const groups = groupProducts(products);
  // Search is word by word over the product's name, its option values, the full option name and the category, so
  // "miniket 5kg", "Miniket Rice (5kg)", "5kg" and "rice" all work; a code (P101, [P101]) works too. A search that
  // names the product shows all its options; one that names an option shows the product with only the matching
  // options open under it ("Show all options" brings the rest).
  const q = search.trim().toLowerCase();
  const words = q.replace(/[()[\],/]+/g, " ").split(/\s+/).filter(Boolean);
  const text = (...parts) => parts.filter(Boolean).join(" ").toLowerCase().replace(/[()[\],/]+/g, " ");
  // every typed word starts a word of the text: "mini" finds Miniket, "5kg" finds 5kg but not 25kg
  const hasWords = (t) => { const tw = t.split(/\s+/); return words.every((w) => tw.some((x) => x.startsWith(w))); };
  const parentMatches = (g) => !q || matchesCode(g.code, q) || hasWords(text(g.name, g.rows[0]?.category));
  const rowMatches = (p) => !q || matchesCode(p.option_code, q) || (!p.option_code && matchesCode(p.code, q))
    || hasWords(text(p.product_name, p.base_name, valueLabel(p), p.category));
  const sellingMatches = (p) => sellingFilter === "all" || (sellingFilter === "out" ? isOut(p)
    : sellingFilter === "hold" ? isHeld(p) : !isHeld(p));
  const filtered = groups.filter((g) => g.rows.some((r) => (parentMatches(g) || rowMatches(r)) && sellingMatches(r)));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const narrowed = (g) => !!q && !parentMatches(g) && !showAll.has(g.key);   // only the matching options shown
  const visibleRows = (g) => g.rows.filter((r) => sellingMatches(r) && (!narrowed(g) || rowMatches(r)));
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

  // Stat cards count products (a product with all its variants once); `counts` below counts the listed rows.
  const productCounts = {
    total: countProducts(products),
    live: countProducts(products, (p) => p.review_status === "live"),
    hold: countProducts(products, isHeld),
  };
  const counts = {
    total: groups.length,
    live: groups.filter((g) => g.rows.some((p) => p.review_status === "live")).length,
    continue: groups.filter((g) => g.rows.some((p) => !isHeld(p))).length,
    hold: groups.filter((g) => g.rows.some(isHeld)).length,
    out: groups.filter((g) => g.rows.some(isOut)).length,
  };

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
    products, loading, invalidate, deleteProduct, subscription, canDelete, updateProduct, search, setSearch, sellingFilter, setSellingFilter, holdTarget, setHoldTarget, holding, setHolding, page, setPage, selectedProduct, setSelectedProduct, deleteTarget, setDeleteTarget, deleting, setDeleting, actionMsg, setActionMsg, editTarget, setEditTarget, editForm, setEditForm, saving, setSaving, editError, setEditError, openEdit, handleEditSave, applySelling, handleSellingChange, handleHoldConfirm, isHeld, isOut, filtered, paginated, counts, productCounts, handleDeleteConfirm,
    isOpen, toggleExpanded, handleGroupSelling, deleteGroup, visibleRows, showAllOptions,
  };
}
