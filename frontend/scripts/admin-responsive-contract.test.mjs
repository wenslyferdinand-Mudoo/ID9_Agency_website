import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const layout = read("../src/pages/admin/AdminLayout.jsx");
const overview = read("../src/pages/admin/AdminOverview.jsx");
const contacts = read("../src/pages/admin/AdminContacts.jsx");
const portfolio = read("../src/pages/admin/AdminPortfolio.jsx");
const blog = read("../src/pages/admin/AdminBlog.jsx");

test("admin shell keeps tablet navigation until the 1024px desktop breakpoint", () => {
  assert.match(layout, /lg:grid-cols-\[250px_minmax\(0,1fr\)\]/);
  assert.match(layout, /lg:hidden/);
  assert.match(layout, /lg:flex/);
  assert.doesNotMatch(layout, /md:hidden|md:flex|md:grid-cols-\[250px/);
});

test("mobile navigation remains a two-column, touch-sized grid", () => {
  assert.match(layout, /grid grid-cols-2 gap-2/);
  assert.match(layout, /min-h-12/);
  assert.match(layout, /min-w-0/);
});

test("overview uses one column below 380px and two columns from 380px", () => {
  assert.match(overview, /grid-cols-1 gap-3 min-\[380px\]:grid-cols-2/);
  assert.match(overview, /min-w-0/);
});

test("submission disclosure summary contains no nested interactive controls", () => {
  const summary = contacts.match(/<summary[\s\S]*?<\/summary>/)?.[0];
  assert.ok(summary, "summary element must exist");
  assert.doesNotMatch(summary, /<button|<a\s/);
  assert.match(contacts, /min-h-11/);
});

test("submission actions are outside summary and preserve read/delete controls", () => {
  const summaryEnd = contacts.indexOf("</summary>");
  const actions = contacts.indexOf("Submission actions");
  assert.ok(summaryEnd >= 0 && actions > summaryEnd);
  assert.match(contacts, /markRead\(c\.id\)/);
  assert.match(contacts, /remove\(c\.id\)/);
});

test("portfolio editor uses viewport-bounded scrolling and 44px touch targets", () => {
  assert.match(portfolio, /max-h-\[calc\(100dvh-1rem\)\]/);
  assert.match(portfolio, /overflow-y-auto overscroll-contain/);
  assert.match(portfolio, /min-h-11 w-full bg-ink-700\/60/);
});

test("journal cards retain a fixed readable thumbnail column on narrow screens", () => {
  assert.match(blog, /grid-cols-\[72px_minmax\(0,1fr\)\]/);
  assert.match(blog, /min-w-0/);
  assert.match(blog, /min-h-11/);
});

test("journal form labels are programmatically associated and toggles meet touch sizing", async () => {
  assert.match(blog, /htmlFor=\{fieldId\}/);
  assert.match(blog, /id=\{fieldId\}/);
  assert.match(blog, /min-h-11 items-center gap-2 text-sm font-ui/);
});

test("portfolio form controls have associated labels and 44px minimum targets", () => {
  assert.equal((portfolio.match(/htmlFor=\{fieldId\}/g) || []).length, 3);
  assert.equal((portfolio.match(/id=\{fieldId\}/g) || []).length, 3);
  assert.match(portfolio, /min-h-11 bg-ink-700\/60/);
  assert.match(portfolio, /md:col-span-2 inline-flex min-h-11 items-center/);
});

test("journal editor is viewport-bounded and has a labelled close control", () => {
  assert.match(blog, /max-h-\[calc\(100dvh-1rem\)\]/);
  assert.match(blog, /aria-label="Close editor"/);
});
