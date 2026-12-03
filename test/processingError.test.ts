// What a failed Streamline project's screen says of the failure (the lead's AB5): the lecture server's own text only
// when it was written for people (errorKind "slides": the deck refusals), else a plain line, never an exception's class
// names or paths. Run with `node --test 'test/**/*.test.ts'`.
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import { failureLine, fallbackGuideWords, pairTabWords, sectionsToRegenerate, studyguideErrorLine } from "../src/client/lib/status.ts";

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

// AE1: a guide whose planner failed was saved with the lecture server's own words for how it was made: its one section
// "Full Lecture", and "> Single-section monolith." quoted under its title. Saved guides keep them, so the page reads
// them in today's words (2s names the section "Whole recording" and quotes nothing).
test("a fallback guide's old words are shown as today's: its section's name, and no note on how it was made (AE1)", () => {
  assert.equal(fallbackGuideWords("Full Lecture"), "Whole recording");
  for (const title of ["Membranes", "Full Lecture notes", "Whole recording"]) assert.equal(fallbackGuideWords(title), title);
  const old = "# Week 5 — Study Guide\n\n> Single-section monolith.\n\n## Glycolysis\n\nWords.";
  assert.equal(fallbackGuideWords(old), "# Week 5 — Study Guide\n\n## Glycolysis\n\nWords.");
  const regenerated = "# Week 5 — Study Guide\n\n> Single-section monolith.\n\n## Full Lecture\n\nWords.";
  assert.equal(fallbackGuideWords(regenerated), "# Week 5 — Study Guide\n\n## Whole recording\n\nWords.");
  // A planned guide's own arc stays quoted.
  const planned = "# Week 5 — Study Guide\n\n> Glucose to pyruvate.\n\n## Glycolysis\n\nWords.";
  assert.equal(fallbackGuideWords(planned), planned);
});

// AF1: before Claraity's migration 62 an unnamed project was stored on the lecture server as "Untitled Lecture", so its
// guide was titled with it. AF3: a picture the lecture server couldn't make was said with its reason. Saved guides keep
// both; only those exact lines are read in today's words, never a student's own text.
test("a saved guide's old title and failure lines read as today's, and nothing else does (AF1, AF3)", () => {
  assert.equal(fallbackGuideWords("# Untitled Lecture — Study Guide\n\nWords."), "# Untitled project — Study Guide\n\nWords.");
  const failures = [
    "> ⚠️ Slide 4 unavailable — slide not in project (LLM referenced an index that doesn't exist)",
    "> ⚠️ Slide 12 unavailable — video-frame copy failed: [Errno 2] No such file or directory: '/data/jobs/x/frame.png'",
    "> 🎨 Illustration unavailable (image generation not configured): a cell membrane",
    "> ⚠️ Illustration unavailable: fal 500: boom",
  ].join("\n\n");
  assert.equal(
    fallbackGuideWords(failures),
    ["> This slide's picture isn't available.", "> This slide's picture isn't available.", "> This illustration isn't available.", "> This illustration isn't available."].join("\n\n"),
  );
  for (const own of [
    "# Untitled Lecture — Study Guide notes",
    "## Untitled Lecture — Study Guide",
    "Slide 4 unavailable — I missed it",
    "> Slide 4 unavailable — I missed it",
    "> ⚠️ Slide unavailable — no number",
    "The ⚠️ Illustration unavailable: line, quoted",
  ]) assert.equal(fallbackGuideWords(own), own);
});

test("the study guide panel reads the shown guide and its section names through fallbackGuideWords (AE1)", () => {
  const src = fs.readFileSync(new URL("../src/client/components/StudyguidePanel.tsx", import.meta.url), "utf8");
  assert.match(src, /const shown = displayMarkdown\(sg\);[\s\S]{0,80}const markdown = fallbackGuideWords\(shown\.markdown\);/);
  assert.match(src, /blueprintSections\(sg\.meta\)\.map\(\(s\) => \(\{ \.\.\.s, title: fallbackGuideWords\(s\.title\) \}\)\)/);
  // AF5: the page and the download take that markdown, and nothing reads the shown guide around it.
  assert.match(src, /downloadMarkdownFile\(pairTabWords\(markdown\)\)/);
  assert.match(src, /markdown=\{resolved \? markdown : stripMarkers\(markdown\)\}/);
  assert.equal(src.match(/shown\.markdown/g)?.length, 1);
  // AF3: a pair block's two tabs, whose markdown sits in the block's JSON, are read through it too.
  const md = fs.readFileSync(new URL("../src/client/components/SgMarkdown.tsx", import.meta.url), "utf8");
  assert.match(md, /renderMarkdown=\{\(md\) => <SgMarkdown markdown=\{fallbackGuideWords\(md\)\}/);
});

// AG1: the .md download is read too. A pair block keeps its two tabs' markdown in the block's JSON, where
// fallbackGuideWords' line pass can't reach, so each tab's markdown goes through it there: the JSON parsed, each tab's
// content mapped, written back. Every other field stays; a block with nothing to change, or JSON that doesn't parse,
// stays byte for byte.
test("the download reads a pair block's tabs in today's words too, and leaves every other block as it is (AG1)", () => {
  const tabs = (slide: string, picture: string) =>
    JSON.stringify({ tabs: [{ label: "From Slide", content: slide }, { label: "Visualization", content: picture, extra: 1 }], note: "kept" });
  const pair = (json: string) => "```sg-pair\n" + json + "\n```";
  const old = pair(tabs("> ⚠️ Slide 3 unavailable — PDF page 3 not available", "## Full Lecture\n\nWords."));
  const today = pair(tabs("> This slide's picture isn't available.", "## Whole recording\n\nWords."));
  assert.equal(pairTabWords(`# Week 5 — Study Guide\n\n${old}\n\n*Glycolysis*`), `# Week 5 — Study Guide\n\n${today}\n\n*Glycolysis*`);
  // As 2s writes it (Python's separators): nothing to change, so not even the spacing changes.
  const asSaved = '```sg-pair\n{"tabs": [{"label": "From Slide", "content": "![Slide 3](studyguide_images/page_3.png)"}]}\n```';
  assert.equal(pairTabWords(asSaved), asSaved);
  const broken = '```sg-pair\n{"tabs": [{"content": "> ⚠️ Slide 3 unavailable — x"}\n```';
  assert.equal(pairTabWords(broken), broken);
});
