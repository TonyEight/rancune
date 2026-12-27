/**
 * What comes in each fight, and when. A fight is a list of beats: a beat starts once the previous one is
 * nearly beaten.
 *
 * Formations are written as places on the field: x from -4 to 4, y from 3 to 7. Each new kind of enemy comes
 * alone first, then mixed with those the player already knows.
 */
import { swear } from "./foes.js";
import { TAU } from "./math.js";
import { STARS } from "./stars.js";
import { between, say, spawn } from "./world.js";

/** Ways to swear an enemy, drawn when nothing says which one. */
const SWEARS = ["swift", "heavy", "spite"];

/**
 * Enemies coming from the top, each one to its place.
 * @param {string} kind
 * @param {number[][]} places
 * @param {object} more sworn: number of enemies that are sworn, from the first one
 */
const line =
  (kind, places, { sworn = 0, ...more } = {}) =>
  (w) =>
    places.forEach(([x, y], i) => {
      const f = spawn(w, kind, x * 1.5, 10 + i * 0.7, { tx: x, ty: y, clock: -i * 0.35, ...more });
      if (i < sworn) swear(f, SWEARS[Math.floor(between(w, 0, 2.999))]);
    });

/**
 * Two enemies facing each other on both sides.
 * @param {string} kind
 * @param {number} x
 * @param {number} y
 * @param {object} more
 */
const pair = (kind, x, y, more) =>
  line(
    kind,
    [
      [-x, y],
      [x, y],
    ],
    more,
  );

/**
 * A row of enemies, slightly bent.
 * @param {string} kind
 * @param {number} n
 * @param {number} y
 * @param {object} more
 */
const row = (kind, n, y, more) =>
  line(
    kind,
    Array.from({ length: n }, (_, i) => {
      const k = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      return [k * Math.min(3.7, n * 0.85), y - 0.9 * k * k];
    }),
    more,
  );

/**
 * Enemies turning around a point.
 * @param {number} n
 * @param {number} y
 * @param {number} r
 * @param {object} more
 */
const ring =
  (n, y, r, more = {}) =>
  (w) => {
    for (let i = 0; i < n; i++)
      spawn(w, "mask", 0, 11, { angle: (i / n) * TAU, orbit: { x: 0, y, r, speed: 0.7 }, clock: -i * 0.4, pace: 4.4, ...more });
  };

/**
 * People falling, one after the other.
 * @param {number[]} places
 * @param {number} fall
 */
const people =
  (places, fall = 0.95) =>
  (w) =>
    places.forEach((x, i) => spawn(w, "soul", x, 9.6 + i * 2.1, { tx: x, fall }));

/**
 * Several arrivals at once.
 * @param {...Function} all
 */
const both =
  (...all) =>
  (w) =>
    all.forEach((f) => f(w));

/**
 * Brings a boss in and announces it.
 * @param {string} kind
 * @param {number} y
 */
const boss = (kind, y) => (w) => {
  const f = spawn(w, kind, 0, y, STARS[kind] ? { sky: kind } : {});
  say(w, "boss", { kind, id: f.id, title: f.title, star: !!f.star });
};

/**
 * A train: cars that cross the field one behind the other.
 * @param {number} n
 * @param {number} y
 * @param {number} way 1 from left to right, -1 the other way
 * @param {object} more
 */
const train =
  (n, y, way, { sworn = 0, ...more } = {}) =>
  (w) => {
    for (let i = 0; i < n; i++) {
      const f = spawn(w, "wagon", -way * (6.4 + i * 1.75), y, { ty: y, way, clock: -i * 0.35, ...more });
      if (i < sworn) swear(f, "heavy");
    }
  };

/** Enemies that come in addition when the fight is harder: later nights, harsher levels, stories played again. */
const REINFORCEMENTS = ["mask", "horned", "mask", "watcher", "horned", "lantern", "horned", "watcher"];

/**
 * Sends the reinforcements of a beat.
 * @param {object} w
 */
function reinforce(w) {
  const n = Math.min(REINFORCEMENTS.length, Math.floor((w.hard - 0.92) * 3.2) + (FIGHTS[w.fight].more ?? 0));
  for (let i = 0; i < n; i++) {
    const x = (i % 2 ? -1 : 1) * between(w, 0.6, 3.9);
    spawn(w, REINFORCEMENTS[i], x * 1.4, 11 + i, { tx: x, ty: between(w, 4.4, 7), clock: -0.5 * i });
  }
}

/**
 * Beat that brings a boss.
 * @param {string} kind
 * @param {number} y
 */
