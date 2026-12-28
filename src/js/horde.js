/**
 * Hordes: what the powers are made for. Husks are empty faces, one needle breaks them, and they come by dozens.
 *
 * Each one follows a way written in advance. A constellation, a breakthrough, a riposte or a rite that breaks one of
 * them breaks its neighbours too, and so on through the whole horde.
 */
import { SWEARS, swear } from "./foes.js";
import { clamp, TAU } from "./math.js";
import { between, say, spawn, wound } from "./world.js";

/** Distance at which a husk that bursts takes the others with it, and the reserve that each one gives back. */
export const REAP = { near: 1.75, breath: 1.4 };

/** Blows that spread through a horde. Needles only take what they touch. */
const SPREADS = ["slash", "blow", "medusa", "eclipse", "wave", "reap"];

/** Ways of a horde: place of each husk after so many seconds. px: its lane, side: -1 or 1. */
export const PATHS = {
  // Lanes of rain, a little drunk.
  rain: (t, f) => [f.px + Math.sin(t * 1.7 + f.px) * 0.55, 10 - 3.3 * t],
  // One long line that winds down the whole field.
  snake: (t, f) => [Math.sin(t * 1.15) * 3.7 * f.side, 9.6 - 1.75 * t],
  // Two files that cross in the middle.
  cross: (t, f) => [f.side * (6 - 3.1 * t), 5.4 - Math.sin(clamp(t / 3.9) * Math.PI) * 3.4],
  // They close on the middle of the field, then open again.
  bloom(t, f) {
    const r = Math.abs(7 - 2.1 * t) + 0.5;
    const a = f.px + t * 0.9;
    return [Math.cos(a) * r * 0.72, 1.4 + Math.sin(a) * r];
  },
  // A row from one edge to the other: nothing goes around it.
  wall: (t, f) => [f.px, 10 - 2.35 * t + Math.sin(f.px * 0.8 + t * 2) * 0.25],
  // From below, in the back of the ship.
  rise: (t, f) => [f.px + Math.sin(t * 2 + f.px) * 0.4, -10.4 + 3.1 * t],
};

/** Seconds after which each way is over. */
export const LASTS = { rain: 6.2, snake: 11.4, cross: 4, bloom: 6.6, wall: 8.4, rise: 7 };

/**
 * One step of a husk. Before its time comes, it waits out of the field.
 * @param {object} w
 * @param {object} f
 */
export function drift(w, f) {
  f.away = f.t < 0;
  if (f.away) return;
  // Harder fights do not make them stronger, only quicker.
  const t = f.t * (f.quick ??= Math.min(1.35, 0.94 + 0.06 * w.hard));
  const [x, y] = PATHS[f.path](t, f);
  f.turn = clamp((x - f.x) * 2.2, -0.7, 0.7);
  [f.x, f.y] = [x, y];
  if (t > LASTS[f.path]) f.left = true;
}

/**
 * What a husk that breaks does to the others.
 * @param {object} w
 * @param {object} f
 * @param {string} how
 */
export function reap(w, f, how) {
  if (f.kind !== "husk" || !SPREADS.includes(how)) return;
  w.charge = Math.min(100, w.charge + REAP.breath);
  w.tally.reaped++;
  say(w, "reap", { x: f.x, y: f.y });
  const near = REAP.near * w.build.reap;
  for (const o of w.foes) {
    if (o === f || o.dead || o.away || Math.hypot(o.x - f.x, o.y - f.y) > near) continue;
    if (o.kind === "husk") wound(w, o, 1e6, { how: "reap", angle: Math.atan2(o.y - f.y, o.x - f.x) });
    // Whoever stands among them feels it.
    else if (!(o.boss || o.limb)) wound(w, o, 7 * w.build.damage, { how: "reap" });
  }
}

/** Seconds between two husks of each way, and how many leave together. */
const FILES = { rain: [0.2, 1], snake: [0.17, 1], cross: [0.3, 2], bloom: [1.5, 9], wall: [1.7, 9], rise: [0.24, 1] };

/**
 * A horde that comes in, one behind the other.
 * @param {string} path
 * @param {number} n
 * @param {number} [wait] seconds before the first one
 */
export const horde =
  (path, n, wait = 0) =>
  (w) => {
    const [gap, together] = FILES[path];
    const way = w.beat.i % 2 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const at = i % together;
      const px = {
        rain: () => -3.9 + ((i * 5) % 11) * 0.78,
        rise: () => -3.9 + ((i * 7) % 11) * 0.78,
        wall: () => -4.2 + at * 1.05,
        bloom: () => (at / together) * TAU,
      }[path]?.();
      const side = path === "cross" ? (at ? 1 : -1) : way;
      spawn(w, "husk", 0, 14, { path, px: px ?? 0, side, t: -wait - Math.floor(i / together) * gap, away: true });
    }
    say(w, "horde", { path, n });
  };

/** Kinds that never come alone. Filled by fights.js, which knows how each group is made. */
export const GROUPS = {};

/** Seconds between two arrivals of a siege. */
const ARRIVAL = 0.5;

/**
 * Brings the enemies of a siege in.
 * @param {object} w
 * @param {{ t: number, next?: number, n?: number }} b time since the siege started, and what has come
 * @param {{ last: number, at: number, kinds: string[] }} siege
 * @param {number} dt
 */
export function besiege(w, b, { last, at, kinds }, dt) {
  if (b.t > last || (b.next = (b.next ?? 0) - dt) > 0) return;
  b.next = ARRIVAL;
  const there = w.foes.filter((f) => !f.dead && !f.limb && f.kind !== "husk" && f.kind !== "soul").length;
  if (there >= at + Math.min(3, Math.floor((w.hard - 0.92) * 1.6))) return;
  b.n = (b.n ?? -1) + 1;
  // One in seven is sworn, and leaves a spoil.
  const x = (b.n % 2 ? -1 : 1) * between(w, 0.4, 3.7);
  const kind = kinds[b.n % kinds.length];
  if (GROUPS[kind]) return GROUPS[kind](w);
  const f = spawn(w, kind, x * 1.3, 11, { tx: x, ty: between(w, 4.2, 6.9) });
  if (b.n % 7 === 4) swear(f, SWEARS[b.n % 3]);
}
