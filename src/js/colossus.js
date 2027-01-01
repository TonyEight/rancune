/**
 * What a star looks like once she fills the sky: her globe under the fight, the two ways along it, her nerves, the
 * crust that closes, and what is left of her limbs.
 *
 * Reads the fight and never changes it. Her halo goes down so that the shots stay in front; her limbs keep their size,
 * because their sculptures turn smooth and empty when they are seen from too near.
 */
import { GIANT, laneOf } from "./giant.js";
import { LIMBS } from "./limbs.js";
import { clamp, place, smooth, TAU } from "./math.js";
import { FX, HUE, SIGN } from "./render.js";
import { FLESH } from "./ships.js";
import { STARS } from "./stars.js";

/** Where the limbs hold on the globe, in turns from its right side. */
const PLANTED = [0.555, 0.945, 0.63];

/**
 * @param {object} d the director
 * @param {object} stage
 * @param {Record<string, number>} tints colour of each star
 */
export function createColossus(d, stage, tints) {
  const { bit, sparks, smoke, lightning, shock, lamp, tremble, strike, cut } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const { fx, signs } = stage;

  /** A line of light between two points. */
  const rod = (x, y, x2, y2, thick, hue, power, seed = 0) =>
    signs.add((x + x2) / 2, (y + y2) / 2, -0.6, Math.hypot(x2 - x, y2 - y) / 2, thick, Math.atan2(y2 - y, x2 - x), 0, SIGN.line, 1, hue, power, seed); // prettier-ignore

  const shows = {
    giant(e) {
      strike(1);
      tremble(1);
      shock(0, 6, 1.6, 1.4);
      d.cityFlash = 1;
      for (let i = 0; i < 16; i++) smoke(any(4.6, -4.6), 9 - any(3), 1, any(2.6, 1.4), { long: 2 });
      d.show?.("turn", `${STARS[e.star].title} remplit le ciel`, e.text);
    },
    ways(e) {
      const x = laneOf(e);
      lamp(x, 3, 1.3, [1.5, 1.1, 0.7], 0.5);
      for (let i = 0; i < 9; i++) sparks(x + any(e.width / 2, -e.width / 2), any(5, 1), 2, 6, { size: 0.9 });
    },
    closing(e) {
      tremble(0.3);
      for (const k of [-1, 1]) smoke(e.x + (k * e.width) / 2, 3, 1, 1);
    },
    jammed(e) {
      // The riposte has wedged the crust: what was closing stays open, for everybody to see.
      strike(2);
      shock(e.x, e.y, 1.1, 2);
      for (let i = 0; i < 5; i++) lightning(e.x, e.y, 3, { angle: (i / 5) * TAU, hue: HUE.gold, life: 0.25 });
      d.show?.("accord", "Passage tenu", { text: "La croûte reste ouverte", hue: "gold" });
    },
    floor(e) {
      tremble(0.8);
      shock(0, e.y, 0.6, 2.4);
      for (let i = 0; i < 12; i++) smoke(any(4.6, -4.6), e.y - 4 + any(2), 1, any(2, 1), { long: 1.6 });
    },
  };

  return {
    shows,

    /**
     * How the disc of a star changes while she grows.
     * @param {object} f
     */
    skin(f) {
      const g = f.giant;
      if (!g) return null;
      const k = g.grown;
      const dim = f.dim ?? 0;
      return {
        // A corona at this size would cover the whole fight with light.
        uReach: 0.9 - 0.68 * k,
        uHot: (0.9 - 0.45 * k) * (1 - 0.6 * dim) + f.hit * 0.1,
        uFade: 1 - 0.72 * dim,
      };
    },

    /**
     * The lit crust of the slab that has just closed on the narrow way.
     * @param {object} z
     */
    slam(z) {
      tremble(0.9);
      shock(z.x, 1, 1.2, 2);
      for (let i = 0; i < 14; i++) {
        const y = 7 - i;
        sparks(z.x + any(z.r, -z.r), y, 2, 10);
        smoke(z.x + any(z.r, -z.r), y, 1, any(1.3, 0.7));
      }
      for (const k of [-0.35, 0.35]) cut(z.x + k, 0, Math.PI / 2, 10, 0.4, { hue: HUE.red, life: 0.3, power: 1.6 });
    },

    /**
     * One of her nerves: a small heart of fire when it can be linked, an ember when the crust covers it.
     * @param {object} f
     */
    nerve(f) {
      const { of: s } = f;
      if (!s.giant || s.giant.grown < 0.6) return;
      const hue = tints[s.kind];
      if (f.out > 0) {
        // Gone out: the longer it has to wait, the smaller its ember.
        fx.add(f.x, f.y, -0.5, 0.35, 0.35, 0, 0, FX.glow, 0, hue, 0.35 * (1 - f.out / GIANT.dark), 0);
        return;
      }
      if (f.shut) return void fx.add(f.x, f.y, -0.6, 0.5, 0.5, 0, 0, FX.glow, 0, hue, 0.3, 0);
      const beat = 0.5 + 0.5 * Math.sin(d.time * 5 + f.i);
      fx.add(f.x, f.y, -0.5, 1.15 + 0.2 * beat, 1.15 + 0.2 * beat, 0, 0, FX.glow, 0, hue, 1.1, 0);
      stage.discs.push({ x: f.x, y: f.y, size: 0.33 + 0.04 * beat, look: { uTint: hue, uOpen: -1, uReach: 0.9, uHot: 1.5 + f.hit } });
      // Two threads tie it to the crust: it belongs to her, it is not another enemy.
      for (const k of [-1, 1]) {
        const [x2, y2] = [f.x + k * 0.55, f.y + 0.95];
        rod(f.x, f.y, x2, y2, 0.05, HUE.bone, 0.8, f.i * 0.3);
      }
      signs.add(f.x, f.y, -0.2, 0.62, 0.62, d.time * 0.6, 0, SIGN.arc, 0.7, HUE.bone, 0.9, 0.02);
    },

    /**
     * The two ways and the limbs.
     * @param {object} w
     */
    draw(w) {
      const s = w.foes.find((f) => f.giant);
      if (!s || s.dead) return;
      const { giant: g } = s;
      limbs(s, g.grown);
      if (g.n < 0) return;
      const x = laneOf(g);
      const open = smooth(0, 0.35, g.k) * (1 - clamp(g.shut));
      if (open <= 0) return;
      // The narrow way: its two lips are jagged and lit from within, so that it is found without reading.
      for (const k of [-1, 1]) {
        const at = (i) => [x + k * (g.width / 2) + 0.16 * Math.sin(i * 2.7 + g.n * 1.9 + k), s.y + 1.5 - i * 1.15];
        for (let i = 0; i < 7; i++) rod(...at(i), ...at(i + 1), 0.07 * open, HUE.bone, 1.1 * open * (1 - i / 9), i * 0.17);
        // Under the globe, two pale threads keep saying where it is.
        for (let i = 7; i < 15; i += 2) rod(at(7)[0], at(i)[1], at(7)[0], at(i + 1)[1], 0.03, HUE.bone, 0.45 * open, i * 0.1);
      }
      fx.add(x, s.y - 2.4, -1, g.width * 0.55, 3.4, 0, 0, FX.glow, 0, tints[s.kind], 0.5 * open, 0);
    },
  };

  /**
   * Her limbs at the edge of the globe. Those that were cut are stumps that still smoulder.
   * @param {object} s
   * @param {number} k how much of her has come
   */
  function limbs(s, k) {
    const flesh = FLESH[s.kind];
    if (!flesh) return;
    LIMBS[s.kind].forEach((act, i) => {
      const a = PLANTED[i] * TAU + Math.sin(d.time * 0.7 + i * 2) * 0.03;
      const gone = s.lost?.includes(act);
      const far = (gone ? 5.5 : 5.1) * k;
      const [x, y] = [s.x + Math.cos(a) * far, s.y + Math.sin(a) * far];
      // The one in the middle would hang over the nerves.
      if (i === 2 && !gone) return;
      stage.model(`limb.${s.kind}`, place([x, y, -1], [0.2 * Math.sin(d.time + i), 0, a - Math.PI / 2], gone ? 0.9 : 1.25), {
        ...flesh,
        dye: [1, 1, 1],
        bleach: d.tint === HUE.bone ? 1 : 0,
        glow: flesh.glow.map((v) => v * (gone ? 1.6 + 0.6 * Math.sin(d.time * 4 + i) : 0.5)),
        skin: -1,
        ...(gone && { cut: [0, 1, 0, -1] }),
      });
      if (gone && Math.random() < 0.12)
        bit(FX.smoke, x, y, { w: 0.5, h: 0.5, life: 1, grow: 1, vy: -0.6, power: 0.5, z: -0.6, hue: HUE.ink });
    });
  }
}
