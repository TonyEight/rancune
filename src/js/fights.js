/**
 * What comes in each fight, and when. A place is played in three acts: it is set, it turns over, it ends. Each act is
 * a list of beats, and a beat starts once the previous one is nearly beaten. Between two acts there is a breath: time
 * to pick things up, a life to fetch, and the place to start again from after a defeat.
 *
 * Formations are written as places on the field: x from -4 to 4, y from 3 to 7. Each new kind of enemy comes
 * alone first, then mixed with those the player already knows.
 */
import { CHIEFS, chiefOf } from "./chiefs.js";
import { foeOf, SWEARS, swear } from "./foes.js";
import { GROUPS } from "./groups.js";
import { besiege, horde } from "./horde.js";
import { TAU } from "./math.js";
import { STARS } from "./stars.js";
import { settleDown, turnOver } from "./turns.js";
import { between, orbless, relive, say, spawn } from "./world.js";

/** Seconds of a breath. */
export const BREATH = 4.6;

/**
 * Enemies coming from the top, each one to its place.
 * @param {string} kind
 * @param {number[][]} places
 * @param {object} more clad, sworn: number of enemies that are clad, then sworn, from the first one
 */
const line =
  (kind, places, { sworn = 0, clad = 0, ...more } = {}) =>
  (w) =>
    places.forEach(([x, y], i) => {
      const f = spawn(w, kind, x * 1.5, 10 + i * 0.7, { tx: x, ty: y, clock: -i * 0.35, ...more });
      if (i < clad) swear(f, "clad");
      else if (i < clad + sworn) swear(f, SWEARS[Math.floor(between(w, 0, 2.999))]);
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
  const f = spawn(w, kind, 0, y, STARS[kind] ? { sky: kind, phase: 1 + w.from } : {});
  // A second try starts from the phase already reached.
  if (f.star && w.from) f.life = f.full * [1, 0.66, 0.33][w.from];
  say(w, "boss", { kind, id: f.id, title: f.title, star: !!f.star });
};

/**
 * A boss that only shows itself: it leaves once it has lost a part of its life, and will come back.
 * @param {string} kind
 * @param {number} y
 * @param {number} share
 */
const glimpse = (kind, y, share) => (w) => {
  const f = spawn(w, kind, 0, y, { flees: true });
  f.life = f.full *= share;
  say(w, "appear", { x: 0, y });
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

/**
 * A tight group, made for a rite or a small constellation.
 * @param {string} kind
 * @param {number} n
 * @param {number} x
 * @param {number} y
 * @param {object} more
 */
const pack = (kind, n, x, y, more) =>
  line(
    kind,
    Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * 1.05, y + Math.sin((i / n) * TAU) * 0.8]),
    more,
  );

/**
 * Brings a chief in: an enemy that the player knows, bigger, with one more attack.
 * @param {string} kind
 */
export const leader = (kind) => (w) => {
  const base = foeOf(kind, w.hard);
  const f = spawn(w, kind, 0, 12, {
    tx: 0,
    ty: 5.2,
    ...chiefOf(kind, base, ((w.script.chased ? 0.6 : 1) * foeOf("hand", w.hard).life) / foeOf("hand", 1).life),
  });
  if (kind === "bearer") f.guard = true;
  say(w, "boss", { kind, id: f.id, title: f.title, over: CHIEFS[kind].over, chief: true });
};

Object.assign(GROUPS, { fry: shoal(5, 0, 5), moored: tied(5.4, 3) });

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
  const n = Math.min(list.length, Math.floor((w.hard - 0.92) * 3.2) + (w.script.more ?? 0));
  for (let i = 0; i < n; i++) {
    const x = (i % 2 ? -1 : 1) * between(w, 0.6, 3.9);
    spawn(w, list[i], x * 1.4, 11 + i, { tx: x, ty: between(w, 4.4, 7), clock: -0.5 * i });
  }
}

/**
 * Beat of a star alone, as the survival asks for it: shorter than hers, without any horde between her phases.
 * @param {string} kind
 */
export const star = (kind) => boss(kind, 5);

/**
 * A crowd drawn from a list of kinds, spread over the field.
 * @param {string[]} kinds
 * @param {number} n
 * @param {{ clad: number, sworn: number }} more
 */
export const sent =
  (kinds, n, { clad, sworn }) =>
  (w) => {
    for (let i = 0; i < n; i++) {
      const kind = kinds[i % kinds.length];
      if (kind === "fry") {
        shoal(5, 0, 5)(w);
        continue;
      }
      if (kind === "moored") {
        tied(5.4, 3)(w);
        continue;
      }
      const x = -3.6 + (7.2 * i) / Math.max(1, n - 1);
      line(kind, [[x, 4.6 + ((i * 7) % 5) * 0.55]], { clad: i < clad ? 1 : 0, sworn: i >= clad && i < clad + sworn ? 1 : 0 })(w);
    }
  };

/**
 * Beat that brings a boss.
 * @param {string} kind
 * @param {number} y
 */
const last = (kind, y = 12) => ({ calm: 2, go: boss(kind, y), still: true });

/**
 * Beat that brings the chief of a place.
 * @param {string} kind
 */
