// The picker's rows and a card's label (slice 2p brief rev 2 §6 W1): ClearCloud's own size, length and day words, and My
// Files' search (the lead's W2 call: the picker lists My Files' files, so it searches as My Files does), copied into
// lib/libraryList.ts. Each copy is pinned to ClearCloud's values (src/shared/storageSize.ts, clearcloud/videoFiles.ts,
// clearcloud/listParts.tsx, studyboard/boardItems.ts with its tests boardItems.test.ts and boardSearch.test.ts), so a
// card reads and a search finds as ClearCloud's list does. Run with `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { fileLabel, lengthWords, matching, nameMatches, searchTerms, shortDay, sized } from "../src/client/lib/libraryList.ts";

const MB = 1024 * 1024;
const GB = 1024 * MB;
const year = new Date().getFullYear();
/** Noon, this machine's time, on that day: the label's day is the local one. */
const day = (y: number, md: string) => {
  const [m, d] = md.split("-").map(Number);
  return new Date(y, m! - 1, d, 12).toISOString();
};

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

// My Files' search, pinned to boardItems' own cases (boardItems.test.ts "search terms", boardSearch.test.ts).
const matches = (name: string, query: string) => nameMatches(name, searchTerms(query));

test("My Files' search: case and accents folded, split on spaces, every word in any order", () => {
  assert.deepEqual(searchTerms("  Pathologie  FINALE "), ["pathologie", "finale"]);
  assert.equal(matches("Pathologie Finale", "finale path"), true);
  assert.equal(matches("Pathologie", "finale path"), false);
  for (const name of ["Cafetería", "Cafeteri\u0301a"]) {
    assert.equal(matches(name, "cafeteria"), true);
    assert.equal(matches(name, "cafeteri\u0301a"), true); // typed decomposed, as some keyboards send an accent
  }
});

test("My Files' search: a Korean word matches at every step an input method shows while it is typed", () => {
  for (const step of ["ㅇ", "어", "엏", "어후", "어휘"]) assert.deepEqual([step, matches("한국어 어휘 1과", step)], [step, true]);
  for (const step of ["한", "한ㄱ", "한구", "한국", "한국ㅇ", "한국어"]) assert.deepEqual([step, matches("한국어 어휘 1과", step)], [step, true]);
  assert.equal(matches("닭고기 요리", "달"), true); // 달 is how 닭 is typed
  assert.equal(matches("한국어 어휘", "한국어 엏"), true);
  assert.equal(matches("한국어 어휘", "엏 한국어"), false); // only the last word's last syllable is read that way
  assert.equal(matches("중국어 어휘", "한ㄱ"), false);
  assert.equal(matches("한국어 어휘 1과: 인사와 소개", "소개 한국어"), true);
  assert.equal(matches("기본어휘 연습", "어휘"), true);
  assert.equal(matches("한국어 어휘", "어휘".normalize("NFD")), true);
});

test("My Files' search: Chinese anywhere in a name, full-width letters folded", () => {
  assert.equal(matches("中文阅读 第一课：我的家", "我的家 中文"), true);
  assert.equal(matches("ＨＳＫ 三级 词汇", "hsk"), true);
});

test("a recording's label is its size, its length and its day", () => {
  assert.equal(fileLabel({ id: "v", name: "Week 3", sizeBytes: 1.15 * GB, durationSeconds: 2880, createdAt: day(year, "11-28") }), "1.1 GB · 48 min · Nov 28");
  assert.equal(fileLabel({ id: "v", name: "Week 3", sizeBytes: 870 * MB, durationSeconds: null, createdAt: day(year, "11-28") }), "870 MB · Nov 28");
});

test("a slide deck's label is its size, its pages and its day", () => {
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 4.2 * MB, pageCount: 31, createdAt: day(year, "11-26") }), "4.2 MB · 31 pages · Nov 26");
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 0.1 * MB, pageCount: 1, createdAt: day(year, "11-02") }), "0.1 MB · 1 page · Nov 2");
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 0.1 * MB, pageCount: null, createdAt: day(year, "11-02") }), "0.1 MB · Nov 2");
  assert.equal(fileLabel({ id: "p", name: "Week 3", sizeBytes: 0.1 * MB, pageCount: 0, createdAt: day(year, "11-02") }), "0.1 MB · 0 pages · Nov 2");
});

test("the picker's search is My Files': “Café” finds “cafe”, an NFD Korean name its NFC form; an empty search keeps every file", () => {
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

test("the picker's search also finds a file by the student's own file name, as ClearCloud's does (the lead's W2b carry)", () => {
  const files = [
    { id: "1", name: "Week 3", fileName: "biochem_lecture-03 FINAL.mp4", sizeBytes: 1, createdAt: day(year, "11-01") },
    { id: "2", name: "Café notes", fileName: "notes.pdf", sizeBytes: 1, createdAt: day(year, "11-01") },
    { id: "3", name: "Week 4", sizeBytes: 1, createdAt: day(year, "11-01") }, // an answer from before file names: its name alone
  ];
  assert.deepEqual(matching(files, "final").map((f) => f.id), ["1"]); // by its file name alone
  assert.deepEqual(matching(files, "week").map((f) => f.id), ["1", "3"]); // by its name, as before
  assert.deepEqual(matching(files, "cafe").map((f) => f.id), ["2"]);
  assert.deepEqual(matching(files, ".pdf").map((f) => f.id), ["2"]);
  assert.deepEqual(matching(files, "week final").map((f) => f.id), []); // every word in one of them, as ClearCloud's
});

test("a fresh file's card gives its size in the same words (was “1180.4 MB”)", () => {
  const src = fs.readFileSync(new URL("../src/client/components/NewProjectDialog.tsx", import.meta.url), "utf8");
  assert.match(src, /\{sized\(file\.size\)\}/);
  assert.doesNotMatch(src, /toFixed\(1\)\} MB/);
});

test("My Files' search: boardSearch's other cases (the lead's W2b nit)", () => {
  assert.equal(matches("Weekly Review", "ｒｅｖｉｅｗ"), true); // full-width letters fold to plain ones
  assert.equal(matches("Colour Theory Basics", "colour"), true);
  assert.equal(matches("Color Theory Basics", "COLOR basics"), true);
  assert.equal(matches("Color Theory Basics", "colour"), false);
  const composed = "Español: Vocabulario de la cafetería";
  for (const name of [composed, composed.normalize("NFD")]) {
    assert.equal(matches(name, "espanol cafeteria"), true);
    assert.equal(matches(name, "ESPAÑOL"), true);
  }
  assert.equal(matches("한국어 어휘 1과: 인사와 소개", "인사"), true);
  assert.equal(matches("中文阅读 第一课：我的家", "第一课"), true);
});
