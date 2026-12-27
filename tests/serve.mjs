/** Small server for the game: `npm start` to play, and the ground of the browser tests. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

/** Files a site would serve, with their types. Nothing else leaves the folder. */
const TYPES = {
  "index.html": "text/html; charset=utf-8",
  "sw.js": "text/javascript",
  "rancune.webmanifest": "application/manifest+json",
  "icone-192.png": "image/png",
  "icone-512.png": "image/png",
};

/**
 * Starts the server.
 * @param {number} port 0 for any free one
 */
export async function serve(port = 0) {
  const server = createServer(async (q, r) => {
    const name = q.url.split("?")[0].slice(1) || "index.html";
    if (!Object.hasOwn(TYPES, name)) return r.writeHead(404).end();
    r.writeHead(200, { "content-type": TYPES[name] }).end(await readFile(new URL(`../${name}`, import.meta.url)));
  });
  await new Promise((done) => server.listen(port, "127.0.0.1", done));
  return { url: `http://localhost:${server.address().port}/`, stop: () => (server.closeAllConnections(), server.close()) };
}

if (process.argv[1] === import.meta.filename) console.log(`Rancune : ${(await serve(8080)).url}`);
