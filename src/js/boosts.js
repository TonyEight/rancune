/**
 * What makes the ship stronger during a fight: embers and fervour, and the oaths sworn before.
 *
 * Embers reward those who go and take them under fire. Spoils are in spoils.js. An oath gives
 * strength in exchange for something the player gives up.
 */
import { chase, clamp, TAU } from "./math.js";
import { stepOf, WORN } from "./spoils.js";
import { sparkle } from "./surges.js";
import { between, say } from "./world.js";

/** Embers needed to reach each step of fervour. */
export const TIERS = [12, 30, 58];

/** Names of the steps of fervour, as they are shouted. */
export const TIER_NAMES = ["", "Ferveur", "Fièvre", "Transe"];

/** Oaths: two at most, sworn before a fight. Each one also brings half as many ashes again. */
export const OATHS = {
  one: { name: "Une seule vie", text: "Tu pars avec une vie. Tes dégâts augmentent de moitié." },
  bare: { name: "Mains nues", text: "Aucun rite. Tes constellations frappent deux fois plus fort." },
  still: { name: "Sans recul", text: "Aucune percée. Ton arme fait un tiers de dégâts en plus." },
  short: { name: "Souffle court", text: "Le temps figé s'épuise deux fois plus vite. Une syzygie rend une vie." },
  fast: { name: "Jeûne", text: "Aucune braise. Tu commences en Transe et tu la perds au premier coup reçu." },
  host: { name: "Cortège", text: "Deux fois plus d'ennemis jurés, donc deux fois plus de dépouilles." },
};

/** Most oaths for one fight. */
export const OATHS_MAX = 2;

/**
 * Drops embers where an enemy fell. A constellation gives twice as many as needles.
 * @param {object} w
 * @param {object} f
 * @param {string} how
 */
export function scatter(w, f, how) {
  if (w.oaths.has("fast")) return;
  // A thief gives back everything it took, and half as much again.
  const n =
    Math.min(14, Math.round((f.embers ?? 2) * w.build.embers * (["slash", "blow", "medusa", "eclipse"].includes(how) ? 2 : 1))) +
    Math.round((f.sack || 0) * 1.5);
  for (let i = 0; i < n; i++) {
    const a = between(w, 0, TAU);
    const v = between(w, 1, 4.5);
    w.embers.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, t: 0 });
  }
  if (w.embers.length > 160) w.embers.splice(0, w.embers.length - 160);
}

/**
 * Adds embers to the fervour and climbs its steps.
 * @param {object} w
 * @param {number} n
 */
export function warm(w, n) {
  w.fervor = clamp(w.fervor + n, 0, TIERS[2]);
  w.tally.embers += n;
  const tier = TIERS.filter((t) => w.fervor >= t).length;
  if (tier > w.tier) say(w, "tier", { tier, x: w.me.x, y: w.me.y });
  w.tier = tier;
}

/**
 * Takes one step of fervour away, after a hit.
 * @param {object} w
 */
export function cool(w) {
  if (!w.tier || (w.build.has("scab") && between(w, 0, 1) < 0.5)) return;
  w.tier = w.oaths.has("fast") ? 0 : w.tier - 1;
  w.fervor = w.tier ? TIERS[w.tier - 1] : 0;
  say(w, "cool", { tier: w.tier });
}

/**
 * Moves the embers, gives them to the ship when it comes close.
 * @param {object} w
 * @param {number} dt
 */
export function gather(w, dt) {
  const { me } = w;
  const rich = w.boons.purse > 0;
  const far = (w.build.has("moth") ? 4 : 2) + (w.mode === "won" ? 30 : 0) + (rich ? 9 : 0);
  let taken = 0;
  // What a thief has just taken is no longer there.
  w.embers = w.embers.filter((e) => !e.gone);
  for (const e of w.embers) {
    e.t += dt;
    const d = Math.hypot(e.x - me.x, e.y - me.y);
    if (d < far && e.t > 0.25) {
      const k = 24 * (1.25 - Math.min(1, d / far)) + 6;
      e.vx = chase(e.vx, ((me.x - e.x) / (d || 1)) * k, 9, dt);
      e.vy = chase(e.vy, ((me.y - e.y) / (d || 1)) * k, 9, dt);
    } else {
      e.vx = chase(e.vx, 0, 2.2, dt);
      e.vy = chase(e.vy, -1.7, 1.6, dt);
    }
    e.x = clamp(e.x + e.vx * dt, -4.9, 4.9);
    e.y += e.vy * dt;
    if (d < 0.5 && e.t > 0.2) [e.gone, taken] = [true, taken + 1];
    if (e.y < -9.5 || e.t > 11) e.gone = true;
  }
  w.embers = w.embers.filter((e) => !e.gone);
  if (taken) {
    warm(w, taken * (1 + (w.boons.purse ?? 0)));
    say(w, "ember", { x: me.x, y: me.y, n: taken });
    sparkle(w, taken);
  }
}

/**
 * Strength given by fervour, spoils and oaths.
 * @param {object} w
 */
export const heat = (w) => (1 + 0.14 * w.tier) * stepOf(w, "blood") * (w.whole ? WORN.heat : 1) * (w.oaths.has("one") ? 1.5 : 1);
