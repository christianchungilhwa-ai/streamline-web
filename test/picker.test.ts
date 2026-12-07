// The picker step of the New project dialog (slice 2p brief rev 2 §6 W2, §7; sheets 03-08): what it shows for each
// answer of Claraity's /api/streamline/library and each search, in the owner's words. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { PICKER_SEARCH, pickerLoad, pickerTitle, pickerView } from "../src/client/lib/libraryList.ts";

const year = new Date().getFullYear();
const file = (id: string, name: string) => ({ id, name, sizeBytes: 4.2 * 1024 * 1024, pageCount: 31, createdAt: new Date(year, 10, 26, 12).toISOString() });
const pdfs = [file("1", "Review session slides"), file("2", "Renal week 12 slides"), file("3", "Café economics")];
const loaded = (files = pdfs, more = false, keptOnDrive = 0) => ({ state: "loaded" as const, list: { files, more, keptOnDrive } });

test("the step's titles and its search box", () => {
  assert.equal(pickerTitle("video"), "Choose a recording from ClearCloud");
  assert.equal(pickerTitle("deck"), "Choose a slide deck from ClearCloud");
  assert.equal(PICKER_SEARCH, "Search your files");
});

test("while the list loads, and when it fails (with Try again)", () => {
  assert.deepEqual(pickerView("video", { state: "loading" }, "").body, { show: "loading", line: "Loading your files…" });
  assert.deepEqual(pickerView("deck", { state: "failed" }, "").body, { show: "failed", line: "Couldn't load your files.", retry: "Try again" });
});

test("nothing to list: each kind's own line", () => {
  assert.deepEqual(pickerView("video", loaded([]), "").body, { show: "empty", line: "No videos in ClearCloud yet." });
  assert.deepEqual(pickerView("deck", loaded([]), "").body, { show: "empty", line: "No PDFs in ClearCloud yet." });
});

test("rows newest first as Claraity sends them, each with its label; a search folds both sides", () => {
  assert.deepEqual((pickerView("deck", loaded(), "").body as { rows: { id: string; label: string }[] }).rows.map((r) => [r.id, r.label]), [
    ["1", `4.2 MB · 31 pages · Nov 26`],
    ["2", `4.2 MB · 31 pages · Nov 26`],
    ["3", `4.2 MB · 31 pages · Nov 26`],
  ]);
  assert.deepEqual((pickerView("deck", loaded(), " cafe ").body as { rows: { id: string }[] }).rows.map((r) => r.id), ["3"]);
});

test("a search that matches nothing names it, with no footer (as the approved sheet draws it)", () => {
  const view = pickerView("deck", loaded(pdfs, false, 2), " anatomy ");
  assert.deepEqual(view.body, { show: "none", line: "No files match “anatomy”." });
  assert.deepEqual(view.footers, []);
});

test("the footers: Google Drive's line only when PDFs are kept there (P3), the cap's only past 500", () => {
  assert.deepEqual(pickerView("deck", loaded(pdfs, false, 0), "").footers, []);
  assert.deepEqual(pickerView("deck", loaded(pdfs, false, 2), "").footers, ["PDFs on Google Drive don't show here."]);
  assert.deepEqual(pickerView("deck", loaded(pdfs, true, 2), "").footers, ["PDFs on Google Drive don't show here.", "Showing your newest 500. Search to find older files."]);
  assert.deepEqual(pickerView("video", loaded(pdfs, true), "").footers, ["Showing your newest 500. Search to find older files."]);
  assert.deepEqual(pickerView("video", loaded(pdfs, false, 2), "").footers, []); // Google Drive keeps PDFs, never recordings
  assert.deepEqual(pickerView("video", { state: "loading" }, "").footers, []);
});

// Past 500 (the lead's W2b-8): the rows Claraity sent are searched here at once, and Claraity's own search for older
// files is merged in when it answers; the rows stay on screen meanwhile.
const at = (id: string, name: string, day: number) => ({ id, name, sizeBytes: 1024, pageCount: 2, createdAt: new Date(year, 10, day, 12).toISOString() });
const newest = [at("n1", "Renal week 12 slides", 26), at("n2", "Pharm formulary", 3)];
const cut = { state: "loaded" as const, list: { files: newest, more: true, keptOnDrive: 0 } };
const ids = (l: ReturnType<typeof pickerLoad>) => (l.state === "loaded" ? l.list.files.map((f) => f.id) : l.state);

test("past 500, a search shows the newest rows that match at once, before Claraity answers (no “Loading your files…”)", () => {
  assert.deepEqual(ids(pickerLoad(cut, null, "renal")), ["n1"]);
  assert.equal(pickerView("deck", pickerLoad(cut, null, "renal"), "renal").body.show, "rows");
});

