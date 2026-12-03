// Which of Start's refusals the New project dialog shows at the deck (the lead's AA1). Tested with node --test
// (test/startRefusal.test.ts).

/** The dialog shows an answer's own words only for a 400 or a 409 (Claraity's worded Start answers and the deck
 *  refusals); everything else goes through friendlyError (AB6). */
export const shownAsWritten = (status: number): boolean => status === 400 || status === 409;

/** An upload that failed, in people's words, whatever its status (AC4). */
export function uploadFailedLine(kind: "video" | "pdf"): string {
  return kind === "video" ? "The recording couldn't be uploaded. Choose it again." : "The slide deck couldn't be uploaded. Choose it again.";
}

/** What the New project dialog shows for a failed call (AB6, AC6): a failed upload in people's words (its `uploadKind`,
 *  or `opts.upload`); Claraity's create and Start answers as written when they are a 400 or 409 (its worded refusals
 *  and the lecture server's deck refusals); everything else through `friendly` (lib/errors.ts friendlyError). */
export function dialogMessage(e: unknown, friendly: (e: unknown) => string, opts: { upload?: "video" | "pdf" } = {}): string {
  const status = (e as { status?: unknown } | null)?.status;
  const kind = opts.upload ?? (e as { uploadKind?: unknown } | null)?.uploadKind;
  // No connection (0) and too large (413) keep friendlyError's own lines, which say what happened (AD3).
  if ((kind === "video" || kind === "pdf") && status !== 0 && status !== 413) return uploadFailedLine(kind);
  return e instanceof Error && typeof status === "number" && shownAsWritten(status) ? e.message : friendly(e);
}

/** A 409 about the deck, or a 400 about the deck or about neither the video nor the recording, is the deck's. */
export function deckRefusal(status: number, message: string): boolean {
  if (status === 409) return /deck/i.test(message);
  return status === 400 && (/deck/i.test(message) || !/video|recording/i.test(message));
}
