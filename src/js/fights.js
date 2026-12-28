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

/**
 * A shoal: small ones that move as one body around a point.
 * @param {number} n
 * @param {number} x
 * @param {number} y
 */
const shoal =
  (n, x = 0, y = 5) =>
  (w) => {
    const school = { tx: x, ty: y, x, y: 11, t: 0, clock: 0, state: "drift", aim: 0 };
    for (let i = 0; i < n; i++) spawn(w, "fry", x + (i - n / 2) * 0.4, 11 + (i % 3), { school, tx: x + (i - n / 2) * 0.9, ty: y });
  };

/**
 * Two enemies tied by one rope.
 * @param {number} y
 * @param {number} x
 */
const tied =
  (y, x = 2.4) =>
  (w) => {
    const [a, b] = [-x, x].map((tx) => spawn(w, "moored", tx * 1.5, 11, { tx, ty: y }));
    [a.mate, b.mate] = [b, a];
  };

/** Enemies that come in addition when the fight is harder, for each night: only some that were already met. */
const REINFORCEMENTS = [
  ["mask", "horned", "lantern", "bearer", "mask", "horned", "lantern", "pilgrim"],
  ["mask", "horned", "mask", "lantern", "bearer", "weaver", "horned", "buoy"],
  ["watcher", "eel", "mask", "bearer", "watcher", "horned", "lantern", "eel"],
  ["watcher", "horned", "eel", "ferrier", "watcher", "bearer", "mask", "lantern"],
  ["watcher", "thief", "eel", "horned", "bearer", "watcher", "ferrier", "lantern"],
  ["mask", "watcher", "thief", "eel", "horned", "bearer", "watcher", "ferrier"],
  ["watcher", "eel", "thief", "horned", "bearer", "watcher", "ferrier", "lantern"],
];

/**
 * Sends the reinforcements of a beat.
 * @param {object} w
 */
