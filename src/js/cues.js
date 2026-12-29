/**
 * What tells the player where to fly in, and what it will do.
 *
 * One language for every enemy: a crack of light means "fly here". White, the ship goes through. Gold, it also cuts
 * the attack. Four hooks close on the enemy as the ship comes near: closed, it is the right distance.
 */
import { clamp, mix } from "./math.js";
import { SIGN } from "./render.js";

/** Way of the crack from the top to the bottom of a body, across then down, for a body one unit high. */
const WAY = [[0.05, 0], [-0.07, -0.26], [0.06, -0.49], [-0.05, -0.75], [0.04, -1]]; // prettier-ignore

/** Distance before the right one from which the hooks are seen, still wide open. */
const COMING = 2.6;

/**
 * Creates the signs.
 * @param {object} stage
 */
export function createCues(stage) {
  /** A straight line of light between two points. */
  const rod = (x, y, x2, y2, thick, hue, power = 1, seed = 0, z = 0.1) =>
    stage.signs.add(
      (x + x2) / 2,
      (y + y2) / 2,
      z,
      Math.hypot(x2 - x, y2 - y) / 2,
      thick,
      Math.atan2(y2 - y, x2 - x),
      0,
      SIGN.line,
      1,
      hue,
      power,
      seed,
    );

  return {
    rod,

    /**
     * A crack of light on a body, from its top. open: from 0, a thread, to 1, about to break.
     * @param {number} x
     * @param {number} top
     * @param {number} high
     * @param {number} open
     * @param {number} hue
     * @param {number} time
     * @param {number} [split] branches around the crack: only a door has room for them
     */
    crack(x, top, high, open, hue, time, split = 0) {
      const beat = 0.8 + 0.2 * Math.sin(time * 6);
      const at = ([ax, ay]) => [x + ax * high, top + ay * high];
      const thick = (0.05 + 0.07 * open) * Math.max(0.8, Math.min(1.7, high));
      WAY.slice(1).forEach((p, i) => rod(...at(WAY[i]), ...at(p), thick, hue, (1.5 + 1.5 * open) * beat, i * 0.3, 1));
      for (let i = 0; i < split; i++) {
        const [ax, ay] = at(WAY[i]);
        rod(ax, ay, ax + (i % 2 ? 0.5 : -0.5) * high, ay + (0.2 - 0.1 * i) * high, thick * 0.8, hue, 1.4 * beat, i, 1);
      }
    },

    /**
     * Four hooks around an enemy. left: distance still to fly before the ship throws itself.
     * @param {number} x
     * @param {number} y
     * @param {number} r
     * @param {number} left
     * @param {number} hue
     * @param {number} time
     */
    hooks(x, y, r, left, hue, time) {
      const near = clamp(1 - left / COMING);
      if (!near) return;
      const shut = left <= 0;
      const half = (shut ? r * (0.96 + 0.05 * Math.sin(time * 16)) : r + mix(1.2, 0.35, near)) * 0.86;
      const arm = half * (shut ? 0.62 : 0.36);
      const thick = shut ? 0.13 : 0.07;
      for (const [sx, sy] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        // prettier-ignore
        const [cx, cy] = [x + sx * half, y + sy * half];
        rod(cx, cy, cx - sx * arm, cy, thick, hue, shut ? 2 : 0.4 + 0.6 * near, 0, 0.9);
        rod(cx, cy, cx, cy - sy * arm, thick, hue, shut ? 2 : 0.4 + 0.6 * near, 0.5, 0.9);
      }
    },

    /**
     * The nose of the ship lights up, and points at what it is about to go through.
     * @param {{ x: number, y: number }} me
     * @param {{ x: number, y: number }} f
     * @param {number} hue
     */
    nose(me, f, hue) {
      const a = Math.atan2(f.y - me.y, f.x - me.x);
      const at = (far, side) => [me.x + Math.cos(a) * far - Math.sin(a) * side, me.y + Math.sin(a) * far + Math.cos(a) * side];
      for (const far of [1.25, 1.6]) for (const k of [-1, 1]) rod(...at(far, 0), ...at(far - 0.26, 0.3 * k), 0.08, hue, 2, far, 0.9);
    },
  };
}
