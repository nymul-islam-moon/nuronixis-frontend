import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePageProducts, useDeletePageProduct, useUpdatePageProduct } from "./usePageProducts";
import { updateProductSelling, fetchMySubscription } from "../api";
import { PAGE_SIZE } from "../pages/PagePanel/PageProductsParts";
import { countProducts } from "../utils/productGroups";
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

  const [search, setSearch] = useState("");
  const [sellingFilter, setSellingFilter] = useState("all");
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

  const applySelling = async (product, saleStatus) => {
    try {
      const result = await updateProductSelling(product.id, saleStatus);
      const notified = result?.notified_customers ?? 0;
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
  const filtered = products.filter((p) => {
    const q = search.toLowerCase();
    // a product code works too: P101, 101 or [P101] (as copied from an order or Messenger)
    const matchesSearch = !q || p.product_name?.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)
      || matchesCode(p.code, q);
    const matchesSelling = sellingFilter === "all" || (sellingFilter === "hold" ? isHeld(p) : !isHeld(p));
    return matchesSearch && matchesSelling;
  });
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Stat cards count products (a product with all its variants once); `counts` below counts the listed rows.
  const productCounts = {
    total: countProducts(products),
    live: countProducts(products, (p) => p.review_status === "live"),
    hold: countProducts(products, isHeld),
  };
  const counts = {
    total: products.length,
    live: products.filter((p) => p.review_status === "live").length,
    continue: products.filter((p) => !isHeld(p)).length,
    hold: products.filter(isHeld).length,
  };

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionMsg(null);
    const name = deleteTarget.product_name;
    try {
      await deleteProduct(deleteTarget.id);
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
    products, loading, invalidate, deleteProduct, subscription, canDelete, updateProduct, search, setSearch, sellingFilter, setSellingFilter, holdTarget, setHoldTarget, holding, setHolding, page, setPage, selectedProduct, setSelectedProduct, deleteTarget, setDeleteTarget, deleting, setDeleting, actionMsg, setActionMsg, editTarget, setEditTarget, editForm, setEditForm, saving, setSaving, editError, setEditError, openEdit, handleEditSave, applySelling, handleSellingChange, handleHoldConfirm, isHeld, filtered, paginated, counts, productCounts, handleDeleteConfirm,
  };
}
