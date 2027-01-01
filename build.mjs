/**
 * Bundles src/ into one autonomous page, locked with a hash-based CSP, then checks its weight.
 *
 * Models and fonts travel inside the page: it can be opened from a disk, a server or a frame. It never asks
 * anything from another site, unless site.json opens the synchronisation with the Drive of the player.
 */
import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { deflateRawSync, gzipSync } from "node:zlib";
import { columns, letters } from "./src/js/squeeze.js";

/** Heaviest page allowed, in bytes. Decided for this game on 30/12/2026: see docs/ACCESSIBILITE_SOBRIETE.md. */
const BUDGET = 7_500_000;

/** Oldest browsers served. */
const target = ["chrome111", "firefox115", "safari16.4"];

const { version } = JSON.parse(await readFile("package.json", "utf8"));
const journal = await readFile("CHANGELOG.md", "utf8");
const [, released] = journal.match(/^## (\d{2}\/\d{2}\/\d{4})/m);

/** The three latest changes, as the player reads them: titles in bold of the latest entry of the changelog. */
const news = [...journal.matchAll(/^- \*\*(.+?)\*\*/gm)]
  .slice(0, 3)
  .map(([, title]) => (title.startsWith("Algol") ? title : title[0].toLowerCase() + title.slice(1)))
  .join(", ")
  .replaceAll('"', "'");

/** Identifier of the site at Google, public by nature. Without it the page can speak to no other site. */
const { googleClientId: google } = JSON.parse(await readFile("site.json", "utf8"));
if (google && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(google)) throw new Error("site.json : googleClientId n'a pas la bonne forme.");

const js = await build({
  entryPoints: ["src/js/main.js"],
  bundle: true,
  minify: true,
  format: "iife",
  target,
  write: false,
  charset: "utf8",
  legalComments: "none",
});
const script = js.outputFiles[0].text.trim().replaceAll("</script", "<\\/script");

const css = await transform(await readFile("src/styles.css", "utf8"), { loader: "css", minify: true, target, charset: "utf8" });
let style = css.code.trim();
for (const [, file] of [...style.matchAll(/url\("?(fonts\/[\w.-]+)"?\)/g)])
  style = style.replace(
    new RegExp(`url\\("?${file.replaceAll(".", "\\.")}"?\\)`),
    `url(data:font/woff2;base64,${(await readFile(`src/${file}`)).toString("base64")})`,
  );

const hash = (s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
const csp = [
  "default-src 'none'",
  `script-src ${hash(script)}`,
  `style-src ${hash(style)}`,
  "font-src data:",
  "img-src data: 'self'",
  `connect-src 'self'${google ? " https://www.googleapis.com" : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

// The models travel folded: see src/js/squeeze.js.
const models = columns(new Uint8Array(await readFile("src/models/models.bin")));
const people = await readFile("src/models/people.bin");
const forge = columns(new Uint8Array(await readFile("src/models/forge.bin")));
const textures = await readFile("src/models/textures.bin");
const fold = (b) => `${b.length} ${letters(deflateRawSync(b, { level: 9 }))}`;
const template = (await readFile("src/index.html", "utf8")).replace(/\n\s*/g, "\n");
// Function replacements: the bundle may contain "$&"-like sequences.
const html = template
  .replace("__VERSION__", `${version} du ${released}`)
  .replace("__NEWS__", () => news)
  .replace("__GOOGLE__", () => google)
  .replace("__ICON__", (await readFile("icone.svg")).toString("base64"))
  .replace("__CSP__", () => csp)
  .replace("__CSS__", () => style)
  .replace("__MODELS__", () => fold(models))
  .replace("__PEOPLE__", () => fold(people))
  .replace("__FORGE__", () => fold(forge))
  .replace("__TEXTURES__", () => letters(textures))
  .replace("__JS__", () => script);
const bytes = Buffer.byteLength(html);
if (bytes > BUDGET) throw new Error(`Budget de poids dépassé : ${bytes} octets pour ${BUDGET} au plus.`);
await writeFile("index.html", html);
console.log(`index.html: ${bytes} octets, ${gzipSync(html).length} compressés`);