const last = (kind, y = 12) => ({ calm: 2.2, go: boss(kind, y) });

/**
 * Fight against a star alone.
 * @param {string} kind
 */
const alone = (kind) => ({ score: "star", heat: 0.55, beats: [{ calm: 0.5, go: boss(kind, 5) }] });

/**
 * Fights by name. score: music. beats: go (arrivals), left (enemies that may remain before the next beat),
 * more (reinforcements added on top of those of the difficulty), calm (silence before the beat), hint (advice given to beginners).
 */
export const FIGHTS = {
  // First night -----------------------------------------------------------------------------------
  quay: {
    score: "hunt",
    beats: [
      { go: row("mask", 3, 5.8, { pace: 3.6 }), hint: "mark" },
      { go: row("mask", 5, 6.2) },
      { go: pair("horned", 2.2, 6), hint: "pierce" },
      { go: both(row("mask", 4, 5.6, { shots: 3 }), line("horned", [[0, 6.6]])), hint: "counter" },
      { go: both(line("pilgrim", [[0, 4.8]]), pair("mask", 3.4, 5.6)), left: 1 },
      { go: ring(7, 4.2, 2.6), hint: "seven" },
    ],
  },
  market: {
    score: "hunt",
    beats: [
      { go: both(line("lantern", [[0, 5.6]]), pair("mask", 1.7, 4.6), pair("mask", 2.4, 6.2)), hint: "lantern" },
      { go: both(row("mask", 5, 6, { sworn: 1 }), line("horned", [[0, 6.9]])), hint: "sworn" },
      { go: both(pair("lantern", 2.5, 5.4), row("mask", 4, 6.6, { shots: 2 }), line("pilgrim", [[0, 4.6]])), left: 1 },
      { go: both(ring(6, 4.6, 2.2, { shots: 2 }), line("lantern", [[0, 4.6]]), pair("horned", 3.5, 6.6)) },
    ],
  },
  clinic: {
    score: "procession",
    beats: [
      { go: both(people([-2, 1.6]), row("mask", 3, 6)), hint: "soul" },
      { go: both(people([0, -2.6, 2.6]), pair("horned", 2.4, 6.4), pair("mask", 1.2, 5)) },
      { go: both(people([3, -3]), line("pilgrim", [[0, 5.2]], { arms: 3 }), pair("mask", 3.2, 6.2, { sworn: 1 })) },
      { go: both(people([-1, 1, -3, 3], 1.15), row("mask", 6, 6.4, { shots: 2 })) },
    ],
  },
  pier: {
    score: "procession",
    beats: [
      { go: both(pair("pilgrim", 2.4, 5.2), line("mask", [[0, 6.4]], { shots: 3 })) },
      { go: both(row("horned", 3, 6.8), pair("mask", 1.6, 4.6)), left: 1 },
      { go: both(ring(7, 4.4, 2.8, { shots: 2 }), line("horned", [[0, 6.8]], { sworn: 1 })), left: 1 },
      last("hand", 13),
    ],
  },
  tank: {
    score: "toll",
    beats: [
      { go: both(line("lantern", [[0, 6.2]]), row("mask", 4, 5, { shots: 2 })) },
      { go: both(row("horned", 3, 6.6), pair("mask", 2.6, 4.8)), left: 1 },
      { go: both(pair("pilgrim", 2.2, 5.6), pair("lantern", 3.3, 6.4)), left: 1 },
      { go: both(ring(7, 4.8, 2.7, { shots: 2 }), line("pilgrim", [[0, 4.8]], { sworn: 1 })) },
    ],
  },
  betelgeuse: alone("betelgeuse"),

  // Second night ------------------------------------------------------------------------------------
  tunnel: {
    score: "hunt",
    beats: [
      { go: row("horned", 3, 6.6) },
      { go: both(pair("horned", 3.2, 5.4, { sworn: 1 }), row("mask", 4, 6.6, { shots: 2 })), left: 1 },
      { go: both(row("horned", 4, 6.8, { pace: 1.9 }), line("lantern", [[0, 5]])), left: 1 },
      { go: both(row("horned", 5, 6.6, { sworn: 2, pace: 2 }), pair("mask", 1.4, 4.4)) },
    ],
  },
  cranes: {
    score: "procession",
    beats: [
      { go: both(line("weaver", [[-3, 6.4]]), row("mask", 3, 5.4)), hint: "weaver" },
      { go: both(pair("weaver", 3.4, 6.2), line("horned", [[0, 6.6]])) },
      { go: both(line("weaver", [[0, 6.8]], { sworn: 1 }), ring(6, 4.2, 2.3)), left: 1 },
      { go: both(pair("weaver", 3.5, 5.6), line("pilgrim", [[0, 5]], { arms: 3 }), pair("mask", 1.8, 6.6, { shots: 3 })) },
    ],
  },
  register: {
    score: "procession",
    more: 1,
    beats: [
      { go: both(pair("pilgrim", 2.6, 5.4, { arms: 3 }), line("lantern", [[0, 6.2]])) },
      { go: both(row("mask", 6, 6.4, { shots: 2, sworn: 1 }), line("weaver", [[0, 5]])), left: 1 },
      { go: both(line("pilgrim", [[0, 5.2]], { arms: 4, sworn: 1 }), pair("lantern", 1.9, 6.2), pair("horned", 3.6, 6.4)) },
    ],
  },
  dam: {
    score: "procession",
    beats: [
      { go: both(row("buoy", 4, 4.6), pair("mask", 2.2, 6.4)), hint: "buoy" },
      { go: both(row("buoy", 5, 4), line("weaver", [[0, 6.6]]), pair("mask", 3.2, 6)), left: 2 },
      { go: both(people([-2, 2]), row("buoy", 6, 4.4), pair("horned", 2.8, 6.6, { sworn: 1 })), left: 2 },
      { go: both(line("pilgrim", [[0, 5.6]], { arms: 4 }), row("buoy", 5, 3.4), pair("lantern", 2.6, 6.2)), left: 1 },
    ],
  },
  antares: alone("antares"),

  // Third night -----------------------------------------------------------------------------------------
  school: {
    score: "toll",
    more: 1,
    beats: [
      { go: both(line("bell", [[0, 6]]), pair("mask", 2.4, 4.8)), hint: "bell" },
      { go: both(line("bell", [[0, 6.4]]), row("mask", 6, 5.2, { shots: 2 })) },
      { go: both(pair("bell", 2.4, 6), pair("horned", 3.4, 4.8, { sworn: 1 })), left: 1 },
      { go: both(line("bell", [[0, 5]], { sworn: 1 }), ring(7, 5, 2.7), line("lantern", [[0, 7]])) },
    ],
  },
  ferry: {
    score: "duel",
    beats: [
      { go: both(people([-1.5, 1.5]), row("watcher", 3, 6)) },
      { go: both(pair("weaver", 3.2, 6.2), row("mask", 4, 5.2, { shots: 3, sworn: 1 })), left: 1 },
      last("nova", 11),
    ],
  },
  hush: {
    score: "toll",
    more: 1,
    beats: [
      { go: people([-2.4, 0, 2.4, -1]) },
      { go: both(people([3, -3, 0], 1.1), pair("weaver", 3.4, 6.4), line("lantern", [[0, 5.6]])) },
      { go: both(people([-2, 2, -3.4, 3.4], 1.25), row("horned", 3, 6.4, { sworn: 1 }), line("bell", [[0, 6.6]])) },
      { go: both(people([0, 1.6, -1.6, 3.2, -3.2], 1.35), row("mask", 6, 6.6, { shots: 2 })) },
    ],
  },
  chapel: {
    score: "toll",
    more: 1,
    beats: [
      { go: both(pair("lantern", 2.4, 6), row("mask", 5, 5, { shots: 2 })) },
      { go: both(line("bell", [[0, 6.4]]), pair("lantern", 3.2, 5.2)), left: 1 },
      {
        go: both(
          line(
            "lantern",
            [
              [-3, 6.4],
              [0, 5],
              [3, 6.4],
            ],
            { sworn: 1 },
          ),
          row("horned", 4, 6.8),
        ),
        left: 1,
      },
      { go: both(pair("bell", 2.2, 6.2, { sworn: 1 }), pair("lantern", 3.6, 4.6), line("pilgrim", [[0, 4.6]], { arms: 4 })) },
    ],
  },
  islet: {
    score: "duel",
    more: 1,
    beats: [
      { go: both(row("buoy", 6, 4.6), pair("watcher", 2.8, 6.2)), left: 2 },
      { go: both(row("horned", 4, 6.6, { sworn: 1 }), row("buoy", 4, 3.8)), left: 2 },
      last("hand", 13),
    ],
  },
  mira: alone("mira"),

  // Fourth night -----------------------------------------------------------------------------------------
  guard: {
    score: "hunt",
    more: 3,
    beats: [
      { go: row("watcher", 3, 6), hint: "watcher" },
      { go: both(row("watcher", 4, 6.2, { sworn: 1 }), line("lantern", [[0, 5]])) },
      { go: both(pair("watcher", 2.8, 5.2), pair("pilgrim", 1.6, 6.6, { arms: 3 })), left: 1 },
      { go: both(row("watcher", 5, 6.4, { sworn: 2 }), line("bell", [[0, 6.8]])) },
    ],
  },
  names: {
    score: "toll",
    more: 3,
    beats: [
      { go: both(people([-2, 2]), line("weaver", [[0, 6.6]]), pair("lantern", 2.8, 5.4)) },
      { go: both(pair("bell", 2.6, 6.2), pair("weaver", 3.6, 5), row("mask", 3, 4.6)), left: 1 },
      {
        go: both(people([0, -3, 3], 1.2), line("pilgrim", [[0, 5.4]], { arms: 4, sworn: 1 }), pair("horned", 3.2, 6.6, { sworn: 1 })),
        left: 1,
      },
      { go: both(people([-1.5, 1.5], 1.4), row("horned", 5, 6.4, { sworn: 3 }), pair("watcher", 3.4, 4.8, { sworn: 2 })) },
    ],
  },
  viaduct: {
    score: "hunt",
    more: 1,
    beats: [
      { go: train(5, 5.6, 1), hint: "wagon" },
      { go: both(train(6, 6.4, -1), pair("watcher", 2.6, 4.4)), left: 1 },
      { go: both(train(5, 6.6, 1, { sworn: 1 }), train(5, 4.4, -1)), left: 1 },
      { go: both(train(7, 5.8, -1, { sworn: 2 }), row("watcher", 3, 4.2, { sworn: 1 }), line("lantern", [[0, 7]])) },
    ],
  },
  capella: alone("capella"),

  // Fifth night --------------------------------------------------------------------------------------------
  house: {
    score: "duel",
    more: 2,
    beats: [
      { go: both(people([0]), row("mask", 7, 6, { shots: 2 })) },
      { go: both(pair("bell", 2.4, 6.4, { sworn: 1 }), pair("watcher", 3.4, 5), line("lantern", [[0, 5.6]])), left: 1 },
      { go: both(people([-2, 2, 0], 1.2), pair("pilgrim", 2.4, 5.6, { arms: 4 }), pair("weaver", 3.6, 6.6, { sworn: 1 })) },
    ],
  },
  water: {
    score: "procession",
    more: 3,
    beats: [
      { go: both(people([-3, -1, 1, 3], 1.2), row("horned", 4, 6.6, { sworn: 1 })) },
      { go: both(pair("weaver", 3.4, 6.4), line("bell", [[0, 6]]), ring(6, 4.6, 2.4, { shots: 2 })), left: 1 },
      { go: both(people([0, -2.4, 2.4], 1.3), row("watcher", 4, 6.2, { sworn: 2 }), line("pilgrim", [[0, 4.8]], { arms: 4 })), left: 1 },
      last("hand", 13),
    ],
  },
  roof: {
    score: "duel",
    more: 3,
    beats: [
      { go: both(people([-2.6, 2.6], 1.2), row("horned", 5, 6.6, { sworn: 1 })) },
      { go: both(row("watcher", 5, 6.2, { sworn: 1 }), pair("bell", 2.2, 5.4)), left: 1 },
      { go: both(people([0, -3, 3], 1.4), pair("weaver", 3.4, 6.2, { sworn: 1 }), row("mask", 7, 5.4, { shots: 3 })), left: 1 },
      { go: both(pair("pilgrim", 2.8, 5.6, { arms: 4, sworn: 1 }), row("horned", 4, 6.8, { sworn: 2 }), line("lantern", [[0, 6]])) },
    ],
  },
  abyss: {
    score: "procession",
    more: 2,
    beats: [
      { go: both(row("buoy", 7, 4.2), pair("weaver", 3, 6.4)), left: 2 },
      { go: both(people([-3, 0, 3], 1.3), row("buoy", 5, 3.6), pair("bell", 2.4, 6.2, { sworn: 1 })), left: 2 },
      last("hand", 13),
    ],
  },
  algol: alone("algol"),

  // The day --------------------------------------------------------------------------------------------------
  beach: { score: "duel", heat: 0.5, beats: [{ calm: 0.5, go: boss("shade", 5) }] },
  outing: {
    score: "toll",
    beats: [
      { go: both(line("mistress", [[0, 6]]), row("mask", 6, 4.4)), hint: "mistress" },
      { go: both(line("mistress", [[0, 6.6]]), ring(8, 5, 2.8), pair("bell", 3.2, 5.6)), left: 1 },
      { go: both(line("mistress", [[0, 5.6]], { sworn: 1 }), row("horned", 5, 6.8), row("mask", 6, 4, { shots: 2 })) },
    ],
  },
  edge: {
    score: "hunt",
    more: 1,
    beats: [
      { go: pair("quill", 2.4, 6), hint: "quill" },
      { go: both(row("quill", 3, 6.4), row("mask", 5, 5, { shots: 3 })), left: 1 },
      { go: both(pair("quill", 3, 5.4, { sworn: 1 }), pair("watcher", 1.8, 6.6), line("lantern", [[0, 5.4]])), left: 1 },
      { go: both(row("quill", 4, 6.4, { sworn: 2 }), ring(7, 4.8, 2.6, { shots: 2 })) },
    ],
  },
  sol: alone("sol"),

  // The quay, two years ago ------------------------------------------------------------------------------------
  queue: {
    score: "procession",
    more: 1,
    beats: [
      { go: row("mask", 7, 5.8, { shots: 3 }) },
      { go: both(row("horned", 5, 6.4, { sworn: 1 }), pair("pilgrim", 2.4, 5, { arms: 4 })), left: 1 },
      { go: both(people([-2.4, 0, 2.4], 1.2), pair("weaver", 3.4, 6.4, { sworn: 1 }), pair("bell", 1.8, 5.4)), left: 1 },
      { go: both(ring(9, 4.6, 2.9, { shots: 3 }), pair("lantern", 3, 6.4), line("quill", [[0, 6]], { sworn: 1 })) },
    ],
  },
  second: {
    score: "duel",
    more: 2,
    beats: [
      { go: both(row("buoy", 7, 4), row("watcher", 4, 6.4, { sworn: 1 })), left: 2 },
      { go: both(train(6, 6.6, 1, { sworn: 1 }), row("horned", 5, 5, { sworn: 1 })), left: 1 },
      { go: both(people([-3, -1, 1, 3], 1.4), pair("weaver", 3.4, 6.2, { sworn: 2 }), row("buoy", 5, 4)), left: 2 },
      last("hand", 13),
    ],
  },
  ledger: {
    score: "toll",
    more: 2,
    beats: [
      { go: both(pair("quill", 2.8, 6, { sworn: 1 }), pair("bell", 1.6, 5.4)) },
      { go: both(row("watcher", 5, 6.4, { sworn: 2 }), line("quill", [[0, 5]])), left: 1 },
      { go: both(row("pilgrim", 3, 5.8, { arms: 4, sworn: 1 }), pair("quill", 3.4, 4.6)), left: 1 },
      { go: both(line("mistress", [[0, 6.2]], { sworn: 1 }), row("quill", 3, 5.4, { sworn: 1 }), pair("horned", 3.4, 6.6, { sworn: 2 })) },
    ],
  },
  vesper: alone("vesper"),
};