const chief = (kind) => ({ calm: 1.6, go: leader(kind), still: true });

/**
 * Beat made of a horde, with others among it.
 * @param {string} path
 * @param {number} n
 * @param {...Function} others
 */
const flood = (path, n, ...others) => ({
  go: (w) => both(horde(path, n), ...others)(w),
  left: Math.min(6, n >> 2),
  horde: true,
  hint: "horde",
});

/**
 * Beat that holds for a while: whoever falls is replaced at once, so the pressure stays the same however strong the
 * player is. Then the last ones have to fall.
 * @param {number} last seconds
 * @param {number} at enemies kept on the field
 * @param {string[]} kinds who comes, in turn
 */
const siege = (last, at, kinds) => ({ go: () => {}, siege: { last, at, kinds }, left: 1, hint: "siege" });

/**
 * A place in three acts. The turn of the place starts with the second one, and leaves the field to a boss.
 * @param {{ score: string, more?: number, heat?: number }} how
 * @param {...object[]} acts
 */
const place = (how, ...acts) => ({ ...how, beats: acts.flatMap((beats, act) => beats.map((b) => ({ ...b, act }))) });

/**
 * Fight against a star alone. Her three phases are its acts.
 * @param {string} kind
 */
const alone = (kind) => ({ score: kind, star: true, heat: 0.55, beats: [{ calm: 0.5, go: boss(kind, 5), act: 0 }] });

/**
 * Fights by name. score: music. more: reinforcements added on top of those of the difficulty. beats: go (arrivals),
 * left (enemies that may remain before the next beat), calm (silence before the beat), hint (advice given to
 * beginners), alone (a new enemy shows itself: nobody comes in addition), horde (husks), siege (whoever falls is replaced), still (the place stops moving).
 */
