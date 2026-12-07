// D12 (the master list): index.css's default border colour sits in Tailwind's base layer, so a border colour class
// (border-primary, border-destructive/50, focus-visible:border-ring, …) beats it, as each class asks. Unlayered, the
// default beat every one of them: layered rules lose to unlayered ones, whatever their selector.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
// @tailwindcss/node comes in with @tailwindcss/vite (the lockfile resolves it); package.json doesn't list it, and this
// test adds no install (the lead's D12 review C3).
import { compile } from "@tailwindcss/node";

const CSS = "src/client/index.css";
const RULE = /\*\s*\{\s*border-color:\s*var\(--border\);?\s*\}/g;

/** The @layer the first match of `rule` sits in (innermost), or null when it sits in none. */
function layerOf(css: string, rule: RegExp): string | null {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const at = plain.search(rule);
  assert.ok(at >= 0, `${rule} isn't in the CSS`);
  const open: string[] = [];
  let head = 0;
  for (let i = 0; i < at; i++) {
    if (plain[i] === "{") open.push(plain.slice(head, i).trim());
    else if (plain[i] === "}") open.pop();
    if ("{};".includes(plain[i])) head = i + 1;
  }
  const layer = open.reverse().find((h) => h.startsWith("@layer"));
  return layer ? layer.slice("@layer".length).trim() : null;
}

test("the default border colour is one rule, in index.css's base layer", () => {
  const css = fs.readFileSync(CSS, "utf8");
  assert.equal(css.replace(/\/\*[\s\S]*?\*\//g, "").match(RULE)?.length, 1);
  assert.equal(layerOf(css, RULE), "base");
});

test("built, a border colour class beats it: the default in base after preflight, the class in utilities, base before utilities", async () => {
  const css = fs.readFileSync(CSS, "utf8");
  const built = (await compile(css, { base: path.resolve("src/client"), onDependency() {} })).build(["border-primary"]);
  assert.equal(layerOf(built, RULE), "base");
  // after preflight's `border: 0 solid` (currentColor), in the same layer, or every unclassed border takes the text colour
  const preflight = built.search(/border:\s*0\s+solid/);
  assert.ok(preflight >= 0 && built.search(RULE) > preflight, "the default border colour comes before preflight's");
  assert.equal(layerOf(built, /\.border-primary\s*\{/), "utilities");
  const order = built.match(/@layer ([a-z, ]+);/g)?.find((l) => l.includes("base") && l.includes("utilities"));
  assert.ok(order, "no layer order in the built CSS");
  assert.ok(order.indexOf("base") < order.indexOf("utilities"), order);
});
