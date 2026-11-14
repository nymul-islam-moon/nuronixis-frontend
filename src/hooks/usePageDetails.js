import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchPage, disconnectPageMeta, adminResetPagePassword, fetchWebhookHealth, fetchPageMetaData, refreshPageSubscription,
  setPageBot, setDeletePermission, fetchPageCostSummary,
  fetchPageSubscriptionHistory, fetchServerConfig,
} from "../api";
import { APP_NAME } from "../pages/AdminPanel/PageDetailsParts";

// Data, state and actions behind the admin "page details" screen.
export function usePageDetails() {
  const { pageId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Meta disconnect
  const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [disconnectError, setDisconnectError] = useState("");

  // Meta status check
  const [metaStatus, setMetaStatus] = useState(null);
  const [metaStatusLoading, setMetaStatusLoading] = useState(false);
  const [metaStatusError, setMetaStatusError] = useState("");

  // What Meta itself says about the Page, read live (and after a real subscription refresh)
  const [metaData, setMetaData] = useState(null);
  const [metaDataLoading, setMetaDataLoading] = useState(false);
  const [metaDataError, setMetaDataError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Reset password modal
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetResult, setResetResult] = useState(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);

  // Assign subscription modal
  const [isAssignSubOpen, setIsAssignSubOpen] = useState(false);
  const [isTopupOpen, setIsTopupOpen] = useState(false);

  const [llmToggling, setLlmToggling] = useState(false);

  // Delete-button permission toggle
  const [deletePermToggling, setDeletePermToggling] = useState(false);
  const [actionError, setActionError] = useState(null);

  const { data: pageData, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin_page", pageId],
    queryFn: () => fetchPage(pageId),
    // Keeps the worker panel's "currently working" count reasonably live
    // without a dedicated poll — same cadence as the Settings dashboard.
    refetchInterval: 15_000,
  });

  const { data: costSummary } = useQuery({
    queryKey: ["page-cost-summary", pageId],
    queryFn: () => fetchPageCostSummary(pageId),
    enabled: !!pageId,
  });

  // Phase 4 — lifetime subscription purchase history (every plan this page
  // has ever bought, not just the current period) + real per-message cost
  // for the "what they bought vs what it actually cost" summary.
  const { data: subHistory, isLoading: historyLoading, isError: historyError } = useQuery({
    queryKey: ["page-subscription-history", pageId],
    queryFn: () => fetchPageSubscriptionHistory(pageId),
    enabled: !!pageId,
  });

  const { data: serverConfig } = useQuery({
    queryKey: ["admin_server_config"],
    queryFn: fetchServerConfig,
    staleTime: 60_000,
  });

  const page = pageData || {};
  const adminOff = (page.bot_off_by || []).includes("admin");

  const sub = page.subscription ?? {};
  const subscriptionState = sub.state ?? null;
  const serverPaidUntil = sub.server_paid_until ?? null;
  const serverDaysLeft = sub.server_days_left ?? null;
  const productSlotsUsed = sub.product_slots_used ?? 0;
  const productSlotsPurchased = sub.product_slots_purchased ?? 0;
  const messagesRemaining = sub.messages_remaining ?? null;
  const bundle = sub.bundle_pack ?? null;

  // Phase 4 — worst-case messages cost so far this period, from the real
  // bounded-pipeline rate (server_capacity_service/message_cost_service),
  // not a live reconciliation. Ceiling, not an average.
  const messagesUsed = bundle?.messages_total != null && messagesRemaining !== null
    ? Math.max(0, bundle.messages_total - messagesRemaining)
    : null;
  const costPerMessage = serverConfig?.cost_per_message_bdt ?? 0;
  const messagesCostBdt = messagesUsed !== null ? messagesUsed * costPerMessage : null;

  const productsCount = page.catalog?.products_count ?? 0;

  const canEnableLLM = page.is_meta_connected && subscriptionState === "active";

  const handleDisconnectMeta = async () => {
    setDisconnecting(true);
    setDisconnectError("");
    try {
      await disconnectPageMeta(pageId);
      setIsDisconnectOpen(false);
      setMetaStatus(null);
      refetch();
    } catch (err) {
      setIsDisconnectOpen(false);
      setDisconnectError(err.message || "Failed to disconnect Meta.");
    } finally {
      setDisconnecting(false);
    }
  };

  const readMetaData = async (load, setBusy) => {
    setBusy(true);
    setMetaDataError("");
    try {
      setMetaData(await load());
    } catch (err) {
      setMetaDataError(err.message || "Could not read the Meta data.");
    } finally {
      setBusy(false);
    }
  };
  const handleCheckMetaData = () => readMetaData(() => fetchPageMetaData(pageId), setMetaDataLoading);
  const handleRefreshSubscription = () => readMetaData(() => refreshPageSubscription(pageId), setRefreshing);

  const handleCheckStatus = async () => {
    setMetaStatusLoading(true);
    setMetaStatusError("");
    setMetaStatus(null);
    try {
      const result = await fetchWebhookHealth(pageId);
      setMetaStatus(result);
    } catch (err) {
      setMetaStatusError(err.message || "Failed to check status.");
    } finally {
      setMetaStatusLoading(false);
    }
  };

  const handleToggleDeletePerm = async () => {
    setActionError(null);
    setDeletePermToggling(true);
    try {
      await setDeletePermission(pageId, !page.delete_button_enabled);
      refetch();
    } catch (err) {
      setActionError("Failed to toggle delete permission: " + (err.message || "Unknown error"));
    } finally {
      setDeletePermToggling(false);
    }
  };

  const handleToggleLlm = async () => {
    setActionError(null);
    setLlmToggling(true);
    try {
      await setPageBot(pageId, !adminOff);
      refetch();
    } catch (err) {
      setActionError(`Failed to toggle ${APP_NAME}: ` + (err.message || "Unknown error"));
    } finally {
      setLlmToggling(false);
    }
  };

  const handleResetPassword = async () => {
    setActionError(null);
    setResetSubmitting(true);
    try {
      const result = await adminResetPagePassword(pageId);
      setResetResult(result);
    } catch (err) {
      setActionError("Failed to reset password: " + (err.message || "Unknown error"));
      setIsResetModalOpen(false);
    } finally {
      setResetSubmitting(false);
    }
  };

  return {
    pageId, navigate, queryClient, isDisconnectOpen, setIsDisconnectOpen, disconnecting, disconnectError, setDisconnectError, metaStatus, metaStatusLoading, metaStatusError, metaData, metaDataLoading, metaDataError, refreshing, isResetModalOpen, setIsResetModalOpen, resetResult, setResetResult, resetSubmitting, isAssignSubOpen, setIsAssignSubOpen, isTopupOpen, setIsTopupOpen, llmToggling, deletePermToggling, actionError, setActionError, pageData, isLoading, isError, refetch, costSummary, subHistory, historyLoading, historyError, serverConfig, page, adminOff, sub, subscriptionState, serverPaidUntil, serverDaysLeft, productSlotsUsed, productSlotsPurchased, messagesRemaining, bundle, messagesUsed, costPerMessage, messagesCostBdt, productsCount, canEnableLLM, handleDisconnectMeta, handleCheckStatus, handleCheckMetaData, handleRefreshSubscription, handleToggleDeletePerm, handleToggleLlm, handleResetPassword,
  };
}
