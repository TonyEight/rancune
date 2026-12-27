/**
 * Keeps a copy of the game to play without a network.
 *
 * The network comes first, the copy takes over after two and a half seconds or when there is none.
 */
const NAME = "rancune";
/** Everything the game needs. The page carries its models, its fonts and its music. */
const FILES = ["./", "rancune.webmanifest", "icone-192.png", "icone-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const path = e.request.url.split(/[?#]/)[0].replace(self.registration.scope, "");
  const page = path === "" || path === "index.html";
  if (e.request.method !== "GET" || (!page && !FILES.includes(path))) return;
  const key = page ? "./" : e.request;
  const copy = () => caches.open(NAME).then((c) => c.match(key, { ignoreSearch: true }));
  const network = fetch(e.request).then(async (r) => {
    if (!r.ok) throw new Error("unusable answer");
    const kept = r.clone();
    // A page cut in the middle must never replace the copy.
    if (page && !(await r.clone().text()).trimEnd().endsWith("</html>")) throw new Error("incomplete page");
    e.waitUntil(
      caches
        .open(NAME)
        .then((c) => c.put(key, kept))
        .catch(() => {}),
    );
    return r;
  });
  const late = new Promise((done) => setTimeout(done, 2500)).then(copy).then((r) => r || network);
  e.respondWith(Promise.race([network, late]).catch(async () => (await copy()) || Response.error()));
});
