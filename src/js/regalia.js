/**
 * What the ship wears: the spoils, from the moment they are torn out of an enemy to the one they go out.
 *
 * Each family has its place, so that a glance says what is worn: a point changes the weapon (armory.js reads `edge`), a
 * shield plates the hull, a drop paints the wake. Each step adds a plate, a ribbon or some width: three steps can be told
 * apart without reading. The three families at once give the ship wings and a halo.
 *
 * Reads the fight and never changes it. Nothing here is red, and everything is drawn before the enemy shots.
 */
import { clamp, easeOut, smooth, TAU } from "./math.js";
import { FX, HUE, SIGN } from "./render.js";
import { fullClock, SPOILS, worn } from "./spoils.js";

/** Points kept behind the ship, seconds between two, and how fast the air goes down. */
const WAKE = { count: 15, each: 0.035, fall: 11 };

/** Light of each colour on the hull. */
const GLOW = {
  pale: [0.9, 1.7, 2.6],
  bone: [1.9, 1.7, 1.4],
  gold: [2.6, 1.6, 0.4],
  violet: [1.7, 0.7, 2.8],
  jade: [0.4, 2.4, 1.5],
};

/**
 * The deepest spoil of one family.
 * @param {object} w
 * @param {string} family
 * @returns {{ kind: string, n: number, hue: number, name: string } | null}
 */
export function deepest(w, family) {
  const kind = worn(w)
    .filter((k) => SPOILS[k].family === family)
    .sort((a, b) => w.boons[b] - w.boons[a])[0];
  return kind ? { kind, n: w.boons[kind], hue: HUE[SPOILS[kind].hue], name: SPOILS[kind].hue } : null;
}

/**
 * How a point changes what leaves the ship: its colour, and how much it thickens.
 * @param {object} w
 * @param {number} hue colour without it
 * @returns {{ hue: number, n: number, wide: number }}
 */
export function edge(w, hue) {
  const point = deepest(w, "point");
  return point ? { hue: point.hue, n: point.n, wide: 1 + 0.45 * point.n } : { hue, n: 0, wide: 1 };
}

/**
 * Light of the hull with what it wears: the shield gives its colour, the whole ship turns to gold.
 * @param {object} w
 * @param {object} look
 */
export function plated(w, look) {
  const shield = deepest(w, "shield");
  if (!shield && !w.whole) return look;
  const glow = w.whole ? GLOW.gold : GLOW[shield.name];
  const force = w.whole ? 1.2 : 0.55 + 0.25 * shield.n;
  return { ...look, glow: glow.map((v) => v * force), rim: glow.map((v) => v * force * 0.55) };
}

/**
 * Creates the staging of what is worn.
 * @param {object} d the director
 * @param {object} stage
 */
