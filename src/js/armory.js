/**
 * Drawing of the four weapons: what leaves the ship, what it does where it lands, and how the ship takes it.
 *
 * Everything here is light laid under the ink. Enemy shots are drawn after it: no weapon can hide them, and none is red.
 */
import { muzzles } from "./arms.js";
import { clamp, easeOut, mix, smooth, TAU } from "./math.js";
import { edge } from "./regalia.js";
import { FX, HUE, SIGN } from "./render.js";
import { COATS } from "./ships.js";

/** Colour of each weapon. Red belongs to the enemy. */
export const ARM_HUE = { needles: HUE.pale, blade: HUE.violet, thread: HUE.pale, beam: HUE.jade };

/** Light of each ship when the player flies it. The one of the Watcher is repainted, so that it is never taken for an enemy. */
const LIGHTS = {
  ilan: { glow: [0.45, 1.55, 2.7], rim: [0.3, 0.62, 0.95] },
  nova: { glow: [1.5, 0.75, 3.1], rim: [0.55, 0.3, 1.15] },
  suri: { glow: [0.9, 1.7, 2.7], rim: [0.5, 0.62, 0.8] },
  watcher: { glow: [0.4, 2.6, 1.6], rim: [0.3, 1.05, 0.75], dye: [0.42, 1.05, 0.82] },
};

/** Colour of the engines when the player flies each ship. */
export const FLAME = { ilan: HUE.pale, nova: HUE.violet, suri: HUE.bone, watcher: HUE.jade };

/**
 * Light of the ship of the player, with the paint chosen for the survival.
 * @param {string} pilot
 * @param {string | null} [coat]
 */
export const lightOf = (pilot, coat) => ({ ...LIGHTS[pilot], ...(coat && COATS[coat]?.look) });

/**
 * Creates the drawing of the weapons.
 * @param {object} d the director
 * @param {object} stage
 */
