/** Checks on the delivered page itself, and on the way the house writes. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { FINE, LEVELS } from "../src/js/levels.js";
import { PAGES, STAR_PAGES } from "../src/js/pages.js";
import { OATHS } from "../src/js/boosts.js";
import { SPOILS } from "../src/js/spoils.js";
import { NIGHTS } from "../src/js/nights.js";
import { RITES } from "../src/js/rites.js";
import { SHARDS } from "../src/js/build.js";
import * as story from "../src/js/story.js";

const html = await readFile("index.html", "utf8");

test("the delivered page matches the sources", async () => {
  execFileSync("node", ["build.mjs"]);
  assert.equal(await readFile("index.html", "utf8"), html, "lancez npm run build avant de livrer");
});

test("one page, locked by its CSP, without any remote address", () => {
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  for (const tag of ["script", "style"]) {
    const [, body] = html.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
    assert.ok(csp.includes(createHash("sha256").update(body).digest("base64")), `empreinte ${tag}`);
  }
  assert.ok(!/unsafe|http:/.test(csp));
  assert.match(csp, /default-src 'none'/);
  const hosts = [...html.matchAll(/https?:\/\/[^"'`\s)]+/g)].map((m) => new URL(m[0]).host);
  // The Drive of the player, asked for by the owner on 27/12/2026, is the only door. site.json opens it: without
  // an identifier the policy above refuses even that one.
  assert.deepEqual([...new Set(hosts)].filter((h) => h !== "www.w3.org").sort(), ["accounts.google.com", "www.googleapis.com"]);
  assert.match(csp, /connect-src 'self'(;| https:\/\/www\.googleapis\.com;)/);
  assert.equal(html.match(/\bfetch\(/g).length, 1, "a single place speaks to the network");
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|XMLHttpRequest|WebSocket|sendBeacon/.test(html));
  assert.ok(Buffer.byteLength(html) < 7_500_000, "budget de poids : 7,5 Mo");
});

test("house typography: plain dashes, quotes and dots, no ampersand between words", async () => {
  const files = [
    "README.md",
    "CHANGELOG.md",
    "AGENTS.md",
    "rancune.webmanifest",
    "src/index.html",
    "site.json",
    ...(await readdir("docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`),
    ...(await readdir("src/js")).map((f) => `src/js/${f}`),
  ];
  for (const f of files) {
    const found = (await readFile(f, "utf8")).match(/.{0,30}([\u2013\u2014\u2018\u2019\u201c\u201d\u2026«»]|[a-zé] & [a-zé]).{0,30}/i);
    assert.equal(found?.[0], undefined, f);
  }
});

test("every character of the texts exists in the embedded fonts", () => {
  const texts =
    JSON.stringify([story, PAGES, STAR_PAGES, NIGHTS, RITES, SHARDS, OATHS, SPOILS, LEVELS, FINE]) +
    html.replace(/<script[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, "");
  const strange = [...new Set(texts)].filter((c) => !/[\u0020-\u007e\u00a0\u00b0\u00c0-\u00ff\u0152\u0153\u016b\u00d7\n\r\t]|怨/.test(c));
  assert.deepEqual(strange, []);
});

test("the page says its version and its three latest changes, in order", async () => {
  const [, version, news] = html.match(/<meta name="version" content="([^"]+)" data-news="([^"]+)">/);
  const { version: number } = JSON.parse(await readFile("package.json", "utf8"));
  assert.match(version, new RegExp(`^${number.replaceAll(".", "\\.")} du \\d{2}/\\d{2}/\\d{4}$`));
  assert.equal(news.split(", ").length >= 3, true, news);
  // The service worker reads the same line: both must keep the same shape.
  assert.match(await readFile("sw.js", "utf8"), /<meta name="version" content="\(\[\^"\]\+\)" data-news="/);
});
