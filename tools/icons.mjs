/**
 * Draws the icons of the game from src/js/mark.js: the tab, the phone, the round one that Android cuts.
 *
 *   node tools/icons.mjs
 */
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { EYE, FIBRES, HULL, LID, SLIT, SPARK } from "../src/js/mark.js";

const [INK, BONE, BLOOD] = ["#070708", "#ece4d5", "#cc1213"];

/**
 * The mark on its ground: a red sky cut by the rays of a star that dies, seen from the quay.
 * @param {{ room: number, fine?: boolean, corner?: number }} how room: empty share around the letter
 */
const svg = ({ room, fine = true, corner = 0 }) => {
  const side = 152 / (1 - room * 2);
  const [x, y] = [37.5 - side / 2, 53 - side / 2];
  const rays = Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2 + (i % 3) * 0.03;
    const [from, to] = [44 + (i % 4) * 7, 190];
    const w = 0.018 + (i % 3) * 0.012;
    const at = (r, t) => `${(37.5 + Math.cos(t) * r).toFixed(1)} ${(50 + Math.sin(t) * r).toFixed(1)}`;
    return `M${at(from, a)}L${at(to, a - w)}L${at(to, a + w)}z`;
  }).join("");
  const letter = HULL + LID;
  const border = (color, width) =>
    `<path d="${letter}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="miter" stroke-miterlimit="3"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x.toFixed(2)} ${y.toFixed(2)} ${side.toFixed(2)} ${side.toFixed(2)}">
<clipPath id="c"><rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${corner}"/></clipPath>
<linearGradient id="b" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="122"><stop offset="0" stop-color="#0a090b"/><stop offset=".5" stop-color="#2a0708"/><stop offset="1" stop-color="${BLOOD}"/></linearGradient>
<g clip-path="url(#c)"><rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${corner}" fill="${fine ? "#8e0d10" : INK}"/>
${fine ? `<path d="${rays}" fill="${INK}" opacity=".8"/>` : ""}
${border(INK, fine ? 20 : 0)}<path d="${EYE}" fill="#e01a18" stroke="${INK}" stroke-width="4"/>
${fine ? `<path d="${FIBRES}" fill="#ff9a5c"/>` : ""}<path d="${SLIT}" fill="${INK}"/>${fine ? `<path d="${SPARK}" fill="#fff6e6"/>` : ""}
${border(BONE, fine ? 9 : 13)}<path d="${letter}" fill="${fine ? "url(#b)" : BONE}"/>
</g></svg>`;
};

const root = new URL("../", import.meta.url);
const small = svg({ room: 0.02, fine: false, corner: 24 });
await writeFile(new URL("icone.svg", root), small);

const path = ["/opt/pw-browsers/chromium"].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: path });
const page = await browser.newPage();
for (const [name, size, how] of [
  ["icone-192.png", 192, { room: 0.05, corner: 34 }],
  ["icone-512.png", 512, { room: 0.05, corner: 34 }],
  // Android cuts this one as it likes: nothing that matters stands outside the middle circle.
  ["icone-ronde-512.png", 512, { room: 0.17 }],
  // Apple rounds the corners itself, and does not accept an empty one.
  ["icone-apple-180.png", 180, { room: 0.07 }],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(how)}`);
  await page.screenshot({ path: new URL(name, root).pathname, omitBackground: true });
}
await browser.close();
console.log("icone.svg, icone-192.png, icone-512.png, icone-ronde-512.png, icone-apple-180.png");
