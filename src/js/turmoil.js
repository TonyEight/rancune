/**
 * Drawing of what turns a place over, of the hordes, of the breaths and of the accords.
 *
 * Works with the tools of the director and never changes a fight.
 */
import { RITES } from "./rites.js";
import { clamp, easeOut, place, smooth, TAU } from "./math.js";
import { FIRES } from "./pigments.js";
import { FX, HUE, SIGN } from "./render.js";
import { FIELD, TURNS } from "./turns.js";

/** Names of the frenzy, one for each step. */
const SPREES = ["Lancé", "Déchaîné", "Inarrêtable"];

/** Space that the ship takes on each side: the walls are drawn where the hull would touch them. */
const HULL = 0.55;

/**
 * Creates the staging of the places that turn over.
 * @param {object} d the director
 * @param {object} stage
 * @param {(x: number, y: number, r: number, n: number, hue: number, power: number, seed: number) => void} aura
 */
export function createTurmoil(d, stage, aura) {
  const { bit, sparks, smoke, cut, lightning, shock, lamp, freeze, tremble, strike } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const sign = (x, y, r, k, t, hue, power = 1, seed = 0) => stage.signs.add(x, y, 0.4, r, r, 0, 0, k, t, hue, power, seed);
  /** Breaks seen in this picture: a whole horde that falls at once must not cost a hundred explosions. */
  let [seen, at] = [0, 0];

  const bodies = {
    husk(w, f, look, hue) {
      if (f.away) return;
      const spin = f.t * 1.7 + f.id;
      stage.model("mask", place([f.x, f.y, 0], [0.12 + Math.sin(spin) * 0.25, Math.sin(spin * 0.7) * 0.5, f.turn], f.size), {
        ...look,
        // Hollow: no fire inside, only an edge in the colour of the night, so that a crowd of them stays readable.
        glow: look.glow.map((v) => v * 0.12),
        rim: (FIRES[d.tint] ?? look).rim,
      });
      if (f.id % 3 === 0) stage.fx.add(f.x, f.y + 0.35, -0.3, 0.32, 0.6, Math.PI / 2, 0, FX.trail, 0.2, hue, 0.45, f.id * 0.3);
    },
  };

  /** A ring of sparks in the colour of what has just happened. */
  const flower = (x, y, hue, n, v) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      bit(FX.spark, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 0.5, h: 0.05, a, along: true, life: 0.5, drag: 2.4, hue });
    }
  };

  const shows = {
    /** A husk that falls: light, because they fall by dozens. */
    crumble(e) {
      if (d.time !== at) [seen, at] = [0, d.time];
      if (seen++ > 7) return;
      bit(FX.burst, e.x, e.y, { w: 0.95, h: 0.95, a: any(TAU), life: 0.32, hue: HUE.bone, power: 1 });
      sparks(e.x, e.y, 4, 9, { hue: HUE.pale, size: 0.8 });
    },
    reap(e) {
      if (seen < 8) cut(e.x, e.y, any(TAU), 1.1, 0.14, { hue: HUE.pale, life: 0.2, power: 1.2 });
      tremble(0.05);
    },
    turn(e, w) {
      strike(2);
      shock(0, 0, 1.6, 1.4);
      tremble(0.9);
      d.cityFlash = 0.8;
      d.show?.("turn", e.name, e.text);
      if (e.id === "clinic" || e.id === "chapel") lamp(w.me.x, w.me.y, 3, [1.4, 1.5, 1.6], 0.5);
    },
    naked(e) {
      strike(1, 2);
      freeze(0.3);
      shock(e.x, e.y, 1.8, 1.3);
      tremble(1);
      for (let i = 0; i < 10; i++) cut(e.x, e.y, (i / 10) * TAU, any(4, 2), 0.2, { hue: HUE.bone, life: 0.45 });
      d.show?.("turn", e.name, e.text);
    },
    breath(e, w) {
      bit(FX.wave, w.me.x, w.me.y, { w: 2, h: 2, life: 1.1, grow: 9, hue: HUE.pale, power: 0.8, z: 1 });
      d.show?.("souffle");
    },
    act(e) {
      shock(0, 3, 0.8, 1.6);
      d.show?.("temps", e.act, e.n);
    },
    gift(e) {
      flower(e.x, e.y, HUE.bone, 16, 7);
      bit(FX.wave, e.x, e.y, { w: 1, h: 1, life: 0.5, grow: 5, hue: HUE.bone, power: 1.6, z: 1 });
      lamp(e.x, e.y, 2, [1.3, 1.25, 1.1], 0.4);
      d.show?.("don", e.whole ? "Réserve pleine" : "Une vie revient");
    },
    accord(e) {
      const hue = HUE[e.hue];
      if (e.perfect) strike(3);
      freeze(e.perfect ? 0.12 : 0.05);
      shock(e.x, e.y, e.perfect ? 2 : 1.1, 1.8);
      flower(e.x, e.y, hue, e.perfect ? 28 : 16, e.perfect ? 15 : 10);
      for (const k of e.perfect ? [4, 7, 11] : [4, 7])
        bit(FX.wave, e.x, e.y, { w: 1.2, h: 1.2, life: 0.6, grow: k, hue, power: 1.9, z: 1 });
      if (e.perfect) for (let i = 0; i < 6; i++) lightning(e.x, e.y, any(6, 3), { angle: (i / 6) * TAU, hue, life: 0.35 });
      d.show?.("accord", e.perfect ? `${e.name}, parfait` : e.name, { hue: e.hue, text: `${RITES[e.id].name} répond` });
    },
    spree(e) {
      strike(e.step === 3 ? 2 : 3);
      shock(e.x, e.y, 0.8 + 0.5 * e.step, 1.6);
      tremble(0.3 * e.step);
      flower(e.x, e.y, HUE.gold, 12 + 8 * e.step, 9 + 4 * e.step);
      d.show?.("emballe", SPREES[e.step - 1]);
    },
    echo(e) {
      e.points.forEach(([x, y], i) => {
        const [bx, by] = e.points[(i + 1) % e.points.length];
        cut((x + bx) / 2, (y + by) / 2, Math.atan2(by - y, bx - x), Math.hypot(bx - x, by - y) / 2 + 0.6, 0.26, {
          hue: HUE.violet,
          life: 0.35,
          power: 1.6,
        });
      });
      tremble(0.35);
    },
    bared(e) {
      flower(e.x, e.y, HUE.bone, 14, 9);
      smoke(e.x, e.y, 3, 0.8);
      freeze(0.06);
    },
    rally(e) {
      bit(FX.wave, e.x, e.y, { w: 1.6, h: 1.6, life: 0.7, grow: 7, hue: HUE.red, power: 1, z: 1 });
      tremble(0.4);
    },
    crane(e) {
      tremble(0.6);
      for (let i = -2; i < 3; i++) smoke(i * 2, e.y + 1, 1, 1, { speed: 3 });
    },
    mute(e) {
      bit(FX.wave, e.x, e.y, { w: 1, h: 1, life: 0.8, grow: e.on ? 9 : 4, hue: e.on ? HUE.ink : HUE.pale, power: 1, z: 1 });
      if (e.on) d.show?.("tais");
    },
    stutter(e) {
      shock(e.x, e.y, e.slow ? 1.4 : 0.6, e.slow ? 0.9 : 2.4);
      d.cityFlash = 0.5;
    },
  };

  /** What each turn adds to the picture, besides what the field and the zones already show. */
  const scenes = {
    guard(w, s) {
      for (const b of s.beams ?? []) {
        const [x, y] = [b.x + Math.cos(b.a) * 9, b.y + Math.sin(b.a) * 9];
        stage.fx.add(x, y, -0.6, 9, 1.15, b.a, 0, FX.trail, 0, HUE.bone, 0.5 + 0.5 * clamp((s.seen || 0) * 2), 0.2);
      }
      if (s.seen > 0) sign(w.me.x, w.me.y, 1.3 - 0.6 * clamp(s.seen / 0.45), SIGN.ring, 0, HUE.red, 1, 0.02);
    },
    chapel(w, s) {
      for (const [x, y] of s.lights ?? []) {
        sign(x, y, 1.35 * s.k, SIGN.ring, 0, HUE.gold, 0.7, 0.01);
        aura(x, y - 0.4, 0.5, 5, HUE.gold, 1.1, d.time);
      }
    },
    islet(w, s) {
      for (let i = 0; i < 3; i++) {
        const k = (d.time * 0.35 + i / 3) % 1;
        stage.fx.add(0, -3, -0.7, 5.4 * (1 - k) + 0.4, 5.4 * (1 - k) + 0.4, -d.time * 2.4, 0, FX.wave, k, HUE.jade, 0.5 * s.k * k, i);
      }
    },
    roof(w) {
      if (any() < 0.5)
        bit(FX.spark, any(6, -6), 10, { vx: w.wind[0] * 3, vy: -26, w: 0.7, h: 0.02, along: true, life: 0.7, drag: 0, hue: HUE.pale, power: 0.7 }); // prettier-ignore
    },
    water(w) {
      if (any() < 0.3) bit(FX.glow, any(5, -5), -9, { vy: any(5, 2), w: 0.14, h: 0.14, life: 1.6, hue: HUE.jade, power: 0.7 });
    },
    ferry(w) {
      if (any() < 0.4)
        bit(FX.spark, -Math.sign(w.wind[0] || 1) * 6, any(7, -8), { vx: w.wind[0] * 5, vy: 0, w: 0.8, h: 0.025, along: true, life: 0.7, drag: 0, hue: HUE.bone, power: 0.6 }); // prettier-ignore
    },
  };
  scenes.quay = scenes.ferry;

  /** A flat piece of danger between two points: length, thickness, slope. */
  const span = (z) => [(z.x + z.x2) / 2, (z.y + z.y2) / 2, Math.hypot(z.x2 - z.x, z.y2 - z.y) / 2, Math.atan2(z.y2 - z.y, z.x2 - z.x)];

  return {
    bodies,
    shows,
    /**
     * Draws the dangers that only a turn makes, once they bite. Tells whether it did.
     * @param {object} z
     */
    zone(z) {
      if (z.t < z.warn) return false;
      const left = clamp((z.warn + z.last - z.t) / 0.25);
      if (z.blot) {
        const r = z.r * (1 + 0.06 * Math.sin(d.time * 9 + z.x * 5));
        stage.signs.add(z.x, z.y, 0, r * 1.15, r * 1.15, z.x, 0, SIGN.orb, 0, HUE.ink, left, z.y);
        stage.signs.add(z.x, z.y, 0, r, r, 0, 0, SIGN.ring, 0, HUE.red, left, 0.02);
        return true;
      }
      if (z.tile) {
        const [w2, h2] = [(z.points[1][0] - z.points[0][0]) / 2, (z.points[2][1] - z.points[1][1]) / 2];
        stage.signs.add(z.x, z.y, 0, w2 * 0.96, h2 * 0.96, 0, 0, SIGN.danger, 1.7, HUE.red, left, 0);
        return true;
      }
      if (z.mast) {
        const [x, y, l, a] = span(z);
        // The jib: two rails, and the braces between them.
        for (const s of [-1, 1])
          stage.signs.add(x - Math.sin(a) * 0.36 * s, y + Math.cos(a) * 0.36 * s, 0, l, 0.09, a, 0, SIGN.line, 1, HUE.red, left, 0.2 * s);
        for (let i = -7; i <= 7; i++) {
          const [px, py] = [x + (Math.cos(a) * l * i) / 7.5, y + (Math.sin(a) * l * i) / 7.5];
          stage.signs.add(px, py, 0, 0.48, 0.05, a + (i % 2 ? 0.85 : -0.85), 0, SIGN.line, 1, HUE.red, left, i * 0.1);
          if (any() < 0.12) bit(FX.flame, px, py, { w: 0.4, h: 1.1, vy: 1.5, life: 0.5, hue: HUE.gold, power: 1.2 });
        }
        return true;
      }
      if (z.water) {
        const [x, y, l, a] = span(z);
        stage.fx.add(x, y, -0.2, l, z.r * 1.7, a, 0, FX.trail, 0, HUE.jade, 1.3 * left, 0.3);
        for (const s of [-1, 1])
          stage.signs.add(x - Math.sin(a) * z.r * s, y + Math.cos(a) * z.r * s, 0, l, 0.06, a, 0, SIGN.line, 1, HUE.red, left, d.time % 1);
        for (let i = 0; i < 2; i++) {
          const k = any(1, -1);
          bit(FX.burst, x + Math.cos(a) * l * k, y + Math.sin(a) * l * k, {
            w: 0.5,
            h: 0.5,
            vy: any(4, 1),
            life: 0.3,
            hue: HUE.jade,
            power: 0.8,
          });
        }
        return true;
      }
      return false;
    },
    /**
     * The moment when such a danger starts to bite. Tells whether it is one of them.
     * @param {object} z
     */
    bites(z) {
      if (z.mast) {
        tremble(1.1);
        d.cityFlash = 0.6;
        shock(0, z.y, 1.4, 1.6);
        for (let i = -2; i < 3; i++) (smoke(i * 1.9, z.y, 2, 1.3), sparks(i * 1.9, z.y, 5, 12));
      } else if (z.tile) tremble(0.18);
      else if (z.water) tremble(0.25);
      return Boolean(z.mast || z.tile || z.water || z.blot);
    },
    /**
     * Draws the gift of the breath, what the turn adds, and the plates of the clad ones.
     * @param {object} w
     * @param {{ x: number, y: number }} me where the ship is drawn
     */
    draw(w, me) {
      const { gift: g, turn: s } = w;
      if (g) {
        const r = 0.6 * easeOut(clamp(g.t * 3)) * (1 + 0.08 * Math.sin(d.time * 6));
        const fade = 1 - smooth(7.5, 9, g.t);
        stage.fx.add(g.x, g.y, -0.3, r * 3, r * 3, 0, 0, FX.glow, 0, HUE.bone, fade, 0);
        sign(g.x, g.y, r, SIGN.sigil, 0, HUE.bone, fade, 0.1);
        sign(g.x, g.y, r * 1.9, SIGN.arc, 1 - g.t / 9, HUE.bone, fade, -0.03);
        aura(g.x, g.y - 0.2, 0.6, 4, HUE.pale, 0.7 * fade, d.time);
      }
      if (s) scenes[s.id]?.(w, s);
      if (w.spree && w.mode === "fight")
        aura(me.x, me.y - 0.3, 0.8 + 0.2 * w.spree, 4 + 2 * w.spree, HUE.pale, 0.35 + 0.2 * w.spree, d.time * 3);
      // A clad enemy wears plates that turn: only a riposte breaks them.
      for (const f of w.foes)
        if (f.elite === "clad" && !f.bare && !f.away)
          for (let i = 0; i < 4; i++) {
            const a = f.t * 0.8 + (i * TAU) / 4;
            const r = f.size * 0.95 + 0.35;
            stage.signs.add(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 0.3, 0.42, 0.13, a + Math.PI / 2, 0, SIGN.line, 1, HUE.bone, 1, i * 0.3); // prettier-ignore
          }
    },
    /**
     * What the ink has to know of the place: walls, water, night.
     * @param {object | null} w
     * @param {{ x: number, y: number } | null} me
     */
    field(w, me) {
      const gesture = w?.drill?.task;
      if (gesture?.kind === "light" && me) {
        // A place without a fight, in the dark: the ship is the lamp, and what it has lit stays lit.
        const found = gesture.spots.filter((s) => s.found).map(({ x, y }) => [x, y, 1.9, 0.8]);
        return { walls: 0, flood: 0, edge: [-99, 99, -99, 99], dark: w.dark, lights: [[me.x, me.y + 0.4, 2.6, 1], ...found].slice(0, 4) };
      }
      if (!w?.turn || !me) return null;
      const s = w.turn;
      const { left, right, low, top } = w.edge;
      const flood = TURNS[s.id].kind === "water";
      const moved = left > FIELD.left + 0.02 || right < FIELD.right - 0.02 || top < FIELD.top - 0.02 || low > FIELD.low + 0.02;
      return {
        walls: moved && !flood ? 1 : 0,
        flood: flood ? s.k : 0,
        edge: [
          left > FIELD.left + 0.02 ? left - HULL : -99,
          right < FIELD.right - 0.02 ? right + HULL : 99,
          low > FIELD.low + 0.02 ? low - HULL : -99,
          top < FIELD.top - 0.02 ? top + HULL : 99,
        ],
        dark: w.dark,
        lights: [[me.x, me.y + 0.8, 2.7, 1], ...(s.lights ?? []).map(([x, y]) => [x, y, 2, 1])],
      };
    },
  };
}
