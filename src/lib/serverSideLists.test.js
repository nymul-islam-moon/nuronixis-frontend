// Guard rail: tables page, search and sort on the server (docs/plan/server-side-lists.md in the backend repo).
// This test fails when a screen goes back to loading a big list into the browser or paging it there.
// A real exception goes in ALLOWED with the reason; keep that list short.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = new URL("..", import.meta.url).pathname;

const RULES = [
  { name: "a request for 200 or more rows at once", re: /\blimit\s*[:=]\s*(?:[2-9]\d{2}|\d{4,})\b/ },
  { name: "a fetch of the first N rows with N of 200 or more", re: /\(\s*0\s*,\s*(?:[2-9]\d{2}|\d{4,})\s*\)/ },
  { name: "paging a list in the browser (slice by page)", re: /\.slice\(\s*\(\s*page\s*-\s*1\s*\)/ },
  { name: "paging a list in the browser (slice by offset)", re: /\.slice\(\s*offset\b/ },
  { name: "a hand-made page size constant that slices rows", re: /\bPER_PAGE\b/ },
  { name: "the old `skip` paging parameter", re: /[?&]skip=|\bskip:\s*\d/ },
];

// file (relative to src) -> why it may break a rule
const ALLOWED = {
  "api/public.js": "Logs are a time-window tail read from files, searched on the server, capped by the server.",
  "pages/AdminPanel/SystemMonitor/LogsTab.jsx": "Same tail view: the server caps and filters the lines.",
};

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(jsx?|mjs)$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

test("no screen loads a big list or pages it in the browser", () => {
  const found = [];
  for (const path of files(SRC)) {
    const rel = relative(SRC, path);
    if (ALLOWED[rel]) continue;
    readFileSync(path, "utf8").split("\n").forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      for (const rule of RULES) if (rule.re.test(line)) found.push(`${rel}:${i + 1}  ${rule.name}\n    ${line.trim()}`);
    });
  }
  assert.deepEqual(found, [], `Page, search and sort on the server (useServerTable + fetchList). Found:\n${found.join("\n")}`);
});

test("every allowed exception still exists and still needs the exemption", () => {
  for (const rel of Object.keys(ALLOWED)) {
    const text = readFileSync(join(SRC, rel), "utf8");
    assert.ok(RULES.some((r) => r.re.test(text)), `${rel} no longer breaks a rule: remove it from ALLOWED`);
  }
});
