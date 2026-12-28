/**
 * What the last copy of a reinforcement does: the third one, or the last one when there are fewer.
 *
 * Until then a reinforcement only makes numbers grow. That copy changes the way to play. Each function here is called
 * by the rules at the moment it names, and does nothing when the reinforcement is not complete.
 */
import { burn } from "./arms.js";
import { REAP } from "./horde.js";
import { clamp, TAU } from "./math.js";
import { SPOILS, take } from "./spoils.js";
import { between, mark, orbless, say, wound } from "./world.js";

/** Numbers of the effects, all in one place. */
export const SURGE = {
  snap: 0.25,
  rush: { every: 15, last: 4 },
  tide: { wait: 14, force: 26 },
  again: 0.9,
  fire: { last: 2.6, force: 70 },
  figure: { last: 4, force: 46 },
  storm: { links: 7, force: 60 },
  veil: 60,
  sparks: 6,
  rise: { lives: 2, force: 120 },
};

/**
 * Whether the last copy of a reinforcement is worn.
 * @param {object} w
 * @param {string} id
 */
const has = (w, id) => w.build.surge.has(id);

/**
 * Tells the staging that a complete reinforcement acts.
 * @param {object} w
 * @param {string} id
 * @param {object} [more]
 */
const shows = (w, id, more = {}) => say(w, "surge", { id, x: w.me.x, y: w.me.y, ...more });

/**
 * Every enemy that can be hurt.
 * @param {object} w
 */
const alive = (w) => w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul");

/**
 * Cold point: an enemy under a quarter of its life breaks at once.
 * @param {object} w
 * @param {object} f
 */
export const snaps = (w, f) => has(w, "point") && !f.boss && !f.limb && !f.flees && f.life < f.full * SURGE.snap;

/**
 * An enemy has just fallen.
 * @param {object} w
 * @param {object} f
 * @param {string} how
 */
export function fell(w, f, how) {
  const near = (r) => alive(w).filter((o) => o !== f && Math.hypot(o.x - f.x, o.y - f.y) < r + o.r);
  if (f.snapped) {
    shows(w, "point", { x: f.x, y: f.y });
    for (const o of near(1.7)) wound(w, o, 16 * w.build.damage, { how: "wave" });
  }
  // The great scythe: everyone bursts, not only the empty faces.
  if (has(w, "scythe") && f.kind !== "husk" && how !== "echo") {
    shows(w, "scythe", { x: f.x, y: f.y });
    for (const o of near(REAP.near * w.build.reap)) wound(w, o, 42 * w.build.damage, { how: "reap" });
  }
  if (has(w, "rate") && w.combo % SURGE.rush.every === 0) {
    w.rush = SURGE.rush.last;
    shows(w, "rate");
  }
  if (has(w, "thirst") && (w.before + w.tally.kills) % SURGE.veil === 0 && !w.me.veil) {
    w.me.veil = 1;
    shows(w, "thirst");
  }
}

/**
 * One step of what lasts: the tide, and the rites that leave a second time.
 * @param {object} w
 * @param {number} dt
 */
export function swell(w, dt) {
  if (w.dry) w.me.veil = 0;
  w.rush = Math.max(0, w.rush - dt);
  w.tide = Math.max(0, (w.tide ?? 2) - dt);
  if (has(w, "tide") && w.charge >= 100 && !w.tide && w.foes.some((f) => !f.away)) {
    w.tide = SURGE.tide.wait;
    shows(w, "tide");
    orbless(w, () => true);
    for (const f of alive(w)) wound(w, f, SURGE.tide.force * w.build.damage, { how: "wave" });
  }
}

/**
 * An attack has just been cut.
 * @param {object} w
 * @param {object} f
 * @param {(w: object, f: object) => boolean} counter
 */
export function cutting(w, f, counter) {
  if (has(w, "haste") && w.rites.length) {
    for (const r of w.rites) r.wait = 0;
    w.free = true;
    shows(w, "haste");
  }
  // One riposte cuts every attack that was being prepared. Those it cuts do not start it again.
  if (!has(w, "burst") || w.spreading) return;
  w.spreading = true;
  const others = alive(w).filter((o) => o !== f && counter(w, o));
  w.spreading = false;
  if (others.length) shows(w, "burst", { x: f.x, y: f.y });
}

