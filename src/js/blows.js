/**
 * What an enemy receives from a dark power: one blow each, one after the other, with the hand of the pilot.
 *
 * Ilan turns to stone, Nova cuts, Suri sews, the Watcher burns from above. The rules have already counted the wounds
 * when this is drawn: see tell in director.js. The same signs come back, lighter, while a closed sky does its work.
 */
import { TAU } from "./math.js";
import { FX, HUE } from "./render.js";

/** Seconds that all the blows of one call share, and the shortest and the longest wait between two of them. */
export const PACE = { all: 1, brief: 0.55, least: 0.035, most: 0.13 };

/**
 * Seconds between two blows.
 * @param {number} n enemies to reach
 * @param {boolean} brief
 */
export const gapOf = (n, brief) => Math.min(PACE.most, Math.max(PACE.least, (brief ? PACE.brief : PACE.all) / Math.max(1, n)));

/**
 * Creates the blows of the four pilots.
 * @param {object} d the director
 */
export function createBlows(d) {
  const { bit, sparks, cut, lightning, shock, lamp, tremble, smoke } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);

  /** A line of light from one point to another. */
  const ray = (x, y, x2, y2, wide, hue, life = 0.3, power = 2) =>
    bit(FX.trail, (x + x2) / 2, (y + y2) / 2, {
      w: Math.hypot(x2 - x, y2 - y) / 2 + 0.3,
      h: wide,
      a: Math.atan2(y2 - y, x2 - x),
      life,
      hue,
      power,
      z: 0.7,
    });

  const HANDS = {
    // The gaze leaves the ship, and what it reaches is stone before the light has gone.
    ilan(e, k, from) {
      ray(...from, e.x, e.y, 0.34 * k, HUE.pale);
      bit(FX.wave, e.x, e.y, { w: 3 * k, h: 3 * k, grow: -0.7, life: 0.26, hue: HUE.bone, power: 2.2, z: 1 });
      d.chips(e.x, e.y, 4 + Math.round(3 * k), 0.8 * k);
      smoke(e.x, e.y, 3, 1.1 * k, { hue: HUE.bone, power: 0.6, speed: 5 });
      lightning(e.x, e.y, 2.6 * k, { hue: HUE.pale });
      d.sound?.("stone");
    },
    // Two cuts that cross on the body, longer than the enemy.
    nova(e, k) {
      const a = any(TAU);
      cut(e.x, e.y, a, 5.5 * k, 0.62 * k, { hue: HUE.bone, life: 0.4, power: 2.4 });
      cut(e.x, e.y, a + any(1.9, 1.2), 4 * k, 0.4 * k, { hue: HUE.violet, life: 0.44, power: 2.2, wait: 0.035 });
      sparks(e.x, e.y, 14, 19, { angle: a, spread: 1.1, hue: HUE.bone, size: 1.5 });
      d.sound?.("blade");
    },
    // The thread goes from one to the next, and each stitch pulls.
    suri(e, k, from, last) {
      ray(...(last ?? from), e.x, e.y, 0.2 * k, HUE.bone, 0.6, 2.4);
      for (const s of [-1, 1]) cut(e.x, e.y, s * 0.8, 1.7 * k, 0.24, { hue: HUE.bone, life: 0.5, power: 2 });
      bit(FX.wave, e.x, e.y, { w: 2.2 * k, h: 2.2 * k, grow: -0.6, life: 0.3, hue: HUE.pale, power: 1.8, z: 1 });
      sparks(e.x, e.y, 10, 12, { hue: HUE.pale, size: 1.2 });
      d.sound?.("stitch");
    },
    // A column of light falls from the top of the sky.
    watcher(e, k) {
      ray(e.x, 11, e.x, e.y - 0.4, 0.95 * k, HUE.jade, 0.42, 2.4);
      ray(e.x, 11, e.x, e.y - 0.4, 0.34 * k, HUE.bone, 0.3, 3);
      bit(FX.wave, e.x, e.y, { w: 1, h: 0.6, grow: 5 * k, life: 0.4, hue: HUE.jade, power: 2 });
      sparks(e.x, e.y, 14, 16, { angle: Math.PI / 2, spread: 2.4, hue: HUE.jade, size: 1.3 });
      d.sound?.("beam");
    },
  };

  return {
    /**
     * One enemy takes its blow.
     * @param {string} who
     * @param {number} degree
     * @param {{ x: number, y: number, size?: number, id?: number }} e
     * @param {number[]} from where the ship is
     * @param {number[]} [last] who was hit just before
     */
    hit(who, degree, e, from, last) {
      const k = (0.75 + 0.2 * degree) * Math.min(1.5, Math.max(0.85, e.size ?? 1));
      HANDS[who](e, k, from, last);
      if (e.id !== undefined) d.glints.set(e.id, d.time + 0.14);
      shock(e.x, e.y, 0.55 + 0.15 * degree, 2.2);
      lamp(e.x, e.y, 1.6, [1.1, 1.2, 1.3], 0.22);
      tremble(0.2 + 0.09 * degree, (e.x - from[0]) * 0.05, (e.y - from[1]) * 0.05);
    },

    /**
     * What a sky does to an enemy while it lasts: the same hand, without stopping anything.
     * @param {string} who
     * @param {{ x: number, y: number, id: number }} e
     */
    graze(who, e) {
      d.glints.set(e.id, d.time + 0.07);
      if (who === "ilan") bit(FX.wave, e.x, e.y, { w: 1.9, h: 1.9, grow: -0.6, life: 0.24, hue: HUE.pale, power: 1.4 });
      else if (who === "suri") cut(e.x, e.y, any(TAU), 1.3, 0.17, { hue: HUE.bone, life: 0.26 });
      else if (who === "watcher") ray(e.x, e.y + 3.4, e.x, e.y, 0.3, HUE.jade, 0.22, 1.7);
      else sparks(e.x, e.y, 3, 9, { hue: HUE.violet });
    },
  };
}
