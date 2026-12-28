/**
 * Staging: turns what happens in the rules into pictures.
 *
 * It owns everything that does not change the fight: camera, held frames, impact frames, particles,
 * after-images, bodies cut in two. Drawn effects advance twelve times per second while the camera
 * stays fluid, as in hand-drawn action scenes.
 */
import { createActing } from "./acting.js";
import { airCopy, AIRS, FIGHT_AIR, STAR_AIR } from "./airs.js";
import { FINGERS, fingertip } from "./bosses.js";
import { OPEN, windup } from "./counter.js";
import { LOOKS } from "./faces.js";
import { LIGHT } from "./foes.js";
import { along, chase, clamp, easeBack, easeIn, easeOut, mix, multiply, place, smooth, TAU } from "./math.js";
import { HULLS, PIGMENTS } from "./pigments.js";
import { FX, HUE, restingLook, SIGN } from "./render.js";
import { RITES } from "./rites.js";
import { createDrowned } from "./drowned.js";
import { createSpectacle } from "./spectacle.js";
import { STARS } from "./stars.js";
import { constellation, LANDING, prey } from "./world.js";

/** Colour of each star: its fire, its flares and the light of its edges. The places have their own, in airs.js. */
export const TINTS = {
  betelgeuse: HUE.red,
  antares: HUE.jade,
  mira: HUE.violet,
  capella: HUE.gold,
  algol: HUE.pale,
  sol: HUE.gold,
  vesper: HUE.bone,
};

/** Light inside the enemies and on their edges, for each colour of night. */
const GLOWS = {
  [HUE.red]: { glow: [2.4, 0.3, 0.14], rim: [0.5, 0.06, 0.03] },
  [HUE.jade]: { glow: [0.2, 2, 1.25], rim: [0.04, 0.42, 0.27] },
  [HUE.violet]: { glow: [1.3, 0.3, 2.4], rim: [0.26, 0.06, 0.5] },
  [HUE.gold]: { glow: [2.2, 1.3, 0.18], rim: [0.5, 0.3, 0.05] },
  // Vesper has no colour of her own: a night in black and white, where only the shots are red.
  [HUE.bone]: { glow: [2.1, 1.95, 1.7], rim: [0.34, 0.32, 0.28] },
  // On the last night the sky has the colour of Algol: enemies stay bone, not to look like the player.
  [HUE.pale]: { glow: [1.9, 1.75, 1.5], rim: [0.36, 0.34, 0.3] },
};

/** Scenery in front of a star. height and pitch: where the camera flies. */
const FACING = { size: 0.36, y: 0.52, haze: 0.24, pace: 16, hot: 0.85, pitch: 0.24, height: 58 };

/** On the way to a star. */
const ROAD = { size: 0.16, y: 0.64, haze: 0.22, pace: 26, hot: 0.88, pitch: 0.19, height: 58 };

/** What makes the scenery of each fight its own. */
const SCENES = {
  quay: { size: 0.13, y: 0.66 },
  market: { haze: 0.34, pace: 18, height: 46 },
  clinic: { size: 0.18, haze: 0.4, pace: 12, pitch: 0.26 },
  pier: { size: 0.24, y: 0.6, pace: 30, height: 64 },
  tunnel: { size: 0.12, y: 0.7, haze: 0.16, pace: 62, height: 34, pitch: 0.12 },
  cranes: { size: 0.2, pace: 20, height: 70, pitch: 0.28 },
  register: { size: 0.24, y: 0.58, haze: 0.36, pace: 9, height: 42 },
  school: { size: 0.17, haze: 0.42, pace: 14 },
  ferry: { size: 0.28, y: 0.56, pace: 40, height: 40, pitch: 0.13 },
  hush: { size: 0.2, haze: 0.5, pace: 8, pitch: 0.3, height: 66 },
  guard: { size: 0.22, haze: 0.16, pace: 52, height: 46, pitch: 0.14 },
  names: { size: 0.3, y: 0.54, haze: 0.5, pace: 6, height: 36, pitch: 0.16 },
  house: { size: 0.2, haze: 0.3, pace: 10, height: 34, pitch: 0.15 },
  water: { size: 0.3, y: 0.56, haze: 0.6, pace: 13, height: 30, pitch: 0.12 },
  tank: { size: 0.2, haze: 0.2, pace: 10, height: 78, pitch: 0.3 },
  dam: { size: 0.22, haze: 0.5, pace: 11, height: 28, pitch: 0.11 },
  chapel: { size: 0.24, y: 0.58, haze: 0.46, pace: 7, height: 44 },
  islet: { size: 0.3, y: 0.56, haze: 0.38, pace: 22, height: 30, pitch: 0.12 },
  viaduct: { size: 0.2, y: 0.66, haze: 0.2, pace: 66, height: 60, pitch: 0.2 },
  roof: { size: 0.24, haze: 0.3, pace: 8, height: 74, pitch: 0.3 },
  abyss: { size: 0.34, y: 0.54, haze: 0.66, pace: 9, height: 26, pitch: 0.1 },
  beach: { size: 0.24, y: 0.62, haze: 0.2, pace: 8, height: 40, pitch: 0.16 },
  outing: { size: 0.18, haze: 0.24, pace: 12, height: 50 },
  edge: { size: 0.2, haze: 0.1, pace: 44, height: 52, pitch: 0.16 },
  queue: { size: 0.12, y: 0.68, haze: 0.42, pace: 6, height: 40, pitch: 0.16 },
  second: { size: 0.16, y: 0.66, haze: 0.46, pace: 30, height: 30, pitch: 0.12 },
  ledger: { size: 0.36, y: 0.54, haze: 0.3, pace: 5, height: 88, pitch: 0.3 },
};

