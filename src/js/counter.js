/**
 * The moment before an attack, for every enemy and every boss, and what happens when it is cut short.
 *
 * windup() is the only source: the staging bends the bodies with it, the rules allow a counter with it.
 * What the player sees gathering is therefore exactly what they can interrupt.
 */
import { loosen } from "./crew.js";
import { vary } from "./interest.js";
import { clamp } from "./math.js";
import { rewind } from "./spoils.js";
import { STARS } from "./stars.js";
import { cutting } from "./surges.js";
import { say, wound } from "./world.js";
import { passed } from "./passengers.js";

/** From this share of the movement on, the attack can be cut. */
export const READY = 0.12;

/** Seconds during which an enemy stays open, then seconds during which a boss cannot be opened again. */
export const OPEN = { foe: 1.5, boss: 0.9, firm: 7 };

/** Share of life under which an enemy hurries, and how much faster it goes. */
export const RAGE = { foe: [0.35, 1.4], boss: [0.25, 1.25] };

/** How far the attack of each common enemy has come, from 0 to 1. A mine, a husk and a falling soul never attack. */
const WINDS = {
  mask: (f) => (f.t > 0.7 ? f.charge : 0),
  horned: (f) => (f.state === "aim" ? f.charge : 0),
  pilgrim: (f) => {
    const cycle = f.clock % 4.6;
    return f.t < 0.6 || cycle > 1.2 ? 0 : clamp(cycle / 0.7);
  },
  lantern: (f) => (f.t > 0.8 ? clamp((f.clock - 2.7) / 0.7) : 0),
  bell: (f) => (f.t > 0.7 ? f.charge : 0),
  weaver: (f) => (f.t > 0.6 ? f.charge : 0),
  wagon: (f) => f.charge,
  mistress: (f) => f.charge,
  quill: (f) => (f.t > 0.5 ? clamp((f.clock - 0.5) / 0.65) : 0),
  watcher: (f) => (f.burst || f.t < 0.5 ? 0 : clamp((f.clock - 0.45) / 0.45)),
  echo: (f) => clamp((f.clock - 1.9) / 0.5),
  bearer: (f) => (f.t > 0.7 ? f.charge : 0),
  thief: (f) => (f.t < 0.6 ? 0 : f.state === "run" ? f.charge : clamp((f.clock - 1.9) / 0.6)),
  ferrier: (f) => (f.t > 0.7 ? f.charge : 0),
  fry: (f) => f.charge,
  eel: (f) => (f.state === "bend" ? f.charge : 0),
  moored: (f) => (f.t > 0.7 ? f.charge : 0),
  hand: (h) => (h.state === "slam" && h.step < 2 && h.clock < 0.56 ? (h.step + h.clock / 0.56) / 2 : 0),
  nova: (n) => (n.state === "drift" ? clamp((n.step - 6) / 3) : 0),
  stayed: (f) => (f.t > 1.5 ? f.charge : 0),
  // A nerve only carries the crust that closes: see giant.js.
  nerve: () => 0,
  shade: (s) => (s.back > 0 ? 1 - s.back / 0.7 : s.count % 14 > 5 && s.count % 14 < 9 ? ((s.count % 14) - 5) / 3 : 0),
};

/** The same for the gestures of the stars that gather before they strike. The others are announced on the field. */
const GATHERS = {
  rings: (s) => (s.step ? 0 : s.clock / 0.9),
  gaze: (s) => (s.step ? 0 : s.clock / 0.75),
  collapse: (s) => (s.step < 2 ? s.clock / 2.1 : 0),
  mirror: (s) => (s.clock < 0.9 ? s.clock / 0.9 : 0),
  lash: (s) => (s.step < 2 ? s.clock : 0),
  comet: (s) => (s.clock < 0.7 ? s.clock / 0.7 : 0),
};

/**
 * Whether an enemy has attacks that can be cut.
 * @param {object} f
 */
export const strikes = (f) => f.kind in WINDS || f.kind in STARS;

/**
 * How far the next attack of an enemy has come: 0 when nothing is coming, 1 when it leaves.
 * @param {object} w
 * @param {object} f
 */
