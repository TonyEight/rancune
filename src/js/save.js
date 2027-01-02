/** The save: written at each place in the browser, and carried to another device by a file, a text or a Drive. */
import { KEPT, mendPhotos, mendState } from "./reopen.js";
import { mendLost, mendSold } from "./losses.js";
import { mendMissed } from "./calls.js";
import { FORMS } from "./arms.js";
import { OATHS, OATHS_MAX } from "./boosts.js";
import { buildOf, QUALITIES, QUALITY_MAX, SHARDS, toNext } from "./build.js";
import { mendDaily, newRecord } from "./daily.js";
import { SHELF } from "./fate.js";
import { coatsOf, FEATS } from "./feats.js";
import { FINE, FLOW, LEVELS, plainFine, TOUCHY } from "./levels.js";
import { clamp } from "./math.js";
import { NIGHTS, nightAt } from "./nights.js";
import { RANKS } from "./ranks.js";
import { RANK_MAX, RITES } from "./rites.js";
import { SPOILS } from "./spoils.js";
import { GRAFTS, LIMBS } from "./limbs.js";
import { ENDINGS, PROLOGUE, VOICES } from "./story.js";
import { STYLES } from "./styles.js";
import { mendCrossing, newLog } from "./crossing.js";
import { mendLog, mendRun, noBest, open as openSurvival, PERKS, pilotsOf } from "./survival.js";

/** Place of the save in the browser. */
const KEY = "rancune";

/** Shape of the save. It goes up when an older save must be converted. */
const SHAPE = 5;

/** Wounds that the hull can show. */
const SCARS = 99;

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
  /** Pieces of the beginning already told. */
  told: 0,
  /** Place whose fight is won and whose choice remains to be made. */
  place: null,
  lives: null,
  grip: 0,
  /** Wounds of this night: the hull keeps them until morning. */
  scars: 0,
  ashes: 0,
  /** Places seen in this story, with the answer given: { "1.quay": 0 }. */
  done: {},
  flags: [],
  trust: { suri: 0, nova: 0, dorn: 0 },
  voices: [],
  /** Names already known when the story in progress began: the book needs them to tell it again. */
  known: [],
  /** Falls in each place of this story: { "1.quay": 2 }. */
  trips: {},
  endings: [],
  /** Finished stories, the oldest first, kept to be read again. */
  shelf: [],
  /** Seconds played: in this story, then in all. */
  time: { story: 0, all: 0 },
  /** Instant of the last writing, to know which of two copies is the latest. */
  at: 0,
  hero: {
    level: 1,
    xp: 0,
    points: 0,
    qualities: { power: 0, rate: 0, reflex: 0, will: 0 },
    owned: [],
    set: [],
    /** Rites known, then the two that are worn and the rank of each of the two places. */
    rites: {},
    worn: [null, null],
    slots: [1, 1],
    pacts: {},
    /** The two evolutions of the needles, once chosen. */
    forms: [null, null],
  },
  oaths: [],
  /** Spoils already taken once: the notebook only shows those. */
  found: [],
  grafts: [],
  learned: {
    strike: 0,
    pierce: 0,
    counter: 0,
    charge: 0,
    rite: 0,
    set: 0,
    spoil: 0,
    graft: 0,
    ally: 0,
    accord: 0,
    breath: 0,
    arena: 0,
    /** Times the multiplier of the points has been explained. */
    times: 0,
    /** Times the thumb that stays on a rite has been explained. */
    rest: 0,
    dark: 0,
    /** Times a sky of the player has fallen. */
    fury: 0,
    /** Times the grazed shots, the reins of the beast and the two ways along a star have been explained. */
    graze: 0,
    reins: 0,
    ways: 0,
    /** Times the ferry has explained an attack, then somebody in the water, and whether its rules were opened. */
    raid: 0,
    swim: 0,
    ferry: 0,
    /** Times each gesture between two fights has been explained. */
    calls: 0,
    light: 0,
    signal: 0,
    carry: 0,
    flee: 0,
  },
  best: { night: 1, chain: 0, combo: 0, kills: 0, falls: 0, saved: 0 },
  settings: {
    calm: false,
    shake: 1,
    music: 0.7,
    /** Band that plays the music: see styles.js. */
    band: "first",
    sound: 0.8,
    buzz: true,
    text: 1,
    pace: 1,
    /** Speed of the fights. */
    flow: 1,
    /** Sensitivity for each way to play. */
    reach: { touch: 1, mouse: 1, keys: 1 },
    /** Touch screen: side of the rites and of the eye. */
    side: "left",
    warned: false,
    home: true,
    level: "fair",
    fine: plainFine(),
  },
  /** Price paid to Algol: memories sold and the night of each, night of her loan, of the last fall, of her last offer. */
  sold: {},
  lent: 0,
  fell: 0,
  tempted: 0,
  /** Places where the night ended without the player: ["2.tunnel"]. */
  lost: [],
  /** Calls of this story left without an answer: ["1.market"]. */
  missed: [],
  /** What those who were helped lend until the morning: reinforcements of the survival. */
  aids: [],
  /** Number of the story in progress, which its plates bear. 0 for those begun before version 5. */
  tale: 0,
  /** Photograph of each night of the story in progress, those of the last finished one, and the story that waits. */
  photos: {},
  past: null,
  aside: null,
  /** Stories put aside by whoever has started again: see reopen.js. */
  waiting: [],
  /** Where to start again after a defeat: { where: "1.quay", act: 1, lost: [] }, or null. */
  again: null,
  /** The crossings: names brought back, people who still wait, pairs, night in progress. See crossing.js. */
  crossing: newLog(),
  /** The survival: records by level, attempt in progress, what the ship wears there, attempts finished, the last ones. */
  survival: { best: {}, run: null, kit: null, runs: 0, dawns: 0, level: null, log: [] },
  /** Best rank of each fight, whatever the story: { "1.quay": "B" }. */
  ranks: {},
  /** Feats done, and the challenge of the day. */
  feats: [],
  daily: newRecord(),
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

