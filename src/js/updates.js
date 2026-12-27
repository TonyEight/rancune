/**
 * Version of the page: what it brings, whether a newer one is online, and how to take it.
 *
 * Same behaviour as Smart Moula: the page never changes on its own during a game. It asks its site at most
 * every ten minutes, says when something newer exists, and waits for the player to choose.
 */
import { $, h } from "./dom.js";

/** Shortest time between two automatic questions. */
const CHECK_MS = 600_000;

/** Longest wait for the answer of the site. */
const PATIENCE_MS = 8000;

/** Description of this page, written by the build. */
const about = $("meta[name=version]");

/** Number and date of this page: "2.0.0 du 27/12/2026". */
export const VERSION = about.content;

/** Latest changes of this page. */
export const NEWS = about.dataset.news;

/** Number alone. */
export const NUMBER = VERSION.split(" ")[0];

/** newer: version found online with its changes, or null. change: called when it is found. */
export const state = { newer: null, change: () => {} };

/** Instant of the last question. */
let asked = 0;

/** Gives the answer to whoever asked last. */
let answer = () => {};

/**
 * Whether a version comes after another one. Numbers are compared as numbers: 2.10 comes after 2.9.
 * @param {string} a
 * @param {string} b
 */
export const isAfter = (a, b) => a.localeCompare(b, "fr", { numeric: true }) > 0;

/**
 * Asks the site which version it serves. Resolves with false when it did not answer.
 * @param {boolean} [now] even if the last question is recent
 */
export const ask = (now = false) =>
  new Promise((done) => {
    const helper = navigator.serviceWorker?.controller;
    if (!helper || (!now && Date.now() - asked < CHECK_MS)) return done(false);
    asked = Date.now();
    const late = setTimeout(() => done(false), PATIENCE_MS);
    answer = (ok) => (clearTimeout(late), done(ok));
    helper.postMessage("version");
  });

/** Loads the new version. The game is written at each place: nothing is lost. */
export function update() {
  remember(NUMBER);
  location.reload();
}

/**
 * Keeps the version that is being left, to say afterwards that the change is done.
 * @param {string} number
 */
function remember(number) {
  try {
    sessionStorage.setItem("rancune:from", number);
  } catch {
    // Without storage the page reloads all the same, it only stays silent about it.
  }
}

/** True once, after an update that did change the version. */
export function justUpdated() {
  try {
    const from = sessionStorage.getItem("rancune:from");
    sessionStorage.removeItem("rancune:from");
    return Boolean(from) && from !== NUMBER;
  } catch {
    return false;
  }
}

/**
 * Keeps a copy of the game for playing without a network, when it is served by a site of its own.
 * Opened from a disk or inside another page, there is nothing to install and nothing to ask.
 */
export function install() {
  if (location.protocol !== "https:" && location.hostname !== "localhost") return;
  if (window.top !== window || !navigator.serviceWorker || !$("html").dataset.site) return;
  document.head.append(
    h("link", { rel: "manifest", href: "rancune.webmanifest" }),
    h("link", { rel: "apple-touch-icon", href: "icone-192.png" }),
  );
  navigator.serviceWorker.addEventListener("message", (e) => {
    const { version, news } = e.data || {};
    answer(Boolean(version));
    if (!version || !isAfter(version, VERSION)) return;
    const first = !state.newer;
    state.newer = { version: version.split(" ")[0], news };
    if (first) state.change();
  });
  navigator.serviceWorker
    .register("sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => ask())
    .catch(() => {});
}
