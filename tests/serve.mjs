/** Small server for the game: `npm start` to play, and the ground of the browser tests. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

/** Files a site would serve, with their types. Nothing else leaves the folder. */
const TYPES = {
  "index.html": "text/html; charset=utf-8",
  "sw.js": "text/javascript",
  "rancune.webmanifest": "application/manifest+json",
  "icone.svg": "image/svg+xml",
  "icone-192.png": "image/png",
  "icone-512.png": "image/png",
  "icone-ronde-512.png": "image/png",
  "icone-apple-180.png": "image/png",
  "docs/images/accueil.jpg": "image/jpeg",
  "docs/images/combat.jpg": "image/jpeg",
};

/**
 * Starts the server.
 * @param {number} port 0 for any free one
 * @param {(page: string) => string} change what the site serves instead of the page, to play an update
 */
export async function serve(port = 0, change = (page) => page) {
  const server = createServer(async (q, r) => {
    const name = q.url.split("?")[0].slice(1) || "index.html";
    if (!Object.hasOwn(TYPES, name)) return r.writeHead(404).end();
    const body = await readFile(new URL(`../${name}`, import.meta.url));
    r.writeHead(200, { "content-type": TYPES[name] }).end(name === "index.html" ? change(body.toString()) : body);
  });
  await new Promise((done) => server.listen(port, "127.0.0.1", done));
  return { url: `http://localhost:${server.address().port}/`, stop: () => (server.closeAllConnections(), server.close()) };
}

if (process.argv[1] === import.meta.filename) console.log(`R4NCūN3 : ${(await serve(8080)).url}`);
