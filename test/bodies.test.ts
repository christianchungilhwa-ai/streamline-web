// What the New project dialog sends to Claraity (slice 2 group 3; slice 2p brief rev 2 §6 W1). Plain functions, run
// with `node --test 'test/**/*.test.ts'` (Node strips the types; no install). Each card holds a slot: nothing, a file
// from this computer (fresh) or a file picked from ClearCloud.
//   - create carries the deck choice as slideSource, and the picked files' ids;
//   - only a fresh file uploads; a picked one is readied by Claraity, and the dialog waits for it after the uploads;
//   - Start carries the fresh files' own names (the deck's only when the slides are uploaded), never a picked one's;
//     the viewer's Retry sends nothing, so the server keeps what it stored;
//   - the button says "Uploading…" while any upload runs, "Getting files ready…" once they're done and a picked file is
//     still pending (the lead's ruling on the sheets, 12-04).
import assert from "node:assert/strict";
import { test } from "node:test";
import { buttonLabel, canCancel, createBody, isBusy, jobFits, phaseAfterCreate, phaseAfterFailure, phaseAfterUploads, slideSourceFor, slotName, startBody, uploadsFor } from "../src/client/lib/bodies.ts";

const roi = { x: 0.1, y: 0.1, width: 0.8, height: 0.6 };
const fresh = (name: string) => ({ fresh: { name, size: 1 } as File });
const picked = (id: string, name: string) => ({ picked: { id, name, label: "1.1 GB · 48 min · Nov 28" } });
const V = "0b5c3a4e-6f7a-4b8c-9d0e-1f2a3b4c5d6e";
const P = "1c6d4b5f-7a8b-4c9d-8e1f-2a3b4c5d6e7f";