export const FIGHTS = {
  // First night -----------------------------------------------------------------------------------
  quay: place(
    { score: "hunt" },
    [
      { go: row("mask", 3, 5.8, { pace: 3.6 }), hint: "mark" },
      { go: pair("horned", 2.2, 6), hint: "pierce" },
    ],
    [
      { go: shoal(6, 0, 5.2), hint: "fry", alone: true },
      flood("rain", 16),
      siege(6, 4, ["mask", "horned", "lantern"]),
      { go: both(row("lantern", 2, 6.2), pair("mask", 2, 4.6)), left: 1 },
    ],
    [
      { go: both(line("pilgrim", [[0, 4.8]]), pair("horned", 3, 6.2)), hint: "counter", left: 1 },
      flood("bloom", 18),
      { go: ring(7, 4.2, 2.6), hint: "seven" },
    ],
  ),
  market: place(
    { score: "hunt" },
    [
      { go: both(line("lantern", [[0, 5.6]]), pair("mask", 1.9, 4.8)), hint: "lantern" },
      { go: line("bearer", [[0, 5]]), hint: "bearer", alone: true },
      { go: both(pair("lantern", 2.6, 6), pack("mask", 5, 0, 5), line("pilgrim", [[0, 7]])), left: 1 },
      flood("snake", 18),
    ],
    [
      { go: both(line("bearer", [[-1.8, 4.6]]), line("lantern", [[1.8, 6]]), row("mask", 3, 6.4, { sworn: 1 })), hint: "sworn", left: 1 },
      flood("rain", 22, line("lantern", [[0, 6]])),
      siege(8, 5, ["bearer", "lantern", "mask", "pilgrim"]),
      { go: both(shoal(7, 0, 5), pair("pilgrim", 3, 6.2)), left: 1 },
    ],
    [
      { go: both(pair("bearer", 2.4, 4.6), line("horned", [[0, 6.9]], { clad: 1 })), hint: "clad", left: 1 },
      flood("wall", 27),
      siege(6, 5, ["horned", "lantern", "bearer"]),
      chief("lantern"),
    ],
  ),
  clinic: place(
    { score: "procession" },
    [
      { go: both(people([-2, 1.6]), pair("lantern", 1.8, 6)), hint: "soul" },
      { go: both(people([0, -2.6, 2.6]), pair("horned", 2.4, 6.4), line("lantern", [[0, 5.4]])) },
      flood("cross", 18, people([0])),
      { go: line("bearer", [[0, 4.8]]), hint: "bearer", alone: true },
    ],
    [
      { go: both(people([1.2, -1.2]), shoal(7, 0, 5.4)), hint: "fry", alone: true },
      flood("bloom", 18, people([-3])),
      siege(7, 5, ["lantern", "pilgrim", "bearer", "horned"]),
      { go: both(people([2]), pack("mask", 5, -1.8, 5.4), line("lantern", [[2.6, 6]])), left: 1 },
    ],
    [
      { go: both(people([3, -3]), line("pilgrim", [[0, 5.2]], { arms: 3, sworn: 1 }), shoal(6, 0, 6.4)), left: 1 },
      flood("rain", 24, people([-1, 1])),
      { go: both(people([0, 2.4]), row("bearer", 3, 5), line("lantern", [[0, 6.8]])), left: 1 },
      { go: both(people([-2, 2]), pair("horned", 2.6, 6.4, { clad: 1 }), shoal(7, 0, 5)), hint: "clad" },
    ],
  ),
  pier: place(
    { score: "procession" },
    [
      { go: both(pair("pilgrim", 2.4, 5.2), line("lantern", [[0, 6.4]])) },
      { go: line("bearer", [[0, 5]]), hint: "bearer", alone: true },
      siege(7, 5, ["pilgrim", "lantern", "mask"]),
      flood("snake", 20),
    ],
    [
      { go: both(pair("bearer", 2.2, 4.8), row("horned", 2, 6.8, { sworn: 1 }), line("lantern", [[0, 6]])), left: 1 },
      flood("rain", 20),
      siege(8, 5, ["bearer", "horned", "pilgrim", "lantern"]),
      { go: both(shoal(7, 0, 5), line("pilgrim", [[0, 6.4]], { clad: 1 })), hint: "clad", left: 1 },
    ],
    [flood("wall", 27, line("bearer", [[0, 6]])), siege(7, 5, ["pilgrim", "bearer", "lantern"]), last("hand", 13)],
  ),
  tank: place(
    { score: "toll" },
    [
      { go: both(line("lantern", [[0, 6.2]]), row("mask", 3, 5, { shots: 2 })) },
      { go: shoal(7, 0, 5.4), hint: "fry", alone: true },
      flood("cross", 20),
      { go: pair("bearer", 2.4, 4.8), hint: "bearer", alone: true },
    ],
    [
      { go: both(pair("pilgrim", 2.2, 5.6), pair("lantern", 3.3, 6.4)), left: 1 },
      flood("rain", 22),
      siege(8, 5, ["pilgrim", "lantern", "mask", "bearer", "fry"]),
      { go: both(shoal(7, 0, 4.8), pack("mask", 5, 0, 6.4)), left: 1 },
    ],
    [
      { go: both(shoal(7, 0, 4.8), line("lantern", [[0, 6]], { sworn: 1 }), pair("horned", 3.2, 6.6)), left: 1 },
      flood("bloom", 27),
      siege(6, 5, ["horned", "pilgrim", "lantern"]),
      chief("pilgrim"),
    ],
  ),
  betelgeuse: alone("betelgeuse"),

  // Second night ------------------------------------------------------------------------------------
  tunnel: place(
    { score: "hunt" },
    [
      { go: both(pair("horned", 2.6, 6.6), line("weaver", [[0, 6.2]])) },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
      flood("snake", 24),
      { go: both(line("eel", [[0, 5]]), pair("bearer", 2.4, 4.8), line("lantern", [[0, 6.4]])), left: 1 },
    ],
    [
      { go: both(pack("lantern", 3, 0, 6), pair("horned", 1.6, 5, { sworn: 1 })), left: 1 },
      flood("rain", 26),
      siege(8, 5, ["horned", "eel", "bearer", "lantern"]),
      { go: both(pair("eel", 1.6, 5), line("bearer", [[0, 4.8]])), left: 1 },
    ],
    [
      { go: both(row("horned", 3, 6.6, { clad: 1, sworn: 1, pace: 2 }), line("bearer", [[0, 4.8]])), hint: "clad", left: 1 },
      flood("wall", 36),
      siege(7, 5, ["weaver", "horned", "pilgrim"]),
      chief("eel"),
    ],
  ),
  cranes: place(
    { score: "procession" },
    [
      { go: both(line("weaver", [[-3, 6.4]]), pair("lantern", 1.8, 5.4)), hint: "weaver" },
      { go: both(pair("weaver", 3.4, 6.2), shoal(6, 0, 4.8)) },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
      flood("cross", 24),
    ],
    [
      { go: both(line("weaver", [[2.6, 6.6]], { sworn: 1 }), row("mask", 4, 5.6, { shots: 2 })), left: 1 },
      flood(
        "snake",
        24,
        line("buoy", [
          [-2, 5],
          [2, 5],
        ]),
      ),
      siege(7, 5, ["weaver", "lantern", "pilgrim", "eel"]),
      { go: both(line("eel", [[0, 5]]), pair("bearer", 2, 5.4)), left: 1 },
    ],
    [
      { go: both(line("pilgrim", [[-1.4, 5]], { arms: 3, clad: 1 }), line("weaver", [[2.6, 6.6]])), left: 1 },
      flood("rain", 30),
      chief("weaver"),
    ],
  ),
  register: place(
    { score: "procession", more: 1 },
    [
      { go: both(pair("pilgrim", 2.6, 5.4, { arms: 3 }), line("lantern", [[0, 6.2]])) },
      flood("rain", 24),
      { go: both(line("bearer", [[0, 4.8]], { sworn: 1 }), pair("weaver", 3.4, 6.6)), left: 1 },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
    ],
    [
      { go: both(line("pilgrim", [[0, 5.2]], { arms: 4, sworn: 1 }), pair("lantern", 1.9, 6.2)), left: 1 },
      flood("bloom", 27),
      siege(8, 6, ["pilgrim", "lantern", "weaver", "bearer", "fry"]),
      { go: both(line("eel", [[0, 5]]), shoal(8, 0, 5)), left: 1 },
    ],
    [
      { go: both(pair("weaver", 3, 6.4, { clad: 1 }), shoal(7, 0, 4)), left: 1 },
      flood("cross", 28, line("bearer", [[0, 5.4]])),
      { go: both(row("pilgrim", 3, 5.6, { arms: 3, sworn: 1 }), pair("lantern", 3.4, 6.6)), left: 1 },
      siege(6, 6, ["eel", "pilgrim", "weaver"]),
      { go: both(pair("bearer", 2.2, 4.8), line("eel", [[0, 5]], { sworn: 1 })) },
    ],
  ),
  dam: place(
    { score: "procession" },
    [
      { go: both(row("buoy", 4, 4.6), pair("lantern", 2.2, 6.4)), hint: "buoy" },
      { go: line("eel", [[0, 5]]), hint: "eel", alone: true },
      flood("snake", 24, people([0])),
      { go: both(row("buoy", 5, 4.2), line("weaver", [[0, 6.6]])), left: 2 },
    ],
    [
      { go: both(people([-2, 2]), line("eel", [[0, 5]], { sworn: 1 }), pair("lantern", 3, 6.4)), left: 1 },
      flood("rain", 28),
      siege(8, 5, ["eel", "buoy", "lantern", "weaver", "fry"]),
      { go: both(line("pilgrim", [[0, 5.6]], { arms: 4 }), row("buoy", 5, 4.4)), left: 2 },
    ],
    [
      { go: both(people([1.5, -1.5]), pair("bearer", 2.4, 5, { clad: 1 }), line("eel", [[0, 5]])), left: 1 },
      flood("bloom", 27),
      siege(6, 5, ["bearer", "pilgrim", "buoy"]),
      chief("eel"),
    ],
  ),
  antares: alone("antares"),

  // Third night -----------------------------------------------------------------------------------------
  school: place(
    { score: "toll", more: 1 },
    [
      { go: both(line("bell", [[0, 6]]), pair("watcher", 2.4, 4.8)), hint: "bell" },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      flood("snake", 26),
      { go: both(line("bell", [[0, 6.4]]), line("ferrier", [[-2.8, 5.6]]), row("mask", 4, 4.6, { shots: 2 })), left: 1 },
    ],
    [
      { go: both(shoal(7, 0, 4.4), line("bell", [[0, 6.8]])), left: 1 },
      flood("rain", 28),
      siege(9, 6, ["watcher", "ferrier", "bell", "lantern"]),
      { go: both(pair("lantern", 2.6, 6.4), pack("watcher", 4, 0, 5)), left: 1 },
    ],
    [
      { go: both(pair("ferrier", 2.4, 6, { clad: 1 }), row("mask", 3, 4.8)), left: 1 },
      flood("cross", 32),
      siege(7, 6, ["mask", "watcher", "bearer", "ferrier"]),
      chief("bell"),
    ],
  ),
  ferry: place(
    { score: "duel" },
    [
      { go: both(people([-1.5, 1.5]), row("watcher", 3, 6)) },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      siege(6, 5, ["watcher", "weaver", "lantern", "fry"]),
      flood("rain", 26),
    ],
    [
      {
        go: both(line("ferrier", [[0, 6.6]]), pair("weaver", 3.2, 6.2, { sworn: 1 }), pair("bearer", 1.6, 4.6)),
        left: 1,
      },
      flood("cross", 28, people([0])),
      siege(8, 6, ["ferrier", "watcher", "bearer", "weaver"]),
      { go: both(row("watcher", 3, 6.2, { clad: 1 }), shoal(7, 0, 4.6)), left: 1 },
    ],
    [flood("bloom", 27, line("lantern", [[0, 6.4]])), last("nova", 11)],
  ),
  hush: place(
    { score: "toll", more: 1 },
    [
      { go: both(people([-2.4, 0, 2.4, -1]), pair("lantern", 3, 6)), left: 1 },
      { go: both(people([3, -3, 0], 1.1), pair("weaver", 3.4, 6.4), line("lantern", [[0, 5.6]])) },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      flood("snake", 24, people([-2, 2])),
    ],
    [
      { go: both(people([0, 1.6, -1.6], 1.2), pair("bearer", 2.4, 5), line("bell", [[0, 6.6]])), left: 1 },
      flood("bloom", 27, people([1])),
      siege(8, 6, ["weaver", "bearer", "bell", "pilgrim"]),
      { go: both(people([-3, 3]), shoal(8, 0, 5)), left: 1 },
    ],
    [
      {
        go: both(people([0, 1.6, -1.6, 3.2, -3.2], 1.3), line("ferrier", [[2.6, 6]]), pair("horned", 2.4, 6.6, { clad: 1 })),
        left: 1,
      },
      flood("rain", 32, people([0, -2])),
      { go: both(people([2, -2], 1.2), pair("bell", 2.2, 6.2, { sworn: 1 }), line("eel", [[0, 5]])) },
    ],
  ),
  chapel: place(
    { score: "toll", more: 1 },
    [
      { go: both(pair("lantern", 2.4, 6), shoal(6, 0, 4.8)) },
      { go: line("ferrier", [[0, 5.6]]), hint: "ferrier", alone: true },
      flood("rain", 26),
      { go: both(line("bell", [[0, 6.4]]), line("ferrier", [[2.8, 5.8]]), pair("bearer", 2.4, 4.6)), left: 1 },
    ],
    [
      { go: both(row("lantern", 3, 6), pack("mask", 5, 0, 4.6)), left: 1 },
      flood("bloom", 27),
      siege(8, 6, ["lantern", "eel", "ferrier", "pilgrim"]),
      { go: both(line("pilgrim", [[0, 5]], { arms: 4 }), pair("eel", 2, 5)), left: 1 },
    ],
    [
      { go: both(pair("bell", 2.2, 6.2, { clad: 1 }), pair("lantern", 3.6, 4.6)), left: 1 },
      flood("wall", 45),
      siege(6, 6, ["bell", "bearer", "watcher"]),
      chief("ferrier"),
    ],
  ),
  islet: place(
    { score: "duel", more: 1 },
    [
      { go: both(row("buoy", 6, 4.6), pair("watcher", 2.8, 6.2)), left: 2 },
      flood("cross", 28),
      siege(6, 6, ["watcher", "buoy", "lantern"]),
      { go: line("ferrier", [[0, 6]]), hint: "ferrier", alone: true },
    ],
    [
      { go: both(pair("eel", 2, 5, { sworn: 1 }), pair("bearer", 2, 5)), left: 1 },
      flood("snake", 28),
      siege(8, 6, ["bearer", "watcher", "ferrier", "eel"]),
      { go: both(row("watcher", 3, 6.2, { clad: 1 }), shoal(7, 0, 4.6)), left: 1 },
    ],
    [flood("rain", 30, line("bell", [[0, 6.4]])), siege(6, 6, ["bell", "watcher", "weaver"]), last("hand", 13)],
  ),
  mira: alone("mira"),

  // Fourth night -----------------------------------------------------------------------------------------
  guard: place(
    { score: "hunt", more: 1 },
    [
      { go: row("watcher", 3, 6), hint: "watcher" },
      { go: pair("thief", 2, 5.4), hint: "thief", alone: true },
      flood("cross", 30, line("thief", [[0, 6.4]])),
      { go: both(row("watcher", 3, 6.2, { sworn: 1 }), pair("pilgrim", 2.2, 6.6, { arms: 3 })), left: 1 },
    ],
    [
      { go: both(line("bell", [[0, 6.8]]), pack("watcher", 4, 0, 5.2)), left: 1 },
      flood("rain", 32),
      siege(9, 7, ["watcher", "thief", "bearer", "pilgrim"]),
      { go: both(pair("bearer", 2.4, 4.8), row("watcher", 3, 6.6, { clad: 1 })), left: 1 },
    ],
    [
      { go: both(row("watcher", 5, 6.4, { sworn: 2 }), line("bearer", [[0, 4.4]])), left: 1 },
      flood("snake", 34),
      siege(8, 7, ["watcher", "horned", "bell"]),
      chief("watcher"),
    ],
  ),
  names: place(
    { score: "toll", more: 1 },
    [
      { go: both(people([-2, 2]), line("weaver", [[0, 6.6]]), pair("lantern", 2.8, 5.4)) },
      { go: pair("thief", 2, 5.4), hint: "thief", alone: true },
      flood("bloom", 27, people([0])),
      { go: both(pair("bell", 2.6, 6.2), line("ferrier", [[0, 6.6]]), line("thief", [[3, 5]])), left: 1 },
    ],
    [
      { go: both(people([0, -3, 3], 1.2), line("pilgrim", [[0, 5.4]], { arms: 4, sworn: 1 })), left: 1 },
      flood("rain", 32),
      siege(8, 6, ["thief", "bell", "pilgrim", "eel"]),
      { go: both(pair("eel", 2, 5, { sworn: 1 }), line("bearer", [[0, 5]])), left: 1 },
    ],
    [
      { go: both(people([-1.5, 1.5], 1.4), row("horned", 3, 6.4, { clad: 1, sworn: 1 }), pair("watcher", 3.4, 4.8)), left: 1 },
      flood("wall", 45, people([0])),
      chief("thief"),
    ],
  ),
  viaduct: place(
    { score: "hunt" },
    [
      { go: train(5, 5.6, 1), hint: "wagon" },
      { go: pair("thief", 2, 5.4), hint: "thief", alone: true },
      flood("snake", 30),
      { go: both(train(5, 6.6, 1, { sworn: 1 }), line("thief", [[0, 5.4]])), left: 1 },
    ],
    [
      { go: both(train(5, 4.8, -1), pair("watcher", 2.4, 6.6)), left: 1 },
      flood("cross", 32),
      siege(8, 6, ["watcher", "thief", "horned", "lantern", "fry"]),
      { go: both(row("watcher", 3, 4.8, { clad: 1 }), line("lantern", [[0, 7]])), left: 1 },
    ],
    [
      { go: both(train(5, 5.8, -1, { sworn: 1 }), pack("watcher", 3, 0, 4)), left: 1 },
      flood("rain", 34),
      siege(6, 6, ["watcher", "bearer", "weaver"]),
      chief("wagon"),
    ],
  ),
  capella: alone("capella"),

  // Fifth night --------------------------------------------------------------------------------------------
  house: place(
    { score: "duel", more: 1 },
    [
      { go: both(people([0]), shoal(7, 0, 5), pair("lantern", 3.2, 6.4)) },
      { go: tied(5.4), hint: "moored", alone: true },
      flood("rain", 30),
      { go: both(tied(4.6, 3), pair("bell", 2.4, 6.4, { sworn: 1 }), line("lantern", [[0, 5.6]])), left: 1 },
    ],
    [
      { go: both(people([-1, 1]), pair("bearer", 1.6, 5), line("pilgrim", [[0, 6.6]], { arms: 4 })), left: 1 },
      flood("snake", 32),
      siege(7, 6, ["bearer", "pilgrim", "ferrier", "lantern"]),
      { go: both(line("ferrier", [[0, 6.8]]), pack("mask", 5, 0, 5)), left: 1 },
    ],
    [
      { go: both(people([-2, 2, 0], 1.2), pair("pilgrim", 2.4, 5.6, { arms: 4 }), pair("weaver", 3.6, 6.6, { clad: 1 })), left: 1 },
      flood("bloom", 36),
      chief("bearer"),
    ],
  ),
  water: place(
    { score: "procession", more: 1 },
    [
      { go: both(people([-3, -1, 1, 3], 1.2), pair("eel", 2, 5, { sworn: 1 }), pair("lantern", 2.6, 6.6)) },
      { go: tied(5.4), hint: "moored", alone: true },
      siege(7, 6, ["eel", "weaver", "lantern", "fry"]),
      flood("cross", 32),
    ],
    [
      { go: both(pair("weaver", 3.4, 6.4), line("bell", [[0, 6]]), shoal(8, 0, 4.6)), left: 1 },
      flood("rain", 32, people([0])),
      siege(8, 6, ["watcher", "bell", "pilgrim", "eel"]),
      { go: both(row("watcher", 3, 6.2, { clad: 1 }), line("pilgrim", [[0, 4.8]], { arms: 4 })), left: 1 },
    ],
    [flood("snake", 34, people([-2.4, 2.4])), { go: both(tied(4.8, 3), line("ferrier", [[0, 6.4]])), left: 1 }, last("hand", 13)],
  ),
  roof: place(
    { score: "duel", more: 1 },
    [
      { go: both(people([-2.6, 2.6], 1.2), row("horned", 3, 6.6, { sworn: 1 }), line("bell", [[0, 6]])) },
      { go: tied(5.4), hint: "moored", alone: true },
      flood("bloom", 36, people([0])),
      { go: both(row("watcher", 4, 6.2, { sworn: 1 }), line("bell", [[0, 5.4]])), left: 1 },
    ],
    [
      { go: both(people([0, -3, 3], 1.4), pair("weaver", 3.4, 6.2, { sworn: 1 }), shoal(8, 0, 5)), left: 1 },
      flood("rain", 34),
      siege(8, 6, ["watcher", "thief", "weaver", "horned"]),
      { go: both(tied(4.8, 3), line("thief", [[0, 6.4]])), left: 1 },
    ],
    [
      { go: both(pair("pilgrim", 2.8, 5.6, { arms: 4, clad: 1 }), pair("bearer", 1.8, 4.6), line("lantern", [[0, 6]])), left: 1 },
      flood("wall", 45, people([-1, 1])),
      chief("horned"),
    ],
  ),
  abyss: place(
    { score: "procession", more: 1 },
    [
      { go: both(row("buoy", 7, 4.2), pair("weaver", 3, 6.4)), left: 2 },
      { go: tied(5.4), hint: "moored", alone: true },
      siege(7, 6, ["buoy", "weaver", "eel"]),
      flood("snake", 34),
    ],
    [
      { go: both(people([-2, 0, 2], 1.3), row("buoy", 5, 4), line("bell", [[0, 6.2]], { sworn: 1 })), left: 2 },
      flood("bloom", 36),
      siege(8, 7, ["watcher", "bell", "pilgrim", "eel"]),
      { go: both(pair("eel", 2, 5), row("watcher", 3, 6.4, { clad: 1 })), left: 1 },
    ],
    [flood("cross", 36, tied(5.4)), siege(7, 7, ["bearer", "weaver", "watcher", "moored"]), last("hand", 13)],
  ),
  algol: alone("algol"),

  // The day --------------------------------------------------------------------------------------------------
  beach: place(
    { score: "duel", heat: 0.5 },
    [{ calm: 0.5, go: glimpse("shade", 5, 0.4) }, flood("snake", 30)],
    [
      flood(
        "bloom",
        27,
        line("echo", [
          [-3, 5.4],
          [3, 5.4],
        ]),
      ),
      { go: glimpse("shade", 5, 0.45) },
      siege(8, 5, ["echo", "watcher", "lantern", "moored"]),
      flood("rain", 32, pair("echo", 1.8, 5)),
    ],
    [flood("cross", 32), last("shade", 5)],
  ),
  outing: place(
    { score: "toll" },
    [
      { go: both(line("mistress", [[0, 6]]), shoal(6, 0, 4.2)), hint: "mistress" },
      flood("wall", 36),
      { go: both(pair("bell", 3.2, 5.6), pair("bearer", 1.6, 5)), left: 1 },
    ],
    [
      { go: both(shoal(8, 0, 4.8), pair("thief", 2.4, 6)), left: 1 },
      flood("snake", 34),
      siege(8, 6, ["bell", "bearer", "thief", "lantern"]),
      { go: both(line("mistress", [[0, 6.6]]), pair("lantern", 3.2, 5.6)), left: 1 },
    ],
    [
      { go: both(pair("bearer", 2.6, 5, { clad: 1 }), row("mask", 5, 6.8, { shots: 2 })), left: 1 },
      flood("rain", 36),
      siege(6, 6, ["watcher", "bell", "pilgrim", "moored"]),
      chief("mistress"),
    ],
  ),
  edge: place(
    { score: "hunt", more: 1 },
    [
      { go: pair("quill", 2.4, 6), hint: "quill" },
      flood("cross", 32),
      siege(6, 6, ["quill", "watcher", "eel", "fry"]),
      { go: both(row("quill", 3, 6.4), line("eel", [[0, 5]])), left: 1 },
    ],
    [
      { go: both(pair("watcher", 1.8, 6.6), line("ferrier", [[0, 5.4]]), line("quill", [[0, 6.8]], { sworn: 1 })), left: 1 },
      flood("rain", 34),
      siege(8, 7, ["quill", "ferrier", "watcher", "thief"]),
      { go: both(tied(4.8, 3), line("thief", [[0, 5.4]])), left: 1 },
    ],
    [
      { go: both(row("quill", 3, 6.4, { clad: 1, sworn: 1 }), pair("eel", 2, 5)), left: 1 },
      flood("bloom", 36),
      siege(6, 7, ["quill", "bearer", "weaver", "moored"]),
      chief("quill"),
    ],
  ),
  sol: alone("sol"),

  // The quay, two years ago ------------------------------------------------------------------------------------
  queue: place(
    { score: "procession" },
    [
      { go: both(row("mask", 5, 5.8, { shots: 3 }), line("bell", [[0, 6.8]])) },
      flood("wall", 45),
      { go: both(row("horned", 3, 6.4, { sworn: 1 }), pair("bearer", 1.6, 4.4)), left: 1 },
    ],
    [
      { go: both(people([-2.4, 0, 2.4], 1.2), pair("weaver", 3.4, 6.4, { sworn: 1 }), line("ferrier", [[0, 6.8]])), left: 1 },
      { go: both(shoal(9, 0, 4.6), tied(5.4, 3)), left: 1 },
      { go: both(pair("pilgrim", 2.8, 5.4, { arms: 4 }), pair("lantern", 1.4, 6.6)), left: 1 },
    ],
    [
      { go: both(line("quill", [[0, 6]], { clad: 1 }), pair("bell", 1.8, 5.4), people([0])), left: 1 },
      flood("rain", 38),
      { go: both(people([-3, 3]), pair("eel", 2, 5, { sworn: 1 }), pair("lantern", 3, 6.4)), left: 1 },
      { go: both(people([0, 1.5]), pair("ferrier", 2.4, 6.2), pack("mask", 5, 0, 5)) },
    ],
  ),
  second: place(
    { score: "duel", more: 1 },
    [
      { go: both(row("buoy", 7, 4), row("watcher", 4, 6.4, { sworn: 1 })), left: 2 },
      flood("snake", 36),
      { go: both(train(5, 6.6, 1, { sworn: 1 }), line("eel", [[0, 5]], { sworn: 1 })), left: 1 },
    ],
    [
      { go: both(people([-3, -1, 1, 3], 1.4), pair("weaver", 3.4, 6.2, { sworn: 1 }), shoal(7, 0, 4.4)), left: 2 },
      flood("cross", 36),
      siege(8, 7, ["watcher", "weaver", "eel", "bearer", "fry"]),
      { go: both(row("watcher", 3, 6.2, { clad: 1 }), pair("bearer", 2, 5)), left: 1 },
    ],
    [flood("bloom", 45, line("lantern", [[0, 6.4]])), siege(6, 7, ["buoy", "watcher", "bell", "moored"]), last("hand", 13)],
  ),
  ledger: place(
    { score: "toll", more: 1 },
    [
      { go: both(pair("quill", 2.8, 6, { sworn: 1 }), pair("bell", 1.6, 5.4)) },
      flood("rain", 36),
      siege(6, 7, ["quill", "bell", "watcher"]),
      { go: both(row("watcher", 4, 6.4, { sworn: 1 }), line("thief", [[2.6, 5]])), left: 1 },
    ],
    [
      { go: both(row("pilgrim", 3, 5.8, { arms: 4, sworn: 1 }), line("ferrier", [[0, 6.8]])), left: 1 },
      flood("bloom", 36),
      siege(8, 7, ["pilgrim", "thief", "quill", "ferrier"]),
      { go: both(line("mistress", [[0, 6.2]]), pair("quill", 3, 5.4)), left: 1 },
    ],
    [
      { go: both(tied(5, 3.2), row("quill", 3, 6.4, { clad: 1 })), left: 1 },
      flood("snake", 38),
      siege(6, 7, ["watcher", "quill", "bearer", "moored"]),
      chief("quill"),
    ],
  ),
  vesper: alone("vesper"),
};

