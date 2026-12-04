// The New project dialog's screens for files already in ClearCloud (slice 2p brief rev 2 §6 W2, §7; the approved sheets
// 01-20): pins on the TSX, which node can't run. The words and the rules live in lib/ (bodies, picker, ready,
// startRefusal, videoSource) and are tested there; these pins hold the dialog to them. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const read = (p: string) => fs.readFileSync(new URL(`../src/client/${p}`, import.meta.url), "utf8");
const dialog = read("components/NewProjectDialog.tsx");
const flat = dialog.replace(/\s+/g, " ");
const card = dialog.slice(dialog.indexOf("function FileSelectCard"));
const picker = read("components/ClearCloudPicker.tsx");

test("the dialog's description names ClearCloud (§7)", () => {
  assert.ok(
    flat.includes("Upload a recording and, optionally, its slide deck, or choose them from ClearCloud. Streamline aligns the slides with the recording and generates notes for each one."),
  );
});

test("each card's “From ClearCloud” button sits outside the card's <label>, as the deck's × does", () => {
  assert.ok(card.indexOf("From ClearCloud") > card.indexOf("</label>"), "after the label closes");
  assert.equal((dialog.match(/onFromClearCloud=/g) ?? []).length, 2, "both cards");
});

test("a card reads its slot: a picked file shows its name and ClearCloud's label, and “Getting ready…” while readied", () => {
  assert.match(card, /slot: Slot;/);
  assert.match(card, /picked\.label/);
  assert.match(card, /Getting ready…/);
});

test("the dialog's controls read the slots: create, the uploads, the wait for picked files", () => {
  assert.equal((dialog.match(/createLecture\(name\.trim\(\) \|\| "Untitled project", slots\)/g) ?? []).length, 2);
  assert.match(dialog, /uploadsFor\(slots\)/);
  assert.match(dialog, /phaseAfterUploads\(slots\)/);
  assert.match(dialog, /jobFits\(/);
});

test("while readied, the dialog asks files-ready every READY_POLL_MS and reads each answer with readyStep", () => {
  assert.match(dialog, /filesReady\(/);
  assert.match(dialog, /READY_POLL_MS/);
  assert.match(dialog, /readyStep\(/);
});

test("a problem's button deletes this project and clears that card (as cancelFromRoi does)", () => {
  const at = dialog.indexOf("async function chooseAnother");
  const fn = dialog.slice(at, dialog.indexOf("\n  }\n", at)); // the function's own body, to its closing brace
  assert.match(fn, /discardProject\(\)/);
  assert.match(fn, /setVideo\(null\)|setDeck\(null\)/);
  const discard = dialog.slice(dialog.indexOf("async function discardProject"), dialog.indexOf("async function discardProject") + 900);
  assert.match(discard, /deleteLecture\(/);
});

test("Start's deck refusal offers deckRefusalChoices(deck), and removing it says deckRemovedNote(deck)", () => {
  assert.match(dialog, /deckRefusalChoices\(deck\)/);
  assert.match(dialog, /deckRemovedNote\(deck\)/);
});

test("the region step reads a picked recording from Claraity's video route", () => {
  assert.match(dialog, /video=\{"fresh" in video \? video\.fresh : pickedVideoUrl\(video\.picked\.id\)\}/);
  assert.match(dialog, /<RoiConfirm\s+video=/);
});

test("the picker is a step in the same dialog: its title, Back, the list and its view", () => {
  assert.match(dialog, /<ClearCloudPicker/);
  assert.match(dialog, /pickerTitle\(picking\)/);
  assert.match(picker, /aria-label="Back"/);
  assert.match(picker, /listLibrary\(/);
  assert.match(picker, /pickerView\(/);
  assert.match(picker, /placeholder=\{PICKER_SEARCH\}/);
});

test("“Getting files ready…” is busy and locked, and its Cancel deletes the project as the region step's does (the lead's W2 call)", () => {
  assert.match(dialog, /const busy = isBusy\(phase\);/);
  assert.match(dialog, /disabled=\{!canCancel\(phase\)\}/);
  assert.match(dialog, /phase === "readying" \? void cancelFromRoi\(\) : handleOpenChange\(false\)/);
});

test("after create the dialog goes where phaseAfterCreate says: it uploads only when a fresh file does", () => {
  assert.match(dialog, /const next = phaseAfterCreate\(slots\);/);
  assert.match(dialog, /if \(next === "uploading"\) \{/);
});