export function createArmory(d, stage) {
  const { bit, sparks, shock, lamp, tremble, freeze, lightning, smoke } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const fx = (kind, x, y, w, h, a, hue, power, seed = 0, t = 0, z = 0.2) => stage.fx.add(x, y, z, w, h, a, 0, kind, t, hue, power, seed);

  /** A straight line of light. */
  const line = (r, wide, hue, power, seed = 0) => {
    const [dx, dy] = [r.x2 - r.x, r.y2 - r.y];
    fx(FX.trail, (r.x + r.x2) / 2, (r.y + r.y2) / 2, Math.hypot(dx, dy) / 2, wide, Math.atan2(dy, dx), hue, power, seed);
  };

  const ways = {
    needles(w, me, lead) {
      const { forms } = w.arm;
      const point = edge(w, HUE.pale);
      // The barrels breathe with the fire: the ship is felt working even when nothing is touched.
      const pulse = clamp(1 - (d.time - (d.fired ?? -9)) / 0.09);
      if (pulse > 0) for (const at of muzzles(w)) fx(FX.glow, at.x, at.y + 0.95, 0.6, 0.78, 0, HUE.pale, 0.9 * pulse);
      for (const s of w.shots) {
        if (s.arc || s.hook) continue;
        const [x, y, a] = [s.x + s.vx * lead, s.y + s.vy * lead, Math.atan2(s.vy, s.vx)];
        const hue = s.sent ? HUE.violet : s.back ? HUE.violet : s.bounce === 0 && forms.has("bounce") && s.last ? HUE.jade : point.hue;
        // A long body, then a white point: the eye follows the point. Both fade on their way, because sixty needles
        // in a small sky hid more than the enemies did: what comes has to be seen before what leaves.
        const near = 1 - 0.62 * smooth(1.5, 7, Math.hypot(x - me.x, y - me.y));
        fx(
          FX.trail,
          x - Math.cos(a) * 0.42,
          y - Math.sin(a) * 0.42,
          0.86 + 0.16 * point.n,
          0.095 * point.wide,
          a,
          hue,
          (1.15 + 0.2 * point.n) * near,
          s.x,
        );
        fx(FX.trail, x, y, 0.34, 0.085 * (1 + 0.2 * point.n), a, HUE.bone, 1.4 * near, s.x);
        // At the second step a needle carries a head, at the third it is a lance: a blade of its colour, edged with ink.
        if (point.n > 1) {
          const [long, wide] = point.n > 2 ? [0.66, 0.19] : [0.36, 0.12];
          stage.signs.add(x, y, 0, long, wide, a, 0, SIGN.needle, 0, hue, near, 0.3);
        }
      }
    },

    blade(w, me) {
      const s = w.arm.swing;
      const point = edge(w, HUE.violet);
      for (const x of w.shots) if (!x.arc) fx(FX.trail, x.x, x.y, 0.7, 0.16, Math.atan2(x.vy, x.vx), point.hue, 1.5, x.x);
      if (!s) return;
      const k = clamp(s.t / 0.13);
      const fade = 1 - smooth(0.13, 0.23, s.t);
      for (const at of muzzles(w)) {
        if (s.wide) {
          const reach = s.reach * easeOut(clamp(k * 1.4 + 0.3));
          const r = { x: at.x, y: at.y, x2: at.x + Math.cos(s.angle) * reach, y2: at.y + Math.sin(s.angle) * reach };
          line(r, s.wide * 1.5 * fade, point.hue, 1.5 * fade, 3);
          line(r, s.wide * 0.6 * fade, HUE.bone, 2.2 * fade, 7);
          continue;
        }
        // The edge runs from one side to the other, and what it has crossed stays white for an instant.
        const n = s.half > 2 ? 22 : 13;
        const step = (s.half * 2) / n;
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          if (u > easeOut(clamp(k * 1.25 + 0.25)) + 0.02) break;
          const a = s.angle + s.way * (u - 0.5) * 2 * s.half;
          const age = clamp(k * 1.25 + 0.25 - u);
          const thin = Math.sin(clamp(u, 0.04, 0.98) * Math.PI) ** 0.5;
          for (const [r, wide, hue, power] of [
            [0.94, 0.2 * point.wide, HUE.bone, 2.3],
            [0.78, 0.5 * point.wide, point.hue, 1.3 + 0.2 * point.n],
            ...(point.n > 1 ? [[1.1, point.n > 2 ? 0.34 : 0.15, point.hue, 2]] : []),
          ])
            fx(
              FX.trail,
              at.x + Math.cos(a) * s.reach * r,
              at.y + Math.sin(a) * s.reach * r,
              s.reach * r * step * 0.95,
              wide * thin * fade,
              a + (s.way * TAU) / 4,
              hue,
              power * fade * (1 - 0.6 * age),
              i * 0.37,
            );
        }
      }
    },

    thread(w, me, lead) {
      const { arm } = w;
      const point = edge(w, HUE.pale);
      for (const s of w.shots) {
        const a = Math.atan2(s.vy, s.vx);
        fx(FX.trail, s.x + s.vx * lead, s.y + s.vy * lead, 0.75, 0.13 * point.wide, a, point.hue, 1.5, s.x);
        fx(FX.trail, s.x + s.vx * lead, s.y + s.vy * lead, 0.3, 0.1, a, HUE.bone, 1.6, s.x);
      }
      const pull = clamp(Math.hypot(me.vx || 0, me.vy || 0) / 9);
      for (const r of arm.rays) {
        // It hums when the hand is still, and goes straight and white when it cuts.
        const [dx, dy] = [r.x2 - r.x, r.y2 - r.y];
        const l = Math.hypot(dx, dy) || 1;
        const loose = 0.16 * (1 - pull);
        const n = 6;
        let [px, py] = [r.x, r.y];
        for (let i = 1; i <= n; i++) {
          const u = i / n;
          const off = Math.sin(u * Math.PI) * Math.sin(d.time * 34 + i * 1.9) * loose;
          const [x, y] = [r.x + dx * u - (dy / l) * off, r.y + dy * u + (dx / l) * off];
          const piece = { x: px, y: py, x2: x, y2: y };
          line(piece, (0.2 + 0.16 * pull) * point.wide, point.hue, 1.15 + 0.7 * pull, i);
          line(piece, 0.075 * point.wide, HUE.bone, 1.6 + pull, i + 4);
          // From the second step the thread carries blades, longer at the third.
          if (point.n > 1 && i % 2)
            stage.signs.add(
              x,
              y,
              0.1,
              0.1 + 0.11 * point.n,
              0.04 + 0.04 * point.n,
              Math.atan2(dy, dx) + 0.9,
              0,
              SIGN.needle,
              0,
              point.hue,
              1,
              0.3,
            );
          [px, py] = [x, y];
        }
        for (const h of arm.held) stage.signs.add(h.f.x, h.f.y, 0.1, 0.36, 0.36, d.time * 3, 0, SIGN.arc, 0.7, HUE.pale, 0.9, 0.08);
        if (r.shuttle) {
          fx(FX.glow, r.shuttle[0], r.shuttle[1], 1.1, 1.1, 0, HUE.pale, 1.5);
          fx(FX.trail, r.shuttle[0], r.shuttle[1], 0.8, 0.26, Math.atan2(dy, dx), HUE.bone, 2.2);
        }
      }
    },

    beam(w) {
      const { arm } = w;
      const point = edge(w, HUE.jade);
      for (const at of muzzles(w)) {
        if (arm.lit > 0) continue;
        // The light gathers in front of the ship, and a thin line says where it will go.
        const k = arm.clock;
        const [x, y] = [at.x, at.y + 1.05];
        fx(FX.glow, x, y, 0.35 + 0.9 * k, 0.35 + 0.9 * k, 0, HUE.jade, 0.5 + 1.2 * k);
        fx(FX.wave, x, y, 1.7 - 1.35 * k, 1.7 - 1.35 * k, 0, HUE.jade, 0.7 * k, 2, 0.35);
        if (k > 0.4) line({ x, y, x2: x, y2: y + 13 }, 0.05, HUE.jade, 0.7 * smooth(0.4, 1, k), 1);
      }
      if (arm.lit <= 0) return;
      const open = Math.min(1, arm.lit * 9) * (0.92 + 0.08 * Math.sin(d.time * 70));
      for (const r of arm.rays) {
        // The wider it gets, the less it burns: what stands in it is still seen.
        const soft = 1 / (1 + 0.28 * point.n);
        const wide = r.half * open * (r.side ? 0.9 : 1);
        line(r, wide * (1.75 + 0.35 * point.n), point.hue, 0.85 * soft, 1 + d.time);
        line(r, wide * 0.95, point.hue, 1.4 * soft, 5 + d.time);
        line(r, wide * 0.42, HUE.bone, 2.6 * soft, 9 + d.time);
        // Each step winds one more ribbon around the column.
        for (let i = 0; i < point.n; i++)
          for (let j = 0; j < 9; j++) {
            const u = (j + ((d.time * 2.4) % 1)) / 9;
            fx(
              FX.trail,
              mix(r.x, r.x2, u) + Math.sin(j * 1.9 + i * 2.1) * wide * 1.5,
              mix(r.y, r.y2, u),
              0.55,
              0.11,
              TAU / 4 + Math.cos(j * 1.9 + i * 2.1) * 0.8,
              point.hue,
              1.7,
              j,
            );
          }
        if (!r.side) fx(FX.glow, r.x, r.y, 1.7, 1.2, 0, HUE.jade, 1.6);
        if (Math.random() < 0.6) {
          const u = any(0.9, 0.05);
          bit(FX.spark, mix(r.x, r.x2, u) + any(r.half, -r.half), mix(r.y, r.y2, u), {
            ...{ w: 0.7, h: 0.05, a: Math.atan2(r.y2 - r.y, r.x2 - r.x), life: 0.2, hue: HUE.jade, power: 1.8 },
            vx: (r.x2 - r.x) * 0.9,
            vy: (r.y2 - r.y) * 0.9,
          });
        }
      }
    },
  };

  /**
   * Draws the weapon, what still burns behind it, and the crescents.
   * @param {object} w
   * @param {object} me ship, as it is drawn
   * @param {number} lead seconds since the last step of the rules
   */
  const draw = (w, me, lead) => {
    for (const b of w.burns) {
      const k = 1 - b.t / b.last;
      const l = Math.hypot(b.x2 - b.x, b.y2 - b.y);
      const hue = ARM_HUE[w.arm.kind];
      line(b, b.half * (0.7 + 0.3 * k), hue, 0.8 * k, 3);
      const n = Math.min(12, Math.ceil(l / 1.1));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        fx(FX.flame, mix(b.x, b.x2, u), mix(b.y, b.y2, u) + 0.35, 0.42, 0.95 * (0.5 + 0.5 * k), 0, hue, 1.1 * k, i * 0.37 + b.x);
      }
    }
    for (const s of w.shots) {
      if (!s.arc) continue;
      const a = Math.atan2(s.vy, s.vx);
      for (let i = -4; i <= 4; i++) {
        const b = a + (i / 4) * 1.15;
        const [x, y] = [s.x + Math.cos(b) * s.r - Math.cos(a) * s.r * 0.5, s.y + Math.sin(b) * s.r - Math.sin(a) * s.r * 0.5];
        const thin = 1 - (Math.abs(i) / 5) ** 2;
        fx(FX.trail, x, y, s.r * 0.36, 0.34 * thin, b + TAU / 4, HUE.violet, 1.5, i);
        fx(FX.trail, x, y, s.r * 0.36, 0.13 * thin, b + TAU / 4, HUE.bone, 2.2, i + 3);
      }
    }
    ways[w.arm.kind](w, me, lead);
    if (w.rush > 0)
      for (const s of [-0.58, 0.58]) fx(FX.trail, me.x + s, me.y - 0.3, 0.9, 0.1, TAU / 4, HUE.gold, 1.4 * Math.min(1, w.rush), s + d.time);
  };

  /** The ship is pushed by its own weapon. */
  const recoil = (x, y) => (d.recoil = [x, y]);

  const shows = {
    fire(e) {
      d.fired = d.time;
      if (e.arm === "needles") recoil((Math.random() - 0.5) * 0.03, -0.055);
      else bit(FX.glow, e.x, e.y, { w: 0.55, h: 0.6, life: 0.07, hue: HUE.pale, power: 1 });
    },
    swing(e) {
      recoil(Math.cos(e.angle) * 0.16, Math.sin(e.angle) * 0.16);
      const a = e.angle + e.way * e.half;
      sparks(e.x + Math.cos(a) * e.reach * 0.9, e.y + Math.sin(a) * e.reach * 0.9, 3, 9, { angle: a + (e.way * TAU) / 4, hue: HUE.violet });
    },
    hook(e) {
      sparks(e.x, e.y, 7, 8, { hue: HUE.pale });
      bit(FX.wave, e.x, e.y, { w: 0.4, h: 0.4, grow: 3.4, life: 0.25, hue: HUE.pale, power: 1.5 });
    },
    climb(e) {
      bit(FX.wave, e.x, e.y + 1.05, { w: 1.1, h: 1.1, grow: -2.2, life: 0.25, hue: HUE.jade, power: 0.7 + 0.35 * e.i });
      recoil(0, -0.05 * (e.i + 1));
    },
    beam(e) {
      recoil(0, -0.42);
      tremble(0.16);
      lamp(e.x, e.y + 2, 1.5, [0.5, 1.2, 0.9], 0.3);
      sparks(e.x, e.y + 1.1, 9, 15, { angle: TAU / 4, spread: 1.5, hue: HUE.jade });
    },
    surge(e) {
      const strong = { rate: 1, voice: 1, haste: 1, burst: 1, tide: 2, atlas: 2, life: 3, shell: 2, thirst: 1, rush: 1 }[e.id] ?? 0;
      const [x, y] = [e.x ?? 0, e.y ?? 0];
      if (e.id === "atlas") for (let i = 0; i < 4; i++) lightning(any(4, -4), any(6, 0), 5, { hue: HUE.pale, life: 0.3 });
      bit(FX.wave, x, y, {
        w: 0.6,
        h: 0.6,
        grow: [3, 7, 13, 20][strong],
        life: 0.3 + 0.13 * strong,
        hue: HUE.gold,
        power: 1 + 0.25 * strong,
      });
      if (!strong) return void sparks(x, y, 4, 8, { hue: HUE.gold, size: 0.8 });
      sparks(x, y, 8 + 6 * strong, 10 + 3 * strong, { hue: HUE.gold });
      if (strong > 1) (shock(x, y, 0.9, 1.1), tremble(0.2 * strong));
      if (strong > 2) (smoke(x, y, 9, 1.6, { hue: HUE.gold, speed: 8 }), freeze(0.16));
    },
  };

  /**
   * Where something lands: each weapon leaves its own trace.
   * @param {{ x: number, y: number, angle: number, shut: boolean, arm: string }} e
   */
  const land = (e) => {
    const hue = ARM_HUE[e.arm];
    if (e.arm === "needles") {
      sparks(e.x, e.y, 2, 9, { angle: -TAU / 4, spread: 2.2, hue, size: 0.8 });
      bit(FX.glow, e.x, e.y, { w: 0.4, h: 0.4, life: 0.07, hue: HUE.bone, power: 1.1 });
    } else if (e.arm === "blade") {
      // One long clean stroke across the body.
      bit(FX.trail, e.x, e.y, { w: 1.25, h: 0.16, a: e.angle, life: 0.16, hue: HUE.bone, power: 2.4, z: 1 });
      sparks(e.x, e.y, 4, 13, { angle: e.angle, spread: 0.9, hue, size: 1.1 });
    } else if (e.arm === "thread")
      sparks(e.x, e.y, 1, 6, { angle: e.angle + (Math.random() < 0.5 ? 1 : -1) * 1.57, spread: 0.6, hue, size: 0.7 });
    else {
      sparks(e.x, e.y, 2, 12, { angle: TAU / 4, spread: 2.6, hue, size: 1.1 });
      bit(FX.glow, e.x, e.y, { w: 0.9, h: 0.9, life: 0.1, hue, power: 0.8 });
    }
  };

  return { draw, shows, land };
}
