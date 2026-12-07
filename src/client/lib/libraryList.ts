// The picker's rows and a card's label (slice 2p brief rev 2 §6 W1): what Claraity's /api/streamline/library answers,
// in ClearCloud's own words. sized, lengthWords and shortDay are copies of ClearCloud's (src/shared/storageSize.ts,
// clearcloud/videoFiles.ts, clearcloud/listParts.tsx); the search is My Files' (studyboard/boardItems.ts: fold,
// searchTerms, nameMatches and its Korean steps), since the picker lists My Files' files (the lead's W2 call). Each is
// pinned to ClearCloud's values in test/libraryList.test.ts. The picker step's view of each answer and search is here
// too (test/picker.test.ts): node runs these files without resolving imports.

/** One file the picker lists: a recording (its length) or a PDF (its pages). */
export interface LibraryFile {
  id: string;
  name: string;
  /** The student's own file name, which ClearCloud's search also matches (absent in an answer from before it). */
  fileName?: string;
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

// ---- My Files' search (boardItems.ts, copied as it is) ----

/** A name or a search as My Files compares them: compatibility letters (full-width, ligatures) and accents taken apart,
 *  the accents dropped, lower case. */
export const fold = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

/** The words typed, folded. */
export function searchTerms(query: string): string[] {
  return fold(query).split(/\s+/).filter(Boolean);
}

// A Korean input method builds each syllable in the field as it is typed, and the steps on the way aren't always the
// start of the finished syllable (어휘 shows 어, then 엏, then 어후; 닭 passes through 달). So the last syllable of the
// last word typed is matched by the keys that made it: a syllable folds to its letters (NFKD) and each letter to the
// keys typed for it, a final consonant to the same key as a first one, a double vowel or consonant to its two keys.
const L_KEYS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"; // U+1100..U+1112, a syllable's first consonant
const V_KEYS = ["ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅗㅏ", "ㅗㅐ", "ㅗㅣ", "ㅛ", "ㅜ", "ㅜㅓ", "ㅜㅔ", "ㅜㅣ", "ㅠ", "ㅡ", "ㅡㅣ", "ㅣ"]; // U+1161..U+1175
const T_KEYS = ["ㄱ", "ㄲ", "ㄱㅅ", "ㄴ", "ㄴㅈ", "ㄴㅎ", "ㄷ", "ㄹ", "ㄹㄱ", "ㄹㅁ", "ㄹㅂ", "ㄹㅅ", "ㄹㅌ", "ㄹㅍ", "ㄹㅎ", "ㅁ", "ㅂ", "ㅂㅅ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"]; // U+11A8..U+11C2, its last
const isLead = (ch: string | undefined) => !!ch && ch >= "\u1100" && ch <= "\u1112";
function keysOf(ch: string): string | null {
  const c = ch.charCodeAt(0);
  if (c >= 0x1100 && c <= 0x1112) return L_KEYS[c - 0x1100]!;
  if (c >= 0x1161 && c <= 0x1175) return V_KEYS[c - 0x1161]!;
  if (c >= 0x11a8 && c <= 0x11c2) return T_KEYS[c - 0x11a8]!;
  return null;
}

/** Whether a term is in a folded name: as typed, or, for the last word typed (`partial`), its last Korean syllable on
 *  its way to one of the name's. */
function hasTermIn(folded: string, term: string, partial: boolean): boolean {
  if (folded.includes(term)) return true;
  if (!partial) return false;
  let k = term.length - 1;
  while (k >= 0 && !isLead(term[k])) k--;
  if (k < 0) return false;
  let want = "";
  for (const ch of term.slice(k)) {
    const keys = keysOf(ch);
    if (keys === null) return false;
    want += keys;
  }
  const head = term.slice(0, k);
  for (let at = folded.indexOf(head); at >= 0 && at + head.length < folded.length; at = folded.indexOf(head, at + 1)) {
    let i = at + head.length;
    if (!isLead(folded[i])) continue;
    let got = "";
    while (got.length < want.length && i < folded.length) {
      const keys = keysOf(folded[i]!);
      if (keys === null) break;
      got += keys;
      i++;
    }
    if (got.startsWith(want)) return true;
  }
  return false;
}

/** Every word typed must appear in the name, in any order; the last word's last Korean syllable may still be being
 *  typed. */
export function nameMatches(name: string, terms: string[]): boolean {
  const folded = fold(name);
  return terms.every((t, i) => hasTermIn(folded, t, i === terms.length - 1));
}

/** A file's label: "1.1 GB · 48 min · Nov 28", "4.2 MB · 31 pages · Nov 26". */
export function fileLabel(f: LibraryFile): string {
  const pages = f.pageCount != null ? `${f.pageCount} ${f.pageCount === 1 ? "page" : "pages"}` : null;
  return [sized(f.sizeBytes), pages ?? lengthWords(f.durationSeconds ?? null), shortDay(f.createdAt)].filter(Boolean).join(" · ");
}

/** The files My Files' search finds for `q`, by name or by their own file name (Sources.tsx); every file for an empty
 *  search. */
export function matching<T extends { name: string; fileName?: string }>(files: T[], q: string): T[] {
  const terms = searchTerms(q);
  return terms.length ? files.filter((f) => nameMatches(f.name, terms) || (f.fileName != null && nameMatches(f.fileName, terms))) : files;
}

// ---- The picker step (slice 2p §6 W2, §7) ----

export type PickKind = "video" | "deck";
export type PickerLoad = { state: "loading" } | { state: "failed" } | { state: "loaded"; list: LibraryList };
/** A row: its file, its label, and its own file name when the search found it by that alone (ClearCloud's row shows it). */
export type PickerRow = LibraryFile & { label: string; fileLine?: string };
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
  if (!rows.length) return { body: { show: "none", line: `No files match “${want}”.` }, footers: [] };
  const terms = searchTerms(want);
  const byFileName = (f: LibraryFile) => terms.length > 0 && f.fileName != null && !nameMatches(f.name, terms);
  return { body: { show: "rows", rows: rows.map((f) => ({ ...f, label: fileLabel(f), ...(byFileName(f) ? { fileLine: f.fileName } : {}) })) }, footers };
}

/** What the picker lists for `q` (the lead's W2b-8). Under 500, or with no words typed: Claraity's first answer, which
 *  pickerView searches as My Files does. Past 500: the newest rows that match, at once, with Claraity's own search for
 *  the same words merged in once it answers (each file once, newest first; an answer for older words is left out). A
 *  failed search keeps the rows that match, and offers Try again only when there are none. */
export function pickerLoad(base: PickerLoad, searched: { q: string; load: PickerLoad } | null, q: string): PickerLoad {
  const want = q.trim();
  if (base.state !== "loaded" || !base.list.more || !want) return base;
  const answer = searched?.q === want ? searched.load : null;
  const mine = matching(base.list.files, want);
  // Nothing here yet, and Claraity still to answer: loading, not "No files match" (W2c-1).
  if (!answer && !mine.length) return { state: "loading" };
  if (answer?.state === "failed" && !mine.length) return answer;
  const theirs = answer?.state === "loaded" ? answer.list.files : [];
  const seen = new Set<string>();
  const files = [...mine, ...theirs]
    .filter((f) => !seen.has(f.id) && seen.add(f.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  return { state: "loaded", list: { files, more: answer?.state === "loaded" ? answer.list.more : true, keptOnDrive: base.list.keptOnDrive } };
}
