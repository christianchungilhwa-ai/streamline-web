// What the New project dialog sends to Claraity's create and Start (slice 2; slice 2p brief rev 2 §6 W1): plain
// functions, tested with `node --test 'test/**/*.test.ts'`.
import type { ROIRegion, SlideSource } from "./types";

/** What a card holds: nothing, a file from this computer, or a file picked from ClearCloud (its id, name and label). */
export type Slot = null | { fresh: File } | { picked: { id: string; name: string; label: string } };
export interface Slots {
  video: Slot;
  deck: Slot;
}

export type Phase = "idle" | "creating" | "uploading" | "readying" | "roi" | "starting" | "done" | "error";

const freshOf = (s: Slot | undefined) => (s && "fresh" in s ? s.fresh : null);
const pickedOf = (s: Slot | undefined) => (s && "picked" in s ? s.picked : null);

/** A card's file name: the fresh file's own, or the picked file's ClearCloud name. */
export const slotName = (s: Slot): string | null => (s ? ("fresh" in s ? s.fresh.name : s.picked.name) : null);

/** Whether a project made from `made` still fits `now` (Try again keeps it): the same picked ids, as create sent them. */
export function jobFits(made: Slots, now: Slots): boolean {
  const a = createBody("", made);
  const b = createBody("", now);
  return a.videoId === b.videoId && a.slidesSourceId === b.slidesSourceId;
}

/** No deck: the server builds the slides from the recording. */
export const slideSourceFor = (s: Slots): SlideSource => (s.deck ? "upload" : "extract");

/** Create's body: the name, the deck choice, and each picked file's id. */
export function createBody(name: string, s: Slots): { name: string; slideSource: SlideSource; videoId?: string; slidesSourceId?: string } {
  const video = pickedOf(s.video);
  const deck = pickedOf(s.deck);
  return { name, slideSource: slideSourceFor(s), ...(video ? { videoId: video.id } : {}), ...(deck ? { slidesSourceId: deck.id } : {}) };
}

/** The files the browser uploads: only fresh ones; Claraity readies a picked one itself. */
export function uploadsFor(s: Slots): { kind: "video" | "pdf"; file: File }[] {
  const deck = freshOf(s.deck);
  const video = freshOf(s.video);
  return [...(deck ? [{ kind: "pdf" as const, file: deck }] : []), ...(video ? [{ kind: "video" as const, file: video }] : [])];
}

/** After the uploads: wait for a picked file to be readied (files-ready), or go to the region step. */
export const phaseAfterUploads = (s: Slots): "readying" | "roi" => (pickedOf(s.video) || pickedOf(s.deck) ? "readying" : "roi");

/** The dialog's button: "Uploading…" while any upload runs, "Getting files ready…" once they're done and a picked file
 *  is still pending (the lead's ruling on the sheets, 12-04). */
export function buttonLabel(p: Phase): string {
  switch (p) {
    case "idle":
      return "Continue";
    case "creating":
      return "Creating…";
    case "uploading":
      return "Uploading…";
    case "readying":
      return "Getting files ready…";
    case "roi":
      return "Confirm region";
    case "starting":
      return "Starting…";
    case "done":
      return "Done";
    case "error":
      return "Try again";
  }
}

/** Start's body, or none (the viewer's Retry, so Claraity keeps what it stored): the region, the slide source, and the
 *  fresh files' own names, the deck's only when the slides are uploaded. Claraity lands the files in ClearCloud under
 *  them; a picked file keeps its ClearCloud name. */
export function startBody(roi?: ROIRegion, slideSource?: SlideSource, slots: Partial<Slots> = {}): Record<string, unknown> | undefined {
  const video = freshOf(slots.video);
  const deck = freshOf(slots.deck);
  const body = {
    ...(roi ? { roi } : {}),
    ...(slideSource ? { slideSource } : {}),
    ...(video ? { videoFileName: video.name } : {}),
    ...(deck && slideSource === "upload" ? { slidesFileName: deck.name } : {}),
  };
  return Object.keys(body).length ? body : undefined;
}

/** The steps that run on their own: the dialog stays open, its fields and cards wait. */
export const isBusy = (p: Phase): boolean => p === "creating" || p === "uploading" || p === "readying" || p === "starting";

/** Whether the form's Cancel works: always but while busy, and while files are being readied too, a wait that may be
 *  long (a full lecture server), so it has a way out (the lead's W2 call). */
export const canCancel = (p: Phase): boolean => !isBusy(p) || p === "readying";

/** After create: upload when a fresh file does; otherwise straight to the wait for a picked file, or the region step. */
export const phaseAfterCreate = (s: Slots): Phase => (uploadsFor(s).length ? "uploading" : phaseAfterUploads(s));

/** After a failed step: "Try again" when a project was made (its uploads or its wait can go on); back to the form's
 *  "Continue" when create itself refused, with nothing made (the lead's W2b-1). */
export const phaseAfterFailure = (projectMade: boolean): Phase => (projectMade ? "error" : "idle");