/** Hours of the nights of version 2, and what each one gained since. */
const GAINED = [2, 3, 3, 3, 3];

/**
 * Turns a save of version 2 into the present shape. The night in progress receives the hours added since.
 * @param {any} old
 */
const lengthen = (old) => ({
  ...old,
  shape: SHAPE,
  hours: Number.isFinite(old.hours) ? old.hours + (GAINED[old.night - 1] ?? 0) : undefined,
});

/**
 * Places written in a list of answers, when they exist.
 * @param {any} from
 * @param {number} low
 * @param {number} high
 * @param {boolean} [stars] whether stars count as places
 */
function placed(from, low, high, stars = false) {
  const out = {};
  for (const [k, v] of Object.entries(from && typeof from === "object" ? from : {})) {
    const [n, id] = k.split(".");
    const night = NIGHTS[n - 1];
    if (night && (Object.hasOwn(night.places, id) || (stars && id === night.star))) out[k] = whole(v, low, high, low);
  }
  return out;
}

/**
 * Choices made in front of the stars, when both exist.
 * @param {any} from
 */
const sealed = (from) =>
  Object.fromEntries(
    Object.entries(from && typeof from === "object" ? from : {}).filter(
      ([star, choice]) => NIGHTS.slice(0, 4).some((n) => n.star === star) && ["devour", "soothe"].includes(choice),
    ),
  );

/**
 * Rebuilds a valid save from anything: a damaged file must never prevent from playing.
 * @param {any} from
 */
