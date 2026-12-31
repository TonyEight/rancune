/**
 * Staging of what the player collects and calls: rites, embers, people in the air.
 *
 * Works with the tools of the director (sparks, cuts, shocks, impact frames) and never changes a fight.
 */
import { TIER_NAMES } from "./boosts.js";
import { clamp, easeOut, mix, place, smooth, TAU } from "./math.js";
import { FX, HUE, SIGN } from "./render.js";
import { RITES } from "./rites.js";

/** Rites whose departure deserves an impact frame. */
const HEAVY = ["grasp", "sting", "crown", "scales", "call"];

/** Seconds for the energy of a rite to go from its button to the ship. The fight waits for it. */
export const COMET = 0.2;

/**
 * Creates the staging of rites and boosts.
 * @param {object} d the director
 * @param {object} stage
 */
export function createSpectacle(d, stage) {
  const { bit, sparks, smoke, cut, lightning, shock, lamp, freeze, tremble, strike, stare } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);

  /** A ring of flames that opens. */
  const burst = (x, y, n, r, hue, speed = 9) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      bit(FX.flame, x + Math.cos(a) * r, y + Math.sin(a) * r, {
        w: 0.5,
        h: 1.4,
        a: a - Math.PI / 2,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: any(0.6, 0.35),
        hue,
        power: 1.4,
      });
    }
  };

  /** Lines of light that leave a point: from, to, thickness, seconds. */
  const beam = (x, y, x2, y2, wide, hue, more = {}) =>
    bit(FX.trail, (x + x2) / 2, (y + y2) / 2, {
      w: Math.hypot(x2 - x, y2 - y) / 2,
      h: wide,
      a: Math.atan2(y2 - y, x2 - x),
      life: 0.4,
      power: 2.2,
      hue,
      z: 0.5,
      ...more,
    });
  const ring = (x, y, from, grow, hue, more = {}) => bit(FX.wave, x, y, { w: from, h: from, grow, life: 0.5, hue, power: 1.9, ...more });

  /** What the departure of each rite looks like: brief, and never the same. */
  const casts = {
    // Needles leave in a spiral, each one with its own thread of light.
    swarm(e, hue) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        bit(FX.trail, e.x + Math.cos(a) * 0.6, e.y + Math.sin(a) * 0.6, {
          w: 1.1,
          h: 0.13,
          vx: Math.cos(a + 0.9) * 17,
          vy: Math.sin(a + 0.9) * 17 + 5,
          along: true,
          life: 0.5,
          drag: 2,
          hue,
          power: 2.6,
          wait: i * 0.008,
        });
      }
      sparks(e.x, e.y + 1, 34, 20, { angle: Math.PI / 2, spread: 2.4, hue, size: 1.6 });
    },
    // Two rows of stitches run across the whole sky.
    suture(e, hue) {
      for (let i = 0; i < 9; i++)
        for (const s of [-1, 1])
          cut((i - 4) * 1.15, e.y + 3.4 + i * 0.25, s * 0.9, 0.95, 0.2, { hue, life: 0.5, power: 2.2, wait: i * 0.022 });
      beam(-6, e.y + 2.4, 6, e.y + 4.4, 0.12, hue, { life: 0.6 });
      sparks(e.x, e.y, 18, 11, { hue });
    },
    // The sky goes dark where the hand will fall.
    grasp(e, hue) {
      bit(FX.ink, e.x, e.y + 5, { w: 5, h: 4, life: 0.5, grow: 0.3, hue, power: 1, z: -0.6 });
      for (let i = -2; i <= 2; i++) beam(e.x + i * 1.1, 11, e.x + i * 0.8, e.y + 3, 0.34, hue, { life: 0.45, wait: Math.abs(i) * 0.03 });
    },
    // Somebody answers from the other end of the sky.
    call(e, hue) {
      for (const [x, y] of [
        [-6, 10],
        [6, 9],
        [0, 11],
      ]) {
        beam(e.x, e.y, x, y, 0.22, hue, { life: 0.35 });
        lightning(e.x, e.y, Math.hypot(x - e.x, y - e.y), { hue, angle: Math.atan2(y - e.y, x - e.x), life: 0.4, wide: 0.24 });
      }
      ring(e.x, e.y, 1, 7, hue);
    },
    // The threads of the net are thrown, then pulled.
    web(e, hue) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        beam(e.x, e.y + 1, e.x + Math.cos(a) * 6, e.y + 1 + Math.sin(a) * 6, 0.1, hue, { life: 0.42, wait: i * 0.006 });
      }
      for (const r of [2, 4, 7]) ring(e.x, e.y + 1, r, -0.35, hue, { wait: 0.04 * r });
    },
    // Three strokes of a bell, each one wider.
    toll(e, hue) {
      for (const i of [0, 1, 2]) ring(e.x, e.y, 2 + i, 9, hue, { life: 0.9, wait: i * 0.13, power: 2 });
      shock(e.x, e.y, 2, 1.3);
      bit(FX.glow, e.x, e.y, { w: 6, h: 6, life: 0.5, hue, power: 1.2, z: -0.4 });
    },
    // Algol looks, and the light of her eye sweeps the sky.
    witness(e, hue) {
      d.eye = { t: 0, life: 0.95, x: 0, y: 3.4, small: 0.95 };
      for (let i = 0; i < 9; i++)
        beam(0, 3.4, Math.cos((i / 9) * TAU) * 9, 3.4 + Math.sin((i / 9) * TAU) * 9, 0.18, hue, { life: 0.55, wait: 0.16 });
    },
    // A crown of fire, twice.
    crown(e, hue) {
      burst(e.x, e.y, 30, 1.4, hue, 17);
      burst(e.x, e.y, 18, 0.8, HUE.gold, 10);
      smoke(e.x, e.y, 9, 1.8, { hue, speed: 9 });
      d.blast(e.x, e.y, 2.6, { hue, z: -0.4 });
    },
    // An open hand: five fingers of light.
    palm(e, hue) {
      ring(e.x, e.y + 1.2, 1.6, 1.8, hue);
      for (let i = -2; i <= 2; i++) {
        const a = Math.PI / 2 - i * 0.34;
        beam(e.x + Math.cos(a), e.y + Math.sin(a), e.x + Math.cos(a) * 5, e.y + Math.sin(a) * 5, 0.42, hue, {
          life: 0.42,
          wait: Math.abs(i) * 0.02,
        });
      }
    },
    // One line, straight up, that splits the sky.
    sting(e, hue) {
      cut(e.x, e.y + 6, Math.PI / 2, 12, 1.2, { hue: HUE.bone, life: 0.4, power: 2.6 });
      cut(e.x, e.y + 6, Math.PI / 2, 12, 0.5, { hue, life: 0.6, power: 2.4, wait: 0.05 });
      sparks(e.x, e.y + 1.2, 44, 34, { angle: Math.PI / 2, spread: 0.4, hue, size: 2.2 });
    },
    // The skin comes off: the ship leaves copies of itself.
    slough(e, hue) {
      for (let i = 0; i < 6; i++)
        d.ghosts.push({ x: e.x + (i - 2.5) * 0.55, y: e.y - Math.abs(i - 2.5) * 0.2, turn: (2.5 - i) * 0.12, t: 0, life: 0.3 + i * 0.04 });
      ring(e.x, e.y, 0.8, 4, hue);
      smoke(e.x, e.y, 9, 1.3, { hue, speed: 5 });
      sparks(e.x, e.y, 26, 13, { hue, size: 1.5 });
    },
    // The tail of a comet lights up from the ship to the top of the sky.
    trail(e, hue) {
      for (let i = 0; i < 16; i++)
        bit(FX.flame, e.x + any(0.8, -0.8), e.y + 1 + i * 0.75, { w: 0.9, h: 2.4, vy: 12, life: 0.5, hue, power: 1.8, wait: i * 0.014 });
      sparks(e.x, e.y + 2, 34, 28, { angle: Math.PI / 2, spread: 0.6, hue, size: 2 });
    },
    // Everything is drawn in, and the ship is no longer there.
    absence(e, hue) {
      for (const [r, wait] of [
        [9, 0],
        [6, 0.06],
        [3.4, 0.12],
      ])
        ring(e.x, e.y, r, -0.9, hue, { life: 0.36, wait });
      bit(FX.ink, e.x, e.y, { w: 2.6, h: 2.6, life: 0.5, grow: -0.6, hue, power: 1 });
      smoke(e.x, e.y, 12, 1.4, { hue, speed: 6 });
    },
    // Four suns rise at the four sides.
    suns(e, hue) {
      for (let i = 0; i < 4; i++) {
        const [x, y] = [e.x + Math.cos((i / 4) * TAU) * 1.7, e.y + Math.sin((i / 4) * TAU) * 1.7];
        burst(x, y, 7, 0.3, hue, 6);
        bit(FX.glow, x, y, { w: 2.6, h: 2.6, life: 0.6, hue, power: 1.8, wait: i * 0.03 });
        beam(e.x, e.y, x, y, 0.3, hue);
      }
    },
    // The beam of the scales, then its two plates that fall.
    scales(e, hue) {
      beam(-5, 5.6, 5, 5.6, 0.4, hue, { life: 0.7 });
      for (const s of [-1, 1]) {
        cut(s * 2.9, 1, Math.PI / 2, 10, 1.1, { hue, life: 0.65, power: 2.3 });
        d.chips(s * 2.9, 5.4, 7, 0.6);
      }
    },
  };

  /** Energy on its way from a button to the ship, and the seals that turn around the ship when it arrives. */
  let [comets, seals] = [[], []];

  /** The rite reaches the ship: its seal, then its own departure. */
  const answer = (e, w) => {
    const colour = HUE[RITES[e.id].hue];
    seals.push({ hue: colour, t: 0, life: e.set ? 0.8 : 0.6, big: e.set ? 1.35 : 1 });
    casts[e.id](e, colour, w);
    ring(e.x, e.y, 5.5, -0.75, colour, { life: 0.24 });
    shock(e.x, e.y, e.set ? 1.8 : 1.2, 1.9);
    lamp(e.x, e.y + 1, e.set ? 3.4 : 2.4, [1.1, 1, 0.9], 0.35);
    tremble(e.set ? 0.9 : 0.55);
    strike(...(HEAVY.includes(e.id) ? [e.set ? 2 : 1] : [3]));
  };

  /** What each event shows, added to the ones of the director. */
  const shows = {
    // Everything stops while the mistress looks: the picture holds its breath with the rest.
    still(e) {
      shock(e.x, e.y + 1, 1.3, 1.6);
      tremble(0.5);
      stare("child", 0.9, { uOpen: 1.15 });
      freeze(0.2);
    },
    // Vesper uses the rite of the player: its name is shouted, on the other side.
    mirror(e) {
      const { name, hue } = RITES[e.id];
      shock(e.x, e.y, 1.7, 1.7);
      lamp(e.x, e.y, 2.4, [1.1, 1, 0.9], 0.4);
      tremble(0.8);
      strike(3);
      d.show?.("mirror", name, hue);
    },
    rite(e, w) {
      d.show?.("rite", e.id);
      // Inside a constellation, or when it is only repeated, the blow is already on its way.
      if (e.set || e.said) return (answer(e, w), void (e.set && freeze(0.12)));
      d.withhold(w);
      d.sound?.("comet");
      const from = d.source?.(e.id) ?? [e.x, e.y - 5];
      comets.push({ from, hue: HUE[RITES[e.id].hue], t: 0, side: from[0] < e.x ? 1 : -1 });
      d.later(COMET, () => (answer(e, w), d.release()));
    },
    riteHit(e) {
      const hue = HUE[RITES[e.id].hue];
      if (e.id === "call") {
        cut(e.x, e.y, e.angle, 9, 0.6, { hue, power: 2.2, life: 0.4 });
        cut(e.x, e.y, e.angle + 0.06, 7, 0.24, { hue: HUE.bone, life: 0.3, wait: 0.03 });
        lightning(e.x, e.y, 4);
        const [c, s] = [Math.cos(e.angle), Math.sin(e.angle)];
        for (let i = 0; i < 6; i++)
          d.ghosts.push({
            x: e.x + c * (i - 2) * 1.5,
            y: e.y + s * (i - 2) * 1.5,
            turn: e.angle - Math.PI / 2,
            t: 0,
            life: 0.14 + i * 0.05,
            red: true,
          });
        tremble(0.35, c * 0.4, s * 0.4);
      } else if (e.id === "grasp") {
        for (let i = -2; i <= 2; i++) cut(e.x + i * 0.75, e.y - 0.4, Math.PI / 2 + i * 0.09, 3.6, 0.42, { hue: HUE.bone, life: 0.35 });
        smoke(e.x, e.y - 1.5, 10, 1.7, { hue, speed: 7 });
        sparks(e.x, e.y, 40, 20, { hue, size: 1.6 });
        shock(e.x, e.y, 1.7, 2);
        tremble(1);
        freeze(0.1);
        d.sound?.("break");
      } else {
        burst(e.x, e.y, 18, 0.8, hue, 11);
        sparks(e.x, e.y, 34, 17, { hue, size: 1.4 });
        shock(e.x, e.y, 1.4);
        tremble(0.6);
      }
    },
    credit(e) {
      for (let i = 0; i < 4; i++) lightning(e.x, e.y, 2.6, { angle: (i / 4) * TAU, hue: HUE.pale, life: 0.3 });
    },
    set(e, w) {
      if (!e.on) return;
      const hue = HUE[RITES[e.id].hue];
      for (const f of w.held.links) bit(FX.wave, f.x, f.y, { w: 1.2, h: 1.2, life: 0.35, grow: 1.4, hue, z: 1 });
    },
    tier(e) {
      bit(FX.wave, e.x, e.y, { w: 1.6, h: 1.6, grow: 4 + e.tier, life: 0.5, hue: HUE.gold, power: 1.7 });
      burst(e.x, e.y, 8 + e.tier * 4, 0.7, HUE.gold, 6 + e.tier * 2);
      if (e.tier === 3) (strike(1), freeze(0.08), tremble(0.6));
      d.show?.("tier", TIER_NAMES[e.tier]);
    },
    ember: (e) => bit(FX.glow, e.x, e.y, { w: 0.7, h: 0.7, life: 0.12, hue: HUE.gold, power: 0.9 }),
    saved(e) {
      for (let i = 0; i < 14; i++)
        bit(FX.spark, e.x + any(0.8, -0.8), e.y + any(0.6, -0.6), {
          vy: any(8, 3),
          w: 0.4,
          h: 0.045,
          a: Math.PI / 2,
          life: any(0.9, 0.5),
          hue: HUE.bone,
          power: 1.8,
        });
      bit(FX.wave, e.x, e.y, { w: 1, h: 1, grow: 2.4, life: 0.5, hue: HUE.bone, power: 1.5 });
    },
    lost: (e) => bit(FX.ink, e.x, e.y, { w: 1.4, h: 1.4, life: 0.8, grow: 0.8 }),
    tollFoe(e) {
      bit(FX.wave, e.x, e.y, { w: 1.2, h: 1.2, grow: 5, life: 0.5, hue: d.tint, power: 1.5 });
      shock(e.x, e.y, 0.6, 2.2);
      tremble(0.25);
    },
    thread: (e) => sparks(e.x, e.y, 8, 10, { angle: -Math.PI / 2, spread: 2, hue: HUE.bone }),
    cage: (e) => bit(FX.wave, e.x, e.y, { w: 4.4, h: 4.4, grow: -0.6, life: 0.5, hue: HUE.red, power: 1.2 }),
    scale: () => tremble(0.2),
    regard(e) {
      bit(FX.wave, e.x, e.y, { w: 3, h: 3, grow: 3, life: 0.9, hue: HUE.bone, power: 1.5 });
      tremble(0.5);
    },
  };

  /** Rites at work, drawn at each picture. */
  const works = {
    suture(s, w) {
      const list = s.ids.map((id) => w.foes.find((f) => f.id === id && !f.away)).filter(Boolean);
      list.forEach((f, i) => {
        const o = list[(i + 1) % list.length];
        if (!o || o === f) return;
        const [dx, dy] = [o.x - f.x, o.y - f.y];
        const long = Math.hypot(dx, dy);
        stage.signs.add((f.x + o.x) / 2, (f.y + o.y) / 2, 0.6, long / 2, 0.05, Math.atan2(dy, dx), 0, SIGN.line, 1, HUE.bone, 0.9, i * 0.2);
        // Stitches across the thread.
        for (let k = 1; k < 5; k++)
          stage.signs.add(
            f.x + (dx * k) / 5,
            f.y + (dy * k) / 5,
            0.6,
            0.16,
            0.035,
            Math.atan2(dy, dx) + 1.1,
            0,
            SIGN.line,
            1,
            HUE.bone,
            0.9,
            k * 0.3,
          );
      });
    },
    grasp(s) {
      const k = clamp(s.t / 0.32);
      const out = clamp((s.t - 0.42) / 0.28);
      const y = s.y + mix(8, 1.5, k ** 3) + out * 3;
      const fold = mix(-0.5, 0.42, k ** 4);
      const look = { glow: [2.4, 0.3, 0.14], flash: 0.35 * (1 - out), burn: out * 0.9, seed: 7 };
      stage.model("palm", place([s.x, y, 0.6], [0.2, 0, Math.PI], 1.7), look);
      for (let i = -2; i <= 2; i++) {
        const at = [s.x + i * 0.86, y - 2.7 + Math.abs(i) * 0.4, 1.1];
        stage.model("claw", place(at, [fold, 0, Math.PI - i * 0.16 * (1 - k)], [1.5, 1.75, 1.5]), { ...look, seed: i });
      }
    },
    web(s) {
      const grow = easeOut(s.t * 4) * (1 - smooth(s.last - 0.4, s.last, s.t));
      const r = s.r * grow;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI + 0.2;
        stage.signs.add(s.x, s.y, -0.5, r, 0.045, a, 0, SIGN.line, 1, HUE.violet, 0.75, i * 0.2);
      }
      for (const k of [0.36, 0.68, 1.03]) {
        const n = 12;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * TAU + 0.2, ((i + 1) / n) * TAU + 0.2];
          const [x1, y1, x2, y2] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)].map((v) => v * r * k);
          stage.signs.add(
            s.x + (x1 + x2) / 2,
            s.y + (y1 + y2) / 2,
            -0.5,
            Math.hypot(x2 - x1, y2 - y1) / 2,
            0.04,
            Math.atan2(y2 - y1, x2 - x1),
            0,
            SIGN.line,
            1,
            HUE.violet,
            0.8,
            i * 0.1,
          );
        }
      }
    },
    toll(s) {
      for (const [k, th] of [
        [1, 0.012],
        [0.86, 0.004],
      ])
        stage.signs.add(s.x, s.y, 0, s.r * k, s.r * k, 0, 0, SIGN.ring, 0, HUE.gold, 0.9 * (1 - s.t / s.last / 1.4), th);
    },
    palm(s, w) {
      const k = easeOut(s.t * 6) * (1 - smooth(s.last - 0.25, s.last, s.t));
      const { x, y } = w.me;
      stage.model("palm", place([x, y + 1.35, 0.5], [0.5, Math.sin(d.time * 2) * 0.15, 0], 0.75 * k), { glow: [2.4, 0.3, 0.14], seed: 4 });
      for (let i = -2; i <= 2; i++)
        stage.model("claw", place([x + i * 0.42 * k, y + 2.45 - Math.abs(i) * 0.2, 0.5], [-0.3, 0, -i * 0.2], 0.62 * k), {
          glow: [2.4, 0.3, 0.14],
          seed: i,
        });
      stage.signs.add(x, y + 1.1, 0.5, 1.8 * k, 1.8 * k, Math.PI * 0.5 + d.time, 0, SIGN.arc, 0.5, HUE.red, 0.7, 0);
    },
    sting(s, w) {
      const k = s.t / s.last;
      const wide = 0.9 * Math.sin(Math.PI * clamp(k * 1.05 + 0.08)) ** 0.5;
      const y = (w.me.y + 11) / 2;
      const long = (11 - w.me.y) / 2;
      stage.fx.add(w.me.x, y + 0.6, 0.5, long, wide * 1.8, Math.PI / 2, 0, FX.trail, 0, HUE.jade, 2.6, 0.4);
      stage.signs.add(w.me.x, y + 0.6, 0.4, long, wide * 0.5, Math.PI / 2, 0, SIGN.line, 1, HUE.jade, 1, d.time % 1);
      stage.model("sting", place([w.me.x, w.me.y + 1.9 + k, 0.4], [0, d.time * 9, 0], 0.85), {
        glow: [0.2, 2, 1.25],
        rim: [0.04, 0.42, 0.27],
      });
    },
    slough(s) {
      d.ship("ilan", [s.x, s.y, 0], [0, Math.sin(s.t * 3) * 0.3, 0], 0.94, {
        dye: [0.5, 1.6, 1.1],
        glow: [0.2, 1.8, 1.1],
        rim: [0.1, 0.9, 0.6],
        ghost: 0.75 + 0.2 * Math.sin(s.t * 14),
        bump: 0,
      });
    },
    trail(s, w) {
      const k = smooth(0, 0.2, s.t) * (1 - smooth(s.last - 0.35, s.last, s.t));
      const long = (11 - w.me.y) / 2;
      const y = (w.me.y + 11) / 2 + 0.9;
      stage.fx.add(s.x, y, -0.3, long, 1.5 * k, Math.PI / 2, 0, FX.trail, 0, HUE.violet, 1.9 * k, 0.6);
      for (let i = 0; i < 9; i++) {
        const q = (i / 9 + d.time * 1.9) % 1;
        stage.fx.add(
          s.x + Math.sin(i * 2.4 + d.time * 6) * 0.6,
          w.me.y + 1 + q * long * 2,
          0.2,
          0.55 * k,
          1.5 * k,
          0,
          0,
          FX.flame,
          q * 0.7,
          HUE.violet,
          1.5,
          i * 0.31,
        );
      }
    },
    absence: () => 0,
    suns(s) {
      for (const [x, y] of s.points || [])
        stage.discs.push({
          x,
          y,
          size: 0.42 * smooth(0, 0.3, s.t) * (1 - smooth(s.last - 0.3, s.last, s.t)),
          look: { uTint: 4, uOpen: -1, uReach: 1.5, uHot: 1.4 },
        });
    },
    call: () => 0,
  };

  return {
    shows,
    /**
     * Draws embers, the rites at work, and those that are being called.
     * @param {object} w
     * @param {number} dt
     */
    draw(w, dt) {
      const { me } = w;
      for (const c of comets) {
        c.t += dt / COMET;
        // A curve, thicker near the ship: the eye goes from the thumb to the fight.
        const at = (k) => {
          const q = clamp(k);
          const bend = Math.sin(q * Math.PI) * 1.6 * c.side;
          return [mix(c.from[0], me.x, q) - bend * 0.5, mix(c.from[1], me.y, q) + bend * 0.4 * c.side];
        };
        for (let i = 0; i < 9; i++) {
          const [a, b] = [at(c.t - i * 0.07), at(c.t - (i + 1) * 0.07)];
          const long = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
          if (long < 0.01) continue;
          const wide = 0.62 * (1 - i / 9);
          const turn = Math.atan2(a[1] - b[1], a[0] - b[0]);
          stage.fx.add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1, long * 1.6, wide, turn, 0, FX.trail, 0, c.hue, 2.6, i * 0.2);
          if (i < 4)
            stage.fx.add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.1, long * 1.5, wide * 0.4, turn, 0, FX.trail, 0, HUE.bone, 3, i * 0.3);
        }
        const [x, y] = at(c.t);
        stage.fx.add(x, y, 1, 1.7, 1.7, 0, 0, FX.glow, 0, c.hue, 2, 0);
      }
      comets = comets.filter((c) => c.t < 1);
      for (const s of seals) {
        s.t += dt / s.life;
        const open = easeOut(clamp(s.t * 3.2));
        const fade = 1 - smooth(0.55, 1, s.t);
        const r = 2.1 * s.big * open;
        const turn = d.time * 5 + (1 - open) * 4;
        stage.signs.add(me.x, me.y, 0.4, r, r, 0, 0, SIGN.ring, 0, s.hue, fade, 0.03);
        stage.signs.add(me.x, me.y, 0.4, r * 0.8, r * 0.8, turn, 0, SIGN.arc, 0.62, s.hue, fade, -0.02);
        stage.signs.add(me.x, me.y, 0.4, r * 1.2, r * 1.2, -turn, 0, SIGN.arc, 0.4, s.hue, fade, 0.02);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + turn * 0.3;
          stage.signs.add(me.x + Math.cos(a) * r, me.y + Math.sin(a) * r, 0.4, 0.34, 0.14, a, 0, SIGN.needle, 0, s.hue, fade, 0.3);
        }
        stage.fx.add(me.x, me.y, -0.4, r * 1.7, r * 1.7, 0, 0, FX.glow, 0, s.hue, 1.1 * fade, 0);
      }
      seals = seals.filter((s) => s.t < 1);
      for (const e of w.embers) {
        const k = smooth(0, 0.15, e.t) * (e.t > 9 && Math.floor(d.time * 9) % 2 ? 0.4 : 1);
        const s = 0.13 + 0.03 * Math.sin(e.t * 9 + e.x * 5);
        stage.signs.add(e.x, e.y, 0.2, s * 0.8 * k, s * 1.5 * k, 0, 0, SIGN.needle, 0, HUE.gold, 1, 0.3);
      }
      for (const s of w.spells) works[s.id]?.(s, w);
    },
  };
}
