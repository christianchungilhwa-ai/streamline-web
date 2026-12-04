// While a file picked from ClearCloud is readied (slice 2p brief rev 2 §6 W1, §7): the dialog polls Claraity's
// files-ready, and each answer becomes wait, go, or the slot's problem line with its way out. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import { test } from "node:test";
import { READY_POLL_MS, readyStep } from "../src/client/lib/ready.ts";

test("ready: go to the region step", () => {
  assert.equal(readyStep({ ready: true }), "go");
});

test("not ready and no problem: wait and ask again", () => {
  assert.equal(readyStep({ ready: false }), "wait");
});

test("a problem with the recording: its line and “Choose another recording”", () => {
  assert.deepEqual(readyStep({ ready: false, problem: { slot: "video" } }), {
    slot: "video",
    line: "The recording couldn't be read from ClearCloud.",
    action: "Choose another recording",
  });
});

test("a problem with the slide deck: its line and “Choose another deck”", () => {
  assert.deepEqual(readyStep({ ready: false, problem: { slot: "slides" } }), {
    slot: "deck",
    line: "The slide deck couldn't be read from ClearCloud.",
    action: "Choose another deck",
  });
});

test("an answer it can't read waits, never goes", () => {
  assert.equal(readyStep({} as never), "wait");
  assert.equal(readyStep({ ready: "yes" } as never), "wait");
  assert.equal(readyStep({ ready: false, problem: { slot: "audio" } } as never), "wait");
});

test("the dialog asks every 2 s", () => {
  assert.equal(READY_POLL_MS, 2000);
});
