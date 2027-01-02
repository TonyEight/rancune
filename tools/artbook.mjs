/**
 * Makes the plates of the art book, docs/artbook/, and the pictures of the README, with the engine of the game.
 *
 *   node tools/artbook.mjs             every plate
 *   node tools/artbook.mjs vaisseau    only the plates whose name contains this word
 *
 * A plate is a page of 1800 by 1200 written in HTML, whose pictures are taken by tools/artbook.js.
 */
import { build } from "esbuild";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { PLATES } from "./artbook-plates.mjs";

const root = new URL("../", import.meta.url);
const out = new URL("docs/artbook/", root);
await mkdir(out, { recursive: true });

const font = async (name) => (await readFile(new URL(`src/fonts/${name}.woff2`, root))).toString("base64");
const faces = [
  ["Shippori", 800, "shippori"],
  ["Lame", 800, "lame"],
  ["Barlow", 400, "barlow-400"],
  ["Barlow", 600, "barlow-600"],
];
const fonts = await Promise.all(
  faces.map(
    async ([family, weight, file]) =>
      `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${await font(file)}) format("woff2")}`,
  ),
);
const css = await readFile(new URL("src/styles.css", root), "utf8");
const letters = css.slice(css.indexOf(".wordmark .far"), css.indexOf(".title .name p,\n.where {"));
const own = await readFile(new URL("artbook.css", import.meta.url), "utf8");

const studio = await build({ entryPoints: [new URL("artbook.js", import.meta.url).pathname], bundle: true, write: false, format: "iife" });
const people = (await readFile(new URL("src/models/people.bin", root))).toString("base64");
const [forge, textures] = await Promise.all(
  ["forge", "textures"].map(async (n) => (await readFile(new URL(`src/models/${n}.bin`, root))).toString("base64")),
);
const models = (await readFile(new URL("src/models/models.bin", root))).toString("base64");

const path = ["/opt/pw-browsers/chromium"].find((p) => existsSync(p));
const browser = await chromium.launch({
  executablePath: path,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
page.on("pageerror", (e) => console.error(e.message));
await page.setContent(`<!doctype html><html lang="fr"><style>${fonts.join("")}${letters}${own}</style><main></main>`);
await page.addScriptTag({
  content: `window.MODELS="${models}";window.PEOPLE="${people}";window.FORGE="${forge}";window.TEXTURES="${textures}"`,
});
await page.addScriptTag({ content: studio.outputFiles[0].text });
// The pictures of the matters are unpacked by the browser before the first plate.
await page.evaluate(() => window.studio.ready);

const only = process.argv.slice(2);
for (const [name, plate] of Object.entries(PLATES)) {
  if (only.length && !only.some((o) => name.includes(o))) continue;
  const [w, h] = plate.size ?? [1800, 1200];
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(
    `document.querySelector("main").className=${JSON.stringify(plate.tone ?? "paper")};document.querySelector("main").innerHTML=(${plate.draw})(window.studio)`,
  );
  await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
  const shot = (await page.screenshot({ type: "png", omitBackground: plate.tone === "clear" })).toString("base64");
  const made = await page.evaluate(
    async ([shot, quality, type]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${shot}`;
      await img.decode();
      const c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height });
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL(type, quality).split(",")[1];
    },
    [shot, plate.quality ?? 0.82, plate.file?.endsWith(".jpg") ? "image/jpeg" : "image/webp"],
  );
  const file = Buffer.from(made, "base64");
  await writeFile(new URL(plate.file ?? `${name}.webp`, out), file);
  console.log(name, Math.round(file.length / 1024), "Ko");
}
await browser.close();
