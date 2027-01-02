/**
 * What the player does under a sky of their own: a fury that climbs, then the fall of the whole sky.
 *
 * A closed sky used to work alone while the player watched. Now it lets go of every brake: the reserve has no bottom,
 * the weapon fires faster, every enemy is marked, and raising the thumb strikes again and again. Whoever falls and
 * whoever is gone through feeds a count. Each step of this count lengthens the sky, hardens its law and adds a reward.
 * The sky falls when its time is over, or as soon as the eye is touched a second time: the player chooses the picture.
 */
import { FAMILIES, SPOILS, take, worn } from "./spoils.js";
import { guarded, mark, relive, say } from "./world.js";

/**
 * steps: count that each step asks for. more: seconds that a step adds. law: what a step adds to each blow of the sky.
 * sight: seconds between two looks that mark everybody. fire: pace of the weapon. cost: seconds of sky that a strike
 * takes, so that nobody stays there for ever. blow: strength of a strike that missed the right moment. land: part of its
 * last picture that is kept. wait: seconds before the eye can be touched again. fall: strength of the last blow for the
 * closed sky and for the bare one, and what each step adds to it.
 */
export const FURY = {
  steps: [8, 20, 40],
  more: 1.5,
  law: 0.35,
  sight: 0.35,
  fire: 1.8,
  cost: 0.8,
  blow: 1.5,
  land: 0.25,
  wait: 1.2,
  fall: [230, 520],
  bonus: 0.4,
};

/** The three steps: their name, and what the fall of the sky gives back. */
export const STEPS = [
  { name: "Fureur", gift: "Réserve pleine" },
  { name: "Carnage", gift: "Réserve pleine et dépouille" },
  { name: "Rancune", gift: "Réserve, dépouille et une vie" },
];

/** What each pilot says when the sky falls. */
export const FALLS = {
  ilan: "La nuit s'effondre",
  nova: "Un seul trait",
  suri: "Tout lâche",
  watcher: "Dernière lueur",
};

/** Spoil that completes what the ship wears, for each family. */
const GIFTS = { point: "blood", shield: "hush", drop: "breath" };

/**
 * Counts what the player has just done under their own sky.
 * @param {object} w
 * @param {{ x: number, y: number }} at
 */
export function feed(w, at) {
  const r = w.realm;
  if (!r) return;
  r.n++;
  say(w, "fury", { n: r.n, step: r.step, x: at.x, y: at.y });
  if (r.n < (FURY.steps[r.step] ?? Infinity)) return;
  r.step++;
  r.last += FURY.more;
  say(w, "furyStep", { who: r.who, step: r.step, n: r.n, x: w.me.x, y: w.me.y });
}

/**
 * Keeps the ship unleashed for one step of the fight.
 * @param {object} w
 * @param {number} dt
 */
export function unleash(w, dt) {
  const r = w.realm;
  w.charge = 100;
  w.me.dashWait = Math.max(0, w.me.dashWait - 2 * dt);
  if ((r.sight -= dt) > 0) return;
  r.sight = FURY.sight;
  for (const f of w.foes) if (!f.dead && !f.away && !f.unmarked && !f.shut && !guarded(f)) mark(w, f);
}

/**
 * What a step of the fury multiplies.
 * @param {{ step: number }} r sky of the pilot
 * @param {number} share
 */
export const grown = (r, share) => 1 + share * r.step;

/**
 * Whether touching the eye again would bring the sky down.
 * @param {object} w
 */
export const ripe = (w) => !!w.realm && w.realm.t > FURY.wait && w.realm.t < w.realm.last;

/**
 * Pays the fury once the sky has fallen.
 * @param {object} w
 * @param {{ step: number, n: number }} r the sky that has just fallen
 */
export function reward(w, r) {
  if (!r.step) return;
  w.charge = 100;
  if (r.step > 1) {
    const had = new Set(worn(w).map((k) => SPOILS[k].family));
    const family = Object.keys(FAMILIES).find((k) => !had.has(k)) ?? "point";
    take(w, { kind: GIFTS[family], strong: true, x: w.me.x, y: w.me.y });
  }
  if (r.step > 2) relive(w);
  say(w, "bounty", { step: r.step, n: r.n, x: w.me.x, y: w.me.y });
}
