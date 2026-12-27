/** The save: written at each place in the browser, and carried to another device by a code. */
import { OATHS, OATHS_MAX } from "./boosts.js";
import { buildOf, QUALITIES, QUALITY_MAX, SHARDS, toNext } from "./build.js";
import { FINE, LEVELS, plainFine } from "./levels.js";
import { clamp } from "./math.js";
import { NIGHTS, nightAt } from "./nights.js";
import { RANK_MAX, RITES } from "./rites.js";
import { ENDINGS, VOICES } from "./story.js";

/** Place of the save in the browser. */
const KEY = "rancune";

/** Shape of the save. It goes up when an older save must be converted. */
const SHAPE = 2;

/** Steps of a night: words of the evening, map, choice in front of the star. */
const STEPS = ["opening", "map", "verdict"];

/** A save that has not started. */
export const newSave = () => ({
  shape: SHAPE,
  started: false,
  /** Times the whole story has been played, the one in progress included. */
  cycle: 1,
  night: 1,
  hours: NIGHTS[0].hours,
  step: "opening",
  /** Place whose fight is won and whose choice remains to be made. */
  place: null,
  lives: null,
  grip: 0,
  ashes: 0,
  /** Places seen in this story, with the answer given: { "1.quay": 0 }. */
  done: {},
  flags: [],
  trust: { suri: 0, nova: 0, dorn: 0 },
  voices: [],
  endings: [],
  hero: {
    level: 1,
    xp: 0,
    points: 0,
    qualities: { power: 0, rate: 0, reflex: 0, will: 0 },
    owned: [],
    set: [],
    rites: {},
    worn: [null, null],
    pacts: {},
  },
  oaths: [],
  learned: { strike: 0, dodge: 0, rite: 0, set: 0 },
  best: { night: 1, chain: 0, combo: 0, kills: 0, falls: 0, saved: 0 },
  settings: { calm: false, shake: 1, music: 0.7, sound: 0.8, warned: false, level: "fair", fine: plainFine() },
  /** Version whose novelties have been read. */
  seen: "",
});

/**
 * A whole number between two bounds, or the default when the value is not one.
 * @param {unknown} v
 * @param {number} low
 * @param {number} high
 * @param {any} otherwise
 */
const whole = (v, low, high, otherwise) => (Number.isFinite(v) ? Math.round(clamp(v, low, high)) : otherwise);

/**
 * Known names of a list, each one once.
 * @param {unknown} list
 * @param {object} names
 */
const known = (list, names) => (Array.isArray(list) ? [...new Set(list)].filter((k) => Object.hasOwn(names, k)) : []);

/**
 * Turns a save of version 1 into the present shape. The hero stays whole; the night starts again at dusk,
 * since places and choices did not exist.
 * @param {any} old
 */
function convert(old) {
  const { hero = {}, settings = {} } = old;
  const rites = {};
  if (hero.owned?.includes?.("crown")) rites.crown = 1;
  if (hero.owned?.includes?.("veil")) rites.palm = 1;
  const pacts = {};
  for (const [n, choice] of Object.entries(hero.pacts || {})) if (NIGHTS[n - 1] && n < NIGHTS.length) pacts[NIGHTS[n - 1].star] = choice;
  return {
    ...old,
    shape: SHAPE,
    night: Math.min(NIGHTS.length, old.night || 1),
    hours: undefined,
    step: "opening",
    lives: null,
    // What a night of the first version was worth, so that nobody starts poor.
    ashes: 60 * Math.max(0, (Number(old.night) || 1) - 1),
    learned: { ...old.learned },
    hero: { ...hero, rites, worn: Object.keys(rites), pacts },
    settings: { ...settings, level: settings.gentle ? "tale" : "fair" },
  };
}

/**
 * Rebuilds a valid save from anything: a damaged file must never prevent from playing.
 * @param {any} from
 */
