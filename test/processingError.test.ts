// What a failed Streamline project's screen says of the failure (the lead's AB5): the lecture server's own text only
// when it was written for people (errorKind "slides": the deck refusals), else a plain line, never an exception's class
// names or paths. Run with `node --test 'test/**/*.test.ts'`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { failureLine, sectionsToRegenerate, studyguideErrorLine } from "../src/client/lib/status.ts";

const PLAIN = "Something went wrong while processing this Streamline project. Try again.";

test("a deck refusal is shown as the lecture server wrote it", () => {
  const keynote = "Keynote files can't be converted. Export the deck as a PDF or PowerPoint file, then try again.";
  assert.equal(failureLine(keynote, "slides"), keynote);
});

test("anything else is the plain line: a traceback, a path, an unknown kind", () => {
  assert.equal(failureLine('Traceback (most recent call last):\n  File "/app/app/workers.py", line 412', null), PLAIN);
  assert.equal(failureLine("RuntimeError: ffmpeg exited 1 for /data/jobs/abc/video.mp4", undefined), PLAIN);
  assert.equal(failureLine("Transcription failed", "transcribing"), PLAIN);
});

test("no error, no line", () => {
  assert.equal(failureLine(null, null), null);
  assert.equal(failureLine("", "slides"), null);
});

test("a study guide stream error is always the plain line: no exception names, no job ids (AC5, AD1)", () => {
  const plain = "Something went wrong while writing the study guide. Please try again.";
  for (const said of [
    "ValueError: section 3 has no slides.",
    "RuntimeError: ffmpeg exited 1.",
    "SystemExit: 2.",
    "StyleguideStopped: the study guide for job 6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d5 was stopped.",
    "Stopped writing the study guide for 6c1d2e3f-4a5b-4c6d-8e7f-8091a2b3c4d5.",
    "The study guide is already being written. Try again in a minute.",
    "connection reset",
    undefined,
  ]) {
    assert.equal(studyguideErrorLine(said), plain);
  }
});

test("the Regenerate menu offers single sections only when there are two or more: one section is the whole guide (AD2)", () => {
  const one = [{ sectionIndex: 0, title: "Full Lecture" }];
  const two = [{ sectionIndex: 0, title: "Membranes" }, { sectionIndex: 1, title: "Signalling" }];
  assert.deepEqual(sectionsToRegenerate(one), []);
  assert.deepEqual(sectionsToRegenerate([]), []);
  assert.equal(sectionsToRegenerate(two), two);
});
