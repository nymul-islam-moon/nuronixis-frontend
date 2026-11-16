import GeneratedPasswordModal from "../../../components/GeneratedPasswordModal";
import { Modal, dangerBtn, ghostBtn } from "../../ManagerPanel/ui";

export default function ResetPasswordModal({ d }) {
  const { isResetModalOpen, setIsResetModalOpen, resetResult, setResetResult, resetSubmitting, page, handleResetPassword } = d;
  if (!isResetModalOpen) return null;
  if (resetResult) {
    return (
      <GeneratedPasswordModal title="New password" login={page.page_username} password={resetResult.new_password} who="the page operator"
        onClose={() => { setIsResetModalOpen(false); setResetResult(null); }} />
    );
  }
  return (
    <Modal title="Reset Password" onClose={() => setIsResetModalOpen(false)} footer={
      <>
        <button type="button" onClick={() => setIsResetModalOpen(false)} className={ghostBtn}>Cancel</button>
        <button type="button" onClick={handleResetPassword} disabled={resetSubmitting} className={dangerBtn}>{resetSubmitting ? "Generating..." : "Generate"}</button>
      </>
    }>
      <p className="text-xs text-slate-600 dark:text-slate-400">
        A new password will be generated for <strong>{page.page_name || page.page_username}</strong>. All existing sessions will be invalidated. The password is shown once.
      </p>
    </Modal>
  );
}
