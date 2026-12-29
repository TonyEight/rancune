/**
 * Drawing of the drowned crew and of what the enemies leave: the bodies, the ropes, the spoils, their effects.
 *
 * Works with the tools of the director and never changes a fight.
 */
import { GLYPHS } from "./glyphs.js";
import { clamp, easeOut, mix, place, smooth, TAU } from "./math.js";
import { FX, HUE, SIGN } from "./render.js";
import { SPOILS } from "./spoils.js";
import { guarded } from "./world.js";

/** Place of each spoil in the texture of the drawings. */
const INDEX = Object.fromEntries(Object.keys(GLYPHS).map((k, i) => [k, i]));

/** Vertebrae of an eel, then the distance between two. */
const SPINE = { count: 8, gap: 0.42 };

/**
 * Creates the staging of the crew and of the spoils.
 * @param {object} d the director
 * @param {object} stage
 * @param {(x: number, y: number, r: number, n: number, hue: number, power: number, seed: number) => void} aura
 */
export function createDrowned(d, stage, aura) {
  const { bit, sparks, smoke, cut, lightning, shock, lamp, freeze, tremble } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const sign = (x, y, z, r, k, t, hue, power = 1, seed = 0, turn = 0) => stage.signs.add(x, y, z, r, r, turn, 0, k, t, hue, power, seed);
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

  /** Path of each eel, so that its body follows its head. */
  const spines = new Map();

  /** The rope of two moored ones: slack like a net, then straight as a blade. */
  const rope = (w, f) => {
    const m = f.mate;
    if (!m || m.dead || f.id > m.id) return;
    const live = w.zones.some((z) => z.rope && z.by === f.id && z.live);
    const slack = 1.5 * (1 - (f.state === "pull" ? clamp(f.clock / 0.9) : 0));
    const at = (k) => [mix(f.x, m.x, k) + Math.sin(k * 9 + d.time * 2) * 0.05 * slack, mix(f.y, m.y, k) - Math.sin(k * Math.PI) * slack];
    for (let i = 0; i < 6; i++)
      rod(...at(i / 6), ...at((i + 1) / 6), live ? 0.3 : 0.1, live ? HUE.red : HUE.bone, live ? 1 : 0.85, i * 0.3);
  };

  const bodies = {
    bearer(w, f, look, hue) {
      const open = f.open > 0 || f.low > 0;
      const shut = guarded(f);
      if (!look.stone) aura(f.x, f.y + 0.6, 0.9, 4, hue, 0.45 + 0.6 * (f.charge || 0), f.id);
      // It lifts its door before it slams it, and drops it when it is opened.
      // Once the door is broken it only has its hands left.
      const tilt = open ? (f.guard ? 0.85 : 0.4) : -0.55 * (f.charge || 0) + Math.sin(f.t * 2) * 0.04;
      const y = f.y + 0.35 * (f.charge || 0);
      stage.model(f.guard ? "bearer" : "bearer.bare", place([f.x, y, 0], [0.12 + tilt, Math.sin(f.t) * 0.06, f.turn], f.size), look);
      if (!shut || look.stone) return;
      // The crack where to fly in: a thread of light on the plate, that opens as the shots insist.
      const k = clamp(f.crack || 0);
      const beat = 0.8 + 0.2 * Math.sin(d.time * 6);
      const s = f.size;
      const crack = [[0.05, 0.02], [-0.07, -0.26], [0.06, -0.5], [-0.05, -0.78], [0.04, -1.04]]; // prettier-ignore
      crack.slice(1).forEach(([x, dy], i) => {
        const [ax, ay] = crack[i];
        rod(f.x + ax * s, y + ay * s, f.x + x * s, y + dy * s, 0.05 + 0.07 * k, HUE.pale, (1.5 + 1.5 * k) * beat, i * 0.3, 1);
      });
      // Then it branches out.
      for (let i = 0; i < Math.floor(k * 5); i++) {
        const [x, dy] = crack[i];
        const side = i % 2 ? 1 : -1;
        rod(f.x + x * s, y + dy * s, f.x + (x + side * 0.55) * s, y + (dy + 0.22 - 0.1 * i) * s, 0.045, HUE.pale, 1.4 * beat, i, 1);
      }
    },
    thief(w, f, look, hue) {
      const full = clamp((f.sack || 0) / 9);
      if (!look.stone) stage.fx.add(f.x, f.y + 0.4, -0.5, 1 + full, 1 + full, 0, 0, FX.glow, 0, hue, 0.35 + 0.9 * full, 0);
      stage.model("thief", place([f.x, f.y + Math.abs(Math.sin(f.t * 9)) * 0.08, 0], [0.12, Math.sin(f.t * 4.5) * 0.12, f.turn], f.size), {
        ...look,
        glow: look.glow.map((v) => v * (0.35 + 1.1 * full)),
      });
    },
    ferrier(w, f, look, hue) {
      const rock = Math.sin(f.t * 1.4 + f.id) * 0.06;
      if (!look.stone) aura(f.x, f.y - 0.3, 1.1, 6, hue, 0.4 + 0.8 * (f.charge || 0), f.id);
      stage.model("ferrier", place([f.x, f.y, 0], [0.1, Math.sin(f.t * 0.7) * 0.25, f.turn + rock], f.size), look);
      if (f.state !== "call" || !f.soul || look.stone) return;
      // The one it calls: a ring closes on the place where it fell, and a thread pulls it out.
      const k = f.charge;
      const { x, y } = f.soul;
      sign(x, y, 0.2, mix(2.2, 0.9, k), SIGN.ring, 0, HUE.jade, 1, 0.012);
      sign(x, y, 0.2, 1.05, SIGN.arc, k, HUE.jade, 1, -0.06, d.time);
      rod(f.x + 1, f.y + 0.7, x, y, 0.05 + 0.07 * k, HUE.jade, 0.5 + 0.5 * k, d.time % 1);
      if (any() < 0.5) bit(FX.glow, x + any(0.7, -0.7), y - 0.6, { vy: any(3, 1), w: 0.35, h: 0.5, life: 0.5, hue: HUE.jade, power: k });
    },
    fry(w, f, look, hue) {
      const whip = Math.sin(f.t * 13 + f.id * 2) * (f.rush ? 0.12 : 0.24);
      stage.model("fry", place([f.x, f.y, 0], [0.1, whip * 2.4, f.turn + whip * 0.5], f.size), look);
      if (f.rush && !look.stone)
        stage.fx.add(f.x - Math.cos(f.school.aim) * 0.7, f.y - Math.sin(f.school.aim) * 0.7, -0.4, 0.9, 0.35, f.school.aim, 0, FX.trail, 0.1, hue, 0.7, f.id * 0.3); // prettier-ignore
    },
    eel(w, f, look, hue) {
      if (f.away) return void spines.delete(f.id);
      let path = spines.get(f.id);
      if (!path) spines.set(f.id, (path = [[f.x - Math.cos(f.aim) * 5, f.y - Math.sin(f.aim) * 5], [f.x, f.y]])); // prettier-ignore
      const last = path.at(-1);
      if (Math.hypot(f.x - last[0], f.y - last[1]) > 0.12) path.push([f.x, f.y]);
      if (path.length > 60) path.shift();
      // The body goes where the head went, with a swell that never stops.
      let [i, from, left, n] = [path.length - 1, [f.x, f.y], SPINE.gap + 0.29, 0];
      while (i >= 0 && n < SPINE.count) {
        const l = Math.hypot(path[i][0] - from[0], path[i][1] - from[1]);
        if (l < left) {
          left -= l;
          from = path[i--];
          continue;
        }
        const a = Math.atan2(path[i][1] - from[1], path[i][0] - from[0]);
        from = [from[0] + Math.cos(a) * left, from[1] + Math.sin(a) * left];
        const sway = Math.sin(f.t * 6 - n * 0.8) * 0.12;
        const at = [from[0] - Math.sin(a) * sway, from[1] + Math.cos(a) * sway, -0.12];
        stage.model("vertebra", place(at, [sway * 2, 0, a + Math.PI / 2], 0.71 * (1 - n * 0.075)), { ...look, seed: look.seed + n });
        left = SPINE.gap * (1 - n * 0.05);
        n++;
      }
      if (!look.stone && f.rush) bit(FX.trail, f.x, f.y, { w: 1.1, h: 0.6, a: f.aim, life: 0.16, power: 0.9, z: -0.4, hue });
      const gape = f.charge || (f.rush ? 1 : 0);
      stage.model(
        "eel",
        place([f.x, f.y, 0], [0.15 - gape * 0.3, Math.sin(f.t * 2) * 0.2, f.turn], [f.size * (1 + gape * 0.18), f.size, f.size]),
        look,
      );
    },
    moored(w, f, look, hue) {
      rope(w, f);
      if (!look.stone) aura(f.x, f.y, 0.85, 4, hue, 0.4 + 0.9 * (f.widow ? 1 : f.charge || 0), f.id);
      stage.model("moored", place([f.x, f.y, 0], [0.12, Math.sin(f.t * 0.9 + f.id) * 0.3, f.turn], f.size), look);
    },
  };

  /** A spoil opens like a wave of its own colour. */
  const flare = (x, y, hue, strong) => {
    bit(FX.wave, x, y, { w: 1, h: 1, life: 0.45, grow: strong ? 5 : 3, hue, power: 1.6, z: 1 });
    for (let i = 0; i < (strong ? 16 : 9); i++) {
      const a = any(TAU);
      const v = any(9, 3);
      bit(FX.spark, x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        w: 0.35,
        h: 0.05,
        a,
        along: true,
        life: any(0.6, 0.3),
        drag: 3,
        hue,
      });
    }
    lamp(x, y, 1.2, [1.1, 1.1, 1.1], 0.2);
  };

  const shows = {
    clang(e) {
      if (any() > 0.4) return;
      bit(FX.spark, e.x + any(0.9, -0.9), e.y, {
        vx: any(7, -7),
        vy: any(-1, -6),
        w: 0.3,
        h: 0.05,
        along: true,
        life: 0.22,
        hue: HUE.bone,
      });
    },
    gate(e) {
      shock(e.x, e.y, 0.9);
      tremble(0.25);
      for (let i = 0; i < 6; i++) smoke(e.x + any(2, -2), e.y, 1, 0.8);
    },
    breach(e) {
      // The door comes off in two halves: it will not come back.
      d.halves.push({ kind: "door", x: e.x, y: e.y, turn: e.turn, size: e.size, a: Math.PI / 2 + any(0.3, -0.3), t: 0, life: 1.1, sharp: true, v: any(3.4, 2.6), spin: any(1.4, -1.4) }); // prettier-ignore
      d.chips(e.x, e.y - 0.5, 8, 0.6);
      sparks(e.x, e.y - 0.5, 22, 13, { hue: HUE.pale, size: 1.2 });
      bit(FX.wave, e.x, e.y - 0.4, { w: 1, h: 1, life: 0.35, hue: HUE.pale, grow: 3, power: 1.5, z: 1 });
      tremble(0.35);
    },
    pry(e) {
      for (let i = 0; i < 3; i++) cut(e.x, e.y, any(TAU), any(2.6, 1.4), 0.2, { hue: HUE.pale, life: 0.25, power: 1.4 });
      shock(e.x, e.y, 0.7);
      freeze(0.05);
    },
    steal: (e) => bit(FX.glow, e.x, e.y, { w: 0.6, h: 0.6, life: 0.15, hue: HUE.gold, power: 0.8 }),
    call: (e) => lamp(e.x, e.y, 1.2, [0.3, 1.2, 0.9], 0.6),
    raised(e) {
      flare(e.x, e.y, HUE.jade, true);
      for (let i = 0; i < 3; i++) lightning(e.x, e.y, 2, { angle: any(TAU), hue: HUE.jade, life: 0.3 });
    },
    lurk: (e) => shock(e.x, e.y, 0.4),
    ash: (e) => bit(FX.flame, e.x, e.y, { w: 0.35, h: 0.8, life: 0.25, hue: HUE.gold, power: 1.5 }),
    left: (e) => flare(e.x, e.y, HUE[SPOILS[e.kind].hue], e.strong),
    spoil(e) {
      const s = SPOILS[e.kind];
      flare(e.x, e.y, HUE[s.hue], true);
      shock(e.x, e.y, e.kind === "powder" ? 2.4 : 0.8);
      if (e.kind === "powder") {
        sparks(e.x, e.y, 26, 15);
        tremble(0.7);
        freeze(0.06);
        for (const k of [5, 9]) bit(FX.wave, e.x, e.y, { w: 1, h: 1, life: 0.5, grow: k, hue: HUE.gold, power: 2.2, z: 1 });
      }
      if (e.kind === "gaze") bit(FX.wave, e.x, e.y, { w: 2, h: 2, life: 0.9, grow: 11, hue: HUE.violet, power: 1.5, z: 1 });
      d.show?.("spoil", s.name, { hue: s.hue, text: (e.strong && s.strong) || s.text });
    },
  };

  /** What says, around the ship, that an effect is at work. */
  const works = {
    face(w, k) {
      if (!w.lure) return;
      const { x, y } = w.lure;
      stage.model("mask", place([x, y, 0], [0.12, Math.sin(d.time * 2) * 0.4, Math.sin(d.time * 1.4) * 0.12], 0.62), {
        glow: [1.2, 0.8, 2.2],
        rim: [0.7, 0.5, 1],
        burn: 0.45 * (1 - k),
        seed: 0.3,
      });
      sign(x, y, 0.2, 1.1 + 0.06 * Math.sin(d.time * 7), SIGN.ring, 0, HUE.violet, 1, 0.02);
    },
    wick(w, k, x, y) {
      sign(x, y, -0.4, 1.5, SIGN.ring, 0, HUE.gold, 0.35 + 0.4 * k, 0.004);
      aura(x, y - 0.2, 1.25, 7, HUE.gold, 0.35 + 0.3 * k, d.time * 1.5);
    },
    purse(w, k, x, y) {
      const r = (1 - ((d.time * 0.9) % 1)) * 3;
      sign(x, y, -0.4, r, SIGN.ring, 0, HUE.gold, 0.4 * clamp(r / 2), 0.004);
    },
    hush: (w, k, x, y) => sign(x, y, -0.4, 2.4 + 0.1 * Math.sin(d.time * 2), SIGN.ring, 0, HUE.jade, 0.3, 0.002),
    fang(w, k, x, y) {
      for (const s of [-1, 1])
        stage.signs.add(x + s * 0.75, y + 0.95, 0.2, 0.42, 0.1, Math.PI / 2 - s * 0.35, 0, SIGN.needle, 0, HUE.jade, 1, 0.3);
    },
    ink: (w, k, x, y) => stage.fx.add(x, y - 0.6, -0.5, 1.5, 1.5, 0, 0, FX.glow, 0, HUE.pale, 0.35 + 0.15 * Math.sin(d.time * 8), 0),
    knot(w) {
      const tied = w.foes.filter((f) => f.mark > 0 && !f.dead && !f.away);
      for (let i = 1; i < tied.length; i++) rod(tied[i - 1].x, tied[i - 1].y, tied[i].x, tied[i].y, 0.05, HUE.violet, 0.7, i * 0.2);
    },
  };

  return {
    bodies,
    shows,
    /**
     * Draws the spoils and the effects at work.
     * @param {object} w
     * @param {{ x: number, y: number }} me where the ship is drawn
     */
    draw(w, me) {
      for (const [id] of spines) if (!w.foes.some((f) => f.id === id)) spines.delete(id);
      for (const s of w.spoils) {
        const { hue: name, life = 14, against } = SPOILS[s.kind];
        const [hue, left] = [HUE[name], 1 - s.t / life];
        const blink = left < 0.3 && Math.floor(d.time * 9) % 2 ? 0.45 : 1;
        const r = 0.51 * easeOut(clamp(s.t * 4)) * (1 + 0.05 * Math.sin(s.t * 6));
        stage.fx.add(s.x, s.y, -0.3, r * 2.4, r * 2.4, 0, 0, FX.glow, 0, hue, 0.8 * blink, 0);
        sign(s.x, s.y, 0.4, r, SIGN.glyph, INDEX[s.kind], hue, blink);
        // A short life shows its time, a stronger one wears two rings, and one that would end an effect is broken.
        if (life < 14) sign(s.x, s.y, 0.4, r * (s.strong ? 1.6 : 1.3), SIGN.arc, left, hue, 1, -0.03);
        if (s.strong) for (const k of [1.18, 1.36]) sign(s.x, s.y, 0.4, r * k, SIGN.ring, 0, HUE.bone, 0.9 * blink, 0.02);
        if (w.boons[against] > 0)
          for (const a of [0, 1, 2, 3])
            stage.signs.add(s.x + Math.cos(a * 1.571 + 0.785) * r * 1.5, s.y + Math.sin(a * 1.571 + 0.785) * r * 1.5, 0.4, r * 0.34, 0.05, a * 1.571 + 0.785, 0, SIGN.line, 1, HUE.bone, 1, 0.3); // prettier-ignore
      }
      let i = 0;
      for (const k of Object.keys(w.boons)) {
        if (!(w.boons[k] > 0)) continue;
        const share = clamp(w.boons[k] / SPOILS[k].last);
        works[k]?.(w, share, me.x, me.y);
        // Each effect turns around the ship as a small drawing, until it goes out.
        const a = d.time * 1.1 + (i++ * TAU) / 3;
        sign(me.x + Math.cos(a) * 0.95, me.y + Math.sin(a) * 0.8, 0.4, 0.22, SIGN.glyph, INDEX[k], HUE[SPOILS[k].hue], share > 0.2 ? 1 : 0.4 + 0.6 * smooth(-1, 1, Math.sin(d.time * 20))); // prettier-ignore
      }
    },
  };
}