export function createRegalia(d, stage) {
  const { bit, sparks, smoke, cut, shock, lamp, freeze, tremble, strike } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const { rod } = d.cues;
  /** Where the ship was, the latest first. */
  let track = [];
  let tick = 0;
  /** From 0 to 1: the wings are open. */
  let open = 0;

  const fx = (kind, x, y, w, h, a, hue, power, seed = 0, z = -0.35) => stage.fx.add(x, y, z, w, h, a, 0, kind, 0, hue, power, seed);

  /** The power as it leaves the body or reaches the hull: strands that bend, then join. */
  const strands = (x, y, x2, y2, hue, n, life) => {
    const a = Math.atan2(y2 - y, x2 - x);
    const far = Math.hypot(x2 - x, y2 - y);
    for (let i = 0; i < n; i++) {
      const side = (i - (n - 1) / 2) * 0.55;
      let [px, py] = [x, y];
      for (let k = 1; k <= 5; k++) {
        const u = k / 5;
        const off = Math.sin(u * Math.PI) * side;
        const [nx, ny] = [x + Math.cos(a) * far * u - Math.sin(a) * off, y + Math.sin(a) * far * u + Math.cos(a) * off];
        bit(FX.trail, (px + nx) / 2, (py + ny) / 2, {
          w: Math.hypot(nx - px, ny - py) * 0.62,
          h: 0.2 * (1.1 - u * 0.5),
          a: Math.atan2(ny - py, nx - px),
          life,
          wait: k * 0.025,
          hue: i % 2 ? HUE.bone : hue,
          power: 2.2,
          z: 1,
        });
        [px, py] = [nx, ny];
      }
    }
  };

  const shows = {
    left(e) {
      // The power is torn out of the body: the ink opens, and what was inside comes out in its own colour.
      const hue = HUE[SPOILS[e.kind].hue];
      const [fx0, fy0] = e.from ?? [e.x, e.y];
      bit(FX.ink, fx0, fy0, { w: 2.1, h: 2.1, a: any(3), life: 0.3, grow: 0.5, hue, power: 1, z: 0.3 });
      for (let i = 0; i < 5; i++) cut(fx0, fy0, any(TAU), any(2.4, 1.2), 0.16, { hue, life: 0.3, power: 1.7 });
      strands(fx0, fy0 + 1.2, e.x, e.y, hue, e.strong ? 5 : 3, 0.34);
      bit(FX.wave, e.x, e.y, { w: 0.5, h: 0.5, life: 0.5, grow: e.strong ? 5 : 3, hue, power: 1.8, z: 1 });
      sparks(e.x, e.y, e.strong ? 18 : 10, 8, { hue });
    },
    spoil(e) {
      const s = SPOILS[e.kind];
      const hue = HUE[s.hue];
      // A short stop, the ink bursts, then everything goes back into the hull.
      freeze(0.07 + 0.03 * e.n);
      bit(FX.ink, e.x, e.y, { w: 2.4 + 0.5 * e.n, h: 2.4 + 0.5 * e.n, a: any(3), life: 0.28, grow: 0.5, hue, power: 1, z: 0.3 });
      for (let i = 0; i < 5 + 2 * e.n; i++) {
        const a = (i / (5 + 2 * e.n)) * TAU;
        bit(FX.trail, e.x + Math.cos(a) * 2, e.y + Math.sin(a) * 2, {
          ...{ w: 0.9, h: 0.13 + 0.03 * e.n, a, life: 0.24, hue: i % 2 ? HUE.bone : hue, power: 2.3, z: 1 },
          vx: -Math.cos(a) * 7,
          vy: -Math.sin(a) * 7,
        });
      }
      for (let i = 0; i < e.n; i++)
        bit(FX.wave, e.x, e.y, { w: 0.7, h: 0.7, life: 0.4, grow: 3 + 2.4 * i, hue, power: 2, z: 1, wait: 0.08 * i });
      shock(e.x, e.y, 0.5 + 0.3 * e.n, 2);
      lamp(e.x, e.y, 1 + 0.4 * e.n, GLOW[s.hue], 0.4);
      d.show?.("spoil", s.name, { hue: s.hue, text: s.text, n: e.n });
    },
    powder(e) {
      const force = e.reach / 6;
      sparks(e.x, e.y, 20, 15, { hue: HUE.gold });
      tremble(0.4 * force);
      for (const k of [0.6, 1]) bit(FX.wave, e.x, e.y, { w: 1, h: 1, life: 0.42, grow: e.reach * k, hue: HUE.gold, power: 2, z: 1 });
      shock(e.x, e.y, 1.6 * force, 2);
    },
    rewind(e) {
      bit(FX.wave, e.x, e.y, { w: 2.4, h: 2.4, life: 0.35, grow: -1.8, hue: HUE.gold, power: 1.8, z: 1 });
    },
    spill(e) {
      // What is lost is seen leaving: pieces of the armour, in their own colours.
      e.lost.forEach((k, i) => {
        const a = (i / e.lost.length) * TAU + 0.6;
        for (let j = 0; j < 4; j++)
          bit(FX.spark, e.x, e.y, {
            ...{ vx: Math.cos(a) * any(9, 4), vy: Math.sin(a) * any(9, 4), w: 0.5, h: 0.11, along: true, life: any(0.8, 0.4), drag: 2 },
            ...{ hue: HUE[SPOILS[k].hue], power: 2 },
          });
      });
      d.chips(e.x, e.y, 3 + 2 * e.lost.length, 0.4);
    },
    lapsed(e) {
      e.lost.forEach((k, i) => smoke(e.x + any(0.7, -0.7), e.y - 0.3, 2, 0.7, { hue: HUE[SPOILS[k].hue], wait: i * 0.05 }));
    },
    whole(e) {
      strike(1, 3);
      freeze(0.24);
      tremble(0.6);
      shock(e.x, e.y, 1.7, 2.2);
      lamp(e.x, e.y, 2.2, GLOW.gold, 0.7);
      for (let i = 0; i < 9; i++) cut(e.x, e.y, (i / 9) * TAU, any(5, 3), 0.2, { hue: i % 2 ? HUE.bone : HUE.gold, life: 0.5, power: 2 });
      sparks(e.x, e.y, 34, 15, { hue: HUE.gold, size: 1.3 });
      d.show?.("whole");
    },
    parted: (e) => bit(FX.ink, e.x, e.y, { w: 3, h: 3, life: 0.4, grow: 0.6, hue: HUE.gold, power: 1, z: 0.2 }),
  };

  /** Plates on both sides of the hull: one pair for each step, each shield on its own row. */
  const plates = (w, me, dim) => {
    const shields = worn(w).filter((k) => SPOILS[k].family === "shield");
    shields.forEach((k, row) => {
      const hue = HUE[SPOILS[k].hue];
      for (let i = 0; i < w.boons[k]; i++) {
        const r = 0.92 + 0.24 * i + 0.1 * row;
        const from = -0.55 + 0.34 * i + 0.25 * row;
        const long = 0.62 - 0.05 * i;
        for (const side of [-1, 1]) {
          let last = null;
          for (let j = 0; j <= 3; j++) {
            const a = from + (long * j) / 3 + Math.sin(d.time * 2 + i) * 0.03;
            const at = [me.x + side * Math.cos(a) * r, me.y + Math.sin(a) * r * 1.15];
            if (last) {
              rod(...last, ...at, 0.19, HUE.ink, 1, j, -0.1);
              stage.signs.add(
                (last[0] + at[0]) / 2,
                (last[1] + at[1]) / 2,
                0,
                Math.hypot(at[0] - last[0], at[1] - last[1]) * 0.72,
                0.2,
                Math.atan2(at[1] - last[1], at[0] - last[0]),
                0,
                SIGN.needle,
                0,
                hue,
                dim,
                0.3,
              );
            }
            last = at;
          }
        }
      }
    });
  };

  /** Ribbons behind the ship: one pair for each step, in the colour of each drop. */
  const ribbons = (w, me, dim) => {
    const drops = worn(w).filter((k) => SPOILS[k].family === "drop");
    drops.forEach((k, row) => {
      const hue = HUE[SPOILS[k].hue];
      for (let i = 0; i < w.boons[k]; i++)
        for (const side of [-1, 1]) {
          let last = [me.x + side * (0.16 + 0.2 * i), me.y - 0.55];
          track.forEach((p, j) => {
            const u = (j + 1) / track.length;
            const wave = Math.sin(d.time * 7 - j * 0.55 + i * 1.4 + row) * 0.16 * u;
            const at = [p.x + side * (0.16 + 0.24 * i + 0.16 * row) * (1 + 0.7 * u) + wave, p.y - 0.55];
            const l = Math.hypot(at[0] - last[0], at[1] - last[1]);
            fx(FX.trail, (at[0] + last[0]) / 2, (at[1] + last[1]) / 2, l * 0.75, (0.1 + 0.03 * w.boons[k]) * (1 + 0.5 * u), Math.atan2(at[1] - last[1], at[0] - last[0]), hue, dim * (i ? 0.75 : 1) * (1 - u), j); // prettier-ignore
            last = at;
          });
        }
    });
  };

  /** Wings of light and a halo: the ship that wears the three families. */
  const wings = (w, me, dim) => {
    const hues = ["point", "shield", "drop"].map((f) => deepest(w, f)?.hue ?? HUE.gold);
    const beat = Math.sin(d.time * 3.2) * 0.07;
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const a = 1.05 - i * 0.31 + beat * (1 + i * 0.3);
        const long = (2.5 - 0.3 * i) * easeOut(open);
        const [x, y] = [me.x + side * 0.55, me.y + 0.15 - 0.14 * i];
        const [x2, y2] = [x + side * Math.cos(a) * long, y + Math.sin(a) * long];
        stage.signs.add((x + x2) / 2, (y + y2) / 2, -0.25, long * 0.6, 0.25 - 0.015 * i, Math.atan2(y2 - y, x2 - x), 0, SIGN.needle, 0, hues[i % 3], dim, 0.3); // prettier-ignore
        fx(FX.trail, x2, y2, 0.5 * open, 0.12, Math.atan2(y2 - y, x2 - x), HUE.bone, 1.1 * dim, i);
      }
    const r = 2.1 * easeOut(open);
    stage.signs.add(me.x, me.y + 0.1, -0.3, r, r, d.time * 0.6, 0, SIGN.sigil, 0, HUE.gold, 0.55 * dim, 0);
    fx(FX.glow, me.x, me.y, 2.3 * open, 2.3 * open, 0, HUE.gold, 0.55 * dim);
  };

  return {
    shows,
    /**
     * Draws what the ship wears.
     * @param {object} w
     * @param {{ x: number, y: number }} me where the ship is drawn
     * @param {number} dt
     */
    draw(w, me, dt) {
      tick += dt;
      for (const p of track) p.y -= WAKE.fall * dt;
      if (tick > WAKE.each) {
        tick = 0;
        track = [{ x: me.x, y: me.y }, ...track].slice(0, WAKE.count);
      }
      open = clamp(open + (w.whole ? dt * 3 : -dt * 4));
      const left = w.clock / fullClock(w);
      // The last seconds are seen on the ship itself, without a flicker that would tire the eyes.
      const dim = left > 0.25 ? 1 : 0.55 + 0.45 * smooth(-1, 1, Math.sin(d.time * 9));
      if (open > 0) wings(w, me, dim);
      ribbons(w, me, dim);
      plates(w, me, dim);
      if (worn(w).length) stage.signs.add(me.x, me.y, -0.1, 1.95, 1.95, 0, 0, SIGN.arc, clamp(left), HUE.bone, 0.75 * dim, -0.082);
    },
  };
}