export function repair(from) {
  const s = newSave();
  if (!from || typeof from !== "object") return s;
  if (from.shape === 1) from = convert(from);
  if (from.shape === 2) from = lengthen(from);
  // Shape 3 only lacked what the survival and the acts keep, shape 4 the ranks, the feats, the challenge of the day and
  // the forms of the weapon: their defaults are right, and what is due is offered at the next map.
  // A field can be missing, null or of another kind: only objects are read.
  const [hero, learned, best, settings, trust, time] = ["hero", "learned", "best", "settings", "trust", "time"].map((k) =>
    from[k] && typeof from[k] === "object" ? from[k] : {},
  );
  s.started = from.started === true;
  // Before the pieces existed, whoever had started had heard everything.
  s.told = whole(from.told, 0, PROLOGUE.length, s.started ? PROLOGUE.length : 0);
  s.found = known(from.found, SPOILS);
  s.grafts = known(from.grafts, GRAFTS);
  s.cycle = whole(from.cycle, 1, 99, 1);
  s.night = whole(from.night, 1, NIGHTS.length, 1);
  const night = nightAt(s.night);
  s.hours = whole(from.hours, 0, night.hours + 5, night.hours);
  s.step = STEPS.includes(from.step) ? from.step : "opening";
  s.place = typeof from.place === "string" && Object.hasOwn(night.places, from.place) ? from.place : null;
  s.lives = from.lives === null || from.lives === undefined ? null : whole(from.lives, 1, 20, null);
  s.grip = Number.isFinite(from.grip) ? clamp(from.grip, 0, 95) : 0;
  s.scars = whole(from.scars, 0, SCARS, 0);
  s.ashes = whole(from.ashes, 0, 99999, 0);
  s.done = placed(from.done, -1, 9);
  s.trips = placed(from.trips, 0, 99, true);
  s.sold = mendSold(from.sold);
  for (const k of ["lent", "fell", "tempted"]) s[k] = whole(from[k], 0, NIGHTS.length, 0);
  s.lost = mendLost(from.lost);
  s.missed = mendMissed(from.missed);
  s.aids = (Array.isArray(from.aids) ? from.aids : []).filter((k) => typeof k === "string" && Object.hasOwn(PERKS, k)).slice(0, 9);
  s.known = known(from.known, VOICES);
  for (const k of Object.keys(s.time)) s.time[k] = whole(time[k], 0, 1e8, 0);
  s.at = whole(from.at, 0, 1e14, 0);
  if (Array.isArray(from.shelf))
    s.shelf = from.shelf
      .filter((b) => b && typeof b === "object" && Object.hasOwn(ENDINGS, b.end))
      .slice(-SHELF)
      .map((b) => ({
        end: b.end,
        cycle: whole(b.cycle, 1, 99, 1),
        night: whole(b.night, 1, NIGHTS.length, NIGHTS.length),
        done: placed(b.done, -1, 9),
        trips: placed(b.trips, 0, 99, true),
        lost: mendLost(b.lost),
        missed: mendMissed(b.missed),
        pacts: sealed(b.pacts),
        known: known(b.known, VOICES),
        level: Object.hasOwn(LEVELS, b.level ?? "") ? b.level : "fair",
        time: whole(b.time, 0, 1e8, 0),
        tale: whole(b.tale, 0, 1e14, 0),
      }));
  s.tale = whole(from.tale, 0, 1e14, 0);
  s.photos = mendPhotos(from.photos, repair);
  const { past, aside } = from;
  if (past && typeof past === "object") s.past = { photos: mendPhotos(past.photos, repair), tale: whole(past.tale, 0, 1e14, 0) };
  if (aside?.state && typeof aside.state === "object")
    s.aside = {
      state: mendState(aside.state, repair),
      photos: mendPhotos(aside.photos, repair),
      time: whole(aside.time, 0, 1e8, 0),
      tale: whole(aside.tale, 0, 1e14, 0),
    };
  if (Array.isArray(from.waiting))
    s.waiting = from.waiting
      .filter((w) => w?.state && typeof w.state === "object")
      .slice(-KEPT)
      .map((w) => ({
        state: mendState(w.state, repair),
        photos: mendPhotos(w.photos, repair),
        time: whole(w.time, 0, 1e8, 0),
        tale: whole(w.tale, 0, 1e14, 0),
        told: whole(w.told, 0, 4, 4),
      }));
  if (Array.isArray(from.flags))
    s.flags = [...new Set(from.flags)].filter((f) => typeof f === "string" && /^[a-zA-Z]{1,20}$/.test(f)).slice(0, 120);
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
  for (const id of Object.keys(RITES)) if (hero.rites?.[id]) s.hero.rites[id] = 1;
  // Before version 5 each rite had its own rank: the two highest ones become those of the two places.
  const ranks = Object.values(hero.rites ?? {}).sort((a, b) => b - a);
  s.hero.slots = [0, 1].map((i) => whole(Array.isArray(hero.slots) ? hero.slots[i] : ranks[i], 1, RANK_MAX, 1));
  const worn = known(hero.worn, s.hero.rites);
  s.hero.worn = [0, 1].map((i) => (worn.includes(hero.worn?.[i]) ? hero.worn[i] : null));
  if (s.hero.worn[0] && s.hero.worn[0] === s.hero.worn[1]) s.hero.worn[1] = null;
  s.hero.pacts = sealed(hero.pacts);
  s.hero.forms = FORMS.needles.map((two, i) => (Object.hasOwn(two, hero.forms?.[i] ?? "") ? hero.forms[i] : null));
  for (const k of Object.keys(s.learned)) s.learned[k] = whole(learned?.[k], 0, 99, 0);
  for (const k of Object.keys(s.best)) s.best[k] = whole(best?.[k], 0, 1e7, s.best[k]);
  for (const k of ["calm", "warned"]) s.settings[k] = settings[k] === true;
  for (const k of ["shake", "music", "sound"]) if (Number.isFinite(settings[k])) s.settings[k] = clamp(settings[k]);
  // Whether the page may still offer to be installed.
  s.settings.home = settings.home !== false;
  s.settings.buzz = settings.buzz !== false;
  if (Number.isFinite(settings.text)) s.settings.text = clamp(settings.text, 0.85, 1.6);
  if (Number.isFinite(settings.pace)) s.settings.pace = clamp(settings.pace, 0, 2);
  if (Number.isFinite(settings.flow)) s.settings.flow = clamp(settings.flow, FLOW.low, FLOW.high);
  for (const k of Object.keys(s.settings.reach))
    if (Number.isFinite(settings.reach?.[k])) s.settings.reach[k] = clamp(settings.reach[k], TOUCHY.low, TOUCHY.high);
  if (settings.side === "right") s.settings.side = "right";
  if (Object.hasOwn(STYLES, settings.band ?? "")) s.settings.band = settings.band;
  if (Object.hasOwn(LEVELS, settings.level ?? "")) s.settings.level = settings.level;
  for (const [k, f] of Object.entries(FINE))
    if (Number.isFinite(settings.fine?.[k])) s.settings.fine[k] = clamp(settings.fine[k], f.low, f.high);
  s.again = mendAgain(from.again, s.night);
  s.ranks = Object.fromEntries(
    Object.entries(from.ranks && typeof from.ranks === "object" ? from.ranks : {}).filter(([k, v]) => {
      const [n, id] = k.split(".");
      return NIGHTS[n - 1] && (Object.hasOwn(NIGHTS[n - 1].places, id) || NIGHTS[n - 1].star === id) && RANKS.includes(v);
    }),
  );
  s.feats = known(from.feats, FEATS);
  s.daily = mendDaily(from.daily);
  mendSurvival(s, from.survival);
  s.crossing = mendCrossing(from.crossing, s);
  if (/^\d+\.\d+\.\d+$/.test(from.seen)) s.seen = from.seen;
  return s;
}