/**
 * Number of acts of a fight: three for a place, one for each phase of a star.
 * @param {object} script
 */
export const actsOf = (script) => (script.star ? 3 : 1 + Math.max(...script.beats.map((b) => b.act ?? 0)));

/**
 * The breath between two acts: what flies burns, the place calms down, and a life falls for whoever goes and takes it.
 * @param {object} w
 */
export function rest(w) {
  w.breath = BREATH;
  orbless(w, () => true);
  w.zones = [];
  settleDown(w);
  w.gift = { x: between(w, -2.6, 2.6), y: 4.5, t: 0 };
  say(w, "breath", { act: w.act + 1 });
}

/** Seconds during which a gift can be taken, and what it is worth to someone who misses nothing. */
const GIFT = { life: 9, near: 1.1 };

/**
 * The life of a breath falls slowly. Without any wound, it fills the reserve and brings a bone instead.
 * @param {object} w
 * @param {number} dt
 */
export function offerLife(w, dt) {
  w.breath = Math.max(0, w.breath - dt);
  const g = w.gift;
  if (!g) return;
  g.t += dt;
  g.y = Math.max(-5.5, g.y - 1.5 * dt);
  if (g.t > GIFT.life) return void (w.gift = null);
  if (Math.hypot(g.x - w.me.x, g.y - w.me.y) > GIFT.near) return;
  w.gift = null;
  const whole = w.me.lives >= w.me.max;
  if (whole) w.me.veil = Math.max(w.me.veil, 1);
  else relive(w);
  w.charge = 100;
  say(w, "gift", { x: g.x, y: g.y, whole });
}

