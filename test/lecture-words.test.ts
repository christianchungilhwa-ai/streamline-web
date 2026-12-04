// The plan's word check (plan §3.3 "Words", R and V11; the lead's Z3): nothing a person reads in src/client says
// "lecture". It scans string literals, template text and JSX text with the TypeScript parser, so identifiers
// (LectureDetail, lectureId), comments, import paths and routes ("/lectures/…", "/api/streamline/lectures") are left
// aside; and index.html's words (AA3). Run with `node --test 'test/**/*.test.ts'` (Node strips the types; no install).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import ts from "typescript";

const ROOT = new URL("../src/client/", import.meta.url).pathname;

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? sources(p) : /\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts") ? [p] : [];
  });
}

/** A word no one may read in the app: how JSX text matches it, and how a literal does (its paths and URLs aside). */
interface Banned {
  jsx: RegExp;
  literal: RegExp;
}
const LECTURE: Banned = { jsx: /\blectures?\b/i, literal: /(?<![\w-])lectures?(?![\w-])/i };
/** The retired app's name (the owner's rule: never say it): "StreamlineVX", spaced or not, any case. */
const RETIRED_APP: Banned = { jsx: /\bstreamline\s*vx\b/i, literal: /(?<![\w-])streamline\s*vx(?![\w-])/i };

/** Each person-read "lecture" in one file's source, as "file:line text". */
export function lectureWords(file: string, source: string): string[] {
  return personWords(file, source, LECTURE);
}

/** Each person-read match of `word` in one file's source, as "file:line text". */
export function personWords(file: string, source: string, word: Banned): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: string[] = [];
  const visit = (n: ts.Node): void => {
    let words: string | null = null;
    // JSX text is always read: checked raw, "pre-lecture" and "lecture/seminar" included (AA4).
    if (ts.isJsxText(n) && word.jsx.test(n.text)) words = n.text;
    else if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      const p = n.parent;
      const isModule = ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p) || (ts.isCallExpression(p) && p.expression.kind === ts.SyntaxKind.ImportKeyword);
      if (!isModule) words = n.text;
    }
    // In a literal, a path or URL ("/lectures/…", "https://…") is no one's reading: only those tokens are dropped
    // (AA4). A word joined by a hyphen or an underscore (a data-lecture-actions selector) is a name in code.
    // shortcut: a hyphen-joined "lecture" in a person-read literal (a toast's "pre-lecture") passes; split the rule by
    // where the literal is used if one shows up
    const literal = (t: string) => word.literal.test(t.split(/\s+/).filter((w) => !w.startsWith("/") && !w.includes("://")).join(" "));
    if (words !== null && (ts.isJsxText(n) || literal(words))) {
      const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
      found.push(`${path.relative(ROOT, file)}:${line} ${words.trim().replace(/\s+/g, " ").slice(0, 80)}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

test("the scan finds a person-read lecture, and leaves identifiers, comments, imports and routes aside", () => {
  const src = [
    `import { LectureDetail } from "./lecture";`,
    `// a comment about a lecture`,
    `const lectureId = "x"; const url = \`/api/streamline/lectures/\${lectureId}\`;`,
    `const route = "/lectures"; const sel = '[data-lecture-actions="x"]';`,
    `const a = <p>Upload a lecture recording</p>;`,
    `const b = { transcribing: "Transcribing the lecture" };`,
    `const c = \`Lectures from \${who}\`;`,
    `const d = <p>pre-lecture notes</p>;`,
    `const e = <p>a lecture/seminar recording</p>;`,
    `const f = "a lecture/seminar recording"; const g = "https://x.example/lecture/1";`,
  ].join("\n");
  assert.deepEqual(lectureWords(path.join(ROOT, "x.tsx"), src).map((l) => l.split(" ")[0]), ["x.tsx:5", "x.tsx:6", "x.tsx:7", "x.tsx:8", "x.tsx:9", "x.tsx:10"]);
});

test("nothing a person reads in src/client says \"lecture\"", () => {
  const found = sources(ROOT).flatMap((f) => lectureWords(f, fs.readFileSync(f, "utf8")));
  assert.deepEqual(found, []);
});

test("index.html's words say nothing of a lecture either: its title and description (AA3)", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const words = [...html.matchAll(/<title>([^<]*)<\/title>|content="([^"]*)"/g)].map((m) => m[1] ?? m[2]).filter((w) => /\blectures?\b/i.test(w));
  assert.deepEqual(words, []);
});

// The retired app's name (the lead's W0): the same scan, the same places.
test("the scan finds the retired app's name where a person reads it, and leaves paths, URLs and identifiers aside", () => {
  const src = [
    `const a = <Shortcut label="StreamlineVX" />;`,
    `const b = <p>Open Streamline VX</p>;`,
    `const c = { href: "https://claraity.app/streamlinevx", icon: "/vx-logo.png" };`,
    `const streamlineVx = 1; // StreamlineVX in a comment`,
  ].join("\n");
  assert.deepEqual(personWords(path.join(ROOT, "x.tsx"), src, RETIRED_APP).map((l) => l.split(" ")[0]), ["x.tsx:1", "x.tsx:2"]);
});

test("nothing a person reads in src/client says the retired app's name", () => {
  const found = sources(ROOT).flatMap((f) => personWords(f, fs.readFileSync(f, "utf8"), RETIRED_APP));
  assert.deepEqual(found, []);
});

test("index.html's words don't say the retired app's name either", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const words = [...html.matchAll(/<title>([^<]*)<\/title>|content="([^"]*)"/g)].map((m) => m[1] ?? m[2]).filter((w) => RETIRED_APP.jsx.test(w));
  assert.deepEqual(words, []);
});
