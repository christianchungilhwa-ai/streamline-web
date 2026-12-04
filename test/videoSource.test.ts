// Where the region step reads the recording's frames (slice 2p brief rev 2 §6 W2, "RoiConfirm takes a URL as well as a
// File"): a fresh file from this computer through an object URL it lets go of, a recording picked from ClearCloud from
// Claraity's owner-only video route with the student's cookie, so its frames can be drawn. Run with
// `node --test 'test/**/*.test.ts'` (no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { libraryVideoUrl, videoSource } from "../src/client/lib/videoSource.ts";

test("a picked recording's URL is Claraity's video route for that file", () => {
  assert.equal(libraryVideoUrl("https://claraity.app", "0b5c3a4e-6f7a-4b8c-9d0e-1f2a3b4c5d6e"), "https://claraity.app/api/library-files/0b5c3a4e-6f7a-4b8c-9d0e-1f2a3b4c5d6e/video");
  assert.equal(libraryVideoUrl("", "a/b"), "/api/library-files/a%2Fb/video");
});

test("a URL is read with the student's cookie (crossOrigin use-credentials), and nothing is let go", () => {
  const s = videoSource("https://claraity.app/api/library-files/x/video");
  assert.deepEqual([s.src, s.crossOrigin], ["https://claraity.app/api/library-files/x/video", "use-credentials"]);
  s.release();
});

test("a fresh file is read through an object URL, without crossOrigin, and let go on release", () => {
  const s = videoSource(new File([new Uint8Array([1, 2, 3])], "Lecture 5.mp4", { type: "video/mp4" }));
  assert.match(s.src, /^blob:/);
  assert.equal(s.crossOrigin, undefined);
  s.release();
  const revoked: string[] = [];
  const keep = URL.revokeObjectURL;
  URL.revokeObjectURL = (u: string) => void revoked.push(u);
  try {
    const t = videoSource(new File([new Uint8Array([1])], "a.mp4"));
    t.release();
    assert.deepEqual(revoked, [t.src]);
  } finally {
    URL.revokeObjectURL = keep;
  }
});

test("RoiConfirm reads its frames through videoSource, crossOrigin set before the source", () => {
  const src = fs.readFileSync(new URL("../src/client/components/RoiConfirm.tsx", import.meta.url), "utf8");
  assert.match(src, /videoSource\(video\)/);
  assert.match(src, /if \(source\.crossOrigin\) el\.crossOrigin = source\.crossOrigin;\s*el\.src = source\.src;/);
  assert.match(src, /source\.release\(\)/);
  assert.doesNotMatch(src, /createObjectURL|revokeObjectURL/);
});
