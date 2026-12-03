// Which of Start's refusals the New project dialog shows at the deck (the lead's AA1). Tested with node --test
// (test/startRefusal.test.ts).

/** The dialog shows an answer's own words only for a 400 or a 409 (Claraity's worded Start answers and the deck
 *  refusals); everything else goes through friendlyError (AB6). */
export const shownAsWritten = (status: number): boolean => status === 400 || status === 409;

/** A 409 about the deck, or a 400 about the deck or about neither the video nor the recording, is the deck's. */
export function deckRefusal(status: number, message: string): boolean {
  if (status === 409) return /deck/i.test(message);
  return status === 400 && (/deck/i.test(message) || !/video|recording/i.test(message));
}
