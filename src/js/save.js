/** The save: written at each wave in the browser, and carried to another device by a code. */
import { buildOf, QUALITIES, QUALITY_MAX, SHARDS, toNext } from "./build.js";
import { clamp } from "./math.js";

/** Place of the save in the browser. */
const KEY = "rancune";

/** Shape of the save. It goes up when an older save must be converted. */
const SHAPE = 1;

/** A save that has not started. */
export const newSave = () => ({
  shape: SHAPE,
  started: false,
  night: 1,
  wave: 0,
  lives: null,
  grip: 0,
  /** Where the player is: before a wave, or in front of the choice. */
  step: "camp",
  hero: { level: 1, xp: 0, points: 0, qualities: { power: 0, rate: 0, reflex: 0, will: 0 }, owned: [], set: [], pacts: {} },
  learned: { strike: 0, dodge: 0 },
  best: { night: 1, chain: 0, combo: 0, kills: 0, falls: 0 },
  settings: { calm: false, shake: 1, music: 0.7, sound: 0.8, gentle: false, warned: false },
});

/**
 * A whole number between two bounds, or the default when the value is not one.
 * @param {unknown} v
 * @param {number} low
 * @param {number} high
 * @param {number} otherwise
 */
const whole = (v, low, high, otherwise) => (Number.isFinite(v) ? Math.round(clamp(v, low, high)) : otherwise);

/**
 * Rebuilds a valid save from anything: a damaged file must never prevent from playing.
 * @param {any} from
 */
export function repair(from) {
  const s = newSave();
  if (!from || typeof from !== "object") return s;
  const { hero = {}, learned = {}, best = {}, settings = {} } = from;
  s.started = from.started === true;
  s.night = whole(from.night, 1, 999, 1);
  s.wave = whole(from.wave, 0, 3, 0);
  s.lives = from.lives === null || from.lives === undefined ? null : whole(from.lives, 1, 20, null);
  s.grip = Number.isFinite(from.grip) ? clamp(from.grip, 0, 95) : 0;
  s.step = from.step === "verdict" ? "verdict" : "camp";
  s.hero.level = whole(hero.level, 1, 99, 1);
  s.hero.xp = whole(hero.xp, 0, toNext(s.hero.level), 0);
  for (const k of Object.keys(QUALITIES)) s.hero.qualities[k] = whole(hero.qualities?.[k], 0, QUALITY_MAX, 0);
  // One point per level: spent and kept points can never exceed what the level gives.
  const spent = Object.values(s.hero.qualities).reduce((a, b) => a + b, 0);
  s.hero.points = whole(hero.points, 0, Math.max(0, s.hero.level - 1 - spent), 0);
  const known = (list) => (Array.isArray(list) ? [...new Set(list)].filter((k) => Object.hasOwn(SHARDS, k)) : []);
  s.hero.owned = known(hero.owned);
  s.hero.set = known(hero.set)
    .filter((k) => s.hero.owned.includes(k))
    .slice(0, 3);
  for (const [night, choice] of Object.entries(hero.pacts || {}))
    if (/^\d+$/.test(night) && ["devour", "soothe"].includes(choice)) s.hero.pacts[night] = choice;
  for (const k of Object.keys(s.learned)) s.learned[k] = whole(learned[k], 0, 99, 0);
  for (const k of Object.keys(s.best)) s.best[k] = whole(best[k], 0, 1e7, s.best[k]);
  for (const k of ["calm", "gentle", "warned"]) s.settings[k] = settings[k] === true;
  for (const k of ["shake", "music", "sound"]) if (Number.isFinite(settings[k])) s.settings[k] = clamp(settings[k]);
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
 * Shards offered after a wave: three that the player does not have yet, always the same for a wave.
 * @param {object} save
 * @param {number} night
 * @param {number} wave
 */
export function offer(save, night, wave) {
  const left = Object.keys(SHARDS).filter((k) => !SHARDS[k].pact && !save.hero.owned.includes(k));
  const start = (night * 7 + wave * 3) % Math.max(1, left.length);
  return [...left.slice(start), ...left.slice(0, start)].slice(0, 3);
}

/**
 * Ends a wave that was won: rewards, then the next step.
 * @param {object} save
 * @param {object} w
 */
export function win(save, w) {
  const levels = gain(save.hero, w.tally.xp);
  const { best } = save;
  Object.assign(best, {
    chain: Math.max(best.chain, w.tally.best),
    combo: Math.max(best.combo, w.tally.longest),
    kills: best.kills + w.tally.kills,
  });
  save.grip = Math.round(w.grip);
  // One life comes back between two waves, all of them between two nights.
  save.lives = Math.min(w.me.lives + 1, buildOf({ ...save.hero, gentle: save.settings.gentle }).lives);
  if (save.wave === 3) save.step = "verdict";
  else save.wave++;
  return levels;
}

/**
 * Ends a wave that was lost: half of the experience stays, the wave starts again, Algol keeps her share.
 * @param {object} save
 * @param {object} w
 */
export function fall(save, w) {
  const levels = gain(save.hero, w.tally.xp / 2);
  save.best.falls++;
  save.best.kills += w.tally.kills;
  save.lives = null;
  save.grip = Math.min(60, save.grip + 10);
  return levels;
}

/**
 * Seals the choice made in front of a beaten star and opens the next night.
 * @param {object} save
 * @param {"devour" | "soothe"} choice
 */
export function decide(save, choice) {
  save.hero.pacts[save.night] = choice;
  const shard = choice === "devour" ? "crown" : "veil";
  if (!save.hero.owned.includes(shard)) {
    save.hero.owned.push(shard);
    if (save.hero.set.length < 3) save.hero.set.push(shard);
  } else if (choice === "devour") {
    // The crown is already ours: the next stars feed the level instead.
    save.hero.level++;
    save.hero.points++;
  }
  Object.assign(save, { night: save.night + 1, wave: 0, lives: null, grip: 0, step: "camp" });
  save.best.night = Math.max(save.best.night, save.night);
}
