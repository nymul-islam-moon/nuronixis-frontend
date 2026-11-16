import { useEffect, useRef, useState } from "react";
import { uploadProductsCSV, fetchProductsCsvTemplate, streamPageJobProgress } from "../../api";
import { saveBlob } from "../../utils/download";
import { logError } from "../../logger";
import { msgClass } from "../../lib/uiClasses";

// Bulk import via CSV: choose the attribute columns, download the empty CSV template, fill it, upload it, follow the import.
// `onImported` refreshes the owner's upload list when the import ends.
export default function CsvImportCard({ attributes, noPlan, capReached, slotsRemaining, onImported }) {
  const [csvAttrs, setCsvAttrs] = useState([]);       // attribute keys the CSV file will have columns for
  const [csvUploading, setCsvUploading] = useState(false);
  const [csvMsg, setCsvMsg] = useState({ type: "", text: "" });
  const [csvJobId, setCsvJobId] = useState(null);
  // Rows the server rejected before queueing (with reasons) — kept in a ref
  // too, because the job-progress callback below only sees values from when
  // its effect started.
  const [csvRejected, setCsvRejected] = useState({ count: 0, rows: [] });
  const csvRejectedRef = useRef({ count: 0, rows: [] });

  // SSE for CSV import progress
  useEffect(() => {
    if (!csvJobId) return;
    const stop = streamPageJobProgress(
      csvJobId,
      () => {},
      (data) => {
        const ok2 = (data.final_status || data.status) === "completed";
        const created = data.processed_items ?? 0;
        const failed = (data.failed_items ?? 0) + csvRejectedRef.current.count;
        if (!ok2) {
          setCsvMsg({ type: "error", text: `❌ Import failed: ${data.error_message || "unknown error"}` });
        } else if (created === 0) {
          setCsvMsg({
            type: "error",
            text: `❌ No products were added${failed ? ` — ${failed} row(s) failed` : ""}. Check the required columns below and try again.`,
          });
        } else if (failed) {
          setCsvMsg({
            type: "warning",
            text: `⚠️ ${created} row(s) added, ${failed} row(s) skipped. Review the added ones below and send for review when ready.`,
          });
        } else {
          setCsvMsg({
            type: "success",
            text: `✅ ${created} row(s) added. Review them below and send for review when ready.`,
          });
        }
        setCsvUploading(false);
        setCsvJobId(null);
        setTimeout(() => onImported(), 1000);
      },
      (err) => {
        setCsvMsg({ type: "error", text: `❌ ${err}` });
        setCsvUploading(false);
        setCsvJobId(null);
      },
    );
    return () => stop();
  }, [csvJobId]);

  const toggleCsvAttr = (key) => setCsvAttrs((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

  const handleDemoCsv = async () => {
    setCsvMsg({ type: "", text: "" });
    try {
      saveBlob(await fetchProductsCsvTemplate(csvAttrs), "products-template.csv");
    } catch (err) {
      setCsvMsg({ type: "error", text: `❌ ${err.message}` });
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setCsvUploading(true);
    setCsvMsg({ type: "", text: "" });
    csvRejectedRef.current = { count: 0, rows: [] };
    setCsvRejected(csvRejectedRef.current);
    try {
      const res = await uploadProductsCSV(file);
      const jobId = res?.data?.job_id;
      if (jobId) {
        const parseErrors = res.data.parse_errors ?? [];
        const rejectedRows = [
          ...(res.data.rejected_rows ?? []),
          ...parseErrors.map((e) => ({ row: e.row, product_name: null, reasons: [e.message] })),
        ];
        csvRejectedRef.current = { count: (res.data.rejected_count ?? 0) + parseErrors.length, rows: rejectedRows };
        setCsvRejected(csvRejectedRef.current);
        setCsvJobId(jobId);
        const skipped = csvRejectedRef.current.count;
        setCsvMsg({
          type: skipped ? "warning" : "info",
          text: `📥 Importing ${res.data.total_rows} row(s)…${skipped ? ` ${skipped} row(s) were rejected and will be skipped (reasons below).` : ""}`,
        });
      } else {
        setCsvUploading(false);
        setCsvMsg({ type: "success", text: "✅ CSV uploaded." });
        await onImported();
      }
    } catch (err) {
      logError("[PRODUCT MGT] CSV upload failed", { err: err.message });
      setCsvMsg({ type: "error", text: `❌ ${err.message || "CSV upload failed."}` });
      setCsvUploading(false);
    }
  };

  return (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">Bulk Import via CSV</h2>
            {!noPlan && (
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                slotsRemaining === 0
                  ? "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                  : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
              }`}>
                {slotsRemaining} slot{slotsRemaining !== 1 ? "s" : ""} available
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mb-3">
            Columns: <code className="font-mono">{["product_name", "post_link", "category", "description", ...csvAttrs, "price", "discount_price", "stock"].join(", ")}</code>
            {!noPlan && slotsRemaining > 0 && (
              <span> — max <strong className="text-gray-600 dark:text-gray-300">{slotsRemaining}</strong> data rows (your remaining slots).</span>
            )}
          </p>
          {attributes.length > 0 && (
            <div className="mb-4 rounded-xl border border-gray-200 dark:border-gray-700 p-3" data-testid="csv-attributes">
              <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">
                Products with variants? Tick the attributes your file needs, then download the CSV template (column names only, no sample rows).
                Rows with the same product name become variants of one product.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {attributes.map((a) => (
                  <label key={a.key} className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                    <input type="checkbox" checked={csvAttrs.includes(a.key)} onChange={() => toggleCsvAttr(a.key)} />
                    {a.name}
                  </label>
                ))}
              </div>
            </div>
          )}
          <button type="button" onClick={handleDemoCsv} data-testid="download-demo-csv"
            className="mb-4 mr-3 px-5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            Download CSV template
          </button>
          <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-gray-400 dark:text-gray-500">
            <span>• <strong className="text-gray-600 dark:text-gray-400">product_name</strong> — required, max 200 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">post_link</strong> — required, https URL, max 2048 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">category</strong> — optional, max 100 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">description</strong> — optional, max 2500 chars</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">price</strong> — optional, numeric (৳0–10,00,00,000)</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">discount_price</strong> — optional, must be &lt; price</span>
            <span>• <strong className="text-gray-600 dark:text-gray-400">stock</strong> — required, integer 0–10,00,000</span>
            <span>• Total LLM token budget per row: max 1000 tokens</span>
          </div>
          <label className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
            csvUploading || noPlan || capReached
              ? "opacity-50 cursor-not-allowed border-gray-200 dark:border-gray-700 text-gray-400"
              : "border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30"
          }`}>
            {csvUploading ? (
              <>
                <span className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                Importing…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                </svg>
                Upload CSV
              </>
            )}
            <input type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} disabled={csvUploading || noPlan || capReached} />
          </label>
          {csvMsg.text && (
            <p className={`text-sm font-medium mt-3 ${msgClass(csvMsg.type)}`}>{csvMsg.text}</p>
          )}
          {csvRejected.rows.length > 0 && (
            <ul data-testid="csv-rejected" className="mt-2 space-y-1 text-xs text-gray-600 dark:text-gray-400">
              {csvRejected.rows.slice(0, 5).map((r) => (
                <li key={r.row}>
                  <span className="font-semibold">Row {r.row}</span>
                  {r.product_name ? ` · ${r.product_name}` : ""}: {r.reasons.join("; ")}
                </li>
              ))}
              {csvRejected.count > 5 && <li>…and {csvRejected.count - 5} more row(s).</li>}
            </ul>
          )}
        </div>
  );
}
