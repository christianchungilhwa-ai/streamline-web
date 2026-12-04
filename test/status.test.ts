// A project made from a recording picked from ClearCloud that hasn't started (the lead's W2b-10): Claraity's list and
// detail say so (pickedNotStarted: a picked recording, status uploading, the limit's own rule). Nothing uploads for it,
// so My Library's badge reads "Not started", neutral, without a spinner, and the viewer says what can be done. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { lectureStatus, NOT_STARTED } from "../src/client/lib/status.ts";

test("“Not started”, neutral, no spinner, only while it is uploading and Claraity says it was made from a picked recording", () => {
  assert.deepEqual(lectureStatus("uploading", { pickedNotStarted: true }), { label: "Not started", tone: "neutral" });
  assert.deepEqual(lectureStatus("uploading"), { label: "Uploading", tone: "info", spin: true });
  assert.deepEqual(lectureStatus("uploading", { pickedNotStarted: false }), { label: "Uploading", tone: "info", spin: true });
  assert.deepEqual(lectureStatus("processing", { pickedNotStarted: true }), { label: "Processing", tone: "info", spin: true });
});

test("the viewer's words for it (proposed on the sheet, the lead's decision)", () => {
  assert.deepEqual(NOT_STARTED, {
    title: "This project wasn't started",
    line: "Delete it in My Library, then make it again. Its video stays in your ClearCloud files.", // deleteLine.ts's own words (W2c-3)
  });
});

test("the list's badge and the viewer read the flag", () => {
  const read = (p: string) => fs.readFileSync(new URL(`../src/client/${p}`, import.meta.url), "utf8");
  assert.equal((read("pages/LecturesPage.tsx").match(/<StatusBadge status=\{l\.status\} pickedNotStarted=\{l\.pickedNotStarted\}/g) ?? []).length, 2);
  assert.match(read("components/StatusBadge.tsx"), /lectureStatus\(status, \{ pickedNotStarted \}\)/);
  assert.match(read("components/ProcessingStatus.tsx"), /if \(status === "uploading" && pickedNotStarted\) \{/);
  assert.match(read("pages/LectureViewerPage.tsx"), /pickedNotStarted=\{detail\.lecture\.pickedNotStarted\}/);
});
