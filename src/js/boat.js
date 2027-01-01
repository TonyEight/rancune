/**
 * The ferry of the crossing, as the rules of a fight see it: it sails low, beside the ship, and something always wants it.
 *
 * Every few seconds an enemy gathers itself against the ferry, and everybody sees it three seconds ahead. Three answers:
 * cut the one who aims, draw a figure that leans on the ferry, or go and fetch whoever fell into the water.
 */
import { chase, clamp, mix } from "./math.js";
import { afloat, duo, gift, halfway, muster, netted, sewn, stopped } from "./passengers.js";
import { away, between, mark, orb, reach, say } from "./world.js";

/**
 * y: height where it sails, r: half of its width, side: how far it drifts. near: distance under which it becomes a corner
 * of a figure. every, late: seconds between two attacks, then at the end of the night. aim: seconds of the announce.
 * volley: shots of an attack. safe: seconds before somebody else can fall, close: the same at the end of the night. fence: seconds during which the lines of a figure stop the shots.
 */
export const BOAT = { y: -5.2, r: 0.6, side: 2.9, near: 2.5, every: 8, late: 5, aim: 3, volley: 5, fence: 2.5, safe: 1.6, close: 0.2 };

/** Someone in the water: seconds before the edge takes them, seconds of contact to bring them back, reach of the ship. */
export const SWIM = { life: 4, hold: 0.7, reach: 0.95 };

/**
 * A ferry with people on board.
 * @param {object[]} aboard each one has an id, and told once they have confided
 * @param {{ late?: boolean, seats?: number }} [how]
 */
export const newBoat = (aboard, { late = false, seats = aboard.length } = {}) => ({
  ...{ x: 2.2, y: BOAT.y, vx: 0, t: 0, safe: 2, wait: 5, late, seats },
  /** Powers and pairs on board, see passengers.js, then what two of them count. */
  gifts: {},
  duos: new Set(),
  fuse: 0,
  passing: false,
  net: 0,
  nursed: false,
  aboard: [...aboard],
  /** People in the water, then those that nobody fetched. */
  swimmers: [],
  lost: [],
  /** The attack that gathers: who aims, and for how long. */
  raid: null,
  /** Lines left by the last figure. */
  fence: null,
  hits: 0,
  saved: 0,
  stopped: 0,
});

/** Where the ferry wants to be after so many seconds: from one edge to the other. @param {number} t */
const course = (t) => Math.sin(t * 0.3 + 0.8) * BOAT.side;

/**
 * Whether the ferry is close enough to be a corner of a figure.
 * @param {object} w
 */
export const moored = (w) => !!w.boat && (duo(w, "hem") || Math.hypot(w.boat.x - w.me.x, w.boat.y - w.me.y) < BOAT.near);

/**
 * Someone falls into the water, and drifts to the nearest edge.
 * @param {object} w
 */
function overboard(w) {
  const b = w.boat;
  b.hits++;
  b.safe = b.late ? BOAT.close : BOAT.safe;
  const who = b.aboard.splice(Math.floor(between(w, 0, b.aboard.length - 0.001)), 1)[0];
  const side = b.x < 0 ? -1 : 1;
  if (who) b.swimmers.push({ who, x: b.x, y: b.y + 0.5, t: 0, held: 0, side });
  say(w, "boatHit", { x: b.x, y: b.y, who: who?.id ?? null });
}

/**
 * One step of the ferry and of those who fell from it.
 * @param {object} w
 * @param {number} dt
 */
export function sail(w, dt) {
  const b = w.boat;
  b.t += dt;
  b.safe = Math.max(0, b.safe - dt);
  const x = course(b.t);
  b.vx = mix(b.vx, (x - b.x) / Math.max(dt, 1e-3), 0.1);
  b.x = chase(b.x, x, 1.4, dt);
  b.y = BOAT.y + Math.sin(b.t * 0.9) * 0.12;
  raid(w, b, dt);
  if (!b.nursed && b.t > 50) ((b.nursed = true), halfway(w));
  if (b.fence && (b.fence.t -= dt) <= 0) b.fence = null;
  for (const o of w.orbs) {
    if (o.gone) continue;
    if (b.fence && crosses(b.fence.points, o.x, o.y)) {
      o.gone = true;
      b.stopped++;
      stopped(w, o);
      say(w, "fenced", { x: o.x, y: o.y, boat: !!o.boat });
    } else if (o.boat && b.safe <= 0 && Math.hypot(o.x - b.x, (o.y - b.y) * 0.6) < BOAT.r + o.r) {
      o.gone = true;
      if (b.net > 0) (b.net--, stopped(w, o), say(w, "fenced", { x: o.x, y: o.y, boat: true }));
      else overboard(w);
    }
  }
  w.orbs = w.orbs.filter((o) => !o.gone);
  const { life, alone } = afloat(w, SWIM.life);
  const before = b.swimmers.length;
  b.swimmers = b.swimmers.filter((s) => {
    s.t += dt;
    const k = s.t / life;
    s.left = 1 - k;
    s.x = clamp(s.x + s.side * (0.5 + 0.9 * k) * dt, -4.5, 4.5);
    s.y += Math.sin(s.t * 3) * 0.12 * dt;
    const close = Math.hypot(s.x - w.me.x, s.y - w.me.y) < SWIM.reach;
    s.held = close ? s.held + dt : Math.max(0, s.held - dt * 0.5);
    if (s.held >= SWIM.hold || s.t > alone) {
      b.aboard.push(s.who);
      b.saved++;
      return void say(w, "aboard", { x: s.x, y: s.y, who: s.who.id });
    }
    if (s.t < life) return true;
    b.lost.push(s.who);
    say(w, "drowned", { x: s.x, y: s.y, who: s.who.id });
  });
  if (b.swimmers.length !== before) muster(w);
}

