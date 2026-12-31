/**
 * Chooses the version number, with the method of Carton plein, Heure de perm and Smart Moula: the more of the
 * program has changed since origin/main, the bigger the step. hooks/pre-commit runs it.
 *
 * The number moves once per push, whatever the number of commits, because it always starts from the
 * one of origin/main. The sources are compared rather than the page, where shortened names turn the
 * slightest change into an overhaul.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

/** What the players already have. */
const ONLINE = "origin/main";

/** Files written by this script or by the build: they say nothing about what has changed. */
const PRODUCED = ["index.html", "package.json", "package-lock.json"];

/**
 * Share of the code from which a change is a novelty. At 0.1 %, one file of thirty lines was enough: every correction
 * became a novelty and the last number stood still. No novelty so far has weighed less than 1.3 %, no correction more than 0.4 %.
 */
const NOVELTY = 0.01;

/** The version shown at the head of the README, with its date. */
export const SHOWN = /<strong>Version [\d.]+<\/strong><\/a> du \d\d\/\d\d\/\d{4}/;

/** The version field of a package file. */
const FIELD = /"version": "([^"]+)"/;

/**
 * Pieces of code of a text, counted. Comments and layout do not count.
 * @param {string} text
 * @returns {Map<string, number>}
 */
function pieces(text) {
  const count = new Map();
  for (const piece of text.split(/[\n;{}[\]]/).map((x) => x.trim()))
    if (piece && !/^(\*|\/[*/])/.test(piece)) count.set(piece, (count.get(piece) || 0) + 1);
  return count;
}

/**
 * Share of the code that differs between two texts, from 0 to 1.
 * @param {string} before
 * @param {string} after
 */
export function share(before, after) {
  const [a, b] = [pieces(before), pieces(after)];
  let changed = 0;
  let total = 0;
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    const [x, y] = [a.get(key) || 0, b.get(key) || 0];
    changed += Math.abs(x - y);
    total += x + y;
  }
  return total && changed / total;
}

/**
 * Next number: a correction under 1 %, a novelty under 10 %, an overhaul beyond. The owner can also declare an overhaul
 * that weighs less: "major" in package.json is the lowest first number allowed. It has no effect once it is reached.
 * @param {string} version
 * @param {number} part
 * @param {number} [declared]
 */
export function next(version, part, declared = 0) {
  const [major, minor, patch] = version.split(".").map(Number);
  if (part && declared > major) return `${declared}.0.0`;
  if (part >= 0.1) return `${major + 1}.0.0`;
  if (part >= NOVELTY) return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

/** Writes the number wherever it appears. */
function apply() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 2 ** 26 });
  // The lines of the code, as they were pushed or as they are here.
  const code = (...from) => git("grep", "-hI", "", ...from, "--", "src/js", "src/styles.css", "src/index.html", "sw.js");
  // Before the first push there is nothing to compare with: the number already written is the right one.
  if (!git("branch", "--remotes", "--list", ONLINE).trim()) return console.log("version: first push, number kept");
  const online = git("show", `${ONLINE}:package.json`).match(FIELD)[1];
  const same = !git("diff", "--name-only", ONLINE, "--", ".", ...PRODUCED.map((file) => `:(exclude)${file}`));
  const version = same ? online : next(online, share(code(ONLINE), code()), JSON.parse(readFileSync("package.json", "utf8")).major);

  for (const file of ["package.json", "package-lock.json"]) {
    // The lock file repeats the number twice, before those of the tools.
    let left = file === "package.json" ? 1 : 2;
    const text = readFileSync(file, "utf8");
    writeFileSync(
      file,
      text.replace(new RegExp(FIELD, "g"), (found) => (left-- > 0 ? `"version": "${version}"` : found)),
    );
  }
  // The latest entry of the changelog carries the number too, unless it has already been pushed.
  const journal = readFileSync("CHANGELOG.md", "utf8");
  const [title] = journal.match(/^## .+/m);
  if (!git("show", `${ONLINE}:CHANGELOG.md`).includes(`${title}\n`))
    writeFileSync("CHANGELOG.md", journal.replace(title, title.replace(/Version [\d.]+/, `Version ${version}`)));
  const [, date] = title.match(/^## (\S+)/);
  const shown = `<strong>Version ${version}</strong></a> du ${date}`;
  writeFileSync("README.md", readFileSync("README.md", "utf8").replace(SHOWN, shown));
  console.log(`version ${version}`);
}

if (process.argv[1] === import.meta.filename) apply();
