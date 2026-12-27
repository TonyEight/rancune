/**
 * Staging: turns what happens in the rules into pictures.
 *
 * It owns everything that does not change the fight: camera, held frames, impact frames, particles,
 * after-images, bodies cut in two. Drawn effects advance twelve times per second while the camera
 * stays fluid, as in hand-drawn action scenes.
 */
import { FINGERS, fingertip } from "./bosses.js";
import { along, chase, clamp, easeBack, easeIn, easeOut, mix, multiply, place, smooth, TAU } from "./math.js";
import { FX, HUE, restingLook, SIGN } from "./render.js";
import { LANDING } from "./world.js";

/** Scenery of each wave: size and colour of the star, haze, speed of the flight. */
const SCENES = [
  { size: 0.13, y: 0.66, haze: 0.2, tint: 0, pace: 24, hot: 0.85, pitch: 0.2 },
  { size: 0.21, y: 0.6, haze: 0.3, tint: 0, pace: 30, hot: 0.95, pitch: 0.17 },
  { size: 0.3, y: 0.56, haze: 0.24, tint: 2, pace: 38, hot: 0.8, pitch: 0.13 },
  { size: 0.36, y: 0.52, haze: 0.24, tint: 0, pace: 16, hot: 0.85, pitch: 0.24 },
];

/** Light of Algol on her own ship. */
const OURS = { glow: [0.9, 1.6, 2.3], rim: [0.42, 0.6, 0.78] };

/** Size of the ship during a fight. Only its heart can be hit. */
const HULL = 0.94;

/** Nova: burnt bone, red fire. */
const HERS = { tint: [0.2, 0.17, 0.17], glow: [3.2, 0.3, 0.16], rim: [1.1, 0.12, 0.06] };

/** Faces, as the shader of the close-up draws them. The right eye of Ilan and Nova is no longer theirs. */
const PEOPLE = {
  ilan: { uEyeHue: 1, uPossessed: 1, uSkin: 0.64, uTilt: 0.15 },
  nova: { uEyeHue: 0, uPossessed: 1, uSkin: 0.86, uTilt: -0.17, uBrow: 0.5, uPupil: 0.06 },
  suri: { uEyeHue: 2, uPossessed: 0, uSkin: 0.4, uTilt: -0.1, uBrow: 0.35, uPupil: 0.08 },
  dorn: { uEyeHue: 2, uPossessed: 0, uSkin: 0.74, uTilt: 0.07, uBrow: 0.9, uPupil: 0.06, uAge: 0.45, uScar: 1 },
};

/**
 * Any number between two bounds, for looks only: it never changes a fight.
 * @param {number} a
 * @param {number} b
 */
const any = (a = 1, b = 0) => b + Math.random() * (a - b);

/**
 * Creates the staging of a stage.
 * @param {ReturnType<import("./render.js").createStage>} stage
 * @param {{ calm: boolean, shake: number }} taste settings of the player
 */
