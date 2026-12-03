// Which of Start's refusals the New project dialog shows at the deck (the lead's AA1): Claraity words the lecture
// server's plumbing answers ("The slide deck couldn't be read…", "The recording didn't finish uploading…") and passes
// its deck refusals through. A 409 about the deck, or a 400 about the deck or about neither the video nor the
// recording, is the deck's; one about the recording is not. Run with `node --test 'test/**/*.test.ts'`.
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import { deckRefusal, dialogMessage, shownAsWritten, uploadFailedLine } from "../src/client/lib/startRefusal.ts";

test("Claraity's deck line, the lecture server's deck refusals and the changed-deck 409 go to the deck", () => {
  assert.equal(deckRefusal(400, "The slide deck couldn't be read. Choose it again, or remove it to take the slides from the recording."), true);
  assert.equal(deckRefusal(400, "Keynote files can't be converted. Export the deck as a PDF or PowerPoint file, then try again."), true);
  assert.equal(deckRefusal(400, "The slide file is damaged (not a valid deck)."), true);
  assert.equal(deckRefusal(409, "The slide deck changed after this Streamline project started. Start a new project with the new deck."), true);
});

test("the recording's line and a video refusal don't; nor do other answers", () => {
  assert.equal(deckRefusal(400, "This Streamline project's recording isn't there any more. Start a new project with it."), false);
  assert.equal(deckRefusal(400, "Video not yet uploaded"), false);
  assert.equal(deckRefusal(409, "This Streamline project can't start right now. Try again in a moment."), false);
  assert.equal(deckRefusal(404, "This Streamline project couldn't be found. It may have been deleted."), false);
  assert.equal(deckRefusal(500, "deck"), false);
});

test("the dialog shows an answer's own words only for a 400 or a 409; everything else goes through friendlyError (AB6)", () => {
  assert.deepEqual([400, 409].map(shownAsWritten), [true, true]);
  assert.deepEqual([0, 401, 404, 413, 500, 502, 503].map(shownAsWritten), [false, false, false, false, false, false, false]);
});

// An ApiError, as Claraity's create and Start answer one (no import of lib/api.ts: it reads Vite's env).
const answer = (status: number, message: string) => Object.assign(new Error(message), { status });
const friendly = () => "FRIENDLY";

test("dialogMessage: Claraity's 400 and 409 answers as written, everything else friendly (AB6, AC6)", () => {
  assert.equal(dialogMessage(answer(409, "ClearCloud is full. Delete files to make a Streamline project."), friendly), "ClearCloud is full. Delete files to make a Streamline project.");
  assert.equal(dialogMessage(answer(400, "The slide deck couldn't be read. Choose it again, or remove it to take the slides from the recording."), friendly), "The slide deck couldn't be read. Choose it again, or remove it to take the slides from the recording.");
  assert.equal(dialogMessage(answer(500, "Internal Server Error: Traceback"), friendly), "FRIENDLY");
  assert.equal(dialogMessage(answer(404, "Not Found"), friendly), "FRIENDLY");
  assert.equal(dialogMessage("boom", friendly), "FRIENDLY");
});

test("an upload that failed says so in people's words, whatever its status (AC4)", () => {
  assert.equal(uploadFailedLine("video"), "The recording couldn't be uploaded. Choose it again.");
  assert.equal(uploadFailedLine("pdf"), "The slide deck couldn't be uploaded. Choose it again.");
  assert.equal(dialogMessage(answer(400, "upload failed: 400"), friendly, { upload: "video" }), uploadFailedLine("video"));
  assert.equal(dialogMessage(Object.assign(answer(409, "upload failed: 409"), { uploadKind: "pdf" }), friendly), uploadFailedLine("pdf"));
});

test("an upload that never reached the server, or was too large, keeps friendlyError's own line (AD3)", () => {
  assert.equal(dialogMessage(Object.assign(answer(0, "network error during upload"), { uploadKind: "video" }), friendly), "FRIENDLY");
  assert.equal(dialogMessage(Object.assign(answer(413, "upload failed: 413"), { uploadKind: "pdf" }), friendly), "FRIENDLY");
  assert.equal(dialogMessage(answer(0, "upload timed out"), friendly, { upload: "pdf" }), "FRIENDLY");
});

test("the New project dialog's three catches all go through dialogMessage, and its uploads tag their kind (AC6, AD4)", () => {
  const src = fs.readFileSync(new URL("../src/client/components/NewProjectDialog.tsx", import.meta.url), "utf8");
  assert.equal((src.match(/dialogMessage\(/g) ?? []).length, 3);
  assert.equal(/e instanceof ApiError[^;]*\? e\.message/.test(src), false);
  assert.match(src, /\.uploadKind = kind;/);
});