/** Bodies that have no paint of their own: bone, with the light of ashes. */
const GREY = { hue: HUE.bone, tint: [0.8, 0.76, 0.68], stain: [0.42, 0.38, 0.36], ...GLOWS[HUE.bone] };

/** Light of Algol on her own ship. */
const OURS = { ...HULLS.ours, glow: [0.45, 1.55, 2.7], rim: [0.3, 0.62, 0.95] };

/** Size of the ship during a fight. Only its heart can be hit. */
const HULL = 0.94;

/** Nova: burnt bone, red fire. */
const HERS = { ...HULLS.hers, glow: [3.2, 0.3, 0.16], rim: [1.1, 0.12, 0.06] };

/** Faces, as the shader of the close-up draws them. The right eye of Ilan and Nova is no longer theirs. */
const PEOPLE = {
  ilan: { uFlesh: LOOKS.ilan.uSkin, uEyeHue: 1, uPossessed: 1, uSkin: 0.64, uTilt: 0.15 },
  nova: { uFlesh: LOOKS.nova.uSkin, uEyeHue: 0, uPossessed: 1, uSkin: 0.86, uTilt: -0.17, uBrow: 0.5, uPupil: 0.06 },
  suri: { uFlesh: LOOKS.suri.uSkin, uEyeHue: 2, uPossessed: 0, uSkin: 0.4, uTilt: -0.1, uBrow: 0.35, uPupil: 0.08 },
  dorn: { uFlesh: LOOKS.dorn.uSkin, uEyeHue: 2, uPossessed: 0, uSkin: 0.74, uTilt: 0.07, uBrow: 0.9, uPupil: 0.06, uAge: 0.45, uScar: 1 },
  child: { uFlesh: LOOKS.lou.uSkin, uEyeHue: 1, uPossessed: 0, uSkin: 0.86, uTilt: 0.05, uBrow: 0.1, uPupil: 0.11 },
  shade: { uFlesh: [0.3, 0.3, 0.32], uEyeHue: 2, uPossessed: 0, uSkin: 0.1, uTilt: -0.15, uBrow: 0.6, uPupil: 0.05 },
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
    scene: { ...ROAD },
    /** Scenery asked for, then the colour of the night. */
    set: ROAD,
    tint: HUE.red,
    /** Where the walk through the airs starts: the first screen is not the same from one day to the next. */
    first: Math.floor(Math.random() * 40),
    /** Name of the air of the place: its light and its colours. */
    air: "dusk",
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

  const acting = createActing(stage, taste);
  const { look } = d;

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

  /** Colour of light of the enemies of this night. */
  const enemy = () => (d.tint === HUE.pale ? HUE.bone : d.tint);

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
  const spectacle = createSpectacle(d, stage);
  const drowned = createDrowned(d, stage, (...a) => aura(...a));

  // --- What each event shows --------------------------------------------------------------------

  const shows = {
    ...spectacle.shows,
    ...drowned.shows,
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
    pierce(e) {
      const [a, l] = [Math.atan2(e.way[1], e.way[0]), Math.hypot(e.to[0] - e.x, e.to[1] - e.y)];
      const [mx, my] = [(e.x + e.to[0]) / 2, (e.y + e.to[1]) / 2];
      bit(FX.trail, mx, my, { w: l / 2 + 0.6, h: 0.42, a, life: 0.3, hue: HUE.pale, power: 1.5 });
      cut(mx, my, a, l / 2 + 1.4, 0.34, { life: 0.3, power: 1.6 });
      sparks(e.x, e.y, 9, 11, { angle: a + Math.PI, hue: HUE.pale });
      tremble(0.14, e.way[0] * 0.3, e.way[1] * 0.3);
      if (e.close) {
        shock(e.x, e.y, 0.8);
        d.hold = 0.8;
        freeze(0.05);
        d.show?.("frole");
      }
    },
    counter(e) {
      // The attack breaks like glass, and the world stops long enough to see it.
      for (let i = 0; i < 6; i++) cut(e.x, e.y, (i / 6) * TAU + any(0.4), any(3.4, 1.6), 0.22, { hue: HUE.pale, life: 0.3, power: 1.7 });
      bit(FX.wave, e.x, e.y, { w: 1.2, h: 1.2, life: 0.4, hue: HUE.pale, grow: 3, power: 1.6, z: 1 });
      chips(e.x, e.y, e.boss ? 9 : 4, e.boss ? 0.7 : 0.4);
      lamp(e.x, e.y, 1.6, [0.9, 1.3, 1.7], 0.3);
      shock(e.x, e.y, e.boss ? 1.5 : 0.8, 2.2);
      tremble(e.boss ? 0.6 : 0.3);
      freeze(e.boss ? 0.14 : 0.08);
      if (e.boss) strike(1);
      d.show?.("riposte");
    },
    // First flight: a light reached, a gesture made.
    light(e) {
      bit(FX.wave, e.x, e.y, { w: 0.9, h: 0.9, life: 0.4, hue: HUE.pale, grow: 2, power: 1.6 });
      sparks(e.x, e.y, 16, 12, { hue: HUE.pale });
    },
    learned(e) {
      bit(FX.wave, e.x, e.y, { w: 1.2, h: 1.2, life: 0.5, hue: HUE.pale, grow: 4, power: 1.6 });
      shock(e.x, e.y, 0.8, 1.8);
    },
    rage(e) {
      sparks(e.x, e.y, e.boss ? 40 : 10, 12, { hue: enemy(), size: 1.3 });
      bit(FX.wave, e.x, e.y, { w: 0.8, h: 0.8, life: 0.4, hue: enemy(), grow: 3, power: 1.2 });
      if (!e.boss) return;
      shock(e.x, e.y, 1.5, 1.8);
      tremble(0.7);
      d.show?.("rage");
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
          kind: e.kind === "moon" ? e.look : e.kind,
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
        smoke(e.x, e.y, sharp ? 5 : 3, 1.3 * e.size, { speed: 3, hue: enemy() });
        bit(FX.ink, e.x, e.y, { w: 1.5 * e.size, h: 1.5 * e.size, a: any(TAU), life: 0.45, grow: 0.8, z: -0.4 });
      }
      sparks(e.x, e.y, 14, 12, { size: 1.2, hue: enemy() });
      for (let i = 0; i < 6; i++)
        bit(FX.flame, e.x + any(0.6, -0.6), e.y + any(0.5, -0.3), {
          w: any(0.5, 0.25),
          h: any(1.3, 0.6),
          vy: any(3, 1),
          life: any(0.6, 0.3),
          power: 1.1,
          hue: enemy(),
        });
      lamp(e.x, e.y, 3, GLOWS[d.tint].glow, 0.3);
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
      const { star } = e;
      const [at, wait] = star ? [[0, 4.9], 0.35] : e.kind === "hand" ? [[0, 4.6], 1.5] : [[0, 5], 1.1];
      if (star) d.lid = 0;
      d.later(wait, () => {
        freeze(2.5);
        d.scripted = true;
        d.barsWanted = 0.1;
        Object.assign(d.aim, {
          x: at[0],
          y: at[1],
          zoom: star ? 1.55 : 1.75,
          roll: e.kind === "nova" ? 0.16 : -0.05,
          yaw: star ? 0 : 0.22,
          pitch: -0.12,
          speed: 7,
        });
        tremble(0.7);
        shock(at[0], at[1], 1.6, 1.3);
        d.show?.("boss", e.kind, e.title);
        if (e.kind === "nova") d.later(0.25, () => stare("nova", 1.1, { uOpen: 1.05 }));
        if (star) d.later(0.75, () => ((d.lidWanted = 1.12), strike(3, 1), shock(at[0], at[1], 2.2, 1.2), tremble(1)));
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
      } else if (z.beam || z.scale || z.shape === "gaze") {
        tremble(z.beam ? 0.6 : 0.9);
        d.cityFlash = z.beam ? 0.8 : 1.4;
        if (z.shape === "gaze") strike(3);
        if (z.scale) shock(z.x, 0, 1.4, 2);
      } else if (z.thread) sparks((z.x + z.x2) / 2, (z.y + z.y2) / 2, 6, 6, { hue: HUE.bone });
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
    const life = e.sky ? 4.2 : e.kind === "hand" ? 2.4 : 2.6;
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
        zoom: e.sky ? 1.12 : 1.5,
        roll: 0.07,
        yaw: 0.15,
        pitch: -0.1,
        speed: 6,
      });
      d.dying = { kind: e.kind, sky: e.sky, x: e.x, y: e.y, t: 0, life, w };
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
    if (g.sky) {
      const last = smooth(0.82, 1, k);
      stage.discs.push({
        x: g.x + j(),
        y: g.y + j(),
        size: (STARS[g.sky].size / 2.4) * 2.05 * (1 - 0.35 * smooth(0.3, 0.86, k)) * (1 + last * 1.6),
        look: {
          uTint: TINTS[g.sky],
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
   * Prepares the scenery of a fight, or of the menus of a night.
   * @param {string} star star of the night
   * @param {string} [fight]
   */
  d.open = (star, fight) => {
    d.tint = TINTS[star];
    d.air = FIGHT_AIR[fight] ?? STAR_AIR[star];
    acting.play(null);
    d.day = star === "sol" ? 1 : 0;
    d.set = fight === star ? FACING : { ...ROAD, ...SCENES[fight] };
    Object.assign(d, {
      marks: new Map(),
      muscles: new Map(),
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
      // A flight without danger can be left before its launch has ended.
      flight: null,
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
      // Splinters that follow the ship without touching it. They open with the hold of the star, and breathe.
      for (const [x, y, lean, long] of [
        [0.78, -1.12, 0.16, 0.86],
        [0.56, 1.02, -0.1, 0.62],
      ]) {
        const free = 0.05 * beat + 0.12 * wings;
        stage.model(
          "splinter",
          multiply(base, place([(x + free) * k, y - free * 0.6, 0.04], [0, 0, k * (lean + free * 0.5)], [k * long, long, 1])),
          look,
        );
      }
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
   * How a body moves by itself: it gathers before an attack, springs when the attack leaves, and gives way
   * under the blows. Looks only: the rules never read it.
   * @param {object} w
   * @param {object} f
   * @param {number} dt
   */
  const muscle = (w, f, dt) => {
    let m = d.muscles.get(f.id);
    if (!m) d.muscles.set(f.id, (m = { coil: 0, v: 0, x: 0, y: 0, lean: 0, wound: 0, life: f.life }));
    m.seen = d.time;
    if (f.stone > 0) return m;
    const wound = windup(w, f);
    // The attack has just left: everything that was held is let go at once.
    if (m.wound > 0.6 && wound < 0.1 && !(f.open > 0)) m.v = -15;
    m.wound = wound;
    const lost = (m.life - f.life) / f.full;
    m.life = f.life;
    if (lost > 0) {
      const [dx, dy] = [f.x - w.me.x, f.y - w.me.y];
      const l = Math.hypot(dx, dy) || 1;
      const force = Math.min(0.75, 0.07 + lost * 1.5) * (f.boss ? 0.6 : 1);
      m.x = clamp(m.x + (dx / l) * force, -0.8, 0.8);
      m.y = clamp(m.y + (dy / l) * force, -0.8, 0.8);
      m.lean = clamp(m.lean + (f.id % 2 ? 1 : -1) * force * 0.9, -0.7, 0.7);
    }
    const goal = f.open > 0 ? -0.35 : wound > 0 ? 0.25 + 0.75 * wound : 0;
    const h = Math.min(dt, 0.033);
    m.v += ((goal - m.coil) * 210 - m.v * 17) * h;
    m.coil = clamp(m.coil + m.v * h, -1, 1.1);
    m.x = chase(m.x, 0, 9, dt);
    m.y = chase(m.y, 0, 9, dt);
    m.lean = chase(m.lean, f.open > 0 ? Math.sin(d.time * 9) * 0.22 : 0, 8, dt);
    return m;
  };

  /**
   * Radius of the circles drawn around a body, wide enough to leave it whole.
   * @param {object} f
   */
  const guard = (f) => (f.star ? 1.05 * f.r + 0.3 : f.boss ? 1.9 : 1.1 + 0.6 * f.r);

  /**
   * Draws a common enemy or a boss, moved by its own muscles.
   * @param {object} w
   * @param {object} f
   * @param {number} dt
   */
  const body = (w, f, dt) => {
    const m = muscle(w, f, dt);
    const angry = f.raging && !(f.stone > 0) ? 0.035 : 0;
    // The rules keep the true place: only the drawing moves.
    const seen = Object.create(f, {
      x: { value: f.x + m.x + any(angry, -angry) },
      y: { value: f.y + m.y + any(angry, -angry) },
      turn: { value: (f.turn || 0) + m.lean },
    });
    if (f.open > 0 && !f.away) {
      // Open: the guard is down for as long as the arc lasts.
      const r = guard(f);
      stage.signs.add(f.x, f.y, -0.5, r, r, 0, 0, SIGN.arc, f.open / (f.boss ? OPEN.boss : OPEN.foe), HUE.pale, 1, -0.055);
    }
    paint(w, seen, m, clamp(1 - f.life / f.full));
  };

  /**
   * Draws a body where its muscles have put it.
   * @param {object} w
   * @param {object} f
   * @param {{ coil: number, wound: number }} m
   * @param {number} wear share of its life already lost
   */
  const paint = (w, f, m, wear) => {
    const t = f.t;
    const stone = f.stone > 0 ? 1 : 0;
    const heat = (1 + Math.max(f.charge || 0, m.wound) * 2.4) * (f.raging && !stone ? 1.5 + 0.5 * Math.sin(d.time * 19) : 1);
    // Each kind has its own paint. On the night of ashes, only the shots keep a colour.
    const coat = d.tint === HUE.bone ? GREY : (PIGMENTS[f.kind === "moon" ? f.look : f.kind] ?? GREY);
    const own = f.kind === "nova" || f.kind === "echo" ? GLOWS[HUE.red] : coat;
    const hue = coat.hue;
    const look = {
      flash: f.hit * 0.55,
      stone,
      seed: f.id * 0.137,
      tint: coat.tint,
      stain: coat.stain,
      glow: own.glow.map((v) => v * heat),
      rim: own.rim,
      coil: m.coil,
      wear,
    };
    if (f.raging && !stone && !f.away && !f.star) aura(f.x, f.y + 0.2, 0.75 * (f.size ?? 1), 4, hue, 1.1, d.time * 2 + f.id);
    if (f.elite) sworn(f);
    if (f.lit > 0) stage.signs.add(f.x, f.y, 0.5, 0.95, 0.95, 0, 0, SIGN.ring, 0, HUE.bone, 0.6, 0.012);
    if (NEW[f.kind]) return NEW[f.kind](w, f, look, hue);
    const shape = f.kind === "moon" ? f.look : f.kind;
    if (shape === "sun") {
      if (f.away) return;
      stage.discs.push({
        x: f.x,
        y: f.y,
        size: 0.72 * smooth(0, 0.7, t),
        look: { uTint: HUE.gold, uOpen: -1, uReach: 1.3, uHot: 1.2 + f.hit, uCrack: wear },
      });
    } else if (shape === "vertebra" || shape === "sting") {
      stage.model(
        shape,
        place(
          [f.x, f.y, -0.1],
          [Math.sin(t * 2 + f.id) * 0.2, 0, f.turn + (shape === "sting" ? Math.PI / 2 : Math.PI / 2)],
          shape === "sting" ? 1.15 : 1.55,
        ),
        look,
      );
      if (shape === "sting" && !stone) aura(f.x, f.y, 0.8, 4, hue, 0.9, f.id);
    } else if (shape === "mask" || shape === "echo") {
      if (f.away) return;
      if (shape === "echo") {
        if (!stone) exhaust(f.x, f.y, 0.62, 0.7, HUE.red, Math.PI);
        ship([f.x, f.y, 0], [0.2, Math.sin(t * 2 + f.id) * 0.3, Math.PI + f.turn], 0.62, 1.6, {
          ...HERS,
          ...look,
          tint: HERS.tint,
          stain: HERS.stain,
          rim: HERS.rim,
        });
        return;
      }
      if (!stone) aura(f.x, f.y + 0.25, f.size * 1.05, 5, hue, 0.75 + 0.4 * (f.charge || 0), f.id);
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
      if (!stone) aura(f.x, f.y + 0.4, f.size, 4, hue, f.rush ? 1.5 : 0.65, f.id);
      if (f.rush) {
        bit(FX.trail, f.x, f.y, { w: 1.1, h: 0.75, a: f.aim, life: 0.16, power: 0.9, z: -0.4, hue });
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
      if (!stone) aura(f.x, f.y + 0.7, 1.15, 6, hue, 0.6 + 0.5 * (f.charge || 0), f.id);
      stage.model("pilgrim", place([f.x, f.y, 0], [0.1, Math.sin(t * 0.8) * 0.35, Math.sin(t * 0.7) * 0.05], f.size), {
        ...look,
        wave: stone ? 0 : 0.5,
      });
      if (f.charge) stage.fx.add(f.x, f.y - 0.15, 0.6, 1.2, 1.2, 0, 0, FX.glow, 0, hue, f.charge * 1.3, 0);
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
        { ...HERS, flash: look.flash, stone, seed: 3, coil: look.coil, wear },
        Math.sin(t * 5) * 0.5 + 0.5,
      );
      if (f.state === "cuts" || any() < 0.06) lightning(f.x, f.y, 2.2, { life: 0.1 });
    } else if (STARS[f.kind]) {
      const beat = 1 + Math.sin(t * 2.2) * 0.012 + (f.charge || 0) * 0.05;
      const suck = f.state === "collapse" && f.step < 2 ? smooth(0, 1, f.charge) : 0;
      const wide = (f.size / 2.4) * 2.05;
      d.crack = chase(d.crack || 0, Math.max(d.crackWanted || 0, wear * 1.15), 3, 1 / 60);
      if (f.state === "comet" && f.clock > 0.6)
        for (let i = 0; i < 4; i++)
          stage.fx.add(
            f.x + f.side * (1.4 + i * 1.1),
            f.y + Math.sin(t * 7 + i) * 0.3,
            -0.5,
            1.6 - i * 0.2,
            1.5 - i * 0.25,
            0,
            0,
            FX.trail,
            0.15 * i,
            d.tint,
            1.5,
            i * 0.3,
          );
      stage.discs.push({
        x: f.x,
        y: f.y,
        size: wide * beat * (1 - m.coil * 0.1) * (1 - suck * 0.28) * (1 - 0.4 * (f.hidden || 0)),
        look: {
          uOpen: (d.lid ?? f.lid ?? 0) * (f.state === "regard" ? 1.25 : 1),
          uLook: f.look_ || [0, 0],
          uPupil: 0.12 - 0.07 * (f.charge || 0),
          uHot: 0.95 + 0.6 * Math.max(f.charge || 0, m.wound) + f.hit * 0.25 + (f.raging ? 0.3 + 0.2 * Math.sin(d.time * 13) : 0),
          uReach: 0.75 + 0.35 * (f.phase || 1) - suck * 0.8 + (f.state === "regard" ? f.charge * 1.4 : 0),
          uCrack: d.crack,
          uFade: 1 - (f.hidden || 0) * 0.97,
          uTint: stone ? HUE.pale : d.tint,
        },
      });
    }
  };

  /** Sign of a sworn enemy: a halo of bone, with as many spikes as its oath asks for. */
  const sworn = (f) => {
    const [n, r] = [{ swift: 3, heavy: 6, spite: 9 }[f.elite], 0.95 * f.size + 0.25];
    stage.signs.add(f.x, f.y, -0.2, r, r, 0, 0, SIGN.ring, 0, HUE.bone, 0.9, 0.012);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + f.t * (f.elite === "swift" ? 2.4 : 0.5);
      stage.signs.add(
        f.x + Math.cos(a) * (r + 0.12),
        f.y + Math.sin(a) * (r + 0.12),
        -0.2,
        0.2,
        0.09,
        a,
        0,
        SIGN.needle,
        0,
        HUE.bone,
        1,
        0.3,
      );
    }
  };

  /** Bodies of the enemies met after the first evening. */
  const NEW = {
    ...drowned.bodies,
    buoy(w, f, look, hue) {
      const k = 0.4 + 0.6 * (f.charge || 0);
      stage.model("buoy", place([f.x, f.y, 0], [0.12, f.t * 0.6 + f.id, f.turn], f.size), { ...look, glow: look.glow.map((v) => v * k) });
      if (!look.stone) stage.fx.add(f.x, f.y + 0.6, 0.4, 0.8, 0.8, 0, 0, FX.glow, 0, hue, k * 0.8, 0);
    },
    wagon(w, f, look, hue) {
      stage.model("wagon", place([f.x, f.y + Math.sin(f.t * 17 + f.id) * 0.03, 0], [0.32, 0.22 * f.way, 0], f.size * 0.86), look);
      if (look.stone) return;
      stage.fx.add(f.x - f.way * 1.1, f.y - 0.1, -0.5, 1.3, 0.5, f.way > 0 ? 0 : Math.PI, 0, FX.trail, 0.1, hue, 0.5, f.id);
    },
    mistress(w, f, look, hue) {
      if (!look.stone) aura(f.x, f.y + 0.2, 1.3, 7, hue, 0.4 + 0.7 * (f.charge || 0), f.id);
      stage.model("mistress", place([f.x, f.y, 0], [0.08, f.turn + Math.sin(f.t * 0.8) * 0.12, Math.sin(f.t * 0.9) * 0.04], f.size), look);
      if (!f.looks) return;
      // Her gaze covers the whole field, for as long as nothing may move.
      const k = clamp(w.still / 1.7);
      stage.signs.add(f.x, f.y + 1, 0.2, 11 * (1.1 - k), 11 * (1.1 - k), 0, 0, SIGN.ring, 0, HUE.bone, 0.5 * k, 0.004);
    },
    quill(w, f, look, hue) {
      stage.model("quill", place([f.x, f.y + 0.9, 0], [0.25, 0.35, -0.42 + f.turn], f.size), look);
      if (!look.stone) stage.fx.add(f.x - 0.2, f.y - 0.6, 0.4, 0.6, 0.6, 0, 0, FX.glow, 0, hue, 0.5 + f.charge, 0);
    },
    // The same ship as the player, drawn without light: a hole in the sky with its shape.
    shade(w, f, look) {
      const dark = { ...look, tint: [0.05, 0.05, 0.055], stain: [0.03, 0.03, 0.035], glow: [1.6, 1.5, 1.3], rim: [0.7, 0.66, 0.58] };
      aura(f.x, f.y, 1.1, 6, HUE.bone, 0.45, 0.2);
      ship([f.x, f.y, 0], [0.2, clamp(f.turn * 1.4, -0.8, 0.8), Math.PI + f.turn], HULL, d.form, dark, Math.sin(f.t * 5) * 0.5 + 0.5);
    },
    soul(w, f, look) {
      stage.model("soul", place([f.x, f.y, 0], [Math.sin(f.t * 0.9 + f.id) * 0.5, f.t * 0.5, Math.sin(f.t * 0.7 + f.id) * 0.35], 0.8), {
        ...look,
        glow: [1.7, 1.55, 1.3],
        rim: [0.8, 0.74, 0.62],
        flash: 0.12,
      });
      // A slow ring says "take me", where a shot says "avoid me".
      const k = (f.t * 0.7) % 1;
      stage.signs.add(f.x, f.y, 0.3, 1.25 - k * 0.35, 1.25 - k * 0.35, 0, 0, SIGN.ring, 0, HUE.bone, k, 0.02);
    },
    watcher(w, f, look) {
      if (!look.stone) exhaust(f.x, f.y, 0.8, 0.9, HUE.gold, Math.PI + f.turn);
      ship([f.x, f.y, 0], [0.2, clamp(f.turn * 1.6, -0.8, 0.8), Math.PI + f.turn], 0.8, 1.55, { ...look, ...HULLS.watcher });
    },
    lantern(w, f, look, hue) {
      const sway = Math.sin(f.t * 1.3 + f.id) * 0.16;
      stage.model("lantern", place([f.x, f.y, 0], [0.1, f.t * 0.5, sway], f.size), {
        ...look,
        glow: f.dark ? [0.1, 0.08, 0.07] : look.glow,
      });
      if (f.dark || look.stone) return;
      const r = LIGHT * smooth(0, 0.6, f.t);
      stage.signs.add(f.x, f.y, -0.6, r, r, 0, 0, SIGN.ring, 0, HUE.bone, 0.42, -0.004);
      stage.fx.add(f.x, f.y, -0.7, r, r, 0, 0, FX.glow, 0, hue, 0.4 + 0.12 * Math.sin(f.t * 3), 0);
    },
    bell(w, f, look, hue) {
      if (!look.stone) aura(f.x, f.y + 0.5, 1.1, 5, hue, 0.5 + 0.7 * (f.charge || 0), f.id);
      stage.model("bell", place([f.x, f.y, 0], [0.18, 0.2, f.turn], f.size), look);
    },
    weaver(w, f, look, hue) {
      if (!look.stone) aura(f.x, f.y + 0.3, 0.8, 3, hue, 0.6, f.id);
      stage.model(
        "weaver",
        place([f.x, f.y, 0], [0.15 + Math.sin(f.t * 2.2) * 0.1, Math.sin(f.t * 1.1) * 0.35, Math.sin(f.t * 1.7) * 0.07], f.size),
        look,
      );
    },
  };

  /**
   * Draws the Hand: palm, then three bones per finger, folded when the fist closes.
   * @param {object} h
   * @param {object} look
   */
  const hand = (h, look) => {
    const root = place([h.x, h.y, 0], [0, 0, Math.PI + h.turn], h.size);
    aura(h.x, h.y + 1.2, 2.2, 7, PIGMENTS.hand.hue, 0.7, 0.4);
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
      const bulge = Math.sqrt(Math.max(0, long * long - flat * flat)) * 0.55 + 0.15 + 0.5 * Math.max(0, look.coil);
      const joint = (t) => [mix(from[0], tip[0], t), mix(from[1], tip[1], t), Math.sin(t * Math.PI) * bulge];
      const joints = [joint(0), joint(0.42), joint(0.74), joint(1)];
      const l = {
        ...look,
        flash: Math.max(look.flash, f.hit * 0.6),
        stone: f.stone > 0 || look.stone ? 1 : 0,
        seed: i,
        wear: clamp(1 - f.life / f.full),
        coil: 0,
      };
      stage.model("phalanx", along(joints[0], joints[1], 1.35), l);
      stage.model("phalanx", along(joints[1], joints[2], 1.15), l);
      stage.model("claw", multiply(along(joints[2], joints[3], 1.15), place([0, 0, 0], [0, 0, 0], [1, 0.78, 1])), l);
    });
  };

  /** Model that breaks when each enemy falls. */
  const HALVES = {
    mask: "mask",
    echo: "hull",
    watcher: "hull",
    horned: "horned",
    pilgrim: "pilgrim",
    finger: "claw",
    lantern: "lantern",
    bell: "bell",
    weaver: "weaver",
    buoy: "buoy",
    wagon: "wagon",
    mistress: "mistress",
    quill: "quill",
    vertebra: "vertebra",
    sting: "sting",
    bearer: "bearer",
    thief: "thief",
    ferrier: "ferrier",
    fry: "fry",
    eel: "eel",
    moored: "moored",
  };

  /** Paint kept by the pieces of a body. */
  const painted = (kind) => {
    const { tint, stain, glow, rim } =
      (d.tint !== HUE.bone && (PIGMENTS[kind] ?? (kind === "watcher" && { ...GREY, ...HULLS.watcher }))) || GREY;
    return { tint, stain, glow, rim };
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
      const model = HALVES[h.kind];
      if (!model) continue;
      if (!h.sharp) {
        stage.model(model, place([h.x, h.y - k * 0.6, 0], [k * 0.8, 0, h.turn], h.size), {
          ...painted(h.kind),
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
          ...painted(h.kind),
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

    const s = d.set;
    const { scene } = d;
    for (const k of ["size", "y", "haze", "pace", "hot", "pitch", "height"]) scene[k] = chase(scene[k], s[k], 1.4, dt);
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
      for (const f of w.foes) body(w, f, dt * flow);
      for (const [id, m] of d.muscles) if (m.seen < d.time) d.muscles.delete(id);
      aimed(w);
      spectacle.draw(w);
      drowned.draw(w, me);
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
      const bank = clamp((me.vx || 0) * 0.055, -0.95, 0.95) + (me.dash > 0 ? Math.sign(me.way?.[0] || 1) * (1 - me.dash / 0.28) * TAU : 0);
      const gone = w?.spells.some((q) => q.id === "absence");
      const look3 = { ...OURS, flash: striking ? 0.18 : 0, ...(me.look || {}) };
      if (gone) Object.assign(look3, { ghost: 0.55, glow: [1.3, 0.3, 2.4], rim: [0.7, 0.2, 1.3], tint: [0.12, 0.08, 0.2], bump: 0 });
      const seen = !w || gone || me.safe <= 0 || striking || Math.floor(d.time * 14) % 2 || w.mode !== "fight";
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
        if (w && w.tier > 0 && !possessed) aura(me.x, me.y - 0.5, 0.55 + 0.22 * w.tier, 3 + w.tier * 2, HUE.gold, 0.45 + 0.2 * w.tier, 0.5);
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
          tint: g.red ? [0.2, 0.06, 0.05] : [0.1, 0.16, 0.2],
          glow: g.red ? [1.6, 0.2, 0.1] : [0.5, 0.9, 1.3],
          rim: g.red ? [1.5, 0.2, 0.1] : [0.7, 1.1, 1.4],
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
      const size = 2.9 * (e.small ?? 1) * easeOut(e.t / 0.4) * (1 + e.t * 0.05);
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
    const boss = w?.foes.find((f) => f.star);
    Object.assign(look.city, {
      x: (me?.x || 0) * 0.7 + cam.x * 2,
      travel: d.travel,
      pitch: d.pitchAsked ?? scene.pitch,
      roll: cam.roll * 0.8,
      haze: scene.haze + (d.rising || 0) * 0.03,
      rise: d.rise,
      height: d.heightAsked ?? scene.height,
      flash: [1.4 * d.cityFlash, 0.5 * d.cityFlash, 0.3 * d.cityFlash],
    });
    Object.assign(look.star, {
      x: -(me?.x || 0) * 0.012 - cam.x * 0.02,
      y: d.starAt ?? scene.y,
      size: d.starSize ?? scene.size,
      tint: d.tint,
      hot: scene.hot,
      power: d.starPower ?? (boss || d.dying ? 0 : 1),
      open: d.starOpen,
      reach: 1,
      look: [clamp((me?.x || 0) / 8, -1, 1), -0.5],
    });
    // The colours of the place, reached little by little when the ship goes from one to another.
    if (d.tour) d.air = d.tour[Math.floor(d.time / 9 + d.first) % d.tour.length];
    const goal = AIRS[d.air];
    for (const k in goal) look.air[k] = look.air[k].map((v, i) => chase(v, goal[k][i], d.airSpeed ?? 1.6, dt));
    look.key.light = look.air.key;
    look.key.way = [-0.62, 0.66, 0.3];
    look.fill.light = look.air.fill;
    look.fill.way = [0.75, -0.35, 0.45];
    look.focus = 0;
    look.back = 0;
    look.city.shown = 1;
    acting.frame(look, dt, d.time);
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
      day: d.day || 0,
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
   * Goes to a place at once: the colours change with the cut, not little by little.
   * @param {string} air
   */
  d.enter = (air) => {
    d.air = air;
    look.air = airCopy(air);
  };

  /**
   * Shows a line of a conversation, or gives the picture back to the city.
   * @param {Array<[string | null, string]> | null} lines
   * @param {number} [i]
   * @param {number} [sheet] part of the screen that the words cover, from the bottom
   */
  d.speak = (lines, i, sheet) => {
    acting.sheet = sheet;
    acting.taken = d.taken ?? (d.day ? Infinity : 0);
    acting.play(lines, i);
  };

  /** Dangerous places: hatched while they threaten, blinding when they strike. */
  const zone = (z) => {
    const k = clamp(z.t / z.warn);
    if (z.shape === "gaze") {
      // Everything will burn, except the shadows of the sister.
      const live = z.t >= z.warn;
      stage.signs.add(
        0,
        0,
        0,
        12,
        10,
        0.5,
        0,
        SIGN.danger,
        live ? (taste.calm ? 0.7 : 1.6) : 0.15 + 0.7 * k * k,
        HUE.red,
        live && z.t > z.warn + z.last ? 0 : 1,
        0,
      );
      for (const [x, y, r] of z.safe) {
        const grow = easeOut(z.t * 3) * (1 - smooth(z.warn + z.last, z.warn + z.last + 0.3, z.t));
        stage.signs.add(x, y, 0.1, r * 1.12 * grow, r * 1.12 * grow, 0, 0, SIGN.orb, 0, HUE.ink, 0.62, 0.4);
        stage.signs.add(x, y, 0.1, r * 1.2 * grow, r * 1.2 * grow, 0, 0, SIGN.ring, 0, HUE.pale, 1, 0.03);
        if (!live) stage.signs.add(x, y, 0.1, r * mix(3, 1.25, k), r * mix(3, 1.25, k), 0, 0, SIGN.ring, 0, HUE.pale, 0.8, 0.008);
      }
    } else if (z.shape === "line") {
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
      } else if (z.rope && z.live) {
        stage.signs.add(cx, cy, 0, l, 0.34, a, 0, SIGN.line, 1, HUE.red, 1, d.time % 1);
      } else if (z.thread && z.live) {
        stage.signs.add(cx, cy, 0, l, 0.075, a, 0, SIGN.line, 1, HUE.red, 1, d.time % 1);
      } else if (z.scale) {
        stage.signs.add(cx, cy, 0, l, z.r, a, 0, SIGN.danger, 2, HUE.red, 1, 0);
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

  /** Where a breakthrough would go, and how long before the next one. */
  const aimed = (w) => {
    const { me } = w;
    if (w.drill?.goal) {
      // Where the first flight asks to go: two rings that breathe.
      const [x, y] = w.drill.goal;
      const r = 0.85 + 0.12 * Math.sin(d.time * 5);
      stage.signs.add(x, y, 0.2, r, r, 0, 0, SIGN.ring, 0, HUE.pale, 1.4, 0.05);
      stage.signs.add(x, y, 0.2, r * 0.5, r * 0.5, 0, 0, SIGN.ring, 0, HUE.pale, 1, 0.05);
    }
    if (w.mode !== "fight" || w.seized > 0 || w.oaths.has("still") || d.scripted) return;
    if (me.dashWait > 0) {
      const all = w.build.dashWait + 0.3;
      stage.signs.add(me.x, me.y + 0.1, 0.3, 0.34, 0.34, 0, 0, SIGN.arc, 1 - me.dashWait / all, HUE.pale, 0.7, 0);
      return;
    }
    const f = prey(w);
    // With three marks, the same gesture opens a constellation: the circle would lie.
    if (!f || constellation(w).length > 2) return;
    const r = guard(f) + 0.7 * (1 - windup(w, f));
    stage.signs.add(f.x, f.y, -0.5, r, r, 0, 0, SIGN.ring, 0, HUE.pale, 1, 0.02);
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
    const rite = w.mode === "held" ? w.rites[w.held.rite] : w.strike.rite;
    const tone = rite ? HUE[RITES[rite.id].hue] : HUE.pale;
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
        tone,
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
