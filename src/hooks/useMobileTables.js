import { useEffect } from "react";

const PAGE_SIZE = 30;     // rows shown before "Show more" on phones
const QUERY = "(max-width: 1023px)";

/**
 * Phones and tablets (below lg): turns every <table> into stacked cards (see index.css) by tagging
 * it .m-cards and copying each header's text onto its cells as data-label, and
 * trims very long tables to PAGE_SIZE rows with a "Show more" button.
 * Desktop keeps the normal table. Call once, in Layout.
 */
export function useMobileTables() {
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const limits = new WeakMap();      // table -> rows currently shown
    const buttons = new WeakMap();     // table -> its "Show more" element
    let queued = false;

    const text = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
    const set = (el, name, value) => { if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
    const cls = (el, name, on) => { if (el.classList.contains(name) !== on) el.classList.toggle(name, on); };

    function tag(table) {
      if (table.dataset.cards === "off" || !table.querySelector("thead")) return;   // no header = a label/value list, keep it as a table
      const headRow = table.querySelector("thead tr");
      const heads = headRow ? [...headRow.children].map((th) => { const t = text(th); return /^actions?$/i.test(t) ? "" : t; }) : [];
      const rows = [...table.querySelectorAll("tbody > tr")];
      cls(table, "m-cards", true);
      rows.forEach((tr) => {
        const cells = [...tr.children];
        const spanning = cells.length === 1 && cells[0].colSpan > 1;
        // first cell with a header = the row's title; empty-header cells = controls
        const firstNamed = cells.findIndex((_, i) => heads[i]);
        cells.forEach((td, i) => {
          const label = heads[i] || "";
          set(td, "data-label", label);
          cls(td, "m-span", spanning);
          cls(td, "m-first", !spanning && i === firstNamed);
          cls(td, "m-lead", !spanning && !label && i < firstNamed);
          cls(td, "m-end", !spanning && !label && i > firstNamed && firstNamed !== -1);
          cls(td, "m-empty", !spanning && !label && !text(td) && !td.querySelector("input,button,a,svg,img"));
        });
      });
      trim(table, rows);
    }

    function trim(table, rows) {
      const limit = limits.get(table) || PAGE_SIZE;
      const real = rows.filter((tr) => !(tr.children.length === 1 && tr.children[0].colSpan > 1));
      real.forEach((tr, i) => cls(tr, "m-hidden", i >= limit));
      let more = buttons.get(table);
      const hidden = Math.max(real.length - limit, 0);
      if (!hidden) { if (more) { more.remove(); buttons.delete(table); } return; }
      if (!more) {
        more = document.createElement("div");
        more.className = "m-more";
        more.innerHTML = '<button type="button" class="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-200"></button>';
        more.firstChild.addEventListener("click", () => { limits.set(table, (limits.get(table) || PAGE_SIZE) + PAGE_SIZE); run(); });
        table.after(more);
        buttons.set(table, more);
      }
      more.firstChild.textContent = `Show more (${hidden} left)`;
    }

    function untag() {
      document.querySelectorAll("table.m-cards").forEach((t) => {
        t.classList.remove("m-cards");
        t.querySelectorAll(".m-hidden").forEach((r) => r.classList.remove("m-hidden"));
      });
      document.querySelectorAll(".m-more").forEach((el) => el.remove());
    }

    function run() {
      queued = false;
      if (!mq.matches) { untag(); return; }
      document.querySelectorAll("table").forEach(tag);
    }
    const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };

    const obs = new MutationObserver((muts) => {
      // ignore our own attribute/class writes and the show-more node
      if (muts.some((m) => m.type === "childList" && [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && !n.classList?.contains("m-more")))) schedule();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    mq.addEventListener("change", schedule);
    schedule();
    return () => { obs.disconnect(); mq.removeEventListener("change", schedule); untag(); };
  }, []);
}
