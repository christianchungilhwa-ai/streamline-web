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

// Stub for the tests-first commit (the lead's W2b-2, -9); the code commit writes it.
export async function poll(_ask: () => Promise<FilesReady>, _signal: AbortSignal, _sleep: (ms: number) => Promise<void>): Promise<"go" | ReadyProblem | null> {
  return null;
}
