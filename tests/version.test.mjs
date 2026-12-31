/** The numbering rule: how much of the code changed decides the step, and the page tells it to the player. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { next, share } from "../version.mjs";

test("the share of changed code chooses between correction, novelty and overhaul", () => {
  assert.equal(next("2.3.4", 0), "2.3.5");
  assert.equal(next("2.3.4", 0.0031), "2.3.5", "a correction of thirty lines stays a correction");
  assert.equal(next("2.3.4", 0.01), "2.4.0");
  assert.equal(next("2.9.4", 0.09), "2.10.0");
  assert.equal(next("2.3.4", 0.1), "3.0.0");
});

test("the owner can declare an overhaul, once", () => {
  assert.equal(next("3.9.0", 0.07, 4), "4.0.0");
  assert.equal(next("4.0.0", 0.07, 4), "4.1.0");
  assert.equal(next("4.0.0", 0.1, 4), "5.0.0");
  assert.equal(next("3.9.0", 0, 4), "3.9.1", "documentation alone is never an overhaul");
});

test("only code counts, not its comments nor its layout", () => {
  const code = "const a = 1;\nconst b = 2;";
  assert.equal(share(code, `/** Why. */\n// How.\n  const a = 1;\n\n    const b = 2;`), 0);
  assert.equal(share(code, "const a = 1;\nconst b = 3;"), 0.5);
  assert.equal(share("", ""), 0);
});

test("the package, the changelog, the README and the page carry the same number", async () => {
  const [pack, lock, journal, page, readme] = await Promise.all(
    ["package.json", "package-lock.json", "CHANGELOG.md", "index.html", "README.md"].map((file) => readFile(file, "utf8")),
  );
  const { version } = JSON.parse(pack);
  assert.equal(JSON.parse(lock).version, version);
  const [, date, number] = journal.match(/^## (\d\d\/\d\d\/\d{4}) - Version ([\d.]+), \S/m);
  assert.equal(number, version);
  assert.ok(page.includes(`content="${version} du ${date}"`));
  assert.ok(readme.includes(`<strong>Version ${version}</strong></a> du ${date}`));
});
