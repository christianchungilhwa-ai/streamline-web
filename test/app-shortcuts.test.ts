// The sidebar's "CLARAiTY apps" shortcuts (AppShell.tsx, the lead's W0): CLARAiTY, ClearCloud and AudioFile, each with
// its own icon, in that order. ClearCloud's row replaced the retired app's: its name, Claraity's /clearcloud (where the
// old link already landed), and ClearCloud's own icon, byte for byte Claraity's public/clearcloud-favicon.png (the
// owner's app-icon tile). TSX can't run here, so the rows are read from AppShell.tsx with the TypeScript parser.
// Run with `node --test 'test/**/*.test.ts'` (Node strips the types; no install).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { test } from "node:test";
import ts from "typescript";

const SHELL = new URL("../src/client/components/AppShell.tsx", import.meta.url);
const PUBLIC = new URL("../public/", import.meta.url);

/** Each <CrossAppShortcut …/>'s label, href and icon, in source order. */
function shortcuts(): { label?: string; href?: string; icon?: string }[] {
  const sf = ts.createSourceFile("AppShell.tsx", fs.readFileSync(SHELL, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const rows: { label?: string; href?: string; icon?: string }[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isJsxSelfClosingElement(n) && n.tagName.getText(sf) === "CrossAppShortcut") {
      const row: Record<string, string> = {};
      for (const a of n.attributes.properties) {
        if (ts.isJsxAttribute(a) && a.initializer && ts.isStringLiteral(a.initializer)) row[a.name.getText(sf)] = a.initializer.text;
      }
      rows.push({ label: row.label, href: row.href, icon: row.icon });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return rows;
}

test("the apps are CLARAiTY, ClearCloud and AudioFile, ClearCloud's row going to Claraity's /clearcloud", () => {
  assert.deepEqual(shortcuts(), [
    { label: "CLARAiTY", href: "https://claraity.app", icon: "/claraity-icon.png" },
    { label: "ClearCloud", href: "https://claraity.app/clearcloud", icon: "/clearcloud-icon.png" },
    { label: "AudioFile", href: "https://audiofile.claraity.app", icon: "/audiofile-icon.png" },
  ]);
});

test("each row's icon is in public/, and ClearCloud's is ClearCloud's own tile", () => {
  for (const { icon } of shortcuts()) assert.ok(icon && fs.existsSync(new URL(icon.slice(1), PUBLIC)), `${icon} is missing`);
  const tile = fs.readFileSync(new URL("clearcloud-icon.png", PUBLIC));
  // Claraity's public/clearcloud-favicon.png at a1b208c8c (the owner's mark, unchanged, on the owner's paper, 512 px)
  assert.equal(createHash("sha1").update(tile).digest("hex"), "f919d7ad273f63aae939996284c5bac9d9e33990");
});
