/**
 * Keeps a copy of the game to play without a network.
 *
 * The network comes first, the copy takes over after two and a half seconds or when there is none.
 */
const NAME = "rancune";
/** Everything the game needs. The page carries its models, its fonts and its music. */
const FILES = ["./", "rancune.webmanifest", "icone.svg", "icone-192.png", "icone-512.png", "icone-ronde-512.png", "icone-apple-180.png"];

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

/** Tells a page which version the site serves now, or which copy is kept when there is no network. */
self.addEventListener("message", (e) => {
  if (e.data !== "version") return;
  const read = async () => {
    const answer = await fetch("./", { cache: "no-cache" });
    if (!answer.ok) throw new Error("unusable answer");
    const text = await answer.clone().text();
    const [, version, news] = text.match(/<meta name="version" content="([^"]+)" data-news="([^"]*)">/) || [];
    // The new page is kept at once: choosing to update then takes no time.
    if (version && text.trimEnd().endsWith("</html>")) await caches.open(NAME).then((c) => c.put("./", answer));
    return { version, news };
  };
  e.waitUntil(
    read().then(
      (found) => e.source.postMessage(found),
      () => e.source.postMessage({}),
    ),
  );
});
