// Which of Start's refusals the New project dialog shows at the deck (the lead's AA1). Tested with node --test
// (test/startRefusal.test.ts).

/** A 409 about the deck, or a 400 about the deck or about neither the video nor the recording, is the deck's. */
export function deckRefusal(status: number, message: string): boolean {
  if (status === 409) return /deck/i.test(message);
  return status === 400 && (/deck/i.test(message) || !/video|recording/i.test(message));
}