test("past 500, Claraity's answer for the same words is merged in, each file once, newest first", () => {
  const older = { state: "loaded" as const, list: { files: [at("o1", "Renal week 2 slides", 1), at("n1", "Renal week 12 slides", 26)], more: false } };
  assert.deepEqual(ids(pickerLoad(cut, { q: "renal", load: older }, "renal")), ["n1", "o1"]);
  // a file added since the list loaded comes back from Claraity's search newer than the rows here: it still leads
  const added = { state: "loaded" as const, list: { files: [at("n0", "Renal intro", 28)], more: false } };
  assert.deepEqual(ids(pickerLoad(cut, { q: "renal", load: added }, "renal")), ["n0", "n1"]);
  // the cap's line goes once Claraity's search answers in full, and stays while it hasn't
  const merged = pickerLoad(cut, { q: "renal", load: older }, "renal");
  assert.equal(merged.state === "loaded" && merged.list.more, false);
  const pending = pickerLoad(cut, null, "renal");
  assert.equal(pending.state === "loaded" && pending.list.more, true);
});

test("past 500, an answer for older words is left out (a stale q)", () => {
  const stale = { state: "loaded" as const, list: { files: [at("o2", "Pharm review", 1)], more: false } };
  assert.deepEqual(ids(pickerLoad(cut, { q: "pharm", load: stale }, "pharm f")), ["n2"]);
});

test("past 500, with no row here that matches and Claraity's answer still to come: loading, not “No files match” (W2c-1)", () => {
  assert.deepEqual(pickerLoad(cut, null, "anatomy"), { state: "loading" });
  const older = { state: "loaded" as const, list: { files: [at("o1", "Renal week 2 slides", 1)], more: false } };
  assert.deepEqual(pickerLoad(cut, { q: "renal", load: older }, "anatomy"), { state: "loading" }); // an answer for other words
  assert.deepEqual(pickerLoad(cut, { q: "anatomy", load: { state: "loaded", list: { files: [], more: false } } }, "anatomy").state, "loaded");
});

test("past 500, a failed search keeps the rows that match; with none it offers Try again", () => {
  assert.deepEqual(ids(pickerLoad(cut, { q: "renal", load: { state: "failed" } }, "renal")), ["n1"]);
  assert.equal(pickerLoad(cut, { q: "anatomy", load: { state: "failed" } }, "anatomy").state, "failed");
});

test("under 500, or with no words typed, the list is Claraity's first answer", () => {
  const whole = { state: "loaded" as const, list: { files: newest, more: false } };
  assert.equal(pickerLoad(whole, { q: "renal", load: { state: "failed" } }, "renal"), whole);
  assert.equal(pickerLoad(cut, null, "  "), cut);
});

test("the picker finds as My Files does (call-site pins): every word in any order, and a Korean syllable half typed", () => {
  const files = [at("p", "Pathologie Finale", 20), at("k", "한국어 어휘", 19), at("x", "Pathologie", 18)];
  const view = (q: string) => (pickerView("deck", { state: "loaded", list: { files, more: false } }, q).body as { rows?: { id: string }[] }).rows?.map((r) => r.id);
  assert.deepEqual(view("finale path"), ["p"]);
  assert.deepEqual(view("엏"), ["k"]);
});

test("a row found by its own file name alone shows that name under its title, as ClearCloud's row does (the lead's review)", () => {
  const files = [
    { ...file("1", "Week 3 lecture"), fileName: "IMG_2041.mov" },
    { ...file("2", "Week 4 lecture"), fileName: "week4.mov" },
    file("3", "Renal img notes"), // an answer from before file names
  ];
  const rows = (q: string) => {
    const b = pickerView("video", loaded(files), q).body;
    return b.show === "rows" ? b.rows.map((r) => [r.id, r.fileLine ?? null]) : b.show;
  };
  assert.deepEqual(rows("img_2041"), [["1", "IMG_2041.mov"]]);
  assert.deepEqual(rows("img"), [["1", "IMG_2041.mov"], ["3", null]]); // 3 by its name
  assert.deepEqual(rows("week"), [["1", null], ["2", null]]); // by name: no line
  assert.deepEqual(rows("week4"), [["2", "week4.mov"]]);
  assert.deepEqual(rows(""), [["1", null], ["2", null], ["3", null]]); // nothing typed: none
});

test("the picker's row prints that line between its name and its label, whole on hover", () => {
  const src = fs.readFileSync(new URL("../src/client/components/ClearCloudPicker.tsx", import.meta.url), "utf8");
  assert.match(src, /\{row\.name\}<\/span>\s*\{row\.fileLine && \(\s*<span className="meta mt-px block truncate" title=\{row\.fileLine\}>\s*\{row\.fileLine\}\s*<\/span>\s*\)\}\s*<span className="meta mt-px block truncate">\{row\.label\}/);
});
