// The picker's rows and a card's label (slice 2p brief rev 2 §6 W1): ClearCloud's own size, length and day words and its
// search fold, copied into lib/libraryList.ts. Each copy is pinned to ClearCloud's values (src/shared/storageSize.ts,
// clearcloud/videoFiles.ts, clearcloud/listParts.tsx), so a card reads as ClearCloud's list does. Run with
// `node --test 'test/**/*.test.ts'` (Node strips the types; no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { fileLabel, fold, lengthWords, matching, shortDay, sized } from "../src/client/lib/libraryList.ts";

const MB = 1024 * 1024;
const GB = 1024 * MB;
const year = new Date().getFullYear();
const day = (y: number, md: string) => `${y}-${md}T12:00:00.000Z`;

test("sized is ClearCloud's size, rounded down (storageSize.test.ts's own cases)", () => {
  const cases: [number, string][] = [
    [0, "0 MB"],
    [0.9 * MB, "0.9 MB"],
    [1773888, "1.6 MB"],
    [870 * MB, "870 MB"],
    [999 * MB, "999 MB"],
    [GB - 1, "1023 MB"],
    [GB, "1 GB"],
    [1.2 * GB, "1.2 GB"],
    [4.99 * GB, "4.9 GB"],
    [5 * GB - 1, "4.9 GB"],
    [5 * GB, "5 GB"],
    [5.26 * GB, "5.2 GB"],
  ];
  assert.deepEqual(cases.map(([bytes]) => sized(bytes)), cases.map(([, words]) => words));
  assert.equal(sized(1180.4 * MB), "1.1 GB"); // the fresh card's "1180.4 MB" before 2p
});

test("lengthWords is ClearCloud's length in Drive's words", () => {
  assert.deepEqual([35, 59.4, 60, 2880, 4320, 3600, 7199].map(lengthWords), ["35 s", "59 s", "1 min", "48 min", "1 h 12 min", "1 h", "2 h"]);
  assert.deepEqual([null, -1, Number.NaN, Number.POSITIVE_INFINITY].map(lengthWords), [null, null, null, null]);
});

test("shortDay is ClearCloud's day: the year only when it isn't this year", () => {
  assert.equal(shortDay(day(year, "11-28")), "Nov 28");
  assert.equal(shortDay(day(year - 1, "11-28")), `Nov 28, ${year - 1}`);
});

test("fold is ClearCloud's search fold: accents dropped, letters composed, lower case", () => {
  assert.equal(fold("Café Notes"), "cafe notes");
  assert.equal(fold("경제학 노트".normalize("NFD")), "경제학 노트".normalize("NFC"));
  assert.equal(fold("ÉCOLE"), "ecole");
});

test("a recording's label is its size, its length and its day", () => {
  assert.equal(fileLabel({ id: "v", name: "Week 3", sizeBytes: 1.15 * GB, durationSeconds: 2880, createdAt: day(year, "11-28") }), "1.1 GB · 48 min · Nov 28");
  assert.equal(fileLabel({ id: "v", name: "Week 3", sizeBytes: 870 * MB, durationSeconds: null, createdAt: day(year, "11-28") }), "870 MB · Nov 28");
});

test("a slide deck's label is its size, its pages and its day", () => {
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 4.2 * MB, pageCount: 31, createdAt: day(year, "11-26") }), "4.2 MB · 31 pages · Nov 26");
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 0.1 * MB, pageCount: 1, createdAt: day(year, "11-02") }), "0.1 MB · 1 page · Nov 2");
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 0.1 * MB, pageCount: null, createdAt: day(year, "11-02") }), "0.1 MB · Nov 2");
});

test("search folds both sides: “Café” finds “cafe”, an NFD Korean name its NFC form; an empty search keeps every file", () => {
  const files = [
    { id: "1", name: "cafe economics", sizeBytes: 1, createdAt: day(year, "11-01") },
    { id: "2", name: "경제학 노트".normalize("NFD"), sizeBytes: 1, createdAt: day(year, "11-01") },
    { id: "3", name: "Week 3", sizeBytes: 1, createdAt: day(year, "11-01") },
  ];
  assert.deepEqual(matching(files, "Café").map((f) => f.id), ["1"]);
  assert.deepEqual(matching(files, "경제학".normalize("NFC")).map((f) => f.id), ["2"]);
  assert.deepEqual(matching(files, "  WEEK ").map((f) => f.id), ["3"]);
  assert.deepEqual(matching(files, "").map((f) => f.id), ["1", "2", "3"]);
});

test("a fresh file's card gives its size in the same words (was “1180.4 MB”)", () => {
  const src = fs.readFileSync(new URL("../src/client/components/NewProjectDialog.tsx", import.meta.url), "utf8");
  assert.match(src, /\{sized\(file\.size\)\}/);
  assert.doesNotMatch(src, /toFixed\(1\)\} MB/);
});
