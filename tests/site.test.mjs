/** What the public site serves: the files of the game, never the scenario, the sources or the tools. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

/** The lists of _config.yml, read without a YAML library: one name per line, or between brackets. */
const config = (await readFile("_config.yml", "utf8")).replace(/^\s*#.*\n/gm, "");
const include = [...config.split("include:")[1].matchAll(/^ {2}- (.+)$/gm)].map((m) => m[1]);

test("the site serves the files of the game and nothing else", async () => {
  assert.match(config, /^exclude: \["\*"\]$/m, "everything is left out first");
  // GitHub Pages lets a file in when its name and each folder above it are in the list.
  const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" }).trim().split("\n");
  const served = files.filter((f) => f.split("/").every((part) => include.includes(part)));
  const manifest = JSON.parse(await readFile("rancune.webmanifest", "utf8"));
  const [, kept] = (await readFile("sw.js", "utf8")).match(/const FILES = (\[[^\]]+\])/);
  const needed = [
    "index.html",
    "sw.js",
    ...JSON.parse(kept).filter((f) => f !== "./"),
    ...[...manifest.icons, ...manifest.screenshots].map((i) => i.src),
  ];
  assert.deepEqual(served.sort(), [...new Set(needed)].sort());
});

test("whoever opens a document that tells the end is warned first", async () => {
  for (const name of ["SCENARIO", "LORE", "SCRIPT"]) {
    const [, , mark, warning] = (await readFile(`docs/${name}.md`, "utf8")).split("\n");
    assert.equal(mark, "> [!WARNING]", name);
    assert.match(
      warning,
      /dévoile toute l'histoire, les fins comprises\.\*\* Joue d'abord : \[.+\]\(https:\/\/tonyeight\.github\.io\/rancune\/\)\./,
    );
  }
});
