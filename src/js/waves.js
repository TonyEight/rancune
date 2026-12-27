/** What comes, and when. A wave is a list of beats: a beat starts once the previous one is nearly beaten. */
import { TAU } from "./math.js";
import { say, spawn } from "./world.js";

/** Names of the four waves of a night. */
export const WAVES = ["Les affamés", "Le cortège", "Nova", "Bételgeuse"];

/**
 * Enemies side by side, coming from the top.
 * @param {string} kind
 * @param {number[][]} places
 * @param {object} more
 */
const line =
  (kind, places, more = {}) =>
  (w) =>
    places.forEach(([x, y], i) => spawn(w, kind, x * 1.5, 10 + i * 0.7, { tx: x, ty: y, clock: -i * 0.35, ...more }));

/**
 * Masks turning around a point.
 * @param {number} n
 * @param {number} x
 * @param {number} y
 * @param {number} r
 * @param {object} more
 */
const ring =
  (n, x, y, r, more = {}) =>
  (w) => {
    for (let i = 0; i < n; i++)
      spawn(w, "mask", x, 11, { angle: (i / n) * TAU, orbit: { x, y, r, speed: 0.7 }, clock: -i * 0.4, pace: 4.4, ...more });
  };

/**
 * Several arrivals at once.
 * @param {...Function} all
 */
const both =
  (...all) =>
  (w) =>
    all.forEach((f) => f(w));

/** Beats of each wave. left: enemies that may remain before the next beat. max: longest wait. */
const SCRIPTS = [
  [
    {
      go: line(
        "mask",
        [
          [-2.4, 5],
          [0, 5.8],
          [2.4, 5],
        ],
        { pace: 3.6 },
      ),
      hint: "mark",
    },
    {
      go: line("mask", [
        [-3.2, 4.6],
        [-1.6, 5.8],
        [0, 6.3],
        [1.6, 5.8],
        [3.2, 4.6],
      ]),
      left: 0,
    },
    {
      go: line("horned", [
        [-2.2, 6],
        [2.2, 6],
      ]),
      left: 0,
      hint: "dodge",
    },
    {
      go: both(
        line(
          "mask",
          [
            [-3.4, 6.2],
            [3.4, 6.2],
            [-1.7, 4.2],
            [1.7, 4.2],
          ],
          { shots: 3 },
        ),
        line("horned", [[0, 6.4]]),
      ),
      left: 0,
    },
    {
      go: both(
        line("pilgrim", [[0, 4.8]]),
        line("mask", [
          [-3.4, 5.6],
          [3.4, 5.6],
        ]),
      ),
      left: 1,
    },
    {
      go: both(
        line(
          "mask",
          [
            [-3.6, 4.4],
            [-2.4, 5.6],
            [2.4, 5.6],
            [3.6, 4.4],
          ],
          { shots: 2 },
        ),
        line("horned", [
          [-1.2, 6.8],
          [1.2, 6.8],
        ]),
      ),
      left: 0,
    },
    { go: ring(7, 0, 4.2, 2.6), left: 0, hint: "seven" },
  ],
  [
    {
      go: both(
        line("pilgrim", [
          [-2.4, 5.2],
          [2.4, 5.2],
        ]),
        line("mask", [[0, 6.4]], { shots: 3 }),
      ),
      left: 0,
    },
    {
      go: both(
        line("horned", [
          [-3.2, 6.4],
          [0, 6.8],
          [3.2, 6.4],
        ]),
        line("mask", [
          [-1.6, 4.6],
          [1.6, 4.6],
        ]),
      ),
      left: 1,
    },
    { go: both(ring(5, 0, 4.4, 2.3), line("pilgrim", [[0, 4.4]], { arms: 3 })), left: 1 },
    {
      go: both(
        line(
          "mask",
          [
            [-3.6, 6.6],
            [-1.2, 6.6],
            [1.2, 6.6],
            [3.6, 6.6],
          ],
          { shots: 3 },
        ),
        line("horned", [
          [-2.4, 4.6],
          [2.4, 4.6],
        ]),
      ),
      left: 1,
    },
    { go: both(ring(7, 0, 4.4, 2.8, { shots: 2 }), line("horned", [[0, 6.8]])), left: 1 },
    { calm: 2.2, go: (w) => boss(w, "hand", 0, 13), left: 0 },
  ],
  [
    {
      go: both(
        ring(6, 0, 4.6, 2.4, { shots: 2 }),
        line("horned", [
          [-3.4, 6.8],
          [3.4, 6.8],
        ]),
      ),
      left: 1,
    },
    {
      go: both(
        line(
          "pilgrim",
          [
            [-2.6, 5.4],
            [2.6, 5.4],
          ],
          { arms: 3 },
        ),
        line(
          "mask",
          [
            [-1, 6.7],
            [1, 6.7],
            [0, 3.6],
          ],
          { shots: 3 },
        ),
      ),
      left: 1,
    },
    { calm: 2.2, go: (w) => boss(w, "nova", 0, 11), left: 0 },
  ],
  [{ calm: 0.5, go: (w) => boss(w, "star", 0, 5), left: 0 }],
];

/**
 * Brings a boss in and announces it.
 * @param {object} w
 * @param {string} kind
 * @param {number} x
 * @param {number} y
 */
function boss(w, kind, x, y) {
  const f = spawn(w, kind, x, y);
  say(w, "boss", { kind, id: f.id, title: f.title });
}

/**
 * Number of beats of a wave.
 * @param {number} wave
 */
export const waveAt = (wave) => SCRIPTS[wave].length;

/**
 * Moves the wave forward when its enemies are beaten.
 * @param {object} w
 * @param {number} dt
 */
export function advance(w, dt) {
  const beats = SCRIPTS[w.wave];
  const b = w.beat;
  b.t += dt;
  const now = beats[b.i];
  const alive = w.foes.filter((f) => !f.dead && !f.limb).length;
  if (b.wait === undefined && (!now || (alive <= (now.left ?? 0) && b.t > 0.6))) b.wait = beats[b.i + 1]?.calm ?? 0.9;
  if (b.wait === undefined) return;
  b.wait -= dt;
  if (b.wait > 0) return;
  if (b.i + 1 >= beats.length) {
    if (alive) return;
    w.mode = "won";
    say(w, "won", {});
    return;
  }
  Object.assign(b, { i: b.i + 1, t: 0, wait: undefined });
  say(w, "beat", { i: b.i, n: beats.length, hint: beats[b.i].hint });
  beats[b.i].go(w);
}