test("the deck choice: extract only when the deck card is empty", () => {
  assert.equal(slideSourceFor({ video: fresh("Lecture 5.mp4"), deck: null }), "extract");
  assert.equal(slideSourceFor({ video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") }), "upload");
  assert.equal(slideSourceFor({ video: picked(V, "Lecture 5"), deck: picked(P, "Week 3") }), "upload");
});

test("create carries the deck choice, and only fresh files send no id", () => {
  assert.deepEqual(createBody("Week 3 review", { video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") }), { name: "Week 3 review", slideSource: "upload" });
  assert.deepEqual(createBody("Week 3 review", { video: fresh("Lecture 5.mp4"), deck: null }), { name: "Week 3 review", slideSource: "extract" });
});

test("create carries each picked file's id", () => {
  assert.deepEqual(createBody("Week 3 review", { video: picked(V, "Lecture 5"), deck: null }), { name: "Week 3 review", slideSource: "extract", videoId: V });
  assert.deepEqual(createBody("Week 3 review", { video: fresh("Lecture 5.mp4"), deck: picked(P, "Week 3") }), { name: "Week 3 review", slideSource: "upload", slidesSourceId: P });
  assert.deepEqual(createBody("Week 3 review", { video: picked(V, "Lecture 5"), deck: picked(P, "Week 3") }), { name: "Week 3 review", slideSource: "upload", videoId: V, slidesSourceId: P });
});

test("only a fresh file uploads, each to its own link", () => {
  const video = fresh("Lecture 5.mp4");
  const deck = fresh("Week 3.pdf");
  assert.deepEqual(uploadsFor({ video, deck }), [{ kind: "pdf", file: deck.fresh }, { kind: "video", file: video.fresh }]);
  assert.deepEqual(uploadsFor({ video: picked(V, "Lecture 5"), deck }), [{ kind: "pdf", file: deck.fresh }]);
  assert.deepEqual(uploadsFor({ video, deck: picked(P, "Week 3") }), [{ kind: "video", file: video.fresh }]);
  assert.deepEqual(uploadsFor({ video: picked(V, "Lecture 5"), deck: null }), []);
});

test("after the uploads, the dialog waits for a picked file; with none it goes to the region step", () => {
  assert.equal(phaseAfterUploads({ video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") }), "roi");
  assert.equal(phaseAfterUploads({ video: fresh("Lecture 5.mp4"), deck: null }), "roi");
  assert.equal(phaseAfterUploads({ video: picked(V, "Lecture 5"), deck: null }), "readying");
  assert.equal(phaseAfterUploads({ video: fresh("Lecture 5.mp4"), deck: picked(P, "Week 3") }), "readying");
});

test("the button: today's words, “Uploading…” while any upload runs, “Getting files ready…” only once they're done", () => {
  assert.deepEqual(
    (["idle", "creating", "uploading", "readying", "roi", "starting", "done", "error"] as const).map(buttonLabel),
    ["Continue", "Creating…", "Uploading…", "Getting files ready…", "Confirm region", "Starting…", "Done", "Try again"],
  );
});

test("Start carries the video's and the deck's own names with the slide source and the region", () => {
  assert.deepEqual(startBody(roi, "upload", { video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") }), {
    roi,
    slideSource: "upload",
    videoFileName: "Lecture 5.mp4",
    slidesFileName: "Week 3.pdf",
  });
});

test("Start sends no deck name when the slides are built from the recording", () => {
  assert.deepEqual(startBody(undefined, "extract", { video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") }), {
    slideSource: "extract",
    videoFileName: "Lecture 5.mp4",
  });
});

test("Start sends no name for a picked file: it keeps its ClearCloud name", () => {
  assert.deepEqual(startBody(roi, "upload", { video: picked(V, "Lecture 5"), deck: fresh("Week 3.pdf") }), { roi, slideSource: "upload", slidesFileName: "Week 3.pdf" });
  assert.deepEqual(startBody(roi, "upload", { video: fresh("Lecture 5.mp4"), deck: picked(P, "Week 3") }), { roi, slideSource: "upload", videoFileName: "Lecture 5.mp4" });
  assert.deepEqual(startBody(roi, "upload", { video: picked(V, "Lecture 5"), deck: picked(P, "Week 3") }), { roi, slideSource: "upload" });
});

test("the viewer's Retry sends nothing, so the server keeps the names and the mode it has", () => {
  assert.equal(startBody(), undefined);
});

test("a card's name: the fresh file's own, or the picked file's ClearCloud name", () => {
  assert.equal(slotName(fresh("Week 3.pdf")), "Week 3.pdf");
  assert.equal(slotName(picked(P, "Week 3")), "Week 3");
  assert.equal(slotName(null), null);
});

test("Try again keeps the project only while the cards still match what it was made with (its picked ids)", () => {
  const made = { video: fresh("Lecture 5.mp4"), deck: picked(P, "Week 3") };
  assert.equal(jobFits(made, { video: fresh("Lecture 6.mp4"), deck: picked(P, "Week 3") }), true);
  assert.equal(jobFits(made, { video: fresh("Lecture 5.mp4"), deck: null }), false);
  assert.equal(jobFits(made, { video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") }), false);
  assert.equal(jobFits(made, { video: picked(V, "Lecture 5"), deck: picked(P, "Week 3") }), false);
  assert.equal(jobFits(made, { video: fresh("Lecture 5.mp4"), deck: picked(V, "Other") }), false);
  const freshOnly = { video: fresh("Lecture 5.mp4"), deck: fresh("Week 3.pdf") };
  assert.equal(jobFits(freshOnly, { video: fresh("Lecture 5.mp4"), deck: fresh("Week 4.pdf") }), true);
  assert.equal(jobFits(freshOnly, { video: fresh("Lecture 5.mp4"), deck: null }), true);
});

test("after create: “Uploading…” only when a fresh file uploads; with none it goes straight to the wait or the region step (the lead's W2 call)", () => {
  assert.equal(phaseAfterCreate({ video: fresh("Lecture 5.mp4"), deck: picked(P, "Week 3") }), "uploading");
  assert.equal(phaseAfterCreate({ video: picked(V, "Lecture 5"), deck: fresh("Week 3.pdf") }), "uploading");
  assert.equal(phaseAfterCreate({ video: picked(V, "Lecture 5"), deck: picked(P, "Week 3") }), "readying");
  assert.equal(phaseAfterCreate({ video: picked(V, "Lecture 5"), deck: null }), "readying");
});

test("“Getting files ready…” is busy (the dialog stays open), and it alone of the busy steps can be canceled: a long wait has a way out", () => {
  const phases = ["idle", "creating", "uploading", "readying", "roi", "starting", "done", "error"] as const;
  assert.deepEqual(phases.filter(isBusy), ["creating", "uploading", "readying", "starting"]);
  assert.deepEqual(phases.filter(canCancel), ["idle", "readying", "roi", "done", "error"]);
});

test("a refusal at create leaves the button “Continue” (no project to try again); a failure after it, “Try again” (W2b-1)", () => {
  assert.equal(buttonLabel(phaseAfterFailure(false)), "Continue");
  assert.equal(buttonLabel(phaseAfterFailure(true)), "Try again");
});
