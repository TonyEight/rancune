/**
 * Draws the icons of the game from src/js/mark.js: the tab, the phone, the round one that Android cuts.
 *
 *   node tools/icons.mjs
 */
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { EYE, HULL, LID, RIBS, SLIT, TEAR } from "../src/js/mark.js";

const [INK, BONE, BLOOD] = ["#070708", "#ece4d5", "#cc1213"];

/**
 * The mark on its ground.
 * @param {{ room: number, ribs?: boolean, corner?: number }} how room: empty share around the letter
 */
const svg = ({ room, ribs = true, corner = 0 }) => {
  const side = 104 / (1 - room * 2);
  const [x, y] = [50 - side / 2, 49 - side / 2];
  // Rays engraved behind the eye: the light of a star that dies, seen from the quay.
  const rays = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2 + (i % 3) * 0.02;
    const [from, to] = [31 + (i % 4) * 5, 120];
    const w = 0.014 + (i % 3) * 0.006;
    const at = (r, t) => `${(50 + Math.cos(t) * r).toFixed(1)} ${(44 + Math.sin(t) * r).toFixed(1)}`;
    return `M${at(from, a)}L${at(to, a - w)}L${at(to, a + w)}z`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x.toFixed(2)} ${y.toFixed(2)} ${side.toFixed(2)} ${side.toFixed(2)}">
<clipPath id="c"><rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${corner}"/></clipPath><g clip-path="url(#c)">
<rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${corner}" fill="${INK}"/>
${ribs ? `<path d="${rays}" fill="${BLOOD}" opacity=".62"/>` : ""}
<g stroke="${INK}" stroke-width="${ribs ? 5 : 0}" paint-order="stroke" stroke-linejoin="round">
<path d="${HULL}" fill="${BONE}"/><path d="${EYE}" fill="${BLOOD}"/><path d="${LID}" fill="${BONE}"/></g>
${ribs ? `<path d="${RIBS}" fill="${INK}"/>` : ""}
<path d="${SLIT}" fill="${INK}"/>${ribs ? `<circle cx="44" cy="37" r="2.6" fill="${BONE}"/>` : ""}
<path d="${TEAR}" fill="${BLOOD}" stroke="${INK}" stroke-width="${ribs ? 2.4 : 0}" paint-order="stroke"/>
</g></svg>`;
};

const root = new URL("../", import.meta.url);
const small = svg({ room: 0.045, ribs: false, corner: 14 });
await writeFile(new URL("icone.svg", root), small);

const path = ["/opt/pw-browsers/chromium"].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: path });
const page = await browser.newPage();
for (const [name, size, how] of [
  ["icone-192.png", 192, { room: 0.1, corner: 22 }],
  ["icone-512.png", 512, { room: 0.1, corner: 22 }],
  // Android cuts this one as it likes: nothing that matters stands outside the middle circle.
  ["icone-ronde-512.png", 512, { room: 0.2 }],
  // Apple rounds the corners itself, and does not accept an empty one.
  ["icone-apple-180.png", 180, { room: 0.12 }],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(how)}`);
  await page.screenshot({ path: new URL(name, root).pathname, omitBackground: true });
}
await browser.close();
console.log("icone.svg, icone-192.png, icone-512.png, icone-ronde-512.png, icone-apple-180.png");
