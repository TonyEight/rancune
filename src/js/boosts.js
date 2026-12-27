/**
 * What makes the ship stronger during a fight: embers and fervour, relics, and the oaths sworn before.
 *
 * Embers reward those who go and take them under fire. Relics fall from sworn enemies. An oath gives
 * strength in exchange for something the player gives up.
 */
import { chase, clamp, TAU } from "./math.js";
import { between, say } from "./world.js";

/** Embers needed to reach each step of fervour. */
export const TIERS = [12, 30, 58];

/** Names of the steps of fervour, as they are shouted. */
export const TIER_NAMES = ["", "Ferveur", "Fièvre", "Transe"];

/** Relics left by sworn enemies. last: seconds, 0 when the effect is immediate. */
export const RELICS = {
  bone: { name: "Os", text: "Absorbe le prochain tir.", last: 0 },
  blood: { name: "Sang", text: "Dégâts doublés pendant huit secondes.", last: 8 },
  breath: { name: "Souffle", text: "Réserve pleine, qui ne baisse plus pendant six secondes.", last: 6 },
  hush: { name: "Silence", text: "Les tirs ennemis ralentissent de moitié pendant sept secondes.", last: 7 },
};

/** Oaths: two at most, sworn before a fight. Each one also brings half as many ashes again. */
export const OATHS = {
  one: { name: "Une seule vie", text: "Tu pars avec une vie. Tes dégâts augmentent de moitié." },
  bare: { name: "Mains nues", text: "Aucun rite. Tes constellations frappent deux fois plus fort." },
  still: { name: "Sans recul", text: "Aucune esquive. Tes aiguilles font un tiers de dégâts en plus." },
  short: { name: "Souffle court", text: "Le temps figé s'épuise deux fois plus vite. Une syzygie rend une vie." },
  fast: { name: "Jeûne", text: "Aucune braise. Tu commences en Transe et tu la perds au premier coup reçu." },
  host: { name: "Cortège", text: "Deux fois plus d'ennemis jurés, donc deux fois plus de reliques." },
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
  const n = Math.min(14, Math.round((f.embers ?? 2) * (["slash", "blow", "medusa", "eclipse"].includes(how) ? 2 : 1)));
  for (let i = 0; i < n; i++) {
    const a = between(w, 0, TAU);
    const v = between(w, 1, 4.5);
    w.embers.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, t: 0 });
  }
  if (w.embers.length > 160) w.embers.splice(0, w.embers.length - 160);
}

/**
 * Leaves a relic. The kind follows from the chance of the fight.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 * @param {string} [kind]
 */
export function leave(w, x, y, kind) {
  const all = Object.keys(RELICS);
  w.relics.push({ x: clamp(x, -4, 4), y, t: 0, kind: kind ?? all[Math.floor(between(w, 0, all.length - 0.001))] });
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
 * Moves embers and relics, gives them to the ship when it comes close.
 * @param {object} w
 * @param {number} dt
 */
export function gather(w, dt) {
  const { me } = w;
  const far = (w.build.has("moth") ? 4 : 2) + (w.mode === "won" ? 30 : 0);
  let taken = 0;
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
    warm(w, taken);
    say(w, "ember", { x: me.x, y: me.y, n: taken });
  }
  for (const r of w.relics) {
    r.t += dt;
    r.y -= 1.25 * dt;
    r.x += Math.sin(r.t * 1.6) * 0.5 * dt;
    if (r.y < -9.5) r.gone = true;
    if (Math.hypot(r.x - me.x, r.y - me.y) > 0.95) continue;
    r.gone = true;
    if (r.kind === "bone") me.veil = 1;
    if (r.kind === "breath") w.charge = 100;
    if (RELICS[r.kind].last) w.boons[r.kind] = RELICS[r.kind].last;
    say(w, "relic", { kind: r.kind, x: r.x, y: r.y });
  }
  w.relics = w.relics.filter((r) => !r.gone);
  for (const k of Object.keys(w.boons)) w.boons[k] = Math.max(0, w.boons[k] - dt);
}

/**
 * Strength given by fervour, relics and oaths.
 * @param {object} w
 */
export const heat = (w) => (1 + 0.14 * w.tier) * (w.boons.blood > 0 ? 2 : 1) * (w.oaths.has("one") ? 1.5 : 1);
