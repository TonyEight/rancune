/**
 * Second home of the save, inside the browser: a mirror of the game in IndexedDB, and the games that were
 * replaced by another one.
 *
 * localStorage stays the first home, because it can be written at the very moment a page closes. The mirror
 * survives when a browser empties the first one, and nothing is ever overwritten without leaving a copy.
 */

/** Name of the base. */
const NAME = "rancune";
/** Its only shelf. */
const STORE = "saves";

/** Replaced games kept. */
const OLD = 3;

/** Opens the store. Resolves with null when the browser has none, or refuses. */
const opened = () =>
  new Promise((done) => {
    try {
      const ask = indexedDB.open(NAME, 1);
      ask.onupgradeneeded = () => ask.result.createObjectStore(STORE);
      ask.onsuccess = () => done(ask.result);
      ask.onerror = ask.onblocked = () => done(null);
    } catch {
      done(null);
    }
  });

/**
 * One order given to the store. Resolves with its result, or with undefined when it failed.
 * @param {"readonly" | "readwrite"} mode
 * @param {(store: IDBObjectStore) => IDBRequest} order
 */
async function act(mode, order) {
  const base = await opened();
  if (!base) return undefined;
  return new Promise((done) => {
    try {
      const deal = base.transaction(STORE, mode);
      const ask = order(deal.objectStore(STORE));
      deal.oncomplete = () => done(ask.result);
      deal.onerror = deal.onabort = () => done(undefined);
    } catch {
      done(undefined);
    }
  }).finally(() => base.close());
}

/** The mirror, as it was written, or undefined. */
export const reflection = () => act("readonly", (s) => s.get("now"));

/**
 * Writes the mirror.
 * @param {object} save
 */
export const mirror = (save) => act("readwrite", (s) => s.put(JSON.parse(JSON.stringify(save)), "now"));

/** Games replaced by another one, the latest first. */
export const replaced = async () => (await act("readonly", (s) => s.get("old"))) ?? [];

/**
 * Puts aside a game that is about to be replaced.
 * @param {object} save
 */
export async function putAside(save) {
  if (!save.started) return;
  const kept = [JSON.parse(JSON.stringify(save)), ...(await replaced())].slice(0, OLD);
  await act("readwrite", (s) => s.put(kept, "old"));
}

/**
 * Keeps something beside the save: a plate, or the pictures of a night.
 * @param {string} key
 * @param {any} value
 */
export const shelve = (key, value) => act("readwrite", (s) => s.put(value, key));

/**
 * What was kept under a name, or undefined.
 * @param {string} key
 */
export const shelved = (key) => act("readonly", (s) => s.get(key));

/**
 * Forgets what was kept under some names.
 * @param {(key: string) => boolean} which
 */
export async function unshelve(which) {
  for (const key of (await act("readonly", (s) => s.getAllKeys())) ?? [])
    if (typeof key === "string" && which(key)) await act("readwrite", (s) => s.delete(key));
}

/** Empties everything. */
export const empty = () => act("readwrite", (s) => s.clear());

/** Asks the browser not to clean this site when it lacks room. Resolves with true when it agrees. */
export async function lasting() {
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}
