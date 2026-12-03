// Run with `npm test` (Node's built-in test runner, no extra packages).
import test from "node:test";
import assert from "node:assert/strict";
import {
  applyPatch, buildListParams, isNarrowed, nextSort, readTableState, toOffset, totalPages,
  writeTableState,
} from "./serverTable.js";

const read = (qs, defaults, prefix) => readTableState(new URLSearchParams(qs), defaults, prefix);
const write = (state, defaults, base = "", prefix) =>
  writeTableState(new URLSearchParams(base), state, defaults, prefix).toString();

test("an empty URL gives the defaults", () => {
  assert.deepEqual(read(""), { page: 1, pageSize: 10, q: "", sort: "", order: "", filters: {} });
});

test("the defaults of the screen are used when the URL says nothing", () => {
  const defaults = { pageSize: 50, sort: "created_at", order: "desc", filters: { status: "pending" } };
  assert.deepEqual(read("", defaults), {
    page: 1, pageSize: 50, q: "", sort: "created_at", order: "desc", filters: { status: "pending" },
  });
});

test("values from the URL are read", () => {
  const s = read("page=3&size=100&q=%20shirt%20&sort=name&order=asc&status=live", { filters: { status: "" } });
  assert.deepEqual(s, { page: 3, pageSize: 100, q: "shirt", sort: "name", order: "asc", filters: { status: "live" } });
});

test("invalid values fall back instead of breaking the table", () => {
  const s = read("page=-4&size=7&order=sideways&q=" + "a".repeat(500));
  assert.equal(s.page, 1);
  assert.equal(s.pageSize, 10);
  assert.equal(s.order, "");
  assert.equal(s.q.length, 100);
  assert.equal(read("page=abc").page, 1);
  assert.equal(read("page=0").page, 1);
});

test("filters that the screen did not declare are ignored", () => {
  assert.deepEqual(read("status=live&evil=1", { filters: { status: "" } }).filters, { status: "live" });
});

test("an empty filter value is a choice when the default is not empty", () => {
  const defaults = { filters: { status: "pending" } };
  assert.equal(read("status=", defaults).filters.status, "");
  const url = write({ ...read("", defaults), filters: { status: "" } }, defaults);
  assert.equal(url, "status=");
  assert.equal(read(url, defaults).filters.status, "");
});

test("defaults are left out of the URL", () => {
  const defaults = { sort: "created_at", order: "desc", filters: { status: "" } };
  assert.equal(write(read("", defaults), defaults), "");
});

test("the URL round-trips and unrelated parameters survive", () => {
  const defaults = { sort: "created_at", order: "desc", filters: { status: "" } };
  const state = { page: 2, pageSize: 50, q: "red shirt", sort: "name", order: "asc", filters: { status: "live" } };
  const url = write(state, defaults, "tab=products");
  assert.ok(url.includes("tab=products"));
  assert.deepEqual(read(url, defaults), state);
});

test("a prefix keeps two tables on one screen apart", () => {
  const url = write({ ...read(""), page: 2, q: "x" }, {}, "", "a_");
  assert.equal(url, "a_page=2&a_q=x");
  assert.equal(read(url, {}, "a_").page, 2);
  assert.equal(read(url, {}, "b_").page, 1);
});

test("page and offset", () => {
  assert.equal(toOffset(1, 20), 0);
  assert.equal(toOffset(3, 50), 100);
  assert.equal(toOffset(0, 20), 0);
  assert.equal(totalPages(0, 20), 1);
  assert.equal(totalPages(41, 20), 3);
  assert.equal(totalPages(40, 20), 2);
});

test("the request carries paging, search, sort and filters", () => {
  const state = { page: 3, pageSize: 50, q: "x", sort: "name", order: "asc", filters: { status: "live" } };
  assert.deepEqual(buildListParams(state), {
    offset: 100, limit: 50, q: "x", sort: "name", order: "asc", status: "live",
  });
});

test("changing anything but the page goes back to page 1", () => {
  const state = read("page=4&q=a");
  assert.equal(applyPatch(state, { q: "ab" }).page, 1);
  assert.equal(applyPatch(state, { pageSize: 50 }).page, 1);
  assert.equal(applyPatch(state, { filters: { status: "x" } }).page, 1);
  assert.equal(applyPatch(state, { sort: "name", order: "asc" }).page, 1);
  assert.equal(applyPatch(state, { page: 5 }).page, 5);
});

test("a filter patch keeps the other filters", () => {
  const state = { ...read(""), filters: { a: "1", b: "2" } };
  assert.deepEqual(applyPatch(state, { filters: { b: "3" } }).filters, { a: "1", b: "3" });
});

test("sorting: same column flips, new column starts where asked", () => {
  assert.deepEqual(nextSort({ sort: "name", order: "asc" }, "name"), { sort: "name", order: "desc" });
  assert.deepEqual(nextSort({ sort: "name", order: "desc" }, "name"), { sort: "name", order: "asc" });
  assert.deepEqual(nextSort({ sort: "name", order: "asc" }, "price"), { sort: "price", order: "asc" });
  assert.deepEqual(nextSort({ sort: "name", order: "asc" }, "created_at", "desc"), { sort: "created_at", order: "desc" });
});

test("narrowed means a search or a changed filter", () => {
  const defaults = { filters: { status: "" } };
  assert.equal(isNarrowed(read("", defaults), defaults), false);
  assert.equal(isNarrowed(read("q=a", defaults), defaults), true);
  assert.equal(isNarrowed(read("status=live", defaults), defaults), true);
});
