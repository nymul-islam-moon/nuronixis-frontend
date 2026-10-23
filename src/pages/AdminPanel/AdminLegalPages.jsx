import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Layout from "../../components/Layout";
import { ErrorAlert, SuccessAlert } from "../../components/Alert";
import { LEGAL_PROSE } from "../../components/LegalPage";
import { fetchLegalPage, saveLegalPage, resetLegalPage } from "../../api";
import { plainTextToHtml, sanitizeLegalHtml } from "../../utils/legalHtml";
import BrandingSection from "./BrandingSection";
import CompanySection from "./CompanySection";
import { ConfirmModal } from "../../components/Modal";

const BRANDING = { key: "branding", title: "Logo & Branding" };
const COMPANY = { key: "company", title: "Company details" };
const DOCS = [
  { key: "privacy", title: "Privacy Policy", path: "/privacy-policy" },
  { key: "terms", title: "Terms of Service", path: "/terms-of-service" },
];
const TABS = [BRANDING, COMPANY, ...DOCS];

function ToolbarButton({ onClick, active, disabled, title, children }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-40 ${
        active
          ? "bg-brand-600 text-white"
          : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }) {
  if (!editor) return null;
  const setLink = () => {
    const prev = editor.getAttributes("link").href || "";
    const url = window.prompt("Link URL (leave empty to remove)", prev);
    if (url === null) return;
    if (url.trim() === "") editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };
  const c = () => editor.chain().focus();
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800 px-2 py-2 bg-slate-50 dark:bg-slate-900/80 rounded-t-2xl">
      <ToolbarButton title="Heading" active={editor.isActive("heading", { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
      <ToolbarButton title="Sub-heading" active={editor.isActive("heading", { level: 3 })} onClick={() => c().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
      <ToolbarButton title="Paragraph" active={editor.isActive("paragraph")} onClick={() => c().setParagraph().run()}>¶</ToolbarButton>
      <span className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />
      <ToolbarButton title="Bold" active={editor.isActive("bold")} onClick={() => c().toggleBold().run()}><span className="font-black">B</span></ToolbarButton>
      <ToolbarButton title="Italic" active={editor.isActive("italic")} onClick={() => c().toggleItalic().run()}><span className="italic">I</span></ToolbarButton>
      <ToolbarButton title="Link" active={editor.isActive("link")} onClick={setLink}>Link</ToolbarButton>
      <span className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />
      <ToolbarButton title="Bullet list" active={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()}>• List</ToolbarButton>
      <ToolbarButton title="Numbered list" active={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()}>1. List</ToolbarButton>
      <ToolbarButton title="Quote" active={editor.isActive("blockquote")} onClick={() => c().toggleBlockquote().run()}>“ ”</ToolbarButton>
      <ToolbarButton title="Divider" onClick={() => c().setHorizontalRule().run()}>―</ToolbarButton>
      <span className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />
      <ToolbarButton title="Undo" disabled={!editor.can().undo()} onClick={() => c().undo().run()}>↶</ToolbarButton>
      <ToolbarButton title="Redo" disabled={!editor.can().redo()} onClick={() => c().redo().run()}>↷</ToolbarButton>
    </div>
  );
}

function LegalEditor({ doc }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["legal_page", doc.key],
    queryFn: () => fetchLegalPage(doc.key),
  });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const editorRef = useRef(null);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] } }),
      Link.configure({ openOnClick: false, autolink: true }),
    ],
    content: "",
    editorProps: {
      attributes: { class: `${LEGAL_PROSE} min-h-[420px] px-5 py-4 focus:outline-none` },
      // Plain text (e.g. the .txt files) is converted: "## " → heading,
      // "- " → bullets, blank line → paragraph. Rich text from Docs/Word keeps
      // its structure; fonts, colours and sizes are dropped automatically.
      handlePaste: (view, event) => {
        const cd = event.clipboardData;
        if (!cd || cd.types.includes("text/html")) return false;
        const text = cd.getData("text/plain");
        if (!text || !/\n/.test(text)) return false;
        event.preventDefault();
        editorRef.current?.chain().focus().insertContent(plainTextToHtml(text)).run();
        return true;
      },
    },
    onUpdate: () => setDirty(true),
  });
  editorRef.current = editor;

  useEffect(() => {
    if (editor && !isLoading && !dirty) {
      editor.commands.setContent(data?.html || "", false);
    }
  }, [editor, isLoading, data?.html]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSave = async () => {
    setError(null); setNotice(null); setSaving(true);
    try {
      const saved = await saveLegalPage(doc.key, editor.getHTML());
      queryClient.setQueryData(["legal_page", doc.key], saved);
      setDirty(false);
      setNotice(`${doc.title} published. Effective date set to ${saved.effective_date}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onReset = async () => {
    setConfirmReset(false); setError(null); setNotice(null); setSaving(true);
    try {
      const restored = await resetLegalPage(doc.key);
      queryClient.setQueryData(["legal_page", doc.key], restored);
      editor?.commands.setContent(restored?.html || "", false);
      setDirty(false);
      setNotice(`${doc.title} is back to the built-in text.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400" data-testid="legal-status">
          {data?.is_default
            ? <>Built-in text, written from your company details (effective {data.effective_date}). Edit and save to use your own text.</>
            : data
              ? <>Your own text · effective {data.effective_date}{data.updated_by ? ` · last saved by ${data.updated_by}` : ""}</>
              : "Loading…"}
          {" · "}
          <a href={doc.path} target="_blank" rel="noopener noreferrer" className="text-brand-600 dark:text-brand-400 hover:underline">View public page</a>
        </p>
        <div className="flex gap-2">
          {data && !data.is_default && (
            <button
              type="button"
              data-testid="legal-reset"
              onClick={() => setConfirmReset(true)}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Use the built-in text again
            </button>
          )}
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {preview ? "Back to editor" : "Preview"}
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving || !editor || !dirty}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-xl shadow-sm shadow-brand-600/20 transition-all disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save & publish"}
          </button>
        </div>
      </div>

      <SuccessAlert message={notice} />
      <ErrorAlert message={error} />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        {preview ? (
          <article
            className={`${LEGAL_PROSE} px-5 py-4`}
            dangerouslySetInnerHTML={{ __html: sanitizeLegalHtml(editor?.getHTML()) }}
          />
        ) : (
          <>
            <Toolbar editor={editor} />
            {isLoading ? (
              <div className="p-5 space-y-3">
                {[0, 1, 2].map((i) => <div key={i} className="h-4 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />)}
              </div>
            ) : (
              <EditorContent editor={editor} />
            )}
          </>
        )}
      </div>
      {dirty && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Unsaved changes.</p>}
      <ConfirmModal
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={onReset}
        title="Use the built-in text again?"
        subtitle="Your own text will be removed"
        message={`Your own ${doc.title} text will be removed and the built-in text, written from your company details, will be shown instead.`}
        confirmText="Use built-in text"
        tone="warning"
      />
    </div>
  );
}

export default function AdminLegalPages() {
  const [active, setActive] = useState(BRANDING.key);
  const doc = DOCS.find((d) => d.key === active);
  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Branding &amp; Legal</h1>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {active === COMPANY.key
              ? "The company behind the product. It appears on the website and in the built-in Privacy Policy and Terms."
              : doc
              ? <>Paste or write the full text, then Save &amp; publish. Plain text: start a line with <code>## </code> for a heading
                and <code>- </code> for a bullet. Text pasted from Google Docs or Word keeps its headings and lists; fonts and colours are
                normalised to the site style.</>
              : "The website logo, and the Privacy Policy and Terms of Service shown on the public site."}
          </p>
        </div>
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
          {TABS.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setActive(d.key)}
              className={`px-4 py-2 -mb-px text-sm font-bold border-b-2 transition-colors ${
                active === d.key
                  ? "border-brand-600 text-brand-600 dark:text-brand-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {d.title}
            </button>
          ))}
        </div>
        {doc ? <LegalEditor key={doc.key} doc={doc} /> : active === COMPANY.key ? <CompanySection /> : <BrandingSection />}
      </div>
    </Layout>
  );
}
