// The plan's word check (plan §3.3 "Words", R and V11; the lead's Z3): nothing a person reads in src/client says
// "lecture". It scans string literals, template text and JSX text with the TypeScript parser, so identifiers
// (LectureDetail, lectureId), comments, import paths and routes ("/lectures/…", "/api/streamline/lectures") are left
// aside. Run with `node --test 'test/**/*.test.ts'` (Node strips the types; no install).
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

/** Each person-read "lecture" in one file's source, as "file:line text". */
export function lectureWords(file: string, source: string): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: string[] = [];
  const visit = (n: ts.Node): void => {
    let words: string | null = null;
    if (ts.isJsxText(n)) words = n.text;
    else if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      const p = n.parent;
      const isModule = ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p) || (ts.isCallExpression(p) && p.expression.kind === ts.SyntaxKind.ImportKeyword);
      if (!isModule) words = n.text;
    }
    // A path or URL ("/lectures/…") is no one's reading: its tokens are dropped before the check. A word joined by a
    // hyphen or an underscore (data-lecture-actions) is a name in code, not a word in a sentence.
    if (words !== null && /(?<![\w-])lectures?(?![\w-])/i.test(words.replace(/\S*\/\S*/g, ""))) {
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
  ].join("\n");
  assert.deepEqual(lectureWords(path.join(ROOT, "x.tsx"), src).map((l) => l.split(" ")[0]), ["x.tsx:5", "x.tsx:6", "x.tsx:7"]);
});

test("nothing a person reads in src/client says \"lecture\"", () => {
  const found = sources(ROOT).flatMap((f) => lectureWords(f, fs.readFileSync(f, "utf8")));
  assert.deepEqual(found, []);
});