export function repair(from) {
  const s = newSave();
  if (!from || typeof from !== "object") return s;
  if (from.shape === 1) from = convert(from);
  // A field can be missing, null or of another kind: only objects are read.
  const [hero, learned, best, settings, trust, done] = ["hero", "learned", "best", "settings", "trust", "done"].map((k) =>
    from[k] && typeof from[k] === "object" ? from[k] : {},
  );
  s.started = from.started === true;
  s.cycle = whole(from.cycle, 1, 99, 1);
  s.night = whole(from.night, 1, NIGHTS.length, 1);
  const night = nightAt(s.night);
  s.hours = whole(from.hours, 0, night.hours + 3, night.hours);
  s.step = STEPS.includes(from.step) ? from.step : "opening";
  s.place = typeof from.place === "string" && Object.hasOwn(night.places, from.place) ? from.place : null;
  s.lives = from.lives === null || from.lives === undefined ? null : whole(from.lives, 1, 20, null);
  s.grip = Number.isFinite(from.grip) ? clamp(from.grip, 0, 95) : 0;
  s.ashes = whole(from.ashes, 0, 99999, 0);
  for (const [k, v] of Object.entries(done || {})) {
    const [n, id] = k.split(".");
    if (NIGHTS[n - 1] && Object.hasOwn(NIGHTS[n - 1].places, id)) s.done[k] = whole(v, -1, 9, -1);
  }
  if (Array.isArray(from.flags))
    s.flags = [...new Set(from.flags)].filter((f) => typeof f === "string" && /^[a-zA-Z]{1,20}$/.test(f)).slice(0, 80);
  for (const k of Object.keys(s.trust)) s.trust[k] = whole(trust?.[k], -5, 5, 0);
  s.voices = known(from.voices, VOICES);
  s.oaths = known(from.oaths, OATHS).slice(0, OATHS_MAX);
  s.endings = known(from.endings, ENDINGS);
  s.hero.level = whole(hero.level, 1, 99, 1);
  s.hero.xp = whole(hero.xp, 0, toNext(s.hero.level), 0);
  for (const k of Object.keys(QUALITIES)) s.hero.qualities[k] = whole(hero.qualities?.[k], 0, QUALITY_MAX, 0);
  // One point per level: spent and kept points can never exceed what the level gives.
  const spent = Object.values(s.hero.qualities).reduce((a, b) => a + b, 0);
  s.hero.points = whole(hero.points, 0, Math.max(0, s.hero.level - 1 - spent), 0);
  s.hero.owned = known(hero.owned, SHARDS);
  s.hero.set = known(hero.set, SHARDS)
    .filter((k) => s.hero.owned.includes(k))
    .slice(0, 3);
  for (const id of Object.keys(RITES)) if (hero.rites?.[id]) s.hero.rites[id] = whole(hero.rites[id], 1, RANK_MAX, 1);
  const worn = known(hero.worn, s.hero.rites);
  s.hero.worn = [0, 1].map((i) => (worn.includes(hero.worn?.[i]) ? hero.worn[i] : null));
  if (s.hero.worn[0] && s.hero.worn[0] === s.hero.worn[1]) s.hero.worn[1] = null;
  const stars = NIGHTS.map((n) => n.star);
  for (const [star, choice] of Object.entries(hero.pacts || {}))
    if (stars.includes(star) && ["devour", "soothe"].includes(choice)) s.hero.pacts[star] = choice;
  for (const k of Object.keys(s.learned)) s.learned[k] = whole(learned?.[k], 0, 99, 0);
  for (const k of Object.keys(s.best)) s.best[k] = whole(best?.[k], 0, 1e7, s.best[k]);
  for (const k of ["calm", "warned"]) s.settings[k] = settings[k] === true;
  for (const k of ["shake", "music", "sound"]) if (Number.isFinite(settings[k])) s.settings[k] = clamp(settings[k]);
  if (Object.hasOwn(LEVELS, settings.level ?? "")) s.settings.level = settings.level;
  for (const [k, f] of Object.entries(FINE))
    if (Number.isFinite(settings.fine?.[k])) s.settings.fine[k] = clamp(settings.fine[k], f.low, f.high);
  if (/^\d+\.\d+\.\d+$/.test(from.seen)) s.seen = from.seen;
  return s;
}

/** Reads the save. Private browsing or a closed frame can refuse access: the game then starts anew. */
export function load() {
  try {
    return repair(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return newSave();
  }
}

/**
 * Writes the save. Returns false when the browser refuses, so that the interface can say it.
 * @param {object} save
 */
export function store(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

/** Erases the save from this device. */
export function erase() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept: there is nothing to erase.
  }
}

/**
 * Small sum that detects a code copied with a mistake.
 * @param {string} text
 */
function sum(text) {
  let h = 0x811c9dc5;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36).padStart(7, "0");
}

/**
 * Code that carries the save to another device.
 * @param {object} save
 */
export function toCode(save) {
  const body = btoa(JSON.stringify(save)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  return `R${sum(body)}.${body}`;
}

/**
 * Save carried by a code, or null when the code is not whole.
 * @param {string} code
 */
export function fromCode(code) {
  const [, check, body] = code.replace(/\s+/g, "").match(/^R([0-9a-z]{7,})\.([\w-]+)$/) || [];
  if (!body || sum(body) !== check) return null;
  try {
    return repair(JSON.parse(atob(body.replaceAll("-", "+").replaceAll("_", "/"))));
  } catch {
    return null;
  }
}

/**
 * Gives experience and the levels it opens. Returns the number of levels gained.
 * @param {object} hero
 * @param {number} xp
 */
export function gain(hero, xp) {
  let levels = 0;
  hero.xp += Math.round(xp);
  while (hero.xp >= toNext(hero.level) && hero.level < 99) {
    hero.xp -= toNext(hero.level);
    hero.level++;
    hero.points++;
    levels++;
  }
  return levels;
}

/**
 * Ashes brought back from a fight: embers taken, people saved, then what the level and the oaths add.
 * @param {object} w
 */
export const harvest = (w) => Math.round((8 + w.tally.embers * 0.2 + w.tally.saved * 3) * w.reward);

/**
 * Writes what a fight leaves behind, won or lost.
 * @param {object} save
 * @param {object} w
 */
function record(save, w) {
  const { best } = save;
  Object.assign(best, {
    chain: Math.max(best.chain, w.tally.best),
    combo: Math.max(best.combo, w.tally.longest),
    kills: best.kills + w.tally.kills,
    saved: best.saved + w.tally.saved,
  });
}

/**
 * Ends a fight that was won. A place then waits for its choice, a star for its verdict.
 * @param {object} save
 * @param {object} w
 * @param {string | null} place null for the star
 */
export function win(save, w, place) {
  const levels = gain(save.hero, w.tally.xp);
  const ashes = harvest(w);
  record(save, w);
  save.ashes += ashes;
  save.grip = Math.round(w.grip);
  // One life comes back between two fights, all of them between two nights.
  save.lives = Math.min(
    (w.oaths.has("one") ? (save.lives ?? 99) : w.me.lives) + 1,
    buildOf(save.hero, save.settings.level, save.settings.fine).lives,
  );
  if (place) save.place = place;
  else save.step = "verdict";
  return { levels, ashes };
}

/**
 * Ends a fight that was lost: half of the experience stays, no hour is taken, Algol keeps her share.
 * @param {object} save
 * @param {object} w
 */
export function fall(save, w) {
  const levels = gain(save.hero, w.tally.xp / 2);
  record(save, w);
  save.best.falls++;
  save.lives = null;
  save.grip = Math.min(60, save.grip + 10);
  return { levels, ashes: 0 };
}
