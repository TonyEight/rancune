/** Checks on the delivered page itself, and on the way the house writes. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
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
  assert.ok(!/unsafe|https?:/.test(csp));
  assert.match(csp, /default-src 'none'/);
  const hosts = [...html.matchAll(/https?:\/\/[^"'`\s)]+/g)].map((m) => new URL(m[0]).host);
  assert.deepEqual(
    [...new Set(hosts)].filter((h) => h !== "www.w3.org"),
    [],
  );
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|XMLHttpRequest|WebSocket|sendBeacon|\bfetch\(/.test(html));
  assert.ok(Buffer.byteLength(html) < 4_000_000, "budget de poids : 4 Mo");
});

test("house typography: plain dashes, quotes and dots, no ampersand between words", async () => {
  const files = [
    "README.md",
    "CHANGELOG.md",
    "AGENTS.md",
    "rancune.webmanifest",
    "src/index.html",
    ...(await readdir("docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`),
    ...(await readdir("src/js")).map((f) => `src/js/${f}`),
  ];
  for (const f of files) {
    const found = (await readFile(f, "utf8")).match(/.{0,30}([\u2013\u2014\u2018\u2019\u201c\u201d\u2026«»]|[a-zé] & [a-zé]).{0,30}/i);
    assert.equal(found?.[0], undefined, f);
  }
});

test("every character of the texts exists in the embedded fonts", () => {
  const texts = JSON.stringify(story) + html.replace(/<script[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, "");
  const strange = [...new Set(texts)].filter((c) => !/[\u0020-\u007e\u00a0\u00b0\u00c0-\u00ff\u0152\u0153\u00d7\n\r\t]|怨/.test(c));
  assert.deepEqual(strange, []);
});

test("every speaker has a name, every night has something to say", () => {
  const lines = [...story.PROLOGUE, ...story.VERDICT, ...Object.values(story.VERDICTS).flatMap((v) => v.after)];
  for (let night = 1; night < 9; night++) for (let wave = 0; wave < 4; wave++) lines.push(...story.linesBefore(night, wave));
  for (const [who, text] of lines) {
    assert.ok(who === null || story.NAMES[who], who);
    assert.ok(text.length > 1 && text.length < 130, text);
  }
});
