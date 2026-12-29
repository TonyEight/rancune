/**
 * Room between the enemies: two bodies never stay one over the other, so that each one can be seen and aimed at.
 *
 * Whoever has a place in the sky moves it away from the others, and nobody stands in front of a boss. Those who move as
 * one body (shoals, trains, rings of masks) and those who are charging keep their way.
 */
import { clamp } from "./math.js";

/** Room asked around a body, in share of its size. push: units per second at full overlap. */
const ROOM = { apart: 1.42, boss: 1.27, push: 7 };

/** Where an enemy may be sent, wider than where it comes to by itself. */
const SKY = { side: 4.3, low: 1.6, high: 7.8 };

/** The last ones of a wave come down within reach: few enough, down to this height, in units per second. */
const LAST = { few: 2, low: 3.6, fall: 0.7 };

/** Kinds that hold a place in a drawing made of several bodies. */
const TIED = new Set(["fry", "husk", "wagon", "soul", "limb", "moon", "finger"]);

/**
 * Whether an enemy can be moved aside.
 * @param {object} f
 */
const loose = (f) => !f.boss && !f.orbit && !f.rush && !TIED.has(f.kind) && f.state !== "pull" && f.state !== "aim" && f.state !== "bend";

/**
 * Moves the enemies away from each other for one step.
 * @param {object} w
 * @param {number} dt
 */
export function spread(w, dt) {
  const all = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "husk" && f.kind !== "soul" && f.y < 9);
  for (const f of all) {
    if (!loose(f)) continue;
    let [px, py] = [0, 0];
    for (const o of all) {
      if (o === f) continue;
      const need = (f.size + o.size) * (o.boss ? ROOM.boss : ROOM.apart);
      let [dx, dy] = [f.x - o.x, f.y - o.y];
      const d = Math.hypot(dx, dy);
      if (d >= need) continue;
      // Exactly one over the other: the older one goes left.
      if (d < 0.05) [dx, dy] = [f.id < o.id ? -1 : 1, 0.3];
      const k = (1 - d / need) / (Math.hypot(dx, dy) || 1);
      px += dx * k * 1.25;
      py += dy * k;
    }
    if (!px && !py) {
      // Nobody hides at the top of the sky once the others are gone: a short weapon would wait for ever.
      if (all.length <= LAST.few && f.ty > LAST.low) f.ty -= LAST.fall * dt;
      continue;
    }
    [px, py] = [px, py].map((v) => clamp(v, -1.2, 1.2) * ROOM.push * dt);
    f.x = clamp(f.x + px, -SKY.side - 0.4, SKY.side + 0.4);
    f.y += py;
    // Its place moves with it, or it would come back at once.
    if (f.tx !== undefined) f.tx = clamp(f.tx + px, -SKY.side, SKY.side);
    if (f.ty !== undefined) f.ty = clamp(f.ty + py, SKY.low, SKY.high);
  }
}
