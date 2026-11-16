import { useState } from "react";
import { Modal, ghostBtn, primaryBtn } from "../pages/ManagerPanel/ui";

// Shows a password the system made, once, with a Copy button. Used wherever an account is created or reset
// and the password was left empty (Page register, Page reset, manager create / reset).
export default function GeneratedPasswordModal({ title = "Copy the password now", login, password, who = "the account owner", onClose }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard?.writeText(`${login}\n${password}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked: the password stays selectable */ }
  };
  return (
    <Modal title={title} onClose={onClose} footer={<button type="button" onClick={onClose} className={primaryBtn} data-testid="secret-done">Done</button>}>
      <p className="text-xs text-slate-600 dark:text-slate-400">It is shown only once. Send it to {who} privately.</p>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 space-y-1">
        <p className="text-xs text-slate-500">Login: <span className="font-semibold text-slate-900 dark:text-white" data-testid="secret-login">{login}</span></p>
        <p className="text-xs text-slate-500">Password: <span className="font-mono text-sm font-bold text-slate-900 dark:text-white break-all select-all" data-testid="secret-password">{password}</span></p>
      </div>
      <button type="button" className={ghostBtn} onClick={copy} data-testid="secret-copy">{copied ? "Copied" : "Copy login and password"}</button>
    </Modal>
  );
}
