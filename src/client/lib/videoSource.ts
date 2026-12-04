// Where the region step reads the recording's frames (slice 2p brief rev 2 §6 W2): a fresh file through an object URL,
// a recording picked from ClearCloud from Claraity's owner-only video route with the student's cookie (Claraity's CORS
// lists this site with credentials, so the frames can be drawn). Tested with node --test (test/videoSource.test.ts).

/** Claraity's video route for a ClearCloud file. */
export const libraryVideoUrl = (base: string, id: string) => `${base}/api/library-files/${encodeURIComponent(id)}/video`;

/** A <video>'s source for `video`, and how to let it go. */
export function videoSource(video: File | string): { src: string; crossOrigin?: "use-credentials"; release: () => void } {
  if (typeof video === "string") return { src: video, crossOrigin: "use-credentials", release: () => {} };
  const src = URL.createObjectURL(video);
  return { src, release: () => URL.revokeObjectURL(src) };
}