export function createDirector(stage, taste) {
  const d = {
    look: restingLook(),
    time: 0,
    /** Seconds during which the fight itself does not move. */
    stop: 0,
    scene: { ...SCENES[0] },
    wave: 0,
    cam: { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0 },
    aim: { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 5 },
    kick: [0, 0],
    shake: 0,
    bits: [],
    halves: [],
    ghosts: [],
    marks: new Map(),
    shocks: [],
    lamps: [],
    plan: [],
    impact: [],
    flashes: [],
    eye: null,
    gaze: null,
    seized: 0,
    form: 1,
    speed: 0,
    speedAt: [0, 0],
    hold: 0,
    voided: 0,
    hurt: 0,
    bars: 0,
    barsWanted: 0,
    shatter: 0,
    /** Position of the ship when a scene moves it, or null when the fight does. */
    puppet: null,
    hideShip: false,
    travel: 0,
    pace: 24,
    rise: 0,
    fade: 1,
    wipe: 0,
    starOpen: 0,
    starSize: null,
    starAt: null,
  };

  // --- Small tools -----------------------------------------------------------------------------

  /** Plans something later, in seconds of the show. */
  d.later = (wait, act) => d.plan.push({ at: d.time + wait, act });

  /** Adds one particle. */
  const bit = (k, x, y, more = {}) => {
    if (d.bits.length < 1500)
      d.bits.push({
        k,
        x,
        y,
        z: 0.4,
        vx: 0,
        vy: 0,
        w: 0.2,
        h: 0.2,
        a: 0,
        va: 0,
        t: 0,
        life: 0.5,
        hue: HUE.red,
        power: 1,
        drag: 0,
        grow: 0,
        fall: 0,
        seed: any(),
        ...more,
      });
  };

  /** Sparks thrown in a direction, or everywhere. */
  const sparks = (x, y, n, speed, more = {}) => {
    for (let i = 0; i < n; i++) {
      const a = more.angle === undefined ? any(TAU) : more.angle + any(0.5, -0.5) * (more.spread ?? 1);
      const v = speed * any(1, 0.25);
      bit(FX.spark, x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        w: any(0.55, 0.2) * (more.size ?? 1),
        h: 0.045 * (more.size ?? 1),
        along: true,
        life: any(0.55, 0.18),
        drag: 3.5,
        hue: more.hue ?? HUE.red,
        power: more.power ?? 1.5,
      });
    }
  };

  /** A puff of drawn smoke. */
  const smoke = (x, y, n, size, more = {}) => {
    for (let i = 0; i < n; i++) {
      const a = any(TAU);
      const v = any(more.speed ?? 2.2);
      const s = size * any(1, 0.5);
      bit(FX.smoke, x + Math.cos(a) * size * 0.4, y + Math.sin(a) * size * 0.4, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + (more.up ?? 0.6),
        w: s,
        h: s,
        life: any(0.95, 0.5) * (more.long ?? 1),
        drag: 1.6,
        grow: 0.9,
        hue: more.hue ?? HUE.red,
        power: more.power ?? 0.75,
        z: more.z ?? 0.2,
      });
    }
  };

  /** A tear of light across the picture. */
  const cut = (x, y, angle, long, wide, more = {}) =>
    bit(FX.cut, x, y, {
      w: long,
      h: wide,
      a: angle,
      life: more.life ?? 0.38,
      hue: more.hue ?? HUE.pale,
      power: more.power ?? 1.6,
      z: more.z ?? 1.2,
      wait: more.wait ?? 0,
    });

  /** A crackle of broken lines: the sign of a right blow. */
  const lightning = (x, y, reach, more = {}) => {
    let [px, py, a] = [x, y, more.angle ?? any(TAU)];
    for (let i = 0; i < 7; i++) {
      a += any(1.1, -1.1);
      const l = (reach / 7) * any(1.5, 0.6);
      const [nx, ny] = [px + Math.cos(a) * l, py + Math.sin(a) * l];
      bit(FX.trail, (px + nx) / 2, (py + ny) / 2, {
        w: l * 0.62,
        h: (more.wide ?? 0.17) * (1 - i / 9),
        a: Math.atan2(ny - py, nx - px),
        life: more.life ?? any(0.26, 0.12),
        hue: more.hue ?? HUE.red,
        power: more.power ?? 2.4,
        z: 1.3,
      });
      [px, py] = [nx, ny];
    }
  };

  const shock = (x, y, force = 1, speed = 1.7) => d.shocks.push({ x, y, radius: 0, force, speed });
  const lamp = (x, y, power, light, life = 0.3) => d.lamps.push({ x, y, power, light, life, t: 0 });
  const freeze = (s) => (d.stop = Math.max(d.stop, s));

  /** Shakes the camera, less when the player asked for calm. */
  const tremble = (force, x = 0, y = 0) => {
    d.shake = Math.max(d.shake, force * taste.shake);
    d.kick = [d.kick[0] + x * taste.shake, d.kick[1] + y * taste.shake];
  };

  /**
   * Impact frames: a few drawings in solid colours, at most three per second for photosensitive eyes.
   * @param {number[]} list 1: ink on bone, 2: ink on red, 3: bone on ink, 0: the plain picture
   */
  const strike = (...list) => {
    if (taste.calm) return;
    d.flashes = d.flashes.filter((t) => d.time - t < 1);
    const bright = list.filter((m) => m === 1 || m === 2).length;
    if (d.flashes.length + bright > 3) return;
    for (let i = 0; i < bright; i++) d.flashes.push(d.time);
    d.impact = list.map((mode, i) => ({ mode, until: d.time + (i + 1) * 0.058 }));
  };

  /** Close-up on a gaze. */
  const stare = (who, life = 0.62, more = {}) => {
    d.gaze = { t: 0, life, set: { ...PEOPLE[who], ...more } };
  };
  Object.assign(d, { sparks, smoke, cut, lightning, shock, lamp, freeze, tremble, strike, stare, bit });

  // --- What each event shows --------------------------------------------------------------------

  const shows = {
    fire(e) {
      bit(FX.glow, e.x, e.y, { w: 0.5, h: 0.7, life: 0.06, hue: HUE.pale, power: 0.8 });
    },
    touch(e) {
      sparks(e.x, e.y, e.shut ? 2 : 1, 7, { angle: -Math.PI / 2, spread: 2.4, hue: HUE.pale, size: 0.7 });
    },
    clang(e) {
      if (any() < 0.3) bit(FX.wave, e.x + any(1, -1), e.y - any(1.8), { w: 0.4, h: 0.4, life: 0.2, hue: HUE.bone, grow: 2 });
    },
    mark(e) {
      d.marks.set(e.id, d.time);
      bit(FX.wave, e.x, e.y, { w: 0.9, h: 0.9, life: 0.28, hue: HUE.pale, grow: 1.6, z: 1 });
    },
    graze(e, w) {
      bit(FX.spark, (e.x + w.me.x) / 2, (e.y + w.me.y) / 2, {
        w: 0.7,
        h: 0.05,
        a: Math.atan2(e.y - w.me.y, e.x - w.me.x) + Math.PI / 2,
        life: 0.18,
        hue: HUE.bone,
        power: 2,
      });
    },
    dash(e) {
      cut(e.x + e.way[0] * 0.8, e.y + e.way[1] * 0.8, Math.atan2(e.way[1], e.way[0]), 1.9, 0.35, { life: 0.25 });
      sparks(e.x, e.y, 6, 9, { angle: Math.atan2(-e.way[1], -e.way[0]), hue: HUE.pale });
      if (e.close) {
        shock(e.x, e.y, 0.8);
        d.hold = 0.8;
        freeze(0.05);
        d.show?.("esquive");
      }
    },
    spit(e) {
      bit(FX.glow, e.x, e.y - 0.2, { w: 0.6, h: 0.6, life: 0.12, power: 0.6 });
      lamp(e.x, e.y, 0.7, [1.6, 0.25, 0.1], 0.18);
    },
    rush(e) {
      cut(e.x, e.y, e.angle, 2.6, 0.5, { hue: HUE.red });
      tremble(0.12);
    },
    hold() {
      shock(0, 1, 0.7, 2.4);
      d.linked = d.time;
    },
    release(e, w) {
      const strong = e.count >= 5 || e.perfect;
      d.speed = 0.9;
      d.speedAt = [w.me.x, w.me.y];
      if (e.perfect) {
        strike(1, 2, 0, 1);
        for (let i = 0; i < 9; i++) lightning(w.me.x, w.me.y, any(6, 2.5), { angle: (i / 9) * TAU });
        shock(w.me.x, w.me.y, 1.6, 2.4);
        d.show?.("syzygie", e.chain);
      }
      if (strong) {
        stare("ilan", 0.66, { uOpen: 1.12, uBrow: 1.3 });
        freeze(0.5);
      } else freeze(0.07);
    },
    slash(e, w) {
      const [fx, fy] = e.from;
      const l = Math.hypot(e.x - fx, e.y - fy);
      const hot = e.perfect ? HUE.red : HUE.pale;
      bit(FX.trail, (e.x + fx) / 2, (e.y + fy) / 2, { w: l / 2 + 0.3, h: 0.3, a: e.angle, life: 0.32, hue: hot, power: 1.4 });
      cut(e.x, e.y, e.angle + any(0.35, -0.35), 4.8, 0.4, { life: 0.4, power: 1.8 });
      cut(e.x, e.y, e.angle + Math.PI / 2 + any(0.5, -0.5), 2.8, 0.3, { hue: hot, life: 0.3, wait: 0.03 });
      sparks(e.x, e.y, 16, 15, { angle: e.angle, spread: 1.3, hue: HUE.bone, size: 1.3 });
      for (let i = 0; i < 4; i++)
        bit(FX.ink, e.x + any(1, -1), e.y + any(1, -1), {
          w: any(0.9, 0.3),
          h: any(0.9, 0.3),
          a: any(TAU),
          life: 0.5,
          vx: Math.cos(e.angle) * any(6),
          vy: Math.sin(e.angle) * any(6),
          drag: 5,
        });
      if (e.perfect) lightning(e.x, e.y, 3.6);
      shock(e.x, e.y, 0.7, 2.2);
      lamp(e.x, e.y, 1.3, [1, 1.2, 1.4], 0.22);
      tremble(0.3, Math.cos(e.angle) * 0.5, Math.sin(e.angle) * 0.5);
      freeze(e.i === e.n - 1 ? 0.09 : 0.03);
      d.swing = (d.swing || 1) * -1;
      w.me.face = e.angle;
      for (let i = 1; i < 5; i++)
        d.ghosts.push({ x: mix(e.x, fx, i / 5), y: mix(e.y, fy, i / 5), turn: e.angle - Math.PI / 2, t: 0, life: 0.18 + i * 0.03 });
    },
    blow(e, w) {
      const n = e.points.length;
      const cx = e.points.reduce((s, p) => s + p[0], 0) / n;
      const cy = e.points.reduce((s, p) => s + p[1], 0) / n;
      d.center = [cx, cy];
      d.show?.(e.blow, e.chain);
      if (e.blow === "blade") {
        e.points.forEach(([x, y], i) => {
          const [bx, by] = e.points[(i + 1) % n];
          cut((x + bx) / 2, (y + by) / 2, Math.atan2(by - y, bx - x), Math.hypot(bx - x, by - y) / 2 + 2.6, 0.46, { life: 0.5, power: 2 });
        });
        strike(1);
        shock(cx, cy, 1.6, 2.2);
        lamp(cx, cy, 2, [1, 1.2, 1.4], 0.35);
        sparks(cx, cy, 40, 20, { hue: HUE.bone, size: 1.6 });
        smoke(cx, cy, 3, 0.9, { hue: HUE.pale, speed: 6, power: 0.5 });
        tremble(0.8);
        d.speed = 1;
        d.speedAt = [cx, cy];
        freeze(0.1);
      } else if (e.blow === "medusa") {
        d.eye = { t: 0, life: LANDING.medusa, x: 0, y: 1.6 };
        d.barsWanted = 0.11;
        d.hold = 1;
        shock(0, 1.6, 1.4, 1.6);
        tremble(0.35);
        d.later(LANDING.medusa - 0.16, () => {
          strike(3, 1);
          d.shatter = 0.001;
          d.shatterAt = [0, 1.6];
          d.barsWanted = 0;
          tremble(1);
          d.sound?.("break");
          for (const f of w.foes) if (f.stone > 0) chips(f.x, f.y, 5, 1);
        });
      } else {
        d.barsWanted = 0.09;
        strike(1, 3, 2);
        d.voided = 2;
        d.void_ = { t: 0 };
        shock(cx, cy, 2.4, 1.3);
        shock(cx, cy, 1.6, 2.6);
        tremble(1.1);
        freeze(0.16);
        d.speed = 1;
        d.speedAt = [cx, cy];
        for (let i = 0; i < 14; i++) lightning(cx, cy, any(9, 4), { angle: (i / 14) * TAU, hue: HUE.pale, life: 0.4 });
        d.later(0.5, () => (d.voided = 1));
        d.later(1.3, () => (d.barsWanted = 0));
      }
    },
    resume(e, w) {
      shock(w.me.x, w.me.y, 0.9, 2);
      d.eye = null;
      d.barsWanted = 0;
    },
    domainEnd() {
      d.voided = 0;
      d.shatter = 0.001;
      d.shatterAt = [0, 0];
      strike(1);
      tremble(0.7);
      d.sound?.("break");
    },
    ash(e) {
      if (e.stone) chips(e.x, e.y, 1, 0.35);
      else bit(FX.glow, e.x, e.y, { w: 0.35, h: 0.35, life: 0.3, hue: HUE.bone, power: 1, grow: 1.4 });
    },
    kill(e, w) {
      d.marks.delete(e.id);
      if (e.boss) return fall(e, w);
      const sharp = ["slash", "blow", "eclipse"].includes(e.how);
      if (e.stone || e.how === "medusa") {
        chips(e.x, e.y, 9, e.size);
        smoke(e.x, e.y, 3, 1.2 * e.size, { hue: HUE.bone, power: 0.5 });
      } else {
        const a = sharp ? e.angle + any(0.25, -0.25) : 0;
        d.halves.push({
          kind: e.kind,
          x: e.x,
          y: e.y,
          turn: e.turn,
          size: e.size,
          a,
          t: 0,
          life: sharp ? 0.85 : 0.55,
          sharp,
          v: sharp ? any(2.6, 1.6) : 0,
          spin: any(1.6, -1.6),
        });
        smoke(e.x, e.y, sharp ? 5 : 3, 1.3 * e.size, { speed: 3 });
        bit(FX.ink, e.x, e.y, { w: 1.5 * e.size, h: 1.5 * e.size, a: any(TAU), life: 0.45, grow: 0.8, z: -0.4 });
      }
      sparks(e.x, e.y, 14, 12, { size: 1.2 });
      for (let i = 0; i < 6; i++)
        bit(FX.flame, e.x + any(0.6, -0.6), e.y + any(0.5, -0.3), {
          w: any(0.5, 0.25),
          h: any(1.3, 0.6),
          vy: any(3, 1),
          life: any(0.6, 0.3),
          power: 1.1,
        });
      lamp(e.x, e.y, 3, [1.6, 0.35, 0.15], 0.3);
      shock(e.x, e.y, 0.45, 2);
      tremble(sharp ? 0.22 : 0.12);
    },
    hurt(e, w) {
      d.hurt = 1;
      strike(2);
      freeze(0.16);
      tremble(1);
      shock(w.me.x, w.me.y, 1.5, 2);
      sparks(w.me.x, w.me.y, 30, 14, { hue: HUE.bone, size: 1.4 });
      for (let i = 0; i < 7; i++)
        bit(FX.ink, w.me.x + any(0.8, -0.8), w.me.y + any(0.8, -0.8), { w: any(1, 0.4), h: any(1, 0.4), a: any(TAU), life: 0.6 });
      d.zoomOut = 0.25;
    },
    veil(e) {
      bit(FX.wave, e.x, e.y, { w: 1.7, h: 1.7, life: 0.5, hue: HUE.pale, grow: e.broken ? 2 : 0.2, power: 1.6 });
      if (e.broken) (chips(e.x, e.y, 5, 0.5), shock(e.x, e.y, 0.9));
    },
    heal(e) {
      for (let i = 0; i < 12; i++)
        bit(FX.spark, e.x + any(1, -1), e.y - any(1), {
          vy: any(5, 2),
          w: 0.3,
          h: 0.04,
          a: Math.PI / 2,
          life: any(0.8, 0.4),
          hue: HUE.pale,
        });
    },
    crown(e) {
      bit(FX.wave, e.x, e.y, { w: 2, h: 2, life: 0.45, grow: 6, power: 1.3 });
      for (let i = 0; i < 16; i++)
        bit(FX.flame, e.x + Math.cos((i / 16) * TAU) * 1.4, e.y + Math.sin((i / 16) * TAU) * 1.4, {
          w: 0.35,
          h: 0.9,
          a: (i / 16) * TAU - Math.PI / 2,
          vx: Math.cos((i / 16) * TAU) * 7,
          vy: Math.sin((i / 16) * TAU) * 7,
          life: 0.4,
        });
    },
    claw(e) {
      const a = any(TAU);
      for (let i = -1; i < 2; i++)
        cut(e.x - Math.sin(a) * i * 0.4, e.y + Math.cos(a) * i * 0.4, a, 2, 0.26, { life: 0.26, wait: Math.abs(i) * 0.02 });
      tremble(0.25);
      shock(e.x, e.y, 0.4, 2.4);
    },
    seized(e) {
      stare("ilan", 0.95, { uOpen: 1.25, uBrow: 1.6, uPupil: 0.03, uBand: 0.24 });
      freeze(0.95);
      strike(1, 2, 3);
      d.later(0.95, () => {
        shock(e.x, e.y, 2.2, 1.6);
        strike(1);
        for (let i = 0; i < 12; i++) lightning(e.x, e.y, any(7, 3), { angle: (i / 12) * TAU, hue: HUE.pale, life: 0.4, wide: 0.24 });
        tremble(1.1);
      });
      d.show?.("bete");
    },
    freed(e, w) {
      shock(w.me.x, w.me.y, 1.6);
      strike(3);
      d.hurt = 0.7;
      d.show?.("dette");
    },
    boss(e) {
      const { at, wait } = { hand: { at: [0, 4.6], wait: 1.5 }, nova: { at: [0, 5], wait: 1.1 }, star: { at: [0, 4.9], wait: 0.35 } }[
        e.kind
      ];
      if (e.kind === "star") d.lid = 0;
      d.later(wait, () => {
        freeze(2.5);
        d.scripted = true;
        d.barsWanted = 0.1;
        Object.assign(d.aim, {
          x: at[0],
          y: at[1],
          zoom: e.kind === "star" ? 1.55 : 1.75,
          roll: e.kind === "nova" ? 0.16 : -0.05,
          yaw: e.kind === "star" ? 0 : 0.22,
          pitch: -0.12,
          speed: 7,
        });
        tremble(0.7);
        shock(at[0], at[1], 1.6, 1.3);
        d.show?.("boss", e.kind, e.title);
        if (e.kind === "nova") d.later(0.25, () => stare("nova", 1.1, { uOpen: 1.05 }));
        if (e.kind === "star") d.later(0.75, () => ((d.lidWanted = 1.12), strike(3, 1), shock(at[0], at[1], 2.2, 1.2), tremble(1)));
        if (e.kind === "hand") d.later(0.5, () => (tremble(1), shock(at[0], at[1], 1.4, 1.8)));
        d.later(2.35, () => {
          d.scripted = false;
          d.barsWanted = 0;
          d.lid = undefined;
          d.lidWanted = undefined;
        });
      });
    },
    lock(e) {
      bit(FX.wave, e.x, e.y, { w: 2.4, h: 2.4, life: 0.35, grow: -1.6, hue: HUE.bone, power: 1.2 });
    },
    slam(e) {
      tremble(1.1, 0, -0.5);
      shock(e.x, e.y, 1.8, 1.8);
      strike(3);
      smoke(e.x, e.y, 16, 2.1, { speed: 9, up: 1.5 });
      sparks(e.x, e.y, 40, 20, { size: 1.6 });
      for (let i = 0; i < 9; i++) cut(e.x, e.y, (i / 9) * Math.PI + any(0.2), any(5, 2.4), 0.16, { hue: HUE.bone, life: 0.35 });
      d.cityFlash = 1;
    },
    zone(e) {
      const z = e.zone;
      if (z.slash) {
        cut((z.x + z.x2) / 2, (z.y + z.y2) / 2, Math.atan2(z.y2 - z.y, z.x2 - z.x), 10, 0.7, { hue: HUE.red, power: 2.2, life: 0.45 });
        tremble(0.45);
        shock((z.x + z.x2) / 2, (z.y + z.y2) / 2, 0.8, 2.5);
        lightning((z.x + z.x2) / 2, (z.y + z.y2) / 2, 5);
      } else if (z.claw) {
        for (let i = 0; i < 5; i++) {
          const a = Math.PI / 2 + (i - 2) * 0.42;
          cut(z.x + Math.cos(a) * 0.7, z.y + Math.sin(a) * 0.7, a, 1.6, 0.3, { hue: HUE.bone, life: 0.3 });
        }
        tremble(0.6);
        smoke(z.x, z.y, 6, 1.1, { speed: 4 });
        shock(z.x, z.y, 0.9);
      } else if (z.shape === "poly") {
        z.points.forEach(([x, y], i) => {
          const [bx, by] = z.points[(i + 2) % z.points.length];
          cut((x + bx) / 2, (y + by) / 2, Math.atan2(by - y, bx - x), Math.hypot(bx - x, by - y) / 2 + 1.2, 0.4, {
            hue: HUE.red,
            power: 2,
          });
        });
        tremble(0.6);
        shock(z.x, z.y, 1.1, 2);
      } else if (z.beam) {
        tremble(0.6);
        d.cityFlash = 0.8;
      }
    },
    split(e) {
      strike(2);
      shock(e.x, e.y, 1.6);
      stare("nova", 0.7, { uOpen: 1.1 });
      freeze(0.6);
      for (let i = 0; i < 8; i++) lightning(e.x, e.y, 5, { angle: (i / 8) * TAU });
    },
    vanish(e) {
      smoke(e.x, e.y, 7, 1.2, { speed: 5 });
      sparks(e.x, e.y, 20, 14);
      shock(e.x, e.y, 0.6, 2.4);
    },
    appear(e) {
      bit(FX.wave, e.x, e.y, { w: 2.4, h: 2.4, life: 0.4, grow: -1.4, power: 1.6 });
    },
    moons(e) {
      shock(e.x, e.y, 1.3, 1.6);
      tremble(0.5);
    },
    phase(e) {
      strike(1, 2);
      freeze(0.35);
      shock(e.x, e.y, 2.4, 1.2);
      tremble(1.3);
      d.crackWanted = (e.phase - 1) * 0.5;
      d.rising = e.phase - 1;
      for (let i = 0; i < 14; i++) cut(e.x, e.y, any(TAU), any(9, 4), 0.2, { hue: HUE.bone, life: 0.5, wait: any(0.15) });
      sparks(e.x, e.y, 70, 24, { size: 2 });
      smoke(e.x, e.y, 14, 2.4, { speed: 9 });
      d.show?.(e.phase === 2 ? "phase2" : "phase3");
    },
    collapse() {
      d.sucking = 2.1;
    },
    burst(e) {
      strike(1);
      shock(e.x, e.y, 2.2, 1.6);
      tremble(1.2);
      sparks(e.x, e.y, 60, 22, { size: 1.8 });
      d.cityFlash = 1;
    },
  };

  /** Death of a boss: a held picture, the last gaze, then the body gives way. */
  const fall = (e, w) => {
    const life = { hand: 2.4, nova: 2.6, star: 4.2 }[e.kind];
    freeze(0.75);
    strike(1, 3, 2);
    tremble(1.2);
    stare("ilan", 0.7, { uOpen: 1.2, uBrow: 1.5 });
    d.show?.("execution");
    d.barsWanted = 0.1;
    Object.assign(d, { voided: 0, eye: null });
    d.later(0.75, () => {
      d.scripted = true;
      Object.assign(d.aim, {
        x: e.x * 0.6,
        y: e.y * 0.6,
        zoom: e.kind === "star" ? 1.12 : 1.5,
        roll: 0.07,
        yaw: 0.15,
        pitch: -0.1,
        speed: 6,
      });
      d.dying = { kind: e.kind, x: e.x, y: e.y, t: 0, life, w };
      for (let i = 0; i < 4; i++)
        d.later(i * 0.42, () => {
          const [x, y] = [e.x + any(1.6, -1.6), e.y + any(1.6, -1.6)];
          shock(x, y, 0.9, 2);
          tremble(0.6);
          sparks(x, y, 34, 18, { size: 1.6 });
          smoke(x, y, 7, 1.7, { speed: 6 });
          for (let k = 0; k < 3; k++) cut(x, y, any(TAU), any(7, 3), 0.24, { hue: HUE.bone, life: 0.4 });
          d.sound?.("crack");
        });
      d.later(life - 0.55, () => {
        strike(1, 2);
        d.sound?.("fall");
        shock(e.x, e.y, 2.6, 1.3);
        tremble(1.4);
        chips(e.x, e.y, 26, 1.8);
        sparks(e.x, e.y, 90, 26, { size: 2.2 });
        smoke(e.x, e.y, 18, 2.8, { speed: 10, long: 1.6 });
        d.cityFlash = 1.4;
      });
      d.later(life + 0.5, () => {
        d.scripted = false;
        d.barsWanted = 0;
      });
    });
  };

  /** Draws a boss that is giving way. */
  const agony = (dt) => {
    const g = d.dying;
    g.t += dt;
    const k = clamp(g.t / g.life);
    if (k >= 1) return void (d.dying = null);
    const j = () => any(0.09, -0.09) * (1 + k * 2);
    if (g.kind === "star") {
      const last = smooth(0.82, 1, k);
      stage.discs.push({
        x: g.x + j(),
        y: g.y + j(),
        size: 2.05 * (1 - 0.35 * smooth(0.3, 0.86, k)) * (1 + last * 1.6),
        look: {
          uOpen: 1.1 - 0.9 * smooth(0.45, 0.8, k),
          uLook: [0, -0.4],
          uPupil: 0.03,
          uCrack: 1 + k * 2,
          uHot: 1.2 + k,
          uReach: 1.6 - 1.2 * smooth(0.3, 0.86, k) + last * 3,
          uBurn: smooth(0.55, 0.98, k),
          uFade: 1 - smooth(0.93, 1, k),
        },
      });
      return;
    }
    if (g.kind === "hand") {
      const look = { burn: smooth(0.35, 1, k), flash: 0.25 * (1 - k), seed: 2 };
      stage.model("palm", place([g.x + j(), g.y + j() - k * k * 1.5, 0], [k * 0.5, k * 0.6, Math.PI + k * 0.4], 1.5), look);
      return;
    }
    const n = [Math.cos(0.7), Math.sin(0.7)];
    for (const side of [1, -1]) {
      const open = easeOut(k) * 1.1 * side;
      stage.model(
        "hull",
        place(
          [g.x + n[0] * open + j() * 0.4, g.y + n[1] * open - k * k * 2, 0],
          [side * k * 0.6, side * k * 0.9, Math.PI + side * k * 0.7],
          0.95,
        ),
        { ...HERS, cut: [-n[0], -n[1], 0, side], burn: smooth(0.4, 1, k), seed: 5 },
      );
      stage.model("scythe", place([g.x + side * (0.4 + k * 2.4), g.y - k * 3 * k + k, 0], [k * 3, 0, Math.PI + side * k * 5], 0.9), {
        ...HERS,
        burn: smooth(0.5, 1, k),
        seed: side,
      });
    }
  };

  /** Pieces of stone or bone that fly away. */
  const chips = (x, y, n, size) => {
    for (let i = 0; i < n; i++) {
      const a = any(TAU);
      const v = any(9, 2);
      d.halves.push({
        kind: "shard",
        x,
        y,
        turn: any(TAU),
        size: size * any(0.42, 0.14),
        t: 0,
        life: any(1.1, 0.6),
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v + 2,
        spin: any(9, -9),
        tilt: any(9, -9),
        stone: 1,
      });
    }
    sparks(x, y, n * 2, 9, { hue: HUE.bone });
  };

  /**
   * Shows what the rules have just announced.
   * @param {object} w
   */
  d.watch = (w) => {
    for (const e of w.events) shows[e.type]?.(e, w);
  };

  /**
   * Starts a wave with its own scenery.
   * @param {number} wave
   */
  d.open = (wave) => {
    d.wave = wave;
    Object.assign(d, {
      marks: new Map(),
      halves: [],
      ghosts: [],
      eye: null,
      scripted: false,
      lid: undefined,
      lidWanted: undefined,
      barsWanted: 0,
      stop: 0,
      plan: [],
      gaze: null,
      voided: 0,
      hold: 0,
      crackWanted: 0,
      crack: 0,
      rising: 0,
      sucking: 0,
      hideShip: false,
      puppet: null,
      dying: null,
      seized: 0,
    });
  };

  // --- Drawing of the bodies ---------------------------------------------------------------------

  /**
   * Draws a ship: hull, scythes and horns grow with the hold of the star.
   * @param {number[]} at
   * @param {number[]} turn
   * @param {number} size
   * @param {number} form from 1 to 3
   * @param {object} look
   * @param {number} beat opening of the scythes
   */
  const ship = (at, turn, size, form, look, beat = 0) => {
    const base = place(at, turn, size);
    stage.model("hull", base, look);
    const [wings, horns] = [clamp(form - 1), clamp(form - 2)];
    for (const k of [1, -1]) {
      if (wings > 0.02)
        stage.model(
          "scythe",
          multiply(
            base,
            place([0.13 * k, 0.25, -0.05], [0, 0, k * (0.75 * (1 - wings) - beat * 0.22)], [k * 0.9 * wings, 0.9 * wings, 0.9]),
          ),
          look,
        );
      if (horns > 0.02) {
        stage.model(
          "horn",
          multiply(base, place([0.12 * k, 0.75, 0], [0, 0, k * 0.5 * (1 - horns)], [k * 0.9 * horns, 0.9 * horns, 0.9])),
          look,
        );
        stage.model(
          "scythe",
          multiply(base, place([0.1 * k, -0.5, -0.1], [0, 0, k * (-0.4 - beat * 0.3)], [k * 0.75 * horns, 0.85 * horns, 0.8])),
          look,
        );
      }
    }
  };
  d.ship = ship;

  /** Fire behind a ship. */
  const exhaust = (x, y, size, power, hue, turn = 0) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (const [ox, w, h] of [
      [0, 0.34, 1.5],
      [-0.2, 0.2, 0.85],
      [0.2, 0.2, 0.85],
    ]) {
      const [lx, ly] = [ox * size, (-1.15 - h * power) * size];
      stage.fx.add(
        x + lx * c - ly * s,
        y + lx * s + ly * c,
        -0.1,
        w * size,
        h * power * size,
        Math.PI + turn,
        0,
        FX.flame,
        0,
        hue,
        1.1,
        ox + 0.3,
      );
    }
  };

  /** Occult energy around a body: flames that lick upwards. */
  const aura = (x, y, r, n, hue, power, seed) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + seed;
      stage.fx.add(
        x + Math.cos(a) * r * 0.62,
        y + Math.sin(a) * r * 0.62 + r * 0.35,
        -0.6,
        r * 0.42,
        r * 0.95,
        Math.cos(a) * -0.45,
        0,
        FX.flame,
        0,
        hue,
        power,
        i * 0.37 + seed,
      );
    }
  };

  /**
   * Draws a common enemy or a boss.
   * @param {object} w
   * @param {object} f
   */
  const body = (w, f) => {
    const t = f.t;
    const stone = f.stone > 0 ? 1 : 0;
    const heat = 1 + (f.charge || 0) * 2.4;
    const look = { flash: f.hit * 0.55, stone, seed: f.id * 0.137, glow: [2.4 * heat, 0.3 * heat, 0.14 * heat] };
    if (f.kind === "mask" || f.kind === "moon" || f.kind === "echo") {
      if (f.kind === "echo") {
        if (!stone) exhaust(f.x, f.y, 0.62, 0.7, HUE.red, Math.PI);
        ship([f.x, f.y, 0], [0.2, Math.sin(t * 2 + f.id) * 0.3, Math.PI], 0.62, 1.6, { ...HERS, ...look, tint: HERS.tint, rim: HERS.rim });
        return;
      }
      if (!stone) aura(f.x, f.y + 0.25, f.size * 1.05, 5, HUE.red, 0.75 + 0.4 * (f.charge || 0), f.id);
      stage.model(
        "mask",
        place(
          [f.x, f.y, 0],
          [0.12 + Math.sin(t * 1.9 + f.id) * 0.13, (f.turn || 0) * 2 + Math.sin(t * 1.3 + f.id) * 0.18, Math.sin(t * 1.1 + f.id * 2) * 0.1],
          f.size,
        ),
        look,
      );
    } else if (f.kind === "horned") {
      const j = f.state === "aim" ? (f.charge || 0) * 0.07 : 0;
      if (!stone) aura(f.x, f.y + 0.4, f.size, 4, HUE.red, f.rush ? 1.5 : 0.65, f.id);
      if (f.rush) {
        bit(FX.trail, f.x, f.y, { w: 1.1, h: 0.75, a: f.aim, life: 0.16, power: 0.9, z: -0.4 });
        if (any() < 0.5) d.halves.length < 60 && sparks(f.x, f.y, 2, 6);
      }
      stage.model(
        "horned",
        place(
          [f.x + any(j, -j), f.y + any(j, -j), 0],
          [f.rush ? -0.45 : 0.15, Math.sin(t * 1.6) * 0.22, f.turn + Math.sin(t * 1.2 + f.id) * 0.08],
          f.size,
        ),
        look,
      );
    } else if (f.kind === "pilgrim") {
      if (!stone) aura(f.x, f.y + 0.7, 1.15, 6, HUE.red, 0.6 + 0.5 * (f.charge || 0), f.id);
      stage.model("pilgrim", place([f.x, f.y, 0], [0.1, Math.sin(t * 0.8) * 0.35, Math.sin(t * 0.7) * 0.05], f.size), {
        ...look,
        wave: stone ? 0 : 0.5,
      });
      if (f.charge) stage.fx.add(f.x, f.y - 0.15, 0.6, 1.2, 1.2, 0, 0, FX.glow, 0, HUE.red, f.charge * 1.3, 0);
    } else if (f.kind === "hand") hand(f, look);
    else if (f.kind === "nova") {
      if (f.away && f.clock < 0.85) return;
      if (!stone) {
        exhaust(f.x, f.y, 0.95, 1, HUE.red, f.turn + Math.PI);
        aura(f.x, f.y, 1.15, 6, HUE.red, 0.8, 0.2);
      }
      ship(
        [f.x, f.y, 0],
        [0.25, clamp(f.turn * 0.8, -0.7, 0.7), Math.PI + f.turn],
        0.95,
        3,
        { ...HERS, flash: look.flash, stone, seed: 3 },
        Math.sin(t * 5) * 0.5 + 0.5,
      );
      if (f.state === "cuts" || any() < 0.06) lightning(f.x, f.y, 2.2, { life: 0.1 });
    } else if (f.kind === "star") {
      const beat = 1 + Math.sin(t * 2.2) * 0.012 + (f.charge || 0) * 0.05;
      const suck = f.state === "collapse" && f.step < 2 ? smooth(0, 1, f.charge) : 0;
      d.crack = chase(d.crack || 0, d.crackWanted || 0, 3, 1 / 60);
      stage.discs.push({
        x: f.x,
        y: f.y,
        size: 2.05 * beat * (1 - suck * 0.28),
        look: {
          uOpen: d.lid ?? f.lid ?? 0,
          uLook: f.look || [0, 0],
          uPupil: 0.12 - 0.07 * (f.charge || 0),
          uHot: 0.95 + 0.6 * (f.charge || 0) + f.hit * 0.25,
          uReach: 0.75 + 0.35 * (f.phase || 1) - suck * 0.8,
          uCrack: d.crack,
          uTint: stone ? 1 : 0,
        },
      });
    }
  };

  /**
   * Draws the Hand: palm, then three bones per finger, folded when the fist closes.
   * @param {object} h
   * @param {object} look
   */
  const hand = (h, look) => {
    const root = place([h.x, h.y, 0], [0, 0, Math.PI + h.turn], h.size);
    aura(h.x, h.y + 1.2, 2.2, 7, HUE.red, 0.7, 0.4);
    stage.model("palm", root, look);
    (h.limbs || []).forEach((f, i) => {
      if (f.dead) return;
      const [bx, by] = FINGERS[i];
      const at = (x, y) => [root[0] * x + root[4] * y + root[12], root[1] * x + root[5] * y + root[13]];
      const k = 1 / h.size;
      const from = at(bx * k * 1.02, by * k);
      const tip = fingertip(h, i);
      const long = 2.65 * FINGERS[i][3];
      const flat = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
      const bulge = Math.sqrt(Math.max(0, long * long - flat * flat)) * 0.55 + 0.15;
      const joint = (t) => [mix(from[0], tip[0], t), mix(from[1], tip[1], t), Math.sin(t * Math.PI) * bulge];
      const joints = [joint(0), joint(0.42), joint(0.74), joint(1)];
      const l = { ...look, flash: Math.max(look.flash, f.hit * 0.6), stone: f.stone > 0 || look.stone ? 1 : 0, seed: i };
      stage.model("phalanx", along(joints[0], joints[1], 1.35), l);
      stage.model("phalanx", along(joints[1], joints[2], 1.15), l);
      stage.model("claw", multiply(along(joints[2], joints[3], 1.15), place([0, 0, 0], [0, 0, 0], [1, 0.78, 1])), l);
    });
  };

  // --- One picture --------------------------------------------------------------------------------

  /** Pushes the particles forward and hands them to the stage. */
  const play = (dt, flow) => {
    const slow = dt * flow;
    for (const p of d.bits) {
      if (p.wait > 0) {
        p.wait -= dt;
        continue;
      }
      p.t += slow / p.life;
      if (p.t >= 1) continue;
      const k = Math.exp(-p.drag * slow);
      p.vx *= k;
      p.vy = p.vy * k - p.fall * slow;
      p.x += p.vx * slow;
      p.y += p.vy * slow;
      p.a = p.along ? Math.atan2(p.vy, p.vx) : p.a + p.va * slow;
      const g = Math.max(0, 1 + p.grow * p.t);
      stage.fx.add(p.x, p.y, p.z, p.w * g, p.h * g, p.a, 0, p.k, p.t, p.hue, p.power * (p.k === FX.spark ? 1 - p.t * p.t : 1), p.seed);
    }
    d.bits = d.bits.filter((p) => p.t < 1);

    for (const h of d.halves) {
      h.t += slow;
      const k = h.t / h.life;
      if (k >= 1) continue;
      if (h.kind === "shard") {
        h.x += h.vx * slow;
        h.y += h.vy * slow;
        h.vy -= 16 * slow;
        stage.model("shard", place([h.x, h.y, 0.3], [h.tilt * h.t, h.spin * h.t, h.turn], h.size * (1 - easeIn(k))), {
          stone: h.stone,
          seed: h.turn,
        });
        continue;
      }
      const model = { mask: "mask", moon: "mask", echo: "hull", horned: "horned", pilgrim: "pilgrim", finger: "claw" }[h.kind];
      if (!model) continue;
      if (!h.sharp) {
        stage.model(model, place([h.x, h.y - k * 0.6, 0], [k * 0.8, 0, h.turn], h.size), {
          burn: 0.12 + k * 0.95,
          flash: Math.max(0, 0.7 - k * 4),
          seed: h.x,
        });
        continue;
      }
      // Cut in two: the same body twice, each time without its other half, drifting apart.
      const local = h.a - (h.turn || 0);
      const n = [-Math.sin(local), Math.cos(local)];
      const open = easeOut(k * 1.3) * h.v;
      for (const side of [1, -1]) {
        const at = [
          h.x - Math.sin(h.a) * open * side * 0.5 + Math.cos(h.a) * open * side * 0.35,
          h.y + Math.cos(h.a) * open * side * 0.5 + Math.sin(h.a) * open * side * 0.35 - k * k * 1.6,
          0,
        ];
        stage.model(model, place(at, [side * k * 0.7, side * k * 0.8, (h.turn || 0) + side * h.spin * k * 0.6], h.size), {
          cut: [n[0], n[1], 0, side],
          burn: Math.max(0, k * 1.5 - 0.55),
          flash: Math.max(0, 0.8 - k * 6),
          seed: h.x,
        });
      }
    }
    d.halves = d.halves.filter((h) => h.t < h.life);
  };

  /**
   * Composes the whole picture for this instant.
   * @param {object | null} w the fight, if there is one
   * @param {number} dt seconds since the previous picture
   * @param {number} ahead part of a step already gone, to keep movement fluid
   */
  d.frame = (w, dt, ahead = 0) => {
    d.time += dt;
    const due = d.plan.filter((p) => p.at <= d.time);
    d.plan = d.plan.filter((p) => p.at > d.time);
    due.forEach((p) => p.act());

    const { look } = d;
    const s = SCENES[d.wave] || SCENES[0];
    const { scene } = d;
    for (const k of ["size", "y", "haze", "pace", "hot", "pitch"]) scene[k] = chase(scene[k], s[k], 1.4, dt);
    const frozen = d.stop > 0;
    d.stop = Math.max(0, d.stop - dt);
    const flow = w ? (w.mode === "strike" ? 0.75 : w.mode === "held" ? 0.1 : Math.max(w.flow, 0.16)) * (frozen ? 0.18 : 1) : 1;
    const beat = Math.floor(d.time * 12);

    // The fight ------------------------------------------------------------------------------------
    if (d.flight) fly(dt);
    let me = d.puppet;
    if (w) {
      me = d.puppet || w.me;
      const lead = ahead * w.flow * (frozen ? 0 : 1);
      for (const f of w.foes) body(w, f);
      for (const x of w.shots)
        stage.fx.add(x.x + x.vx * lead, x.y + x.vy * lead, 0.2, 0.62, 0.115, Math.atan2(x.vy, x.vx), 0, FX.trail, 0, HUE.pale, 1.25, x.x);
      for (const o of w.orbs) {
        const [x, y] = [o.x + o.vx * lead, o.y + o.vy * lead];
        const grow = smooth(0, 0.12, o.t);
        if (o.shape)
          stage.signs.add(x, y, 0, o.r * 3.3 * grow, o.r * 1.6 * grow, Math.atan2(o.vy, o.vx), 0, SIGN.needle, 0, HUE.red, 1, 0.3);
        else stage.signs.add(x, y, 0, o.r * 1.9 * grow, o.r * 1.9 * grow, 0, 0, SIGN.orb, 0, HUE.red, 1, (o.x * 7) % 1);
      }
      for (const z of w.zones) zone(z);
      signs(w);
      if (w.me.veil) stage.signs.add(me.x, me.y, 0, 1.35, 1.35, d.time, 0, SIGN.arc, 0.86 + 0.1 * Math.sin(d.time * 3), HUE.pale, 0.8, 0);
    }

    // The ship -------------------------------------------------------------------------------------
    if (me && !d.hideShip) {
      const possessed = w && w.seized > 0;
      const grip = w ? w.grip : (me.grip ?? 0);
      const wanted = me.form ?? (possessed ? 3 : 1 + smooth(28, 58, grip) * 0.98);
      d.form = chase(d.form, wanted, possessed ? 9 : 4, dt);
      const striking = w?.mode === "strike";
      const turn =
        striking && w.strike.i < w.strike.links.length
          ? (me.face ?? 0) - Math.PI / 2
          : (me.roll ?? clamp(-(me.vx || 0) * 0.022, -0.4, 0.4));
      const bank =
        clamp((me.vx || 0) * 0.055, -0.95, 0.95) + (me.dash > 0 ? Math.sign(me.dashWay?.[0] || 1) * (1 - me.dash / 0.3) * TAU : 0);
      const look3 = { ...OURS, flash: striking ? 0.18 : 0, ...(me.look || {}) };
      const seen = !w || me.safe <= 0 || striking || Math.floor(d.time * 14) % 2 || w.mode !== "fight";
      const size = me.size ?? HULL;
      if (seen && !(w && w.mode === "over")) {
        ship(
          [me.x, me.y, me.z || 0],
          [me.pitch ?? clamp((me.vy || 0) * -0.02, -0.4, 0.4), bank, turn],
          size,
          d.form,
          look3,
          0.5 + 0.5 * Math.sin(d.time * 7),
        );
        if (!me.pitch) exhaust(me.x, me.y, size, 0.8 + clamp((me.vy || 0) * 0.04, -0.35, 0.6), HUE.pale, turn);
        if (possessed || (w && w.chain > 1))
          aura(me.x, me.y - 0.2, possessed ? 1.7 : 1.15, possessed ? 9 : 5, HUE.pale, possessed ? 1.2 : 0.7, 0.1);
        if (possessed && beat !== d.lastBeat) lightning(me.x, me.y, 2.6, { hue: HUE.pale, life: 0.12 });
        if (w && w.chain > 0 && beat !== d.lastBeat && beat % 3 === 0)
          lightning(me.x + any(0.6, -0.6), me.y + any(0.6, -0.6), 1.5, { life: 0.12, wide: 0.1 });
      }
      if (me.dash > 0.05 && beat !== d.lastBeat) d.ghosts.push({ x: me.x, y: me.y, turn, bank, t: 0, life: 0.25 });
      // The only point that can be hit, shown while the thumb hides the ship.
      if (w && w.mode === "fight" && !possessed) stage.signs.add(me.x, me.y + 0.1, 0.3, 0.13, 0.13, 0, 0, SIGN.orb, 0, HUE.pale, 1, 0.5);
    }
    for (const g of d.ghosts) {
      g.t += dt;
      if (g.t < g.life)
        ship([g.x, g.y, -0.3], [0, g.bank || 0, g.turn], HULL, d.form, {
          tint: [0.1, 0.16, 0.2],
          glow: [0.5, 0.9, 1.3],
          rim: [0.7, 1.1, 1.4],
          ghost: 0.7 * (1 - g.t / g.life),
          bump: 0,
        });
    }
    d.ghosts = d.ghosts.filter((g) => g.t < g.life);
    if (d.lidWanted) d.lid = chase(d.lid ?? 0, d.lidWanted, 9, dt);
    if (d.dying) agony(dt * (frozen ? 0.18 : 1));
    play(dt, frozen ? 0.18 : w && w.mode === "held" ? 0.12 : 1);
    d.lastBeat = beat;

    // Eye of the Medusa ------------------------------------------------------------------------------
    if (d.eye) {
      const e = d.eye;
      e.t += dt;
      const open = easeBack(clamp((e.t - 0.12) / 0.32)) * (1 - smooth(e.life - 0.12, e.life, e.t));
      const size = 2.9 * easeOut(e.t / 0.4) * (1 + e.t * 0.05);
      stage.discs.push({
        x: e.x,
        y: e.y,
        size,
        look: {
          uTint: 1,
          uOpen: open * 1.15,
          uPupil: 0.15 - 0.09 * smooth(0.4, 0.7, e.t),
          uReach: 1.5,
          uHot: 1.15,
          uFade: smooth(0, 0.1, e.t),
          uLook: [0, 0],
        },
      });
      if (e.t > e.life) d.eye = null;
    }

    if (d.speaker?.who === "algol") {
      const p = d.speaker;
      p.t += dt;
      if ((p.blink -= dt) < 0) p.blink = any(5, 2);
      const lid = p.blink < 0.2 ? Math.abs(p.blink - 0.1) / 0.1 : 1;
      stage.discs.push({
        x: 0,
        y: 1.9,
        size: 2.5 * easeOut(p.t * 2) * (1 + Math.sin(p.t * 1.3) * 0.01),
        look: {
          uTint: 1,
          uOpen: lid * easeBack(clamp((p.t - 0.15) / 0.4)),
          uPupil: 0.09,
          uReach: 1.3,
          uHot: 1.1,
          uFade: clamp(p.t * 5),
          uLook: [Math.sin(p.t * 0.4) * 0.3, -0.25],
        },
      });
    }

    // Camera -------------------------------------------------------------------------------------------
    const { aim, cam } = d;
    if (!d.scripted) {
      Object.assign(aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 5 });
      if (w) {
        aim.x = w.me.x * 0.09;
        aim.y = (w.me.y + 5) * 0.05;
        aim.roll = clamp(-w.me.vx * 0.0022, -0.035, 0.035);
        aim.yaw = w.me.x * 0.012;
        if (w.mode === "held") Object.assign(aim, { zoom: 1.07, speed: 3 });
        else if (w.mode === "strike") {
          const st = w.strike;
          if (st.i < st.links.length) {
            const f = st.links[st.i];
            const side = d.swing || 1;
            Object.assign(aim, {
              x: (f.x + w.me.x) * 0.36,
              y: (f.y + w.me.y) * 0.36,
              zoom: 1.62,
              roll: side * 0.2,
              yaw: side * 0.5,
              pitch: -0.22,
              speed: 16,
            });
          } else if (st.blow === "medusa") Object.assign(aim, { x: 0, y: 1.2, zoom: 1.12 + st.t * 0.07, speed: 9 });
          else Object.assign(aim, { x: 0, y: 0, zoom: 0.94, speed: 13 });
        } else if (w.seized > 0)
          Object.assign(aim, { x: w.me.x * 0.22, y: w.me.y * 0.14, zoom: 1.14, roll: Math.sin(d.time * 2.4) * 0.05, speed: 7 });
        if (w.me.lives === 1 && w.mode === "fight") aim.zoom += Math.sin(d.time * 7) * 0.006;
      }
    }
    if (!frozen || d.scripted) for (const k of ["x", "y", "zoom", "roll", "yaw", "pitch"]) cam[k] = chase(cam[k], aim[k], aim.speed, dt);
    d.shake = chase(d.shake, 0, 7, dt);
    d.kick = d.kick.map((k) => chase(k, 0, 12, dt));
    // The tremor is redrawn twenty four times per second, like the animation it imitates.
    if (Math.floor(d.time * 24) !== d.lastJolt) {
      d.lastJolt = Math.floor(d.time * 24);
      d.jolt = [any(1, -1), any(1, -1), any(1, -1)];
    }
    const j = d.jolt || [0, 0, 0];
    Object.assign(look.camera, {
      x: cam.x + d.kick[0] + j[0] * d.shake * 0.42,
      y: cam.y + d.kick[1] + j[1] * d.shake * 0.42,
      zoom: cam.zoom * (1 - (d.zoomOut = chase(d.zoomOut || 0, 0, 6, dt)) * 0.2),
      roll: cam.roll + j[2] * d.shake * 0.022,
      yaw: cam.yaw,
      pitch: cam.pitch,
    });

    // Scenery -------------------------------------------------------------------------------------------
    d.pace = chase(d.pace, scene.pace * (w ? Math.max(0.04, w.mode === "fight" ? w.flow : 0.04) : 1), 5, dt);
    d.travel += d.pace * dt;
    d.cityFlash = chase(d.cityFlash || 0, 0, 5, dt);
    d.rise = chase(d.rise, d.rising || 0, 0.35, dt);
    const boss = w?.foes.find((f) => f.kind === "star");
    Object.assign(look.city, {
      x: (me?.x || 0) * 0.7 + cam.x * 2,
      travel: d.travel,
      pitch: d.pitchAsked ?? scene.pitch,
      roll: cam.roll * 0.8,
      haze: scene.haze + (d.rising || 0) * 0.03,
      rise: d.rise,
      height: d.heightAsked ?? 58,
      flash: [1.4 * d.cityFlash, 0.5 * d.cityFlash, 0.3 * d.cityFlash],
    });
    Object.assign(look.star, {
      x: -(me?.x || 0) * 0.012 - cam.x * 0.02,
      y: d.starAt ?? scene.y,
      size: d.starSize ?? scene.size,
      tint: s.tint,
      hot: scene.hot,
      power: d.starPower ?? (boss || d.dying || d.speaker?.who === "algol" ? 0 : 1),
      open: d.starOpen,
      reach: 1,
      look: [clamp((me?.x || 0) / 8, -1, 1), -0.5],
    });
    const red = s.tint < 1;
    look.key.light = red ? [1.25, 1.12, 0.98] : [1.4, 1.34, 1.24];
    look.fill.light = red ? [0.62, 0.06, 0.03] : [0.2, 0.19, 0.18];
    if (d.voided || w?.domain > 0) look.fill.light = [0.4, 0.6, 0.8];
    look.lamps = d.lamps.map((l) => ({ ...l, power: l.power * (1 - l.t / l.life) }));
    d.lamps.forEach((l) => (l.t += dt));
    d.lamps = d.lamps.filter((l) => l.t < l.life).slice(-4);
    d.shocks.forEach((x) => (x.radius += dt * x.speed));
    d.shocks = d.shocks.filter((x) => x.radius < 1.5);
    look.shocks = d.shocks.map((x) => ({ ...x, force: x.force * (1 - x.radius / 1.5) }));

    // Ink --------------------------------------------------------------------------------------------------
    const holding = w && (w.mode === "held" || (w.mode === "strike" && d.eye));
    d.hold = chase(d.hold, holding ? 1 : w && w.flow < 0.5 && w.mode === "fight" && !w.domain ? 0.55 : 0, holding ? 14 : 5, dt);
    d.hurt = chase(d.hurt, w && w.me.lives === 1 && w.mode === "fight" ? 0.34 + 0.08 * Math.sin(d.time * 6) : 0, 2.4, dt);
    d.speed = chase(
      d.speed,
      w && (w.seized > 0 || (w.mode === "strike" && w.strike.i < w.strike.links.length)) ? 0.62 : d.sucking > 0 ? 0.7 : 0,
      7,
      dt,
    );
    d.sucking = Math.max(0, (d.sucking || 0) - dt * (w ? w.flow : 1));
    d.bars = chase(d.bars, d.barsWanted, 9, dt);
    if (d.shatter > 0 && (d.shatter += dt * 1.9) > 1.15) d.shatter = 0;
    d.impact = d.impact.filter((i) => i.until > d.time);
    const at = stage.view ? stage.seen(...d.speedAt) : [0.5, 0.5];
    Object.assign(look, {
      time: d.time,
      hold: d.hold,
      hurt: d.hurt,
      bars: d.bars,
      void: d.voided || 0,
      impact: d.impact[0]?.mode || 0,
      speed: [at[0], at[1], taste.calm ? d.speed * 0.4 : d.speed],
      zoom: taste.calm ? 0 : d.speed * 0.06 * (w?.mode === "strike" ? 1.5 : 0.7),
      shatter: d.shatter > 0 ? [...stage.seen(...(d.shatterAt || [0, 0])), d.shatter] : [0.5, 0.5, 0],
      fade: d.fade,
      wipe: d.wipe,
      gaze: null,
    });
    if (d.gaze) {
      const g = d.gaze;
      g.t += dt;
      const k = g.t / g.life;
      const enter = easeOut(k * 6);
      const leave = smooth(0.86, 1, k);
      look.gaze = {
        ...g.set,
        uBand: (g.set.uBand ?? 0.17) * enter * (1 - leave),
        uSlide: (1 - enter) * (g.set.uTilt > 0 ? -0.8 : 0.8) + (k - 0.5) * 0.05,
        uOpen: (g.set.uOpen ?? 1) * mix(0.55, 1, easeOut((k - 0.12) * 5)),
      };
      if (k >= 1) d.gaze = null;
    } else if (d.speaker && d.speaker.who !== "algol") {
      const p = d.speaker;
      const set = PEOPLE[p.who];
      p.t += dt;
      const enter = easeOut(p.t * 3.4);
      if ((p.blink -= dt) < 0) p.blink = any(4.5, 1.6);
      const lid = p.blink < 0.16 ? 0.12 + (0.88 * Math.abs(p.blink - 0.08)) / 0.08 : 1;
      look.gaze = {
        ...set,
        uBand: 0.19 * enter,
        uLift: 0.1,
        uSlide: (1 - enter) * (set.uTilt > 0 ? -0.7 : 0.7) + Math.sin(p.t * 0.5) * 0.006,
        uOpen: 0.86 * lid,
        uTilt: set.uTilt * 0.6,
      };
    }
    stage.aim(look.camera);
    stage.draw(look);
  };

  /**
   * The ship rises from under the picture, brushes past the camera and takes its place.
   * @param {object} from hold of the star and hue of the hull
   */
  d.launch = (from) => {
    d.puppet = { x: -2.4, y: -14, safe: 0, vx: 0, vy: 30, grip: from.grip, size: HULL };
    d.flight = { t: 0, life: 1.9 };
    d.scripted = true;
    d.barsWanted = 0.11;
    Object.assign(d.cam, { x: 0.4, y: -5.4, zoom: 2.5, roll: 0.42, yaw: 0.75, pitch: -0.5 });
    Object.assign(d.aim, { x: 0, y: -4.4, zoom: 2.1, roll: 0.25, yaw: 0.45, pitch: -0.42, speed: 2 });
    d.later(0.5, () => {
      shock(0, -5, 1.4, 1.8);
      tremble(0.8);
      d.speed = 1;
      d.speedAt = [0, -6];
      sparks(0, -8, 40, 24, { angle: Math.PI / 2, spread: 1.4, hue: HUE.pale, size: 1.6 });
    });
    d.later(1.15, () => {
      Object.assign(d.aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 6 });
      d.barsWanted = 0;
    });
    d.later(1.9, () => Object.assign(d, { scripted: false, puppet: null, flight: null }));
  };

  /** Moves the ship while it takes off. */
  const fly = (dt) => {
    const { flight: f, puppet: p } = d;
    f.t += dt;
    const k = clamp(f.t / 1.25);
    [p.x, p.y] = [Math.sin(k * Math.PI) * 0.9 * (1 - k) - 2.4 * (1 - easeOut(k)), mix(-14, -5, easeBack(k, 1.1))];
    p.vx = (1 - k) * 16;
    p.vy = (1 - k) * 30;
  };

  /**
   * Holds a face, or the eye of Algol, on the screen while they speak.
   * @param {string | null} who
   */
  d.speak = (who) => {
    if (d.speaker?.who === who) return;
    d.speaker = who ? { who, t: 0, blink: 2 + any(2) } : null;
    if (who && who !== "algol") d.tremble(0.06);
  };

  /** Dangerous places: hatched while they threaten, blinding when they strike. */
  const zone = (z) => {
    const k = clamp(z.t / z.warn);
    if (z.shape === "line") {
      const [cx, cy] = [(z.x + z.x2) / 2, (z.y + z.y2) / 2];
      const [l, a] = [Math.hypot(z.x2 - z.x, z.y2 - z.y) / 2, Math.atan2(z.y2 - z.y, z.x2 - z.x)];
      if (!z.live && z.t < z.warn) {
        stage.signs.add(cx, cy, 0, l, z.r * mix(1.5, 1, k), a, 0, SIGN.danger, 0.55 + 0.45 * k, HUE.red, 1, 0);
        for (const s of [-1, 1])
          stage.signs.add(
            cx - Math.sin(a) * z.r * s * mix(1.9, 1, k),
            cy + Math.cos(a) * z.r * s * mix(1.9, 1, k),
            0,
            l,
            0.045,
            a,
            0,
            SIGN.line,
            1,
            HUE.red,
            0.9,
            0.3,
          );
      } else if (z.beam && z.live) {
        const q = (z.t - z.warn) / z.last;
        const wide = z.r * 1.7 * Math.sin(Math.PI * clamp(q * 1.1 + 0.06)) ** 0.4;
        stage.fx.add(cx, cy, 0.5, l, wide * 1.5, a, 0, FX.trail, 0, HUE.red, 2.2, 0.2);
        stage.signs.add(cx, cy, 0, l, wide * 0.55, a, 0, SIGN.line, 1, HUE.red, 1, d.time % 1);
      }
    } else if (z.shape === "circle") {
      if (z.t < z.warn) {
        stage.signs.add(z.x, z.y, 0, z.r, z.r, 0, 0, SIGN.zone, 0.4 * k, HUE.red, 1, 0);
        stage.signs.add(z.x, z.y, 0, z.r * mix(2.4, 1.06, k), z.r * mix(2.4, 1.06, k), 0, 0, SIGN.ring, 0, HUE.red, 1, 0.01);
      }
    } else if (z.t < z.warn) {
      const n = z.points.length;
      z.points.forEach(([x, y], i) => {
        const [bx, by] = z.points[(i + 1) % n];
        const drawn = clamp(k * 1.6 * n - i);
        if (drawn > 0)
          stage.signs.add(
            (x + bx) / 2,
            (y + by) / 2,
            0,
            Math.hypot(bx - x, by - y) / 2,
            0.075,
            Math.atan2(by - y, bx - x),
            0,
            SIGN.line,
            drawn,
            HUE.red,
            1,
            i * 0.2,
          );
        stage.signs.add(x, y, 0, 0.42, 0.42, 0, 0, SIGN.sigil, 0, HUE.red, 1, i * 0.2);
      });
    }
  };

  /** Marks, lines of the constellation and the circle that closes. */
  const signs = (w) => {
    const list = w.mode === "held" ? w.held.links : w.mode === "strike" ? w.strike.links : [];
    for (const f of w.foes) {
      if (!(f.mark > 0) || f.away) continue;
      const k = clamp((d.time - (d.marks.get(f.id) ?? 0)) / 0.22);
      const size = 0.52 * mix(2.2, 1, easeOut(k)) * (f.mark < 1.6 && Math.floor(d.time * 9) % 2 ? 0.8 : 1);
      stage.signs.add(f.x, f.y, 0.6, size, size, 0, 0, SIGN.sigil, 0, HUE.pale, Math.min(1, k * 2), f.id * 0.17);
    }
    if (!list.length) return;
    const drawn = w.mode === "held" ? clamp((w.held.t / 0.32) * list.length, 0, list.length) : list.length;
    const done = w.mode === "strike" ? w.strike.i : 0;
    if (w.mode === "strike" && w.strike.done) return;
    list.forEach((f, i) => {
      const o = list[(i + 1) % list.length];
      const part = clamp(drawn - i);
      if (part <= 0 || i < done - 1) return;
      const [dx, dy] = [o.x - f.x, o.y - f.y];
      stage.signs.add(
        (f.x + o.x) / 2,
        (f.y + o.y) / 2,
        0.6,
        Math.hypot(dx, dy) / 2,
        0.085,
        Math.atan2(dy, dx),
        0,
        SIGN.line,
        part,
        HUE.pale,
        1,
        i * 0.31,
      );
    });
    if (w.mode === "held") {
      const cx = list.reduce((s, f) => s + f.x, 0) / list.length;
      const cy = list.reduce((s, f) => s + f.y, 0) / list.length;
      const { ring } = w.held;
      const near = Math.abs(ring - 1) * 0.85 < w.build.window;
      stage.signs.add(cx, cy, 0.7, 1.5, 1.5, 0, 0, SIGN.ring, 0, near ? HUE.bone : HUE.pale, 1, near ? 0.05 : 0.02);
      if (ring > 0 && ring < 1.32) {
        const r = 1.5 * Math.max(0.6, 1 + (1 - ring) * 2.1);
        stage.signs.add(cx, cy, 0.7, r, r, 0, 0, SIGN.ring, 0, near ? HUE.bone : HUE.red, 1, near ? 0.05 : 0.02);
      }
      stage.signs.add(w.me.x, w.me.y, 0.7, 1.25, 1.25, 0, 0, SIGN.arc, w.charge / 100, HUE.pale, 0.9, 0);
    }
  };

  return d;
}
