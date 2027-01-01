/**
 * The ferry of the crossing, as the rules of a fight see it: it sails low, beside the ship, and something always wants it.
 *
 * Every few seconds an enemy gathers itself against the ferry, and everybody sees it three seconds ahead. Three answers:
 * cut the one who aims, draw a figure that leans on the ferry, or go and fetch whoever fell into the water.
 */
import { chase, clamp, mix } from "./math.js";
import { away, between, orb, say } from "./world.js";

/**
 * y: height where it sails, r: half of its width, side: how far it drifts. near: distance under which it becomes a corner
 * of a figure. every, late: seconds between two attacks, then at the end of the night. aim: seconds of the announce.
 * volley: shots of an attack. fence: seconds during which the lines of a figure stop the shots.
 */
export const BOAT = { y: -5.2, r: 0.6, side: 2.9, near: 2.5, every: 8, late: 5, aim: 3, volley: 5, fence: 2.5, safe: 1.6 };

/** Someone in the water: seconds before the edge takes them, seconds of contact to bring them back, reach of the ship. */
export const SWIM = { life: 4, hold: 0.7, reach: 0.95 };

/**
 * A ferry with people on board.
 * @param {object[]} aboard each one has an id
 * @param {{ late?: boolean }} [how]
 */
export const newBoat = (aboard, { late = false } = {}) => ({
  ...{ x: 2.2, y: BOAT.y, vx: 0, t: 0, safe: 2, wait: 5, late },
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

/**
 * Whether the ferry is close enough to be a corner of a figure.
 * @param {object} w
 */
export const moored = (w) => !!w.boat && Math.hypot(w.boat.x - w.me.x, w.boat.y - w.me.y) < BOAT.near;

/**
 * Someone falls into the water, and drifts to the nearest edge.
 * @param {object} w
 */
function overboard(w) {
  const b = w.boat;
  b.hits++;
  b.safe = BOAT.safe;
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
  const x = Math.sin(b.t * 0.3 + 0.8) * BOAT.side;
  b.vx = mix(b.vx, (x - b.x) / Math.max(dt, 1e-3), 0.1);
  b.x = chase(b.x, x, 1.4, dt);
  b.y = BOAT.y + Math.sin(b.t * 0.9) * 0.12;
  raid(w, b, dt);
  if (b.fence && (b.fence.t -= dt) <= 0) b.fence = null;
  for (const o of w.orbs) {
    if (o.gone) continue;
    if (b.fence && crosses(b.fence.points, o.x, o.y)) {
      o.gone = true;
      b.stopped++;
      say(w, "fenced", { x: o.x, y: o.y, boat: !!o.boat });
    } else if (o.boat && b.safe <= 0 && Math.hypot(o.x - b.x, (o.y - b.y) * 0.6) < BOAT.r + o.r) {
      o.gone = true;
      overboard(w);
    }
  }
  w.orbs = w.orbs.filter((o) => !o.gone);
  b.swimmers = b.swimmers.filter((s) => {
    s.t += dt;
    const k = s.t / SWIM.life;
    s.x = clamp(s.x + s.side * (0.5 + 0.9 * k) * dt, -4.5, 4.5);
    s.y += Math.sin(s.t * 3) * 0.12 * dt;
    const close = Math.hypot(s.x - w.me.x, s.y - w.me.y) < SWIM.reach;
    s.held = close ? s.held + dt : Math.max(0, s.held - dt * 0.5);
    if (s.held >= SWIM.hold) {
      b.aboard.push(s.who);
      b.saved++;
      return void say(w, "aboard", { x: s.x, y: s.y, who: s.who.id });
    }
    if (s.t < SWIM.life) return true;
    b.lost.push(s.who);
    say(w, "drowned", { x: s.x, y: s.y, who: s.who.id });
  });
}

/**
 * Whether the ship is holding someone in the water: it does not fire meanwhile.
 * @param {object} w
 */
export const fetching = (w) => !!w.boat?.swimmers.some((s) => Math.hypot(s.x - w.me.x, s.y - w.me.y) < SWIM.reach);

/**
 * Enemies that can aim at the ferry.
 * @param {object} w
 */
const raiders = (w) => w.foes.filter((f) => !f.dead && !f.away && !f.limb && f.kind !== "husk" && !f.school && f.y > -1 && f.y < 8.4);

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
    b.wait = (b.late ? BOAT.late : BOAT.every) - BOAT.aim + 1;
    return say(w, "raidCut", { x: r.x, y: r.y });
  }
  if (!r.sky && (!r.f || r.f.dead || r.f.left)) {
    const all = raiders(w);
    r.f = all.length ? all[Math.floor(between(w, 0, all.length - 0.001))] : null;
    // Nobody left: it comes from the sky itself.
    if (!r.f) [r.sky, r.x, r.y] = [true, between(w, -3, 3), 9];
    say(w, "raid", { id: r.f?.id ?? null, x: r.f?.x ?? r.x, y: r.f?.y ?? r.y, left: BOAT.aim - r.t });
  }
  if (r.f) [r.x, r.y] = [r.f.x, r.f.y];
  r.t += dt;
  if (r.f) r.f.raid = clamp(r.t / BOAT.aim, 0.01, 1);
  if (r.t < BOAT.aim) return;
  const a = Math.atan2(b.y - r.y, b.x - r.x);
  for (let i = 0; i < BOAT.volley; i++)
    orb(w, r.x, r.y, a + (i - (BOAT.volley - 1) / 2) * 0.05, 3.1 + i * 0.25, { boat: true, r: 0.2, shape: 1, from: "raid" });
  say(w, "volley", { x: r.x, y: r.y });
  if (r.f) r.f.raid = 0;
  b.raid = null;
  b.wait = (b.late ? BOAT.late : BOAT.every) - BOAT.aim;
}

/**
 * Whether a point touches one of the lines of a closed figure.
 * @param {number[][]} points
 * @param {number} x
 * @param {number} y
 */
const crosses = (points, x, y) => points.some((p, i) => away(...p, ...points[(i + 1) % points.length], x, y) < 0.34);
