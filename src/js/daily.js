/**
 * The challenge of the day: ten waves, the same for everybody.
 *
 * The date gives the chance of the day. The ship is the same for all, whatever the story has given: same level, same
 * rites, no shard. Everything in it is known to whoever has beaten the first star. Only the first attempt of a day
 * counts. Nothing leaves the device: comparing means showing one's picture to someone.
 */
import { plainFine } from "./levels.js";
import { mendRun, newRun } from "./survival.js";

/** Waves of a challenge. */
export const LENGTH = 10;

/** The first star gives one of these two rites, and shows the other: nobody discovers one here. */
const WORN = ["crown", "palm"];

/** What the challenge reads instead of the game of the player. */
export const GUEST = {
  night: 2,
  shelf: [],
  flags: [],
  best: { night: 2 },
  // All of these are on the map of the first evening.
  done: { "1.quay": 0, "1.market": 0, "1.clinic": 0, "1.pier": 0, "1.tank": 0 },
  hero: {
    level: 5,
    qualities: { power: 1, rate: 1, reflex: 1, will: 1 },
    rites: { crown: 1, palm: 1 },
    worn: WORN,
    set: [],
    owned: [],
    pacts: {},
  },
  settings: { fine: plainFine() },
  /** Enemies of the first place, that nobody can miss. */
  kinds: ["mask", "horned", "lantern", "pilgrim", "fry"],
};

/** What each thing is worth. Time is not in it. */
export const WORTH = { wave: 400, kill: 10, perfect: 80, counter: 50, hurt: -60 };

/**
 * Day written in the calendar of the player: "2027-01-31".
 * @param {Date} date
 */
export const dayOf = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, "0")).join("-");

/**
 * A day, as it is read: "31/01/2027".
 * @param {string} day
 */
export const readable = (day) => day.split("-").reverse().join("/");

/**
 * Chance of a day, the same on every device.
 * @param {string} day
 */
export function seedOf(day) {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (h % 1e8) + 1;
}

/**
 * The attempt of a day.
 * @param {string} day
 */
export const newDaily = (day) => ({ ...newRun(seedOf(day), "fair", { worn: WORN, set: [], pilot: "ilan" }), day });

/**
 * Score of an attempt.
 * @param {{ held: number, kills: number, perfect: number, counters: number, hurt: number }} run held: waves won
 */
export const scoreOf = (run) =>
  Math.max(
    0,
    WORTH.wave * run.held + WORTH.kill * run.kills + WORTH.perfect * run.perfect + WORTH.counter * run.counters + WORTH.hurt * run.hurt,
  );

/** What is kept of the challenges: the one of the day, then how many and the best. */
export const newRecord = () => ({ day: "", run: null, score: null, held: 0, days: 0, best: 0 });

/**
 * State of the challenge for a day. Another day starts from nothing.
 * @param {object} save
 * @param {string} day
 */
export function today(save, day) {
  if (save.daily.day !== day) Object.assign(save.daily, { day, run: null, score: null, held: 0 });
  return save.daily;
}

/**
 * Closes an attempt. The first one of the day is written, the others are only for training.
 * @param {object} save
 * @param {object} run
 * @returns {{ score: number, counts: boolean, record: boolean }}
 */
export function closeDaily(save, run) {
  const { daily } = save;
  const score = scoreOf(run);
  const counts = daily.score === null && daily.day === run.day;
  const record = counts && score > daily.best;
  if (counts) Object.assign(daily, { score, held: run.held, days: daily.days + 1, best: Math.max(daily.best, score), run: null });
  return { score, counts, record };
}

/**
 * What a file says of the challenges, checked field by field.
 * @param {any} from
 */
export function mendDaily(from) {
  const out = newRecord();
  if (!from || typeof from !== "object" || !/^\d{4}-\d\d-\d\d$/.test(from.day)) return out;
  const n = (v, high) => (Number.isFinite(v) ? Math.round(Math.min(high, Math.max(0, v))) : 0);
  Object.assign(out, { day: from.day, held: n(from.held, LENGTH), days: n(from.days, 1e5), best: n(from.best, 1e7) });
  if (Number.isFinite(from.score)) return Object.assign(out, { score: n(from.score, 1e7) });
  const run = mendRun(from.run, { rites: WORN, shards: [] });
  if (run && run.wave <= LENGTH) out.run = { ...run, seed: seedOf(from.day), worn: WORN, level: "fair", day: from.day };
  return out;
}