/**
 * The act to start again from, when it belongs to the night in progress.
 * @param {any} from
 * @param {number} night
 */
function mendAgain(from, night) {
  const [n, id] = typeof from?.where === "string" ? from.where.split(".") : [];
  const { places, star } = nightAt(night);
  if (Number(n) !== night || !(Object.hasOwn(places, id) || id === star) || ![1, 2].includes(from.act)) return null;
  return { where: from.where, act: from.act, lost: known(from.lost, Object.fromEntries((LIMBS[id] ?? []).map((k) => [k, true]))) };
}

/**
 * What the survival keeps, checked field by field.
 * @param {object} s
 * @param {any} from
 */
function mendSurvival(s, from) {
  if (!from || typeof from !== "object") return;
  const owned = { rites: Object.keys(s.hero.rites), shards: s.hero.owned, pilots: pilotsOf(s) };
  for (const level of Object.keys(LEVELS)) {
    const b = from.best?.[level];
    if (b && typeof b === "object")
      s.survival.best[level] = {
        ...Object.fromEntries(Object.keys(noBest()).map((k) => [k, whole(b[k], 0, 1e8, 0)])),
        // The records of before the setting were made at full speed.
        flow: Number.isFinite(b.flow) ? clamp(b.flow, FLOW.low, FLOW.high) : 1,
      };
  }
  s.survival.runs = whole(from.runs, 0, 1e6, 0);
  s.survival.dawns = whole(from.dawns, 0, 1e6, 0);
  s.survival.log = mendLog(from.log);
  if (Object.hasOwn(LEVELS, from.level ?? "")) s.survival.level = from.level;
  if (from.kit && typeof from.kit === "object")
    s.survival.kit = {
      worn: [0, 1].map((i) =>
        owned.rites.includes(from.kit.worn?.[i]) && from.kit.worn.indexOf(from.kit.worn[i]) === i ? from.kit.worn[i] : null,
      ),
      set: known(from.kit.set, SHARDS)
        .filter((k) => owned.shards.includes(k))
        .slice(0, 3),
      pilot: owned.pilots.includes(from.kit.pilot) ? from.kit.pilot : "ilan",
      coat: coatsOf(s).includes(from.kit.coat) ? from.kit.coat : null,
    };
  s.survival.run = openSurvival(s) ? mendRun(from.run, owned) : null;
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

/**
 * The latest of two writings of the same game: the one of localStorage, and its mirror.
 * @param {object} first
 * @param {any} second
 */
export function latest(first, second) {
  if (!second) return first;
  const other = repair(second);
  return other.started && (!first.started || other.at > first.at) ? other : first;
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

/** A night has four calls, some of them without a fight: each fight of the story teaches and pays for the others. */
const WORTH = 1.35;

/**
 * Ends a fight that was won. A place then waits for its choice, a star for its verdict.
 * @param {object} save
 * @param {object} w
 * @param {string | null} place null for the star
 */
export function win(save, w, place) {
  save.again = null;
  save.scars = Math.min(SCARS, save.scars + w.tally.hurt);
  const levels = gain(save.hero, w.tally.xp * WORTH);
  const ashes = Math.round(harvest(w) * WORTH);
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
  save.scars = Math.min(SCARS, save.scars + w.tally.hurt);
  const where = `${save.night}.${w.fight}`;
  save.trips[where] = (save.trips[where] ?? 0) + 1;
  // The next try starts from the act that was reached.
  const lost = w.foes?.find((f) => f.star)?.lost ?? [];
  save.again = w.act ? { where, act: w.act, lost: [...lost] } : null;
  save.fell = save.night;
  const levels = gain(save.hero, w.tally.xp / 2);
  record(save, w);
  save.best.falls++;
  // With the lives of that moment, and three at least: a fall costs something, and never locks the way.
  if (!w.oaths.has("one")) save.lives = Math.max(3, w.stand);
  save.grip = Math.min(60, save.grip + 10);
  return { levels, ashes: 0 };
}

/**
 * Whether the player still learns to fly into the circle: less than three attacks cut that way.
 * @param {object} save
 */
export const isGreen = (save) => save.learned.charge < 3;
