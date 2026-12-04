// Streamline's delete line (plan rev 12 §3.2, P12 and H): it names what stays in ClearCloud, from the list's slidesKept
// and slidesLater, which Claraity works out from the rows. A plain function, tested with node --test
// (test/deleteLine.test.ts).

/** While the delete dialog reads the project's live status (AB3). */
export const DELETE_CHECKING = "Checking what stays in ClearCloud…";

/** When that read fails: only what may stay is promised (AB3). */
export function deleteLineUnread(name: string): string {
  return `“${name}” will be deleted. Its files in ClearCloud stay there.`;
}

export function deleteLine(l: { name: string; status: string; slidesKept?: unknown; slidesLater?: unknown; videoKept?: unknown; slidesFileKept?: unknown }): string {
  // A project that never finished, or an older Claraity's answer without the booleans (H9): today's line, unless a
  // landed video the purge keeps (AC8) or a file picked from ClearCloud (2p §7) names what stays.
  if (l.status !== "completed" || typeof l.slidesKept !== "boolean" || typeof l.slidesLater !== "boolean") {
    const video = l.videoKept === true;
    const slides = l.slidesFileKept === true;
    if (video && slides) return `“${l.name}” will be deleted. Its video and slides stay in your ClearCloud files.`;
    if (slides) return `“${l.name}” will be deleted. Its slides stay in your ClearCloud files.`;
    return video ? `“${l.name}” will be deleted. Its video stays in your ClearCloud files.` : `“${l.name}” will be permanently deleted. This can't be undone.`;
  }
  if (l.slidesKept) return `“${l.name}” will be deleted. Its video and slides stay in your ClearCloud files.`;
  if (l.slidesLater) return `“${l.name}” will be deleted. Its video stays in your ClearCloud files, and its slides will be added there.`;
  return `“${l.name}” will be deleted. Its video stays in your ClearCloud files.`;
}
