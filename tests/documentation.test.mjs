/**
 * Keeps the code documented: every file starts with a description, every declaration at the top of
 * a module says what it is for, and every function describes its parameters.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

/** Delivered code, by path. */
const code = new Map();
for (const folder of ["src/js"]) {
  for (const name of await readdir(folder))
    if (name.endsWith(".js")) code.set(`${folder}/${name}`, await readFile(`${folder}/${name}`, "utf8"));
}

/** Functions and state declared at the top level: `function x`, `const x = ... =>`, `let x`. */
const DECLARATION = /^(?:export )?(?:async )?(?:function\*? ([\w$]+)|(?:const|let) ([\w$]+))/;

/** A top-level comment followed by a function that takes something. */
const WITH_PARAMETERS =
  /^(\/\*\*(?:(?!\*\/)[^])*\*\/)\n(?:export )?(?:async )?(?:function\*? ([\w$]+)\((?!\))|const ([\w$]+) = (?:async )?(?:\((?!\))[^()]*\)|[\w$]+) =>)/gm;

test("every file starts with its description", async () => {
  const tools = [
    ...(await readdir("tests")).filter((name) => name.endsWith(".mjs")).map((name) => `tests/${name}`),
    "build.mjs",
    "sw.js",
    "version.mjs",
  ];
  for (const [file, text] of code) assert.match(text, /^\/\*\*(\n \*)? \S/, file);
  for (const file of tools) assert.match(await readFile(file, "utf8"), /^\/\*\*(\n \*)? \S/, file);
});

test("every top-level declaration is described", () => {
  const missing = [];
  for (const [file, whole] of code) {
    // Shaders are programs of their own, written inside strings.
    const text = whole.replace(/`[^`]*`/g, (s) => s.replace(/^\w/gm, " "));
    const lines = text.split("\n");
    lines.forEach((line, i) => {
      const [, fn, value] = line.match(DECLARATION) || [];
      if ((fn || value) && !/\*\/$/.test(lines[i - 1] || "")) missing.push(`${file}:${i + 1} ${fn || value}`);
    });
  }
  assert.deepEqual(missing, []);
});

test("every function describes its parameters", () => {
  const missing = [];
  let seen = 0;
  for (const [file, text] of code) {
    for (const [, comment, fn, value] of text.matchAll(WITH_PARAMETERS)) {
      seen += 1;
      if (!comment.includes("@param")) missing.push(`${file} ${fn || value}`);
    }
  }
  assert.ok(seen > 60, `only ${seen} functions recognised`);
  assert.deepEqual(missing, []);
});