/**
 * A breakthrough has just reached its end: the way it took keeps burning.
 * @param {object} w
 * @param {number[]} from
 * @param {number[]} to
 */
export function trailed(w, from, to) {
  if (!has(w, "prow")) return;
  burn(w, { x: from[0], y: from[1], x2: to[0], y2: to[1], half: 0.6 }, SURGE.fire.last, SURGE.fire.force * w.build.damage);
  shows(w, "prow");
}

/**
 * A constellation has just landed.
 * @param {object} w
 * @param {number[][]} points
 * @param {number} links
 */
export function landed(w, points, links) {
  if (has(w, "echo") && points.length > 1) {
    points.forEach(([x, y], i) => {
      const [x2, y2] = points[(i + 1) % points.length];
      burn(w, { x, y, x2, y2, half: 0.3 }, SURGE.figure.last, SURGE.figure.force * w.build.damage);
    });
    shows(w, "echo");
  }
  if (has(w, "atlas") && links >= SURGE.storm.links) {
    shows(w, "atlas", { at: alive(w).map((f) => [f.x, f.y]) });
    for (const f of alive(w)) if (!wound(w, f, SURGE.storm.force * w.build.damage, { how: "wave" }) && !f.unmarked && !f.shut) mark(w, f);
  }
}

/**
 * A shot has just brushed the hull. Returns whether it has turned into an ember.
 * @param {object} w
 * @param {object} o
 */
export function grazed(w, o) {
  if (!has(w, "lead")) return false;
  w.embers.push({ x: o.x, y: o.y, vx: 0, vy: 1, t: 0 });
  say(w, "ash", { x: o.x, y: o.y });
  return true;
}

/**
 * Embers have just been taken: they leave again as sparks.
 * @param {object} w
 * @param {number} n
 */
export function sparkle(w, n) {
  if (!has(w, "brazier")) return;
  for (let i = 0; i < Math.min(n, SURGE.sparks); i++) {
    const a = between(w, 0, TAU);
    w.shots.push({
      ...{ x: w.me.x, y: w.me.y, vx: Math.cos(a) * 25, vy: Math.sin(a) * 25, t: 0 },
      seek: true,
      sent: true,
      force: 5 * w.build.damage,
    });
  }
}

/**
 * A spoil has just been taken: another one acts with it.
 * @param {object} w
 * @param {string} kind
 */
export function doubled(w, kind) {
  if (!has(w, "pockets") || w.doubling) return;
  const { against } = SPOILS[kind];
  const others = Object.keys(SPOILS).filter((k) => k !== kind && k !== against && SPOILS[k].against !== kind);
  w.doubling = true;
  take(w, { kind: others[Math.floor(clamp(between(w, 0, others.length), 0, others.length - 1))], x: w.me.x, y: w.me.y + 1 });
  w.doubling = false;
}

/**
 * The veil has just broken: the shots around it go back.
 * @param {object} w
 */
export function shattered(w) {
  if (!has(w, "shell")) return;
  shows(w, "shell");
  orbless(w, (o) => {
    if (Math.hypot(o.x - w.me.x, o.y - w.me.y) > 5) return false;
    const a = Math.atan2(o.y - w.me.y, o.x - w.me.x);
    w.shots.push({ x: o.x, y: o.y, vx: Math.cos(a) * 25, vy: Math.sin(a) * 25, t: 0, seek: true, sent: true, force: 22 * w.build.damage });
    return true;
  });
}

/**
 * The last life has just gone. Returns whether the ship stands up again: once between two stars.
 * @param {object} w
 */
export function rises(w) {
  if (!has(w, "life") || w.risen) return false;
  w.risen = true;
  Object.assign(w.me, { lives: SURGE.rise.lives, safe: 3 });
  shows(w, "life");
  orbless(w, () => true);
  for (const f of alive(w)) wound(w, f, SURGE.rise.force * w.build.damage, { how: "wave" });
  return true;
}
