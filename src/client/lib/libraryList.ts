// The picker's rows and a card's label (slice 2p brief rev 2 §6 W1): what Claraity's /api/streamline/library answers,
// in ClearCloud's own words. sized, lengthWords, shortDay and fold are copies of ClearCloud's (src/shared/storageSize.ts,
// clearcloud/videoFiles.ts, clearcloud/listParts.tsx), pinned to its values in test/libraryList.test.ts. The picker step's
// view of each answer and search is here too (test/picker.test.ts): node runs these files without resolving imports.

/** One file the picker lists: a recording (its length) or a PDF (its pages). */
export interface LibraryFile {
  id: string;
  name: string;
  sizeBytes: number;
  durationSeconds?: number | null;
  pageCount?: number | null;
  createdAt: string;
}

/** The list's answer: the newest files first, `more` past the cap; for PDFs, how many are kept on Google Drive. */
export interface LibraryList {
  files: LibraryFile[];
  more: boolean;
  keptOnDrive?: number;
}

const MB = 1024 * 1024;
const GB = 1024 * MB;

/** ClearCloud's size words, rounded down: "0.9 MB", "870 MB", "1.2 GB". */
export function sized(bytes: number): string {
  const gb = bytes >= GB;
  const scale = gb || bytes < 10 * MB ? 10 : 1;
  const n = Math.floor((bytes * scale) / (gb ? GB : MB)) / scale;
  return `${n.toFixed(scale === 10 ? 1 : 0).replace(/\.0$/, "")} ${gb ? "GB" : "MB"}`;
}

/** A recording's length in Drive's words: "48 min", "1 h 12 min", "35 s"; null when unknown. */
export function lengthWords(seconds: number | null): string | null {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return null;
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  const minutes = Math.round(s / 60);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** A day: "Nov 28", the year only when it isn't this year. */
export function shortDay(iso: string): string {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

/** A name as search compares it: accents dropped, letters composed (a Mac's names come decomposed), lower case. */
export const fold = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase();

/** A file's label: "1.1 GB · 48 min · Nov 28", "4.2 MB · 31 pages · Nov 26". */
export function fileLabel(f: LibraryFile): string {
  const pages = f.pageCount ? `${f.pageCount} ${f.pageCount === 1 ? "page" : "pages"}` : null;
  return [sized(f.sizeBytes), pages ?? lengthWords(f.durationSeconds ?? null), shortDay(f.createdAt)].filter(Boolean).join(" · ");
}

/** The files whose name holds `q`, both sides folded; every file for an empty search. */
export function matching<T extends { name: string }>(files: T[], q: string): T[] {
  const want = fold(q.trim());
  return want ? files.filter((f) => fold(f.name).includes(want)) : files;
}

// ---- The picker step (slice 2p §6 W2, §7) ----

export type PickKind = "video" | "deck";
export type PickerLoad = { state: "loading" } | { state: "failed" } | { state: "loaded"; list: LibraryList };
export type PickerRow = LibraryFile & { label: string };
export type PickerBody =
  | { show: "loading"; line: string }
  | { show: "failed"; line: string; retry: string }
  | { show: "empty"; line: string }
  | { show: "none"; line: string }
  | { show: "rows"; rows: PickerRow[] };

export const PICKER_SEARCH = "Search your files";
export const pickerTitle = (k: PickKind) => (k === "video" ? "Choose a recording from ClearCloud" : "Choose a slide deck from ClearCloud");

/** The step's body and its footers for `load`, searched for `q`. */
export function pickerView(kind: PickKind, load: PickerLoad, q: string): { body: PickerBody; footers: string[] } {
  if (load.state === "loading") return { body: { show: "loading", line: "Loading your files…" }, footers: [] };
  if (load.state === "failed") return { body: { show: "failed", line: "Couldn't load your files.", retry: "Try again" }, footers: [] };
  const { files, more, keptOnDrive } = load.list;
  const footers = [
    ...(kind === "deck" && (keptOnDrive ?? 0) > 0 ? ["PDFs on Google Drive don't show here."] : []),
    ...(more ? ["Showing your newest 500. Search to find older files."] : []),
  ];
  const want = q.trim();
  const rows = matching(files, want);
  if (!want && !rows.length) return { body: { show: "empty", line: kind === "video" ? "No videos in ClearCloud yet." : "No PDFs in ClearCloud yet." }, footers };
  if (!rows.length) return { body: { show: "none", line: `No files match “${want}”.` }, footers };
  return { body: { show: "rows", rows: rows.map((f) => ({ ...f, label: fileLabel(f) })) }, footers };
}

// Stubs for the tests-first commit (the lead's W2 call: My Files' search); the code commit writes them.
export const searchTerms = (q: string): string[] => [q];
export const nameMatches = (_name: string, _terms: string[]): boolean => false;
