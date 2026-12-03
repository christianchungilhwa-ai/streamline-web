// A project's files in Recently Deleted in ClearCloud (slice 2 group 5; the lectures session's slice 2 brief, H12).
// Plain functions, run with `node --test 'test/**/*.test.ts'` (Node strips the types; no install).
//   - the two lines, in Streamline's words;
//   - Claraity's flags, read as not gone when an older Claraity sends none;
//   - a slide's picture: the frame follows the video, the annotated image and the PDF page follow the slides;
//   - while the slides are gone, the deck download is off and says so, and the study guide's slide pictures become the
//     line, but its drawn renders (nano_) still show;
//   - a refetch after a video or picture fails takes the new flags and keeps the project the viewer already has (T4);
//   - a download error made before the slides went is dropped once the gone line says why the download is off (Y1).
import assert from "node:assert/strict";
import { test } from "node:test";
import { deckDownloadLine, deckErrorLine, goneLine, goneOf, sgPictureGone, slideView, withGone } from "../src/client/lib/gone.ts";

const VIDEO = "This project's video is in Recently Deleted in ClearCloud.";
const SLIDES = "This project's slides are in Recently Deleted in ClearCloud.";
const none = { videoGone: false, slidesGone: false };
const video = { videoGone: true, slidesGone: false };
const slides = { videoGone: false, slidesGone: true };

test("the gone lines", () => {
  assert.equal(goneLine("video"), VIDEO);
  assert.equal(goneLine("slides"), SLIDES);
});

test("Claraity's flags: only true is gone, and an answer without them is not", () => {
  assert.deepEqual(goneOf({ videoGone: true, slidesGone: false }), video);
  assert.deepEqual(goneOf({ slidesGone: true }), slides);
  assert.deepEqual(goneOf({}), none);
  assert.deepEqual(goneOf({ videoGone: "yes", slidesGone: 1 }), none);
});

test("a slide's picture while the slides are gone: the annotated image and the PDF page become the line, the frame stays", () => {
  assert.deepEqual(slideView({ annotated: true, pdfIndex: 2, videoFrameKey: "slide_frames/slide_3.png" }, slides), { picture: "annotated", line: SLIDES });
  assert.deepEqual(slideView({ annotated: false, pdfIndex: 2, videoFrameKey: null }, slides), { picture: "pdf", line: SLIDES });
  assert.deepEqual(slideView({ annotated: false, pdfIndex: null, videoFrameKey: "slide_frames/slide_3.png" }, slides), { picture: "frame", line: null });
  assert.deepEqual(slideView({ annotated: false, pdfIndex: null, videoFrameKey: null }, slides), { picture: "none", line: null });
});

test("a slide's picture while the video is gone: the frame (a still of the video) becomes the line, the slides stay", () => {
  assert.deepEqual(slideView({ annotated: false, pdfIndex: null, videoFrameKey: "slide_frames/slide_3.png" }, video), { picture: "frame", line: VIDEO });
  assert.deepEqual(slideView({ annotated: true, pdfIndex: 2, videoFrameKey: null }, video), { picture: "annotated", line: null });
  assert.deepEqual(slideView({ annotated: false, pdfIndex: 0, videoFrameKey: "slide_frames/slide_1.png" }, video), { picture: "pdf", line: null });
});

test("a slide's picture with nothing gone is today's choice", () => {
  assert.deepEqual(slideView({ annotated: true, pdfIndex: 2, videoFrameKey: "x" }, none), { picture: "annotated", line: null });
  assert.deepEqual(slideView({ annotated: false, pdfIndex: 2, videoFrameKey: "x" }, none), { picture: "pdf", line: null });
  assert.deepEqual(slideView({ annotated: false, pdfIndex: null, videoFrameKey: "x" }, none), { picture: "frame", line: null });
});

test("the deck download is off, saying the slides' line, only while the slides are gone (H12)", () => {
  assert.equal(deckDownloadLine(slides), SLIDES);
  assert.equal(deckDownloadLine(video), null);
  assert.equal(deckDownloadLine(none), null);
});

test("the study guide's slide pictures become the line while the slides are gone, but not its drawn renders (H12)", () => {
  assert.equal(sgPictureGone("studyguide_images/fig_2.png", slides), true);
  assert.equal(sgPictureGone("studyguide_images/slide_3.jpeg", slides), true);
  assert.equal(sgPictureGone("studyguide_images/nano_0123456789abcdef.png", slides), false);
  assert.equal(sgPictureGone("studyguide_images/fig_2.png", video), false);
  assert.equal(sgPictureGone("studyguide_images/fig_2.png", none), false);
  assert.equal(sgPictureGone("https://example.com/fig.png", slides), false);
});

test("a refetch takes the new flags and keeps the same project object, so the player and its sync aren't rebuilt (T4)", () => {
  const project = { slideNotes: [] };
  const prev = { lecture: { id: "l", status: "completed" }, project, videoGone: false, slidesGone: false };
  const next = { lecture: { id: "l", status: "completed" }, project: { slideNotes: [] }, videoGone: true, slidesGone: false };
  const out = withGone(prev, next);
  assert.equal(out.project, project);
  assert.deepEqual(goneOf(out), video);
  assert.deepEqual(goneOf(withGone(out, { ...next, videoGone: false, slidesGone: true })), slides);
  assert.equal(withGone(out, { project: null }).project, project); // a refetch that lost the project keeps it
});

test("a stale download error goes once the slides are gone; otherwise it stays (Y1)", () => {
  const err = "Couldn't download the slides. Try again.";
  assert.equal(deckErrorLine(slides, err), null);
  assert.equal(deckErrorLine(none, err), err);
  assert.equal(deckErrorLine(video, err), err);
  assert.equal(deckErrorLine(none, null), null);
});
