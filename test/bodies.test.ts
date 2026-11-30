// What the New project dialog sends to Claraity (slice 2 group 3; the lectures session's slice 2 brief). Plain
// functions, run with `node --test 'test/**/*.test.ts'` (Node strips the types; no install).
//   - create carries the deck choice as slideSource;
//   - Start carries the files' own names (the deck's only when the slides are uploaded); the viewer's Retry sends
//     nothing, so the server keeps what it stored.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createBody, startBody } from "../src/client/lib/bodies.ts";

const roi = { x: 0.1, y: 0.1, width: 0.8, height: 0.6 };

test("create carries the deck choice", () => {
  assert.deepEqual(createBody("Week 3 review", "upload"), { name: "Week 3 review", slideSource: "upload" });
  assert.deepEqual(createBody("Week 3 review", "extract"), { name: "Week 3 review", slideSource: "extract" });
});

test("Start carries the video's and the deck's own names with the slide source and the region", () => {
  assert.deepEqual(startBody(roi, "upload", { video: { name: "Lecture 5.mp4" }, deck: { name: "Week 3.pdf" } }), {
    roi,
    slideSource: "upload",
    videoFileName: "Lecture 5.mp4",
    slidesFileName: "Week 3.pdf",
  });
});

test("Start sends no deck name when the slides are built from the recording", () => {
  assert.deepEqual(startBody(undefined, "extract", { video: { name: "Lecture 5.mp4" }, deck: { name: "Week 3.pdf" } }), {
    slideSource: "extract",
    videoFileName: "Lecture 5.mp4",
  });
});

test("the viewer's Retry sends nothing, so the server keeps the names and the mode it has", () => {
  assert.equal(startBody(), undefined);
});
