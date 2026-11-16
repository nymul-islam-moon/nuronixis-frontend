import { useState, useEffect } from "react";
import { submitProductUpload, updateProductUpload, deleteProductUpload, submitProductForReview, fetchPageAttributes, bulkSubmitProductsForReview, streamPageJobProgress, deleteProductGroup } from "../api";
import { groupUploads, leadStatus, lookAlikes } from "../utils/productGroups";
import { usePageUploads } from "./usePageUploads";
import { useSubscription } from "./useSubscription";
import { getProductValidationSummary } from "../utils/tokenCalculator";
import { newVariant, validateVariants, variantsToPayload, pairsToAttrs, attrsToPairs } from "../utils/variants";
import { useConfirmAction } from "./useConfirmAction";
import { logInfo, logError } from "../logger";


const HOLDS_SLOT = ["submitted", "processing", "live", "failed"];
const PENDING_HEADROOM = 50;     // same as the backend's slot_service.PENDING_HEADROOM
const groupOf = (p) => p.group_key || p.id;

export const EMPTY_FORM = {
  product_name: "", post_link: "", category: "",
  description: "", price: "", discount_price: "", stock: "",
};

// Form, variants, upload queue and review actions behind the product upload screen.
export function useProductManagement() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: "", text: "" });
  const [validation, setValidation] = useState({ is_valid: true, errors: [], tokenData: null });
  // Variants: a new product can have several; editing a saved variant changes only its own values.
  const [attributes, setAttributes] = useState([]);
  const [hasVariants, setHasVariants] = useState(false);
  const [variantRows, setVariantRows] = useState([newVariant()]);
  const [editingVariant, setEditingVariant] = useState(null);   // { pairs } while a saved variant is edited

  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const PER_PAGE = 10;

  const [bulkJobId, setBulkJobId] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);

  const { uploads: products, refetch: refetchUploads } = usePageUploads();
  const { subscription: sub } = useSubscription();
  const slotsPurchased = sub?.product_slots_purchased ?? 0;
  // A product takes one slot however many variants it has, and only once it is sent for review.
  const slotGroups = new Set(products.filter(p => HOLDS_SLOT.includes(p.review_status)).map(groupOf));
  const occupiedSlots = slotGroups.size;
  const listedGroups = new Set(
    products.filter(p => p.review_status === "pending" || HOLDS_SLOT.includes(p.review_status)).map(groupOf)
  ).size;
  const slotsRemaining = Math.max(0, slotsPurchased - occupiedSlots);
  const noPlan = slotsPurchased === 0;
  const capReached = slotsPurchased > 0 && slotsRemaining <= 0;
  // Uploads may go over the plan so misspelled names can be fixed here; the list stops at the slots + headroom.
  const listLimit = slotsPurchased + PENDING_HEADROOM;
  const listFull = slotsPurchased > 0 && listedGroups >= listLimit;

  useEffect(() => {
    fetchPageAttributes().then((d) => setAttributes(d?.items || [])).catch(() => setAttributes([]));
  }, []);

  const variantMode = hasVariants && !editingId;
  const variantErrors = variantMode ? validateVariants(variantRows) : [];
  // With variants, price / discount / quantity belong to each variant, so the product-level ones are not checked.
  const validateForm = (f) => getProductValidationSummary(variantMode ? { ...f, stock: "0", price: "", discount_price: "" } : f);

  // SSE for bulk-submit progress
  useEffect(() => {
    if (!bulkJobId) return;
    const stop = streamPageJobProgress(
      bulkJobId,
      () => {},
      (data) => {
        const ok2 = (data.final_status || data.status) === "completed";
        setFormMsg({
          type: ok2 ? "success" : "error",
          text: ok2
            ? `✅ ${data.processed_items} product(s) submitted for review.`
            : `❌ Bulk submit failed: ${data.error_message || "unknown error"}`,
        });
        setSendingAll(false);
        setBulkJobId(null);
        setTimeout(() => refetchUploads(), 1000);
      },
      (err) => {
        setFormMsg({ type: "error", text: `❌ ${err}` });
        setSendingAll(false);
        setBulkJobId(null);
      },
    );
    return () => stop();
  }, [bulkJobId]);

  // Live products count for slot tracking but never appear in the upload table.
  // The table is for managing the upload pipeline (pending → requested → rejected).
  // Once a product is live it belongs to the live catalog, not the upload queue.
  const tableProducts = products.filter(p => p.review_status !== "live");

  const statusCounts = tableProducts.reduce((acc, p) => {
    acc[p.review_status] = (acc[p.review_status] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, {});

  const statusOrder = { rejected: 0, failed: 1, pending: 2, submitted: 3, processing: 4 };
  const filtered = (statusFilter === "all" ? [...tableProducts] : tableProducts.filter(p => p.review_status === statusFilter))
    .sort((a, b) => (statusOrder[a.review_status] ?? 9) - (statusOrder[b.review_status] ?? 9));
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const pendingProducts = products.filter(p => p.review_status === "pending");

  // The queue lists PRODUCTS (a product with all its variants), not rows.
  const allGroups = groupUploads(products);
  const queueGroups = allGroups.filter(g => g.rows.some(r => r.review_status !== "live"));
  const likeNames = lookAlikes(allGroups);
  const groupStatusCounts = queueGroups.reduce((acc, g) => {
    Object.keys(g.statuses).forEach((s) => { acc[s] = (acc[s] || 0) + 1; });
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, {});
  const filteredGroups = (statusFilter === "all" ? [...queueGroups] : queueGroups.filter(g => g.statuses[statusFilter]))
    .sort((a, b) => (statusOrder[leadStatus(a)] ?? 9) - (statusOrder[leadStatus(b)] ?? 9));
  const paginatedGroups = filteredGroups.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const [editGroup, setEditGroup] = useState(null);      // { group, suggestedName }
  // Products waiting to be sent that need a new slot (a variant of a product already sent needs none).
  const waitingGroups = new Set(pendingProducts.filter(p => !slotGroups.has(groupOf(p))).map(groupOf)).size;
  const overPlan = waitingGroups > slotsRemaining;
  const canSend = (p) => slotGroups.has(groupOf(p)) || slotsRemaining > 0;

  const handleFormChange = (field, val) => {
    const next = { ...form, [field]: val };
    setForm(next);
    setValidation(validateForm(next));
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    const v = validateForm(form);
    setValidation(v);
    if (!v.is_valid || variantErrors.length) {
      setFormMsg({ type: "error", text: "Fix validation errors above before saving." });
      return;
    }
    setSubmitting(true);
    setFormMsg({ type: "", text: "" });
    const payload = {
      product_name: form.product_name.trim(),
      post_link: form.post_link.trim(),
      category: form.category.trim() || null,
      description: form.description.trim() || null,
      price: form.price ? parseFloat(form.price) : null,
      discount_price: form.discount_price ? parseFloat(form.discount_price) : null,
      stock: parseInt(form.stock, 10),
    };
    if (variantMode) payload.variants = variantsToPayload(variantRows);
    if (editingVariant) payload.variant_attrs = pairsToAttrs(editingVariant.pairs);
    try {
      if (editingId) {
        await updateProductUpload(editingId, payload);
        setFormMsg({ type: "success", text: "✅ Product updated." });
        setEditingId(null);
        setEditingVariant(null);
      } else {
        const res = await submitProductUpload(payload);
        const code = res?.data?.code;
        const what = variantMode ? `${payload.variants.length} variants added` : "Product added";
        setFormMsg({ type: "success", text: `✅ ${what}.${code ? ` Product code: ${code}.` : ""} Send for review when ready.` });
      }
      setForm(EMPTY_FORM);
      setHasVariants(false);
      setVariantRows([newVariant()]);
      await refetchUploads();
    } catch (err) {
      logError("[PRODUCT MGT] form submit failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Error saving product." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    const isVariant = Object.keys(product.variant_attrs || {}).length > 0;
    setEditingVariant(isVariant ? { pairs: attrsToPairs(product.variant_attrs) } : null);
    const loaded = {
      product_name: (isVariant ? product.base_name : product.product_name) || "",
      post_link: product.post_link || "",
      category: product.category || "",
      description: product.description || "",
      price: product.price != null ? String(product.price) : "",
      discount_price: product.discount_price != null ? String(product.discount_price) : "",
      stock: product.stock != null ? String(product.stock) : "",
    };
    setForm(loaded);
    setValidation(getProductValidationSummary(loaded));
    setFormMsg({ type: "", text: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingVariant(null);
    setForm(EMPTY_FORM);
    setValidation({ is_valid: true, errors: [], tokenData: null });
    setFormMsg({ type: "", text: "" });
  };

  const productDelete = useConfirmAction(async (product) => {
    try {
      await deleteProductUpload(product.id);
    } catch (err) {
      logError("[PRODUCT MGT] delete failed", { err: err.message });
      throw err;
    }
    logInfo("[PRODUCT MGT] Product deleted", { id: product.id });
    await refetchUploads();
  });

  const groupDelete = useConfirmAction(async (group) => {
    await deleteProductGroup(group.rows[0].id);
    logInfo("[PRODUCT MGT] Product deleted", { key: group.key });
    await refetchUploads();
  });

  const handleSendGroup = async (group) => {
    const ids = group.rows.filter(r => r.review_status === "pending").map(r => r.id);
    if (!ids.length) return;
    try {
      const res = await bulkSubmitProductsForReview(ids);
      setFormMsg({ type: "success", text: `✅ "${group.name}" sent for review (${res?.data?.submitted_count ?? ids.length} variant${ids.length !== 1 ? "s" : ""}).` });
      await refetchUploads();
    } catch (err) {
      logError("[PRODUCT MGT] send product failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Failed to send for review." });
    }
  };

  const handleSendForReview = async (product) => {
    try {
      await submitProductForReview(product.id);
      logInfo("[PRODUCT MGT] Sent for review", { id: product.id });
      setFormMsg({ type: "success", text: `✅ "${product.product_name}" sent for review.` });
      await refetchUploads();
    } catch (err) {
      logError("[PRODUCT MGT] send for review failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Failed to send for review." });
    }
  };

  const handleSendAllForReview = async () => {
    if (pendingProducts.length === 0 || overPlan) return;
    setSendingAll(true);
    setFormMsg({ type: "", text: "" });
    try {
      const res = await bulkSubmitProductsForReview(pendingProducts.map(p => p.id));
      const jobId = res?.data?.job_id;
      if (jobId) {
        setBulkJobId(jobId);
      } else {
        setSendingAll(false);
        setFormMsg({ type: "success", text: `✅ ${res?.data?.submitted_count ?? 0} product(s) submitted for review.` });
        await refetchUploads();
      }
    } catch (err) {
      logError("[PRODUCT MGT] bulk submit failed", { err: err.message });
      setFormMsg({ type: "error", text: err.message || "Bulk submit failed." });
      setSendingAll(false);
    }
  };

  return {
    form, setForm, editingId, setEditingId, submitting, setSubmitting, formMsg, setFormMsg, validation, setValidation, attributes, setAttributes, hasVariants, setHasVariants, variantRows, setVariantRows, editingVariant, setEditingVariant, statusFilter, setStatusFilter, page, setPage, PER_PAGE, bulkJobId, setBulkJobId, sendingAll, setSendingAll, products, refetchUploads, sub, slotsPurchased, occupiedSlots, slotsRemaining, noPlan, capReached, listLimit, listFull, waitingGroups, overPlan, canSend, variantMode, variantErrors, validateForm, tableProducts, statusCounts, statusOrder, filtered, paginated, pendingProducts, handleFormChange, handleSubmitForm, handleEdit, handleCancelEdit, productDelete, handleSendForReview, handleSendAllForReview, queueGroups, likeNames, groupStatusCounts, filteredGroups, paginatedGroups, editGroup, setEditGroup, groupDelete, handleSendGroup,
  };
}
