// The picker step of the New project dialog (slice 2p brief rev 2 §6 W2, §7; sheets 03-08): what it shows for each
// answer of Claraity's /api/streamline/library and each search, in the owner's words. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import { test } from "node:test";
import { PICKER_SEARCH, pickerTitle, pickerView } from "../src/client/lib/libraryList.ts";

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
