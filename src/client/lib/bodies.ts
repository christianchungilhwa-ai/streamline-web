// What the New project dialog sends to Claraity's create and Start (slice 2): plain functions, tested with
// `node --test 'test/**/*.test.ts'`.
import type { ROIRegion, SlideSource } from "./types";

/** Create's body: the name, and the deck choice. */
export function createBody(name: string, slideSource: SlideSource): { name: string; slideSource: SlideSource } {
  return { name, slideSource };
}

/** Start's body, or none (the viewer's Retry, so Claraity keeps what it stored): the region, the slide source, and the
 *  files' own names, the deck's only when the slides are uploaded. Claraity lands the files in ClearCloud under them. */
export function startBody(
  roi?: ROIRegion,
  slideSource?: SlideSource,
  files: { video?: { name: string } | null; deck?: { name: string } | null } = {},
): Record<string, unknown> | undefined {
  const body = {
    ...(roi ? { roi } : {}),
    ...(slideSource ? { slideSource } : {}),
    ...(files.video ? { videoFileName: files.video.name } : {}),
    ...(files.deck && slideSource === "upload" ? { slidesFileName: files.deck.name } : {}),
  };
  return Object.keys(body).length ? body : undefined;
}
