/**
 * Synchronisation with the Google Drive of the player, straight from the browser: no server in between.
 *
 * It only exists on a site that carries its own Google identifier (see docs/MISE_EN_LIGNE.md). The game can
 * open nothing but its own hidden folder. Google lends the access for an hour and gives no way to prolong it
 * without a server: afterwards, one touch asks again.
 */
import { fromCode, toCode } from "./save.js";

/** Identifier of the site at Google, written by the build. Empty: no synchronisation, and no address allowed. */
export const CLIENT = document.documentElement.dataset.google || "";

/** Page of Google where the player says yes. */
const ASK = "https://accounts.google.com/o/oauth2/v2/auth";
/** Where files are listed and read. */
const FILES = "https://www.googleapis.com/drive/v3/files";
/** Where files are written. */
const SEND = "https://www.googleapis.com/upload/drive/v3/files";
/** The narrowest right there is: the hidden folder of this game, nothing else. */
const RIGHT = "https://www.googleapis.com/auth/drive.appdata";

/** Name of the only file, in the hidden folder of the game. */
const FILE = "rancune.txt";

/** What this device remembers: whether it is linked, and the game that both sides had in common last time. */
const LINK = "rancune:drive";

/** What the tab remembers: the access lent by Google. */
const LOAN = "rancune:drive:access";

/** The word that proves an answer is ours. */
const WORD = "rancune:drive:word";

/**
 * Reads something remembered, or null.
 * @param {Storage} where
 * @param {string} key
 */
const read = (where, key) => {
  try {
    return JSON.parse(where.getItem(key));
  } catch {
    return null;
  }
};

/** Whether this device is linked to a Drive. */
export const linked = () => Boolean(CLIENT && read(localStorage, LINK));

/** Whether Google still lends the access. */
export const lent = () => (read(sessionStorage, LOAN)?.until ?? 0) > Date.now();

/** Address where Google sends the player back. It must be declared word for word at Google. */
const home = () => location.href.split(/[?#]/)[0];

/** Leaves for the page of Google, which comes back here with the access. */
export function connect() {
  const word = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, "0")).join("");
  sessionStorage.setItem(WORD, JSON.stringify(word));
  const ask = new URLSearchParams({ client_id: CLIENT, redirect_uri: home(), response_type: "token", scope: RIGHT, state: word });
  location.assign(`${ASK}?${ask}`);
}

/**
 * Receives the answer of Google, written in the address, and wipes it at once.
 * @returns {"ok" | "refused" | null} null when this opening is an ordinary one
 */
export function comeBack() {
  if (!CLIENT || !/[#&](access_token|error)=/.test(location.hash)) return null;
  const said = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", home());
  const word = read(sessionStorage, WORD);
  sessionStorage.removeItem(WORD);
  if (!word || said.get("state") !== word || !said.get("access_token")) return "refused";
  // The player can untick the right on the page of Google: without it nothing can be written.
  if (!(said.get("scope") || "").split(" ").includes(RIGHT)) return "refused";
  // A minute less than promised, so that a sending never starts with an access that ends.
  const until = Date.now() + (Number(said.get("expires_in")) - 60) * 1000;
  sessionStorage.setItem(LOAN, JSON.stringify({ token: said.get("access_token"), until }));
  if (!linked()) localStorage.setItem(LINK, JSON.stringify({ base: 0 }));
  return "ok";
}

/** Forgets the link on this device. The file stays in the Drive for the other devices. */
export function unlink() {
  localStorage.removeItem(LINK);
  sessionStorage.removeItem(LOAN);
}

/**
 * Speaks to Drive.
 * @param {string} url
 * @param {object} how
 */
async function call(url, how = {}) {
  const answer = await fetch(url, {
    ...how,
    headers: { ...how.headers, authorization: `Bearer ${read(sessionStorage, LOAN)?.token}` },
  });
  if (answer.status === 401) sessionStorage.removeItem(LOAN);
  if (!answer.ok) throw new Error(`Drive answered ${answer.status}`);
  return answer;
}

/** The file kept in the Drive: its identifier and the game it holds, or null. */
async function distant() {
  const ask = new URLSearchParams({ spaces: "appDataFolder", q: `name='${FILE}'`, orderBy: "modifiedTime desc", fields: "files(id)" });
  const { files = [] } = await (await call(`${FILES}?${ask}`)).json();
  if (!files.length) return null;
  const text = await (await call(`${FILES}/${files[0].id}?alt=media`)).text();
  return { id: files[0].id, save: fromCode(text) };
}

/**
 * Writes the game in the Drive.
 * @param {object} save
 * @param {string | undefined} id file to replace, when there is one
 */
async function send(save, id) {
  if (id) await call(`${SEND}/${id}?uploadType=media`, { method: "PATCH", headers: { "content-type": "text/plain" }, body: toCode(save) });
  else {
    const edge = "rancune-edge";
    const about = JSON.stringify({ name: FILE, parents: ["appDataFolder"] });
    const body = `--${edge}\r\ncontent-type: application/json\r\n\r\n${about}\r\n--${edge}\r\ncontent-type: text/plain\r\n\r\n${toCode(save)}\r\n--${edge}--`;
    await call(`${SEND}?uploadType=multipart`, {
      method: "POST",
      headers: { "content-type": `multipart/related; boundary=${edge}` },
      body,
    });
  }
  localStorage.setItem(LINK, JSON.stringify({ base: save.at }));
}

/**
 * What to do with two copies of the game. base: writing that both had in common last time.
 * @param {{ at: number, started: boolean }} here
 * @param {{ at: number } | null} there
 * @param {number} base
 * @returns {"same" | "send" | "take" | "ask"}
 */
export function settleCopies(here, there, base) {
  if (!there) return "send";
  if (there.at === here.at) return "same";
  if (!here.started) return "take";
  if (there.at === base) return "send";
  if (here.at === base) return "take";
  return "ask";
}

/**
 * Brings both sides together.
 * @param {object} save
 * @param {(there: object) => Promise<"here" | "there" | null>} ask asked when both sides moved on
 * @returns {Promise<{ done: "same" | "sent" | "none" } | { done: "taken", save: object }>}
 */
export async function sync(save, ask) {
  const there = await distant();
  let what = settleCopies(save, there?.save, read(localStorage, LINK)?.base ?? 0);
  if (what === "ask") what = { here: "send", there: "take" }[await ask(there.save)] ?? "none";
  if (what === "none") return { done: "none" };
  if (what === "send") await send(save, there?.id);
  if (what === "send") return { done: "sent" };
  localStorage.setItem(LINK, JSON.stringify({ base: there.save.at }));
  return what === "take" ? { done: "taken", save: there.save } : { done: "same" };
}