function reinforce(w) {
  const list = REINFORCEMENTS[Math.min(w.night, REINFORCEMENTS.length) - 1];
  const n = Math.min(list.length, Math.floor((w.hard - 0.92) * 3.2) + (FIGHTS[w.fight].more ?? 0));
  for (let i = 0; i < n; i++) {
    const x = (i % 2 ? -1 : 1) * between(w, 0.6, 3.9);
    spawn(w, list[i], x * 1.4, 11 + i, { tx: x, ty: between(w, 4.4, 7), clock: -0.5 * i });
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
const alone = (kind) => ({ score: kind, star: true, heat: 0.55, beats: [{ calm: 0.5, go: boss(kind, 5) }] });

/**
 * Fights by name. score: music. beats: go (arrivals), left (enemies that may remain before the next beat),
 * more (reinforcements added on top of those of the difficulty), calm (silence before the beat), hint (advice given to
 * beginners), alone (a new enemy shows itself: nobody comes in addition).
 */
export const FIGHTS = {
  // First night -----------------------------------------------------------------------------------
  quay: {
    score: "hunt",
    beats: [
      { go: row("mask", 3, 5.8, { pace: 3.6 }), hint: "mark" },
      { go: shoal(6, 0, 5.2), hint: "fry", alone: true },
      { go: pair("horned", 2.2, 6), hint: "pierce" },
      { go: both(row("mask", 3, 5.4, { shots: 3 }), line("horned", [[0, 6.6]])), hint: "counter" },
      { go: both(line("pilgrim", [[0, 4.8]]), pair("lantern", 3.2, 5.8)), left: 1 },
      { go: ring(7, 4.2, 2.6), hint: "seven" },
    ],
  },
  market: {
    score: "hunt",
    beats: [
      { go: both(line("lantern", [[0, 5.6]]), pair("mask", 1.9, 4.8)), hint: "lantern" },
      { go: line("bearer", [[0, 5]]), hint: "bearer", alone: true },
      { go: both(line("bearer", [[-1.8, 4.6]]), line("lantern", [[1.8, 6]]), row("mask", 3, 6.4, { sworn: 1 })), hint: "sworn", left: 1 },
      { go: both(pair("bearer", 2.4, 4.6), line("pilgrim", [[0, 6.2]]), line("horned", [[0, 6.9]])) },
    ],
  },
  clinic: {
    score: "procession",
    beats: [
      { go: both(people([-2, 1.6]), pair("mask", 1.8, 6)), hint: "soul" },
      { go: both(people([0, -2.6, 2.6]), pair("horned", 2.4, 6.4), line("lantern", [[0, 5.4]])) },
      { go: both(people([1.2, -1.2]), shoal(7, 0, 5.4)), hint: "fry", alone: true },
      { go: both(people([3, -3]), line("pilgrim", [[0, 5.2]], { arms: 3, sworn: 1 }), shoal(6, 0, 6.4)) },
    ],
  },
  pier: {
    score: "procession",
    beats: [
      { go: both(pair("pilgrim", 2.4, 5.2), line("mask", [[0, 6.4]], { shots: 3 })) },
      { go: line("bearer", [[0, 5]]), hint: "bearer", alone: true },
      { go: both(pair("bearer", 2.2, 4.8), row("horned", 2, 6.8, { sworn: 1 }), line("lantern", [[0, 6]])), left: 1 },
      last("hand", 13),
    ],
  },
  tank: {
    score: "toll",
    beats: [
      { go: both(line("lantern", [[0, 6.2]]), row("mask", 3, 5, { shots: 2 })) },
      { go: shoal(7, 0, 5.4), hint: "fry", alone: true },
      { go: both(pair("pilgrim", 2.2, 5.6), pair("lantern", 3.3, 6.4)), left: 1 },
      { go: both(shoal(7, 0, 4.8), line("pilgrim", [[0, 6]], { sworn: 1 }), pair("horned", 3.2, 6.6)) },
    ],
  },
  betelgeuse: alone("betelgeuse"),

  // Second night ------------------------------------------------------------------------------------
  tunnel: {
    score: "hunt",
    beats: [
      { go: pair("horned", 2.6, 6.6) },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
      { go: both(line("eel", [[0, 5]]), pair("bearer", 2.4, 4.8), line("lantern", [[0, 6.4]])), left: 1 },
      { go: both(pair("eel", 2, 5), row("horned", 3, 6.6, { sworn: 2, pace: 2 }), line("bearer", [[0, 4.8]])) },
    ],
  },
  cranes: {
    score: "procession",
    beats: [
      { go: both(line("weaver", [[-3, 6.4]]), pair("mask", 1.8, 5.4)), hint: "weaver" },
      { go: both(pair("weaver", 3.4, 6.2), shoal(6, 0, 4.8)) },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
      { go: both(line("eel", [[0, 5]]), line("weaver", [[2.6, 6.6]], { sworn: 1 }), line("pilgrim", [[-1.4, 5]], { arms: 3 })) },
    ],
  },
  register: {
    score: "procession",
    more: 1,
    beats: [
      { go: both(pair("pilgrim", 2.6, 5.4, { arms: 3 }), line("lantern", [[0, 6.2]])) },
      { go: both(line("bearer", [[0, 4.8]], { sworn: 1 }), pair("weaver", 3.4, 6.6)), left: 1 },
      { go: both(line("pilgrim", [[0, 5.2]], { arms: 4, sworn: 1 }), pair("lantern", 1.9, 6.2), shoal(7, 0, 4)) },
    ],
  },
  dam: {
    score: "procession",
    beats: [
      { go: both(row("buoy", 4, 4.6), pair("mask", 2.2, 6.4)), hint: "buoy" },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
      { go: both(people([-2, 2]), row("buoy", 5, 4.2), line("eel", [[0, 5]], { sworn: 1 })), left: 2 },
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
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      { go: both(line("bell", [[0, 6.4]]), line("ferrier", [[-2.8, 5.6]]), row("mask", 4, 4.6, { shots: 2 })), left: 1 },
      { go: both(pair("bell", 2.4, 6, { sworn: 1 }), shoal(7, 0, 4.4), line("lantern", [[0, 7]])) },
    ],
  },
  ferry: {
    score: "duel",
    beats: [
      { go: both(people([-1.5, 1.5]), row("watcher", 3, 6)) },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      {
        go: both(
          line("ferrier", [[0, 6.6]]),
          pair("weaver", 3.2, 6.2, { sworn: 1 }),
          pair("bearer", 1.6, 4.6),
          pair("mask", 3.4, 5, { shots: 3 }),
        ),
        left: 1,
      },
      last("nova", 11),
    ],
  },
  hush: {
    score: "toll",
    more: 1,
    beats: [
      { go: people([-2.4, 0, 2.4, -1]) },
      { go: both(people([3, -3, 0], 1.1), pair("weaver", 3.4, 6.4), line("lantern", [[0, 5.6]])) },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      {
        go: both(
          people([0, 1.6, -1.6, 3.2, -3.2], 1.3),
          line("ferrier", [[2.6, 6]]),
          pair("horned", 2.4, 6.6, { sworn: 1 }),
          line("bell", [[0, 6.6]]),
        ),
      },
    ],
  },
  chapel: {
    score: "toll",
    more: 1,
    beats: [
      { go: both(pair("lantern", 2.4, 6), shoal(6, 0, 4.8)) },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      { go: both(line("bell", [[0, 6.4]]), line("ferrier", [[2.8, 5.8]]), pair("bearer", 2.4, 4.6)), left: 1 },
      { go: both(pair("bell", 2.2, 6.2, { sworn: 1 }), pair("lantern", 3.6, 4.6), line("pilgrim", [[0, 4.6]], { arms: 4 })) },
    ],
  },
  islet: {
    score: "duel",
    more: 1,
    beats: [
      { go: both(row("buoy", 6, 4.6), pair("watcher", 2.8, 6.2)), left: 2 },
      { go: both(pair("eel", 2, 5, { sworn: 1 }), row("buoy", 4, 3.8)), left: 2 },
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
      { go: pair("thief", 2, 5.4), hint: "thief", alone: true },
      { go: both(row("watcher", 3, 6.2, { sworn: 1 }), line("thief", [[0, 5]]), pair("pilgrim", 2.2, 6.6, { arms: 3 })), left: 1 },
      { go: both(row("watcher", 5, 6.4, { sworn: 2 }), line("bell", [[0, 6.8]]), line("bearer", [[0, 4.4]])) },
    ],
  },
  names: {
    score: "toll",
    more: 3,
    beats: [
      { go: both(people([-2, 2]), line("weaver", [[0, 6.6]]), pair("lantern", 2.8, 5.4)) },
      { go: pair("thief", 2, 5.4), hint: "thief", alone: true },
      { go: both(pair("bell", 2.6, 6.2), line("ferrier", [[0, 6.6]]), row("mask", 3, 4.6), line("thief", [[3, 5]])), left: 1 },
      { go: both(people([0, -3, 3], 1.2), line("pilgrim", [[0, 5.4]], { arms: 4, sworn: 1 }), pair("eel", 2, 5, { sworn: 1 })), left: 1 },
      { go: both(people([-1.5, 1.5], 1.4), row("horned", 3, 6.4, { sworn: 2 }), pair("watcher", 3.4, 4.8, { sworn: 2 })) },
    ],
  },
  viaduct: {
    score: "hunt",
    more: 1,
    beats: [
      { go: train(5, 5.6, 1), hint: "wagon" },
      { go: pair("thief", 2, 5.4), hint: "thief", alone: true },
      { go: both(train(5, 6.6, 1, { sworn: 1 }), train(5, 4.4, -1), line("thief", [[0, 5.4]])), left: 1 },
      { go: both(train(7, 5.8, -1, { sworn: 2 }), row("watcher", 3, 4.2, { sworn: 1 }), line("lantern", [[0, 7]])) },
    ],
  },
  capella: alone("capella"),

  // Fifth night --------------------------------------------------------------------------------------------
  house: {
    score: "duel",
    more: 2,
    beats: [
      { go: both(people([0]), shoal(7, 0, 5), pair("mask", 3.2, 6.4, { shots: 2 })) },
      { go: tied(5.4), hint: "moored", alone: true },
      { go: both(tied(4.6, 3), pair("bell", 2.4, 6.4, { sworn: 1 }), line("lantern", [[0, 5.6]])), left: 1 },
      {
        go: both(
          people([-2, 2, 0], 1.2),
          pair("pilgrim", 2.4, 5.6, { arms: 4 }),
          pair("weaver", 3.6, 6.6, { sworn: 1 }),
          line("ferrier", [[0, 6.8]]),
        ),
      },
    ],
  },
  water: {
    score: "procession",
    more: 3,
    beats: [
      { go: both(people([-3, -1, 1, 3], 1.2), pair("eel", 2, 5, { sworn: 1 }), pair("horned", 2.6, 6.6)) },
      { go: tied(5.4), hint: "moored", alone: true },
      { go: both(pair("weaver", 3.4, 6.4), line("bell", [[0, 6]]), shoal(8, 0, 4.6)), left: 1 },
      {
        go: both(people([0, -2.4, 2.4], 1.3), row("watcher", 3, 6.2, { sworn: 1 }), tied(4.8, 3), line("pilgrim", [[0, 4.8]], { arms: 4 })),
        left: 1,
      },
      last("hand", 13),
    ],
  },
  roof: {
    score: "duel",
    more: 3,
    beats: [
      { go: both(people([-2.6, 2.6], 1.2), row("horned", 4, 6.6, { sworn: 1 })) },
      { go: tied(5.4), hint: "moored", alone: true },
      { go: both(row("watcher", 4, 6.2, { sworn: 1 }), tied(4.8, 3), line("bell", [[0, 5.4]])), left: 1 },
      { go: both(people([0, -3, 3], 1.4), pair("weaver", 3.4, 6.2, { sworn: 1 }), shoal(8, 0, 5), line("thief", [[0, 6.4]])), left: 1 },
      {
        go: both(
          pair("pilgrim", 2.8, 5.6, { arms: 4, sworn: 1 }),
          pair("bearer", 1.8, 4.6),
          row("horned", 3, 6.8, { sworn: 1 }),
          line("lantern", [[0, 6]]),
        ),
      },
    ],
  },
  abyss: {
    score: "procession",
    more: 2,
    beats: [
      { go: both(row("buoy", 7, 4.2), pair("weaver", 3, 6.4)), left: 2 },
      { go: tied(5.4), hint: "moored", alone: true },
      { go: both(people([-3, 0, 3], 1.3), row("buoy", 5, 3.6), pair("eel", 2, 5), line("bell", [[0, 6.2]], { sworn: 1 })), left: 2 },
      last("hand", 13),
    ],
  },
  algol: alone("algol"),

  // The day --------------------------------------------------------------------------------------------------
  beach: { score: "duel", heat: 0.5, beats: [{ calm: 0.5, go: boss("shade", 5) }] },
  outing: {
    score: "toll",
    beats: [
      { go: both(line("mistress", [[0, 6]]), shoal(6, 0, 4.2)), hint: "mistress" },
      { go: both(line("mistress", [[0, 6.6]]), shoal(8, 0, 4.6), pair("bell", 3.2, 5.6)), left: 1 },
      { go: both(line("mistress", [[0, 5.6]], { sworn: 1 }), pair("bearer", 2.6, 4.4), row("mask", 5, 6.8, { shots: 2 })) },
    ],
  },
  edge: {
    score: "hunt",
    more: 1,
    beats: [
      { go: pair("quill", 2.4, 6), hint: "quill" },
      { go: both(row("quill", 3, 6.4), pair("eel", 2, 5)), left: 1 },
      { go: both(pair("quill", 3, 5.4, { sworn: 1 }), pair("watcher", 1.8, 6.6), line("ferrier", [[0, 5.4]])), left: 1 },
      { go: both(row("quill", 4, 6.4, { sworn: 2 }), tied(4.8, 3), line("thief", [[0, 5.4]])) },
    ],
  },
  sol: alone("sol"),

  // The quay, two years ago ------------------------------------------------------------------------------------
  queue: {
    score: "procession",
    more: 1,
    beats: [
      { go: row("mask", 7, 5.8, { shots: 3 }) },
      { go: both(row("horned", 3, 6.4, { sworn: 1 }), pair("bearer", 1.6, 4.4), pair("pilgrim", 2.8, 5.4, { arms: 4 })), left: 1 },
      {
        go: both(people([-2.4, 0, 2.4], 1.2), pair("weaver", 3.4, 6.4, { sworn: 1 }), pair("bell", 1.8, 5.4), line("ferrier", [[0, 6.8]])),
        left: 1,
      },
      { go: both(shoal(9, 0, 4.6), tied(5.4, 3), pair("lantern", 3, 6.4), line("quill", [[0, 6]], { sworn: 1 })) },
    ],
  },
  second: {
    score: "duel",
    more: 2,
    beats: [
      { go: both(row("buoy", 7, 4), row("watcher", 4, 6.4, { sworn: 1 })), left: 2 },
      { go: both(train(6, 6.6, 1, { sworn: 1 }), pair("eel", 2, 5, { sworn: 1 })), left: 1 },
      { go: both(people([-3, -1, 1, 3], 1.4), pair("weaver", 3.4, 6.2, { sworn: 2 }), shoal(7, 0, 4.4), pair("buoy", 2, 4)), left: 2 },
      last("hand", 13),
    ],
  },
  ledger: {
    score: "toll",
    more: 2,
    beats: [
      { go: both(pair("quill", 2.8, 6, { sworn: 1 }), pair("bell", 1.6, 5.4)) },
      { go: both(row("watcher", 4, 6.4, { sworn: 2 }), line("quill", [[0, 5]]), line("thief", [[2.6, 5]])), left: 1 },
      { go: both(row("pilgrim", 3, 5.8, { arms: 4, sworn: 1 }), pair("quill", 3.4, 4.6), line("ferrier", [[0, 6.8]])), left: 1 },
      { go: both(line("mistress", [[0, 6.2]], { sworn: 1 }), row("quill", 3, 5.4, { sworn: 1 }), tied(5, 3.2)) },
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
  if (!next.alone && !w.foes.some((f) => f.boss || f.kind === "mistress")) reinforce(w);
  if (!w.oaths.has("host")) return;
  // The procession: as many sworn enemies again, or at least one.
  const fresh = w.foes.slice(before).filter((f) => !f.boss && !f.limb && !f.elite && !f.school);
  const count = Math.max(1, w.foes.slice(before).filter((f) => f.elite).length);
  fresh.slice(-count).forEach((f, i) => swear(f, SWEARS[(b.i + i) % 3]));
}
