// While a file picked from ClearCloud is readied (slice 2p brief rev 2 §6 W1, §7): files-ready's answer as the dialog's
// next step. Tested with node --test (test/ready.test.ts).

/** How often the dialog asks while a picked file is readied. */
export const READY_POLL_MS = 2000;

/** Claraity's files-ready answer. */
export interface FilesReady {
  ready: boolean;
  problem?: { slot: "video" | "slides" };
}

/** A slot's problem: its line and the button that chooses another file. */
export interface ReadyProblem {
  slot: "video" | "deck";
  line: string;
  action: string;
}

/** go, wait (and ask again), or the slot's problem. An answer it can't read waits. */
export function readyStep(a: FilesReady): "go" | "wait" | ReadyProblem {
  if (a?.problem?.slot === "video") return { slot: "video", line: "The recording couldn't be read from ClearCloud.", action: "Choose another recording" };
  if (a?.problem?.slot === "slides") return { slot: "deck", line: "The slide deck couldn't be read from ClearCloud.", action: "Choose another deck" };
  return a?.ready === true && !a.problem ? "go" : "wait";
}

/** The dialog's wait (the lead's W2b-2): ask, then sleep READY_POLL_MS, until go or a problem. A blip (no connection, a
 *  5xx, a fetch that threw) waits; a 4xx (the session or the project gone) throws; once `signal` is aborted, null. */
export async function poll(ask: () => Promise<FilesReady>, signal: AbortSignal, sleep: (ms: number) => Promise<void>): Promise<"go" | ReadyProblem | null> {
  for (;;) {
    let step: "go" | "wait" | ReadyProblem;
    try {
      step = readyStep(await ask());
    } catch (e) {
      if (signal.aborted) return null;
      const status = (e as { status?: unknown } | null)?.status;
      if (typeof status === "number" && status >= 400 && status < 500) throw e;
      step = "wait";
    }
    if (signal.aborted) return null;
    if (step !== "wait") return step;
    await sleep(READY_POLL_MS);
    if (signal.aborted) return null;
  }
}
