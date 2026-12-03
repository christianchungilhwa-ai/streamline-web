// A project's files in Recently Deleted in ClearCloud (slice 2): Claraity's GET /lectures/:id says which (videoGone,
// slidesGone), and while one is, everything made from it shows this line in its place, in the muted grey of
// "No slide image". Plain functions, tested with node --test (test/gone.test.ts).

export type GoneSlot = "video" | "slides";
export interface Gone {
  videoGone: boolean;
  slidesGone: boolean;
}

export function goneLine(slot: GoneSlot): string {
  return slot === "video"
    ? "This project's video is in Recently Deleted in ClearCloud."
    : "This project's slides are in Recently Deleted in ClearCloud.";
}

/** Claraity's flags: only `true` is gone, so an answer without them (an older Claraity) shows everything. */
export function goneOf(detail: { videoGone?: unknown; slidesGone?: unknown }): Gone {
  return { videoGone: detail.videoGone === true, slidesGone: detail.slidesGone === true };
}

export type SlidePicture = "annotated" | "pdf" | "frame" | "none";

/** A refetch after a video or picture failed (its file may have gone meanwhile): next's flags on prev, whose project
 *  stays the same object, so the player and its sync aren't rebuilt (T4). */
export function withGone<T extends object>(prev: T, next: { videoGone?: unknown; slidesGone?: unknown }): T & Gone {
  return { ...prev, ...goneOf(next) };
}

/** A slide card's picture (SlideDetailView), today's choice, and the line in its place while its file is gone: a frame
 *  is a still of the video; the annotated image and the PDF page are copies of the slides. */
export function slideView(
  s: { annotated: boolean; pdfIndex: number | null; videoFrameKey: string | null | undefined },
  gone: Gone,
): { picture: SlidePicture; line: string | null } {
  const picture: SlidePicture = s.annotated ? "annotated" : s.pdfIndex !== null ? "pdf" : s.videoFrameKey ? "frame" : "none";
  const line =
    (picture === "annotated" || picture === "pdf") && gone.slidesGone
      ? goneLine("slides")
      : picture === "frame" && gone.videoGone
        ? goneLine("video")
        : null;
  return { picture, line };
}

/** The deck download is off while the slides are gone, and says why (H12). */
export function deckDownloadLine(gone: Gone): string | null {
  return gone.slidesGone ? goneLine("slides") : null;
}

/** A download error from before the slides went: dropped once the gone line says why the download is off, so the
 *  line has the header's right column to itself and stays whole (Y1). */
export function deckErrorLine(gone: Gone, error: string | null): string | null {
  return gone.slidesGone ? null : error;
}

/** A study guide picture (its markdown's relative src) that is a copy of the slides: every one but the drawn renders,
 *  nano_<sha16>.png, which are the guide's own (H12). */
export function sgPictureGone(src: string, gone: Gone): boolean {
  return gone.slidesGone && src.startsWith("studyguide_images/") && !/^studyguide_images\/nano_[0-9a-f]{16}\.png$/.test(src);
}
