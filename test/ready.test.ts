// While a file picked from ClearCloud is readied (slice 2p brief rev 2 §6 W1, §7): the dialog polls Claraity's
// files-ready, and each answer becomes wait, go, or the slot's problem line with its way out. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import { test } from "node:test";
import { poll, READY_POLL_MS, readyStep } from "../src/client/lib/ready.ts";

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

// The wait itself (the lead's W2b-2, -9): poll(ask, signal, sleep) asks until go or a problem, sleeping READY_POLL_MS
// between; a blip (no connection, a 5xx) waits; a 4xx (the session or the project gone) throws; once aborted, null.
const answers = (...steps: unknown[]) => {
  let i = 0;
  return async () => {
    const s = steps[Math.min(i++, steps.length - 1)];
    if (s instanceof Error) throw s;
    return s as never;
  };
};
const failed = (status: number) => Object.assign(new Error(`failed ${status}`), { status });

test("waits, then goes; each wait is READY_POLL_MS", async () => {
  const slept: number[] = [];
  const out = await poll(answers({ ready: false }, { ready: false }, { ready: true }), new AbortController().signal, async (ms) => void slept.push(ms));
  assert.equal(out, "go");
  assert.deepEqual(slept, [2000, 2000]);
});

test("a problem ends the wait with the slot's line", async () => {
  const out = await poll(answers({ ready: false, problem: { slot: "slides" } }), new AbortController().signal, async () => {});
  assert.deepEqual(out, { slot: "deck", line: "The slide deck couldn't be read from ClearCloud.", action: "Choose another deck" });
});

test("a blip waits: no connection (0), a 5xx, a fetch that threw", async () => {
  const out = await poll(answers(failed(0), failed(503), new TypeError("Failed to fetch"), { ready: true }), new AbortController().signal, async () => {});
  assert.equal(out, "go");
});

test("a 401 or a 404 (signed out, the project gone) ends the wait with that error", async () => {
  for (const status of [401, 404]) {
    // then a ready answer, so a poll that waited past the error ends (as a wrong "go") instead of asking for ever
    await assert.rejects(poll(answers(failed(status), { ready: true }), new AbortController().signal, async () => {}), { status });
  }
});

test("aborted while asleep: null, and no more asking", async () => {
  const c = new AbortController();
  let asked = 0;
  const out = await poll(async () => (asked++, { ready: false }), c.signal, async () => void c.abort());
  assert.equal(out, null);
  assert.equal(asked, 1);
});

test("aborted while an ask fails: null, not the error", async () => {
  const c = new AbortController();
  const out = await poll(async () => (c.abort(), Promise.reject(failed(404))), c.signal, async () => {});
  assert.equal(out, null);
});
