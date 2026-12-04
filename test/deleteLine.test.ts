// Streamline's delete line (plan rev 12 §3.2 "Streamline's delete line", P12 and H; the lectures session's slice 2
// brief, group 6, with the lead's H9 and H13): it names what stays in ClearCloud, from the list's slidesKept and
// slidesLater, which Claraity works out from the rows. Run with `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { DELETE_CHECKING, deleteLine, deleteLineUnread } from "../src/client/lib/deleteLine.ts";

const done = { name: "Week 3 review", status: "completed" };

test("a ClearCloud slides file, or a PDF the purge still lands: the video and the slides stay", () => {
  assert.equal(deleteLine({ ...done, slidesKept: true, slidesLater: false }), "“Week 3 review” will be deleted. Its video and slides stay in your ClearCloud files.");
});

test("a presentation kept for q6, before q6: the video stays, the slides will be added", () => {
  assert.equal(deleteLine({ ...done, slidesKept: false, slidesLater: true }), "“Week 3 review” will be deleted. Its video stays in your ClearCloud files, and its slides will be added there.");
});

test("slides from the recording, a deck that never lands, or an existing project not reached yet (H13): the video only", () => {
  assert.equal(deleteLine({ ...done, slidesKept: false, slidesLater: false }), "“Week 3 review” will be deleted. Its video stays in your ClearCloud files.");
});

test("a project that never finished, or a list without the booleans (an older Claraity, H9): today's line", () => {
  const today = "“Week 3 review” will be permanently deleted. This can't be undone.";
  assert.equal(deleteLine({ ...done, status: "failed", slidesKept: true, slidesLater: false }), today);
  assert.equal(deleteLine({ ...done, status: "processing", slidesKept: false, slidesLater: false }), today);
  assert.equal(deleteLine(done), today);
  assert.equal(deleteLine({ ...done, slidesKept: "yes", slidesLater: 0 }), today);
});

test("while the dialog reads the live status it says so; if the read fails it promises only what may stay (AB3)", () => {
  assert.equal(DELETE_CHECKING, "Checking what stays in ClearCloud…");
  assert.equal(deleteLineUnread("Week 3 review"), "“Week 3 review” will be deleted. Its files in ClearCloud stay there.");
});

test("a landed video the purge keeps is said to stay, even for a project that never finished (AC8)", () => {
  const video = "“Week 3 review” will be deleted. Its video stays in your ClearCloud files.";
  assert.equal(deleteLine({ name: "Week 3 review", status: "failed", videoKept: true, slidesKept: false, slidesLater: false }), video);
  assert.equal(deleteLine({ name: "Week 3 review", status: "completed", videoKept: true }), video);
  assert.equal(deleteLine({ name: "Week 3 review", status: "failed", videoKept: false, slidesKept: false, slidesLater: false }), "“Week 3 review” will be permanently deleted. This can't be undone.");
});

test("a project that never finished, made from files picked from ClearCloud: what stays is named (slice 2p §7)", () => {
  const unfinished = { name: "Week 3 review", status: "uploading", slidesKept: false, slidesLater: false };
  assert.equal(deleteLine({ ...unfinished, videoKept: true }), "“Week 3 review” will be deleted. Its video stays in your ClearCloud files.");
  assert.equal(deleteLine({ ...unfinished, slidesFileKept: true }), "“Week 3 review” will be deleted. Its slides stay in your ClearCloud files.");
  assert.equal(deleteLine({ ...unfinished, videoKept: true, slidesFileKept: true }), "“Week 3 review” will be deleted. Its video and slides stay in your ClearCloud files.");
  assert.equal(deleteLine({ name: "Week 3 review", status: "failed", slidesFileKept: true }), "“Week 3 review” will be deleted. Its slides stay in your ClearCloud files.");
  assert.equal(deleteLine({ ...unfinished, videoKept: false, slidesFileKept: false }), "“Week 3 review” will be permanently deleted. This can't be undone.");
  assert.equal(deleteLine({ ...unfinished, slidesFileKept: "yes" }), "“Week 3 review” will be permanently deleted. This can't be undone.");
});

test("the delete dialog's line is announced when it settles: role=status (AD5)", () => {
  const src = fs.readFileSync(new URL("../src/client/pages/LecturesPage.tsx", import.meta.url), "utf8");
  const dialog = src.slice(src.indexOf("function DeleteLectureDialog"));
  assert.match(dialog, /<DialogDescription role="status">/);
});
