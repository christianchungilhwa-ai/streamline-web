// Streamline's delete line (plan rev 12 §3.2, P12 and H): it names what stays in ClearCloud, from the list's slidesKept
// and slidesLater, which Claraity works out from the rows. A plain function, tested with node --test
// (test/deleteLine.test.ts).

export function deleteLine(l: { name: string; status: string; slidesKept?: unknown; slidesLater?: unknown }): string {
  // A project that never finished has no ClearCloud files; an older Claraity sends no booleans (H9): today's line.
  if (l.status !== "completed" || typeof l.slidesKept !== "boolean" || typeof l.slidesLater !== "boolean") {
    return `“${l.name}” will be permanently deleted. This can't be undone.`;
  }
  if (l.slidesKept) return `“${l.name}” will be deleted. Its video and slides stay in your ClearCloud files.`;
  if (l.slidesLater) return `“${l.name}” will be deleted. Its video stays in your ClearCloud files, and its slides will be added there.`;
  return `“${l.name}” will be deleted. Its video stays in your ClearCloud files.`;
}
