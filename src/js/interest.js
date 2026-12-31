/**
 * Points of the survival and of the challenge of the day, and what multiplies them.
 *
 * A grudge is a debt that grows as long as one feeds it. Each different gesture adds one to the multiplier and counts
 * for a few seconds; making it again only keeps it alive. Variety pays, never haste nor the number of needles. This
 * module only reads the fight: no enemy, no shot and no life depends on it. The story has no points, it has ranks.
 */
import { say } from "./world.js";

/** The five gestures that count: its word, always written under the multiplier, and its colour, the one it already has in the fight. */
export const GESTURES = {
  counter: { name: "Riposte", hue: "gold" },
  pierce: { name: "Percée", hue: "pale" },
  strike: { name: "Juste", hue: "bone" },
  rite: { name: "Rite", hue: "jade" },
  dark: { name: "Obscur", hue: "violet" },
};

/** What each thing is worth before the multiplier. A wave is paid once held, without it. */
export const WORTH = { wave: 400, foe: 10, chief: 100, star: 500, perfect: 80, counter: 50 };

/** Seconds that a gesture counts. */
export const LASTS = 8;

/**
 * Opens the account of a wave.
 * @param {Record<string, number>} [alive] seconds left to the gestures of the wave before
 */
export const newDue = (alive = {}) => ({ points: 0, alive: { ...alive }, peak: 1 + Object.keys(alive).length });

/**
 * The multiplier, from 1 to 6.
 * @param {object} w
 */
export const times = (w) => 1 + (w.due ? Object.keys(w.due.alive).length : 0);

/**
 * Pays something, at the present multiplier.
 * @param {object} w
 * @param {keyof typeof WORTH} what
 */
const pay = (w, what) => (w.due.points += WORTH[what] * times(w));

/**
 * An enemy has fallen. The ones that come back, or that a turn of the place sends for ever, pay nothing.
 * @param {object} w
 * @param {object} f
 */
export function felled(w, f) {
  if (w.due && f.xp > 0 && !f.stray) pay(w, f.star ? "star" : f.chief ? "chief" : "foe");
}

/**
 * A gesture has been made: it raises the multiplier first, then it is paid.
 * @param {object} w
 * @param {keyof typeof GESTURES} gesture
 */
export function vary(w, gesture) {
  const { due } = w;
  if (!due) return;
  const fresh = !(gesture in due.alive);
  due.alive[gesture] = LASTS;
  if (fresh) {
    due.peak = Math.max(due.peak, times(w));
    say(w, "raise", { gesture, times: times(w) });
  }
  if (gesture === "counter") pay(w, "counter");
  if (gesture === "strike") pay(w, "perfect");
}

/**
 * A wound takes half of the gestures away, the oldest ones first.
 * @param {object} w
 */
export function forgive(w) {
  if (!w.due) return;
  const list = Object.entries(w.due.alive).sort(([, a], [, b]) => b - a);
  w.due.alive = Object.fromEntries(list.slice(0, list.length >> 1));
}

/**
 * Time goes by: a gesture that is not made again stops counting. It waits during a breath.
 * @param {object} w
 * @param {number} dt
 */
export function lapse(w, dt) {
  if (!w.due || w.breath) return;
  for (const k of Object.keys(w.due.alive)) if ((w.due.alive[k] -= dt) <= 0) delete w.due.alive[k];
}

/**
 * A number of points, as it is read: "12 480". The space never breaks a line.
 * @param {number} n
 */
export const spaced = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0");

/**
 * Gestures read from a saved game.
 * @param {any} from
 */
export const mendAlive = (from) =>
  Object.fromEntries(
    Object.keys(GESTURES)
      .filter((k) => from?.[k] > 0 && from[k] <= LASTS)
      .map((k) => [k, from[k]]),
  );