export function windup(w, f) {
  if (f.dead || f.away || f.shut || f.stone > 0 || f.open > 0) return 0;
  let k = f.bare && f.star ? f.charge : clamp((WINDS[f.kind] ?? GATHERS[STARS[f.kind] && f.state])?.(f) || 0);
  // Whoever aims at the ferry gathers itself for everybody to see.
  if (f.raid > 0) k = Math.max(k, f.raid, READY);
  for (const z of w.zones) if (z.by === f.id && z.t < z.warn) k = Math.max(k, z.t / z.warn, READY);
  return k;
}

/**
 * Whether a blow would cut the attack of an enemy right now.
 * @param {object} w
 * @param {object} f
 */
export const ready = (w, f) => !(f.firm > 0) && windup(w, f) >= READY;

/** What an enemy forgets when its attack is cut, for those that hold more than a clock. */
const FORGETS = {
  horned: { state: "", rush: false },
  pilgrim: { clock: 3.2 },
  mistress: { looks: false },
  hand: { state: "wait", step: 0 },
  nova: { state: "drift", step: 6 },
  shade: { back: 0, count: 10 },
  thief: { state: "", t: 5 },
  ferrier: { state: "", soul: null },
  eel: { state: "rest", clock: 1 },
  moored: { state: "" },
};

/**
 * Cuts the attack that an enemy was preparing, and leaves it open for a moment. Returns whether there was one.
 * @param {object} w
 * @param {object} f
 */
export function counter(w, f) {
  if (!ready(w, f)) return false;
  if (f.looks) w.still = 0;
  if (f.star) w.pull = 0;
  // A star only catches its breath: its rest is almost over when it closes again.
  Object.assign(f, { clock: 0, charge: 0 }, f.star ? { state: "rest", clock: 1.1, step: 0, whip: null } : FORGETS[f.kind]);
  w.zones = w.zones.filter((z) => z.by !== f.id);
  // Aiming at the ferry: only a ship that flies there stops it.
  if (f.raid > 0 && w.me.leap && w.boat?.raid) w.boat.raid.cut = true;
  loosen(w, f);
  if (f.guard) breach(w, f);
  f.open = f.boss ? OPEN.boss : OPEN.foe;
  f.cut = true;
  if (f.elite === "clad" && !f.bare) {
    f.bare = true;
    say(w, "bared", { x: f.x, y: f.y, id: f.id });
  }
  f.firm = f.boss ? OPEN.firm : 0;
  w.tally.counters++;
  vary(w, "counter");
  rewind(w);
  // The breakthrough comes back at once: one riposte calls the next.
  w.me.dashWait = 0;
  w.charge = Math.min(100, w.charge + 10);
  say(w, "counter", { x: f.x, y: f.y, id: f.id, boss: !!f.boss, leap: !!w.me.leap });
  cutting(w, f, counter);
  passed(w, f);
  if (w.build.burst)
    for (const o of w.foes)
      if (o !== f && !o.dead && !o.away && Math.hypot(o.x - f.x, o.y - f.y) < 3.2)
        wound(w, o, 40 * w.build.burst * w.build.damage, { how: "wave" });
  return true;
}

/**
 * Breaks the door of a bearer, for good.
 * @param {object} w
 * @param {object} f
 */
export function breach(w, f) {
  Object.assign(f, { guard: false, torn: w.t, knock: 0 });
  say(w, "breach", { x: f.x, y: f.y, id: f.id, turn: f.turn || 0, size: f.size ?? 1 });
}

/**
 * Forces an enemy open although it was not attacking: the door of a bearer, or any target of a fang. Returns
 * whether it gave way. Its spoil stays an ordinary one.
 * @param {object} w
 * @param {object} f
 */
export function pry(w, f) {
  const door = !!f.guard;
  if (door) breach(w, f);
  if (f.open > 0 || f.firm > 0 || f.stone > 0 || f.unmarked) return door;
  f.open = f.boss ? OPEN.boss : OPEN.foe * (1.1 + 0.2 * (w.boons.fang ?? 0));
  f.cut = false;
  f.firm = f.boss ? OPEN.firm : 0;
  say(w, "pry", { x: f.x, y: f.y, id: f.id });
  return true;
}
