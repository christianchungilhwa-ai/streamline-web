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

test("while readied, the dialog asks files-ready through lib/ready.ts's poll (every READY_POLL_MS, each answer read by readyStep)", () => {
  assert.match(dialog, /filesReady\(/);
  assert.match(dialog, /poll\(/);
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
  assert.match(dialog, /if \(next === "uploading"( && uploadedFor\.current !== c\.id)?\) \{/);
});

// The lead's W2b calls (pins on the TSX; the rules are in lib/ and tested there).
test("a refusal at create goes back to “Continue”, and a changed card clears the line (W2b-1)", () => {
  assert.match(dialog, /setPhase\(phaseAfterFailure\(made !== null\)\);/);
  const changed = dialog.slice(dialog.indexOf("function slotChanged"), dialog.indexOf("\n  }\n", dialog.indexOf("function slotChanged")));
  assert.match(changed, /if \(!created\) setError\(null\);/);
  assert.match(changed, /if \(readyProblem\) \{/);
  assert.match(changed, /void discardProject\(\);/);
});

test("the wait is lib/ready.ts's poll, aborted as an upload is; Try again doesn't send finished uploads again (W2b-2, -9)", () => {
  assert.match(dialog, /return await poll\(\(\) => filesReady\(id\), controller\.signal, \(ms\) => new Promise\(\(r\) => setTimeout\(r, ms\)\)\);/);
  assert.match(dialog, /if \(next === "uploading" && uploadedFor\.current !== c\.id\) \{/);
  assert.match(dialog, /uploadedFor\.current = c\.id;/);
});

test("the old project goes before a new one is made: on Try again with other cards, and when a retry's link has gone (W2b nits)", () => {
  assert.match(dialog, /if \(phase === "error" && created && !priorJob\) \{\s*await deleteLecture\(created\.id\)\.catch\(\(\) => undefined\);\s*setCreated\(null\);\s*madeWith\.current = null;/);
  assert.match(dialog, /await deleteLecture\(priorJob\.id\)\.catch\(\(\) => undefined\);[\s\S]{0,120}setPhase\("creating"\);/);
});

test("closing deletes a project made but not started, and leaves the picker (W2b-4)", () => {
  assert.match(dialog, /if \(!next && created && phase !== "done"\) void discardProject\(\);/);
  assert.match(dialog, /if \(!next\) setPicking\(null\);/);
  const discard = dialog.slice(dialog.indexOf("async function discardProject"), dialog.indexOf("async function discardProject") + 900);
  assert.match(discard, /setPicking\(null\);/);
});

test("Escape while picking is Back, and Back or a choice puts focus on that card's “From ClearCloud” (W2b-4, -5)", () => {
  assert.match(dialog, /onEscapeKeyDown=\{\(e(: KeyboardEvent)?\) => \{\s*if \(picking\) \{\s*e\.preventDefault\(\);\s*backFromPicker\(picking\);/);
  assert.match(dialog, /requestAnimationFrame\(\(\) => \(kind === "video" \? fromVideoRef : fromDeckRef\)\.current\?\.focus\(\)\);/);
  assert.match(dialog, /onBack=\{\(\) => backFromPicker\(picking\)\}/);
});

test("leaving the page stops the wait: nothing runs on into the region step's suggestion (W2b-3)", () => {
  assert.match(dialog, /useEffect\(\s*\(\) => \(\) => \{\s*left\.current = true;\s*abortInflightUploads\(\);\s*\},\s*\[\],?\s*\);/);
  // a create still in flight when the page goes stops after it: its project goes, nothing is uploaded (W2c nit)
  assert.match(dialog, /if \(left\.current\) \{\s*void deleteLecture\(c\.id\)\.catch\(\(\) => undefined\);\s*return;\s*\}/);
});

test("one info box after a picked deck is removed (W2b-6), and the readying words are announced (W2b nit)", () => {
  assert.match(dialog, /\{extractDeck && !deckNote && \(/);
  // mounted while a picked file is on the card, filled only while it is readied, so the change is announced (W2c nit)
  // (empty, it leaves the card's flow, so the card's gaps stay as the approved sheets draw them)
  assert.match(card, /\{picked && \(\s*<span role="status" className="inline-flex items-center gap-1\.5 text-xs text-muted-foreground empty:absolute">\s*\{readying && \(/);
});

test("the picker's rows keep a focus ring, its list merges Claraity's search past 500, and its Try again starts the search over (W2b-7, -8)", () => {
  assert.match(picker, /focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/);
  assert.match(picker, /pickerLoad\(base, searched, q\)/);
  assert.match(picker, /setSearched\(null\);/);
});

test("the region step lets go of a picked recording's request when it closes (W2b nit)", () => {
  const roi = read("components/RoiConfirm.tsx");
  assert.match(roi, /el\.removeAttribute\("src"\);\s*el\.load\(\);/);
});

// The lead's W2c calls.
test("a swapped computer file is uploaded again: a changed card forgets which project's uploads were done (W2c-2)", () => {
  const changed = dialog.slice(dialog.indexOf("function slotChanged"), dialog.indexOf("\n  }\n", dialog.indexOf("function slotChanged")));
  assert.match(changed, /^function slotChanged\(\) \{\s*uploadedFor\.current = null;/);
});

test("a project gone under the dialog (404) is dropped, so Try again makes a new one instead of asking for it again (W2c-2)", () => {
  assert.match(dialog, /if \(e instanceof ApiError && e\.status === 404\) \{\s*made = null;\s*setCreated\(null\);\s*madeWith\.current = null;\s*uploadedFor\.current = null;\s*\}/);
});

test("after a retry's old project is deleted, nothing still names it (W2c nit)", () => {
  assert.match(dialog, /await deleteLecture\(priorJob\.id\)\.catch\(\(\) => undefined\);\s*made = null;\s*setCreated\(null\);\s*madeWith\.current = null;\s*setPhase\("creating"\);/);
});

test("after a picked file's problem, a change to either card also clears the broken one (W2b nit, pinned for W2c)", () => {
  const changed = dialog.slice(dialog.indexOf("function slotChanged"), dialog.indexOf("\n  }\n", dialog.indexOf("function slotChanged")));
  assert.match(changed, /if \(readyProblem\.slot === "video"\) setVideo\(null\);\s*else setDeck\(null\);/);
});

test("each card's “From ClearCloud” button carries ClearCloud's own icon, as the sidebar's ClearCloud row does (the owner's ask, 12-05)", () => {
  const button = card.slice(card.indexOf("</label>"), card.indexOf("From ClearCloud", card.indexOf("</label>")));
  assert.match(button, /<img\s+src="\/clearcloud-icon\.png"\s+alt=""\s+className="size-4 shrink-0 rounded-sm shadow-\[0_0_0_0\.5px_rgba\(0,0,0,0\.12\)\]"\s+draggable=\{false\}\s*\/>/);
  assert.doesNotMatch(button, /<Cloud \/>/);
});
