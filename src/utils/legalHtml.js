import DOMPurify from "dompurify";

// Same allow-list as the backend (nh3): structure only, no styles/scripts.
const ALLOWED_TAGS = [
  "h1", "h2", "h3", "h4", "p", "br", "hr", "blockquote", "strong", "b", "em", "i", "u", "s",
  "code", "pre", "ul", "ol", "li", "a", "table", "thead", "tbody", "tr", "th", "td",
];

export function sanitizeLegalHtml(html) {
  return DOMPurify.sanitize(html || "", {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["href", "title", "colspan", "rowspan", "rel", "target"],
  });
}

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Plain text → HTML for pasting into the editor without manual formatting:
 *   "## Title" / "### Sub" → headings, "- item" or "* item" → bullet list,
 *   "1. item" lines in a block → numbered list, blank line → new paragraph.
 */
export function plainTextToHtml(text) {
  const blocks = text.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  const out = [];
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim() !== "");
    if (!lines.length) continue;
    let para = [];
    let list = null; // { tag, items }
    const flushPara = () => { if (para.length) { out.push(`<p>${para.map(escape).join("<br>")}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li><p>${escape(i)}</p></li>`).join("")}</${list.tag}>`); list = null; } };
    const isNumbered = lines.length > 1 && lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
    for (const line of lines) {
      const h = line.match(/^(#{1,4})\s+(.*)$/);
      const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
      const num = isNumbered ? line.match(/^\s*\d+[.)]\s+(.*)$/) : null;
      if (h) {
        flushPara(); flushList();
        const level = Math.min(Math.max(h[1].length, 2), 4);
        out.push(`<h${level}>${escape(h[2])}</h${level}>`);
      } else if (bullet || num) {
        flushPara();
        const tag = bullet ? "ul" : "ol";
        if (list && list.tag !== tag) flushList();
        if (!list) list = { tag, items: [] };
        list.items.push((bullet || num)[1]);
      } else {
        flushList();
        para.push(line);
      }
    }
    flushPara(); flushList();
  }
  return out.join("");
}
