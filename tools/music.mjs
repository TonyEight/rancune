/**
 * Writes every theme to a sound file, through the same path as in the game, to be heard without playing.
 * Usage: node tools/music.mjs folder [part of a name] [style]. Needs ffmpeg. Prints the highest peak of each: 1 would be the limit.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright";
import { SCORES } from "../src/js/scores.js";

const [, , folder = "music", only = "", style = "first"] = process.argv;
mkdirSync(folder, { recursive: true });

const source = `
import { cook, wire } from "./src/js/audio.js";
import { createMusic } from "./src/js/music.js";
import { RECIPES } from "./src/js/sounds.js";
import { writeOut } from "./src/js/scores.js";
window.record = async (name, style) => {
  const { tempo, parts } = writeOut(name, style);
  const long = (parts.reduce((s, p) => s + p.bars.length, 0) * 240) / tempo;
  const ctx = new OfflineAudioContext(2, Math.ceil((long + 3) * 44100), 44100);
  const out = wire(ctx, { music: 0.7, sound: 0 });
  const bank = Object.fromEntries(Object.entries(RECIPES).map(([k, r]) => [k, cook(ctx, r)]));
  const music = createMusic(ctx, bank, out.score, out.hush);
  music.band(style);
  music.play(name, 0.75);
  music.tick(long);
  const sound = await ctx.startRendering();
  const sides = [sound.getChannelData(0), sound.getChannelData(1)];
  const all = new Float32Array(sides[0].length * 2);
  let [peak, flat] = [0, 0];
  sides.forEach((side, c) => side.forEach((v, i) => {
    all[i * 2 + c] = v;
    peak = Math.max(peak, Math.abs(v));
    if (Math.abs(v) >= 1) flat++;
  }));
  const bytes = new Uint8Array(all.buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { long, peak, flat, raw: btoa(text) };
};`;
const bundle = await build({ stdin: { contents: source, resolveDir: process.cwd() }, bundle: true, write: false, format: "iife" });
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
await page.addScriptTag({ content: bundle.outputFiles[0].text });
for (const name of Object.keys(SCORES).filter((n) => n.includes(only))) {
  const { long, peak, flat, raw } = await page.evaluate(([n, s]) => window.record(n, s), [name, style]);
  const file = `${folder}/${name}${style === "first" ? "" : `-${style}`}`;
  writeFileSync(`${file}.raw`, Buffer.from(raw, "base64"));
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "f32le",
    "-ar",
    "44100",
    "-ac",
    "2",
    "-i",
    `${file}.raw`,
    "-b:a",
    "160k",
    `${file}.mp3`,
  ]);
  rmSync(`${file}.raw`);
  console.log(`${name.padEnd(11)} ${long.toFixed(0).padStart(4)} s   peak ${peak.toFixed(2)}   samples over the limit: ${flat}`);
}
await browser.close();
