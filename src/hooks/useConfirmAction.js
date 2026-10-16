import { useCallback, useState } from "react";

/**
 * State for a <ConfirmModal>: which item is pending confirmation, whether the
 * action is running, and the error to show inside the modal if it fails.
 *
 *   const del = useConfirmAction(async (page) => { await deletePage(page.id); refetch(); });
 *   <button onClick={() => del.open(page)} />
 *   <ConfirmModal {...del.modalProps} title="Delete Page" message={...} />
 */
export function useConfirmAction(action) {
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const open = useCallback((item = true) => {
    setError(null);
    setTarget(item);
  }, []);

  const close = useCallback(() => {
    if (!loading) setTarget(null);
  }, [loading]);

  const confirm = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await action(target);
      setTarget(null);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [action, target]);

  return {
    target,
    open,
    close,
    modalProps: { isOpen: target !== null, onClose: close, onConfirm: confirm, loading, error },
  };
}