/**
 * A figure that leans on the ferry has just fallen: its lines stop the shots, the attack is over, and whoever had been left
 * on a quay another night comes on board when the figure reaches them.
 * @param {object} w
 * @param {number[][]} points
 */
export function lean(w, points) {
  const b = w.boat;
  if (b.raid) b.raid.cut = true;
  for (const f of w.foes)
    if (f.kind === "stayed" && !f.left && reach(points, f.x, f.y) <= f.r) {
      f.left = f.away = true;
      b.aboard.push(f.who);
      b.joined = f.who.id;
      muster(w);
      say(w, "rejoined", { x: f.x, y: f.y, who: f.who.id });
    }
}

/**
 * Lines left by a figure.
 * @param {object} w
 * @param {number[][]} points
 */
export const fence = (w, points) => (w.boat.fence = { points, t: BOAT.fence * sewn(w) });

/** Seconds during which an attack is announced. @param {object} w */
const aimOf = (w) => BOAT.aim + (gift(w, "lamp") > 1 ? 1 : 0);

/**
 * Whether the ship is holding someone in the water: it does not fire meanwhile.
 * @param {object} w
 */
export const fetching = (w) => !!w.boat?.swimmers.some((s) => Math.hypot(s.x - w.me.x, s.y - w.me.y) < SWIM.reach);

/**
 * Enemies that can aim at the ferry.
 * @param {object} w
 */
const raiders = (w) =>
  w.foes.filter((f) => !f.dead && !f.away && !f.limb && f.kind !== "husk" && f.kind !== "stayed" && !f.school && f.y > -1 && f.y < 8.4);

/**
 * The attacks against the ferry. One aims for three seconds, then lets go. When it falls, the next one takes its place:
 * only a riposte, or a figure that leans on the ferry, ends the attack.
 * @param {object} w
 * @param {object} b
 * @param {number} dt
 */
function raid(w, b, dt) {
  if (!b.raid) {
    b.wait -= dt;
    if (b.wait > 0) return;
    b.raid = { f: null, t: 0, x: 0, y: 9 };
  }
  const r = b.raid;
  if (r.cut) {
    if (r.f) r.f.raid = 0;
    b.raid = null;
    b.wait = (b.late ? BOAT.late : BOAT.every) - aimOf(w) + 1;
    return say(w, "raidCut", { x: r.x, y: r.y });
  }
  if (!r.sky && (!r.f || r.f.dead || r.f.left)) {
    const all = raiders(w);
    r.f = all.length ? all[Math.floor(between(w, 0, all.length - 0.001))] : null;
    // Nobody left: it comes from the sky itself.
    if (!r.f) [r.sky, r.x, r.y] = [true, between(w, -3, 3), 9];
    say(w, "raid", { id: r.f?.id ?? null, x: r.f?.x ?? r.x, y: r.f?.y ?? r.y, left: aimOf(w) - r.t });
    if (r.f && gift(w, "lamp")) mark(w, r.f);
  }
  if (r.f) [r.x, r.y] = [r.f.x, r.f.y];
  r.t += dt;
  if (r.f) r.f.raid = clamp(r.t / aimOf(w), 0.01, 1);
  if (r.t < aimOf(w)) return;
  b.net = netted(w);
  // Aimed where the ferry will be, not where it is.
  const far = Math.hypot(b.x - r.x, b.y - r.y) / (3.4 * w.pace);
  const a = Math.atan2(b.y - r.y, mix(b.x, course(b.t + far), 0.85) - r.x);
  for (let i = 0; i < BOAT.volley; i++)
    orb(w, r.x, r.y, a + (i - (BOAT.volley - 1) / 2) * 0.05, 3.1 + i * 0.25, { boat: true, r: 0.2, shape: 1, from: "raid" });
  say(w, "volley", { x: r.x, y: r.y });
  if (r.f) r.f.raid = 0;
  b.raid = null;
  b.wait = (b.late ? BOAT.late : BOAT.every) - aimOf(w);
}

/**
 * Whether a point touches one of the lines of a closed figure.
 * @param {number[][]} points
 * @param {number} x
 * @param {number} y
 */
const crosses = (points, x, y) => points.some((p, i) => away(...p, ...points[(i + 1) % points.length], x, y) < 0.34);