/**
 * The sky is never empty for long: when nobody is in sight, those who wait outside hurry.
 * @param {object} w
 * @param {number} dt
 */
function hurry(w, dt) {
  const waiting = w.foes.filter((f) => !f.dead && !f.limb && f.kind !== "soul");
  if (!waiting.length || waiting.some((f) => !f.away || f.boss)) return;
  for (const f of waiting) {
    if (f.kind === "husk") f.t += dt * 3;
    else f.clock += dt * 2;
  }
}

/**
 * Moves the fight forward when its enemies are beaten.
 * @param {object} w
 * @param {number} dt
 */
export function advance(w, dt) {
  offerLife(w, dt);
  hurry(w, dt);
  const { beats } = w.script;
  const b = w.beat;
  b.t += dt;
  const now = beats[b.i];
  const next = beats[b.i + 1];
  // Whoever the turn of the place sends never holds the fight back: some keep coming.
  const alive = w.foes.filter((f) => !f.dead && !f.limb && !f.stray).length;
  // People still in the air hold back the end of the fight, never the next beat.
  const held = w.foes.some((f) => f.kind === "soul");
  const turns = next && now && next.act !== now.act;
  if (now?.siege) besiege(w, b, now.siege, dt);
  const under = now?.siege && b.t < now.siege.last;
  // An act only ends once its last enemy has fallen.
  const enough = alive <= (turns ? 0 : (now?.left ?? 0));
  if (b.wait === undefined && (!now || (enough && !under && b.t > 0.6 && (alive || !held || b.t > 6)))) {
    b.wait = turns ? BREATH : (next?.calm ?? 0.7);
    if (turns) rest(w);
  }
  if (b.wait === undefined) return;
  b.wait -= dt;
  if (b.wait > 0) return;
  if (!next) {
    if (alive || held) return;
    // A victory under one's own sky ends with its fall. In front of a star, her death is the only picture.
    if (w.realm && !w.script.star) return void (w.realm.t = w.realm.last);
    settleDown(w);
    w.mode = "won";
    say(w, "won", {});
    return;
  }
  Object.assign(b, { i: b.i + 1, t: 0, wait: undefined, n: undefined, next: undefined });
  if (!now || turns) {
    // A star counts her acts herself, from the one where the player left her.
    w.act = w.script.star ? w.from : (next.act ?? 0);
    w.stand = w.me.lives;
    if (w.act && !w.script.chased) say(w, "act", { act: w.act, n: actsOf(w.script) });
    if (w.act && !next.still && !w.script.star) turnOver(w, w.script.turn === undefined ? w.fight : w.script.turn);
  }
  // A boss wants the whole field for itself.
  if (next.still) settleDown(w);
  say(w, "beat", { i: b.i, n: beats.length, hint: next.hint });
  const before = w.foes.length;
  next.go(w);
  if (!next.alone && !next.horde && !next.siege && !w.foes.some((f) => f.boss || f.kind === "mistress")) reinforce(w);
  if (!w.oaths.has("host")) return;
  // The procession: as many sworn enemies again, or at least one.
  const fresh = w.foes.slice(before).filter((f) => !f.boss && !f.limb && !f.elite && !f.school && f.kind !== "husk");
  const count = Math.max(1, w.foes.slice(before).filter((f) => f.elite).length);
  fresh.slice(-count).forEach((f, i) => swear(f, SWEARS[(b.i + i) % 3]));
}
