// What a failed Streamline project's screen says of the failure (the lead's AB5): the lecture server's own text only
// when it was written for people (errorKind "slides": the deck refusals), else a plain line, never an exception's class
// names or paths. Run with `node --test 'test/**/*.test.ts'`.
import assert from "node:assert/strict";
import { test } from "node:test";
import { failureLine, studyguideErrorLine } from "../src/client/lib/status.ts";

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

test("a study guide stream error shows no exception names, only a sentence of its own (AC5)", () => {
  const plain = "Something went wrong while writing the study guide. Please try again.";
  assert.equal(studyguideErrorLine("ValueError: section 3 has no slides."), plain);
  assert.equal(studyguideErrorLine("RuntimeError: ffmpeg exited 1."), plain);
  assert.equal(studyguideErrorLine("SystemExit: 2."), plain);
  assert.equal(studyguideErrorLine("connection reset"), plain);
  assert.equal(studyguideErrorLine(undefined), plain);
  assert.equal(studyguideErrorLine("The study guide is already being written. Try again in a minute."), "The study guide is already being written. Try again in a minute.");
});