/**
 * Moves the fight forward when its enemies are beaten.
 * @param {object} w
 * @param {number} dt
 */
export function advance(w, dt) {
  const { beats } = FIGHTS[w.fight];
  const b = w.beat;
  b.t += dt;
  const now = beats[b.i];
  const alive = w.foes.filter((f) => !f.dead && !f.limb).length;
  // People still in the air hold back the end of the fight, never the next beat.
  const held = w.foes.some((f) => f.kind === "soul");
  if (b.wait === undefined && (!now || (alive <= (now.left ?? 0) && b.t > 0.6 && (alive || !held || b.t > 6))))
    b.wait = beats[b.i + 1]?.calm ?? 0.9;
  if (b.wait === undefined) return;
  b.wait -= dt;
  if (b.wait > 0) return;
  if (b.i + 1 >= beats.length) {
    if (alive || held) return;
    w.mode = "won";
    say(w, "won", {});
    return;
  }
  Object.assign(b, { i: b.i + 1, t: 0, wait: undefined });
  const next = beats[b.i];
  say(w, "beat", { i: b.i, n: beats.length, hint: next.hint });
  const before = w.foes.length;
  next.go(w);
  if (!w.foes.some((f) => f.boss || f.kind === "mistress")) reinforce(w);
  if (!w.oaths.has("host")) return;
  // The procession: as many sworn enemies again, or at least one.
  const fresh = w.foes.slice(before).filter((f) => !f.boss && !f.limb && !f.elite);
  const count = Math.max(1, w.foes.slice(before).filter((f) => f.elite).length);
  fresh.slice(-count).forEach((f, i) => swear(f, SWEARS[(b.i + i) % 3]));
}
