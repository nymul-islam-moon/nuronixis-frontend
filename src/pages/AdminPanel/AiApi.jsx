import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { primaryBtn } from "../ManagerPanel/ui";
import { useAiApi } from "../../hooks/useAiApi";
import KeysTable from "./AiApi/KeysTable";
import KeyModals from "./AiApi/KeyModals";
import ErrorsPanel from "./AiApi/ErrorsPanel";

// Super admin → AI API: the OpenAI keys of the system. At most one key is on; the bot, search and product
// enrichment all use it. A key is never shown again after it is saved.
export default function AiApi() {
  const d = useAiApi();
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">AI API</h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              The OpenAI keys of the system. At most one key is on; it is used by the bot, search and product enrichment. Turn every key off to stop all AI use. Keys are stored encrypted.
            </p>
          </div>
          <button type="button" onClick={() => { d.setError(null); d.setModal({ mode: "add" }); }} className={primaryBtn} data-testid="ai-key-add"><span>+</span> Add key</button>
        </div>
        <SuccessAlert message={d.notice} />
        <ErrorAlert message={!d.modal ? (d.error || d.loadError) : null} />
        <KeysTable d={d} />
        <ErrorsPanel d={d} />
      </div>
      <KeyModals d={d} />
    </Layout>
  );
}
