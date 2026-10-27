import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { useAuthGuard } from "../../hooks/useAuthGuard";
import { managerMe, managerUpdateMe, managerChangePassword } from "../../api";
import { card, inputCls, primaryBtn, Field } from "./ui";

// Manager → My profile: their own name, phone and password. Nobody else's.
export default function ManagerProfile() {
  const qc = useQueryClient();
  const me = useQuery({ queryKey: ["manager-me"], queryFn: managerMe });
  useAuthGuard(me.error);
  const [form, setForm] = useState({ full_name: "", phone: "" });
  const [pw, setPw] = useState({ current_password: "", new_password: "", again: "" });
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (me.data) setForm({ full_name: me.data.full_name || "", phone: me.data.phone || "" }); }, [me.data]);

  async function run(fn, done) {
    setBusy(true); setError(null); setNotice(null);
    try { await fn(); setNotice(done); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const saveProfile = (e) => { e.preventDefault(); run(async () => {
    const d = await managerUpdateMe(form);
    localStorage.setItem("admin_name", d.full_name || "");
    qc.invalidateQueries({ queryKey: ["manager-me"] });
  }, "Profile saved."); };
  const savePassword = (e) => { e.preventDefault();
    if (pw.new_password !== pw.again) { setError("The two new passwords do not match."); return; }
    run(async () => { await managerChangePassword({ current_password: pw.current_password, new_password: pw.new_password }); setPw({ current_password: "", new_password: "", again: "" }); }, "Password changed.");
  };

  return (
    <Layout>
      <div className="mx-auto max-w-2xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">My Profile</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{me.data?.email}</p>
        </div>
        <SuccessAlert message={notice} />
        <ErrorAlert message={error || (me.error && me.error.message)} />
        <form onSubmit={saveProfile} className={`${card} p-5 space-y-4`}>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Your details</h2>
          <Field label="Name"><input autoComplete="off" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={inputCls} data-testid="profile-name" /></Field>
          <Field label="Phone"><input autoComplete="off" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></Field>
          <button type="submit" disabled={busy} className={primaryBtn}>Save</button>
        </form>
        <form onSubmit={savePassword} className={`${card} p-5 space-y-4`}>
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Change password</h2>
          <Field label="Current password"><input type="password" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} className={inputCls} /></Field>
          <Field label="New password" hint="At least 8 characters."><input type="password" autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} className={inputCls} /></Field>
          <Field label="New password again"><input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} className={inputCls} /></Field>
          <button type="submit" disabled={busy || !pw.current_password || !pw.new_password} className={primaryBtn}>Change password</button>
        </form>
      </div>
    </Layout>
  );
}
