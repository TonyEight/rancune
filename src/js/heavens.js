/**
 * Staging of the dark powers: which scene is played (see cinema.js), the sky that closes, the figure of the star, then
 * the law at work.
 *
 * Reads the fight and never changes it. The scenery of each sky is painted by the REALM program of shaders.js; what is
 * drawn here belongs to the field: the knot of a star, the reversal around the ship, rays, threads and shadows.
 */
import { FALLS, STEPS } from "./fury.js";
import { FLAME, lightOf } from "./armory.js";
import { DEGREES, POWERS, rayOf, WARD } from "./dark.js";
import { chase, clamp, easeOut, mix, place, smooth, TAU } from "./math.js";
import { FX, HUE, SIGN } from "./render.js";
import { shadeAt, SKIES, SKY } from "./skies.js";
import { SKIN } from "./textures.js";

/** Scenery of each sky, in the order of the REALM program, then its colour. */
const SCENES = {
  betelgeuse: [1, HUE.gold],
  antares: [2, HUE.jade],
  mira: [3, HUE.violet],
  capella: [4, HUE.gold],
  algol: [5, HUE.pale],
  sol: [6, HUE.gold],
  vesper: [7, HUE.bone],
  nova: [8, HUE.violet],
  ilan: [9, HUE.pale],
  suri: [10, HUE.bone],
  watcher: [11, HUE.jade],
};

/** Colour of each pilot. */
const OWN = { ilan: HUE.pale, nova: HUE.violet, suri: HUE.bone, watcher: HUE.jade };

/** Names of the colours, for the words written over the fight. */
const NAMES = { [HUE.pale]: "pale", [HUE.gold]: "gold", [HUE.violet]: "violet", [HUE.jade]: "jade", [HUE.bone]: "bone" };

// prettier-ignore
/** Figures drawn over the field: lines from star to star, in a square two units wide. The first star is the one that owns the sky. */
export const FIGURES = {
  orion: {
    stars: [[-0.5, 0.7], [0.4, 0.66], [-0.16, 0.06], [0, 0], [0.16, -0.06], [-0.36, -0.78], [0.5, -0.72], [-0.02, 1]],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6], [0, 7], [1, 7]],
  },
  scorpion: {
    stars: [[0.36, 0.42], [0.74, 0.92], [0.86, 0.62], [0.78, 0.32], [0.24, 0.12], [0.14, -0.24], [0.1, -0.6], [-0.16, -0.86], [-0.5, -0.82], [-0.68, -0.56], [-0.52, -0.38]],
    lines: [[1, 0], [2, 0], [3, 0], [0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
  },
  whale: {
    stars: [[-0.24, 0.14], [-0.9, 0.62], [-0.64, 0.84], [-0.44, 0.58], [-0.66, 0.36], [0.12, -0.2], [0.46, -0.32], [0.88, -0.26], [0.5, -0.76]],
    lines: [[1, 2], [2, 3], [3, 4], [4, 1], [4, 0], [0, 5], [5, 6], [6, 7], [7, 8], [8, 5]],
  },
  coach: {
    stars: [[0.34, 0.74], [-0.44, 0.66], [-0.7, -0.06], [-0.12, -0.84], [0.56, -0.36], [0.5, 0.42]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
  },
  perseus: {
    stars: [[0.4, -0.02], [0, 0.44], [0.16, 0.84], [-0.18, 0.16], [0.34, -0.38], [-0.42, -0.22], [-0.48, -0.66], [-0.2, -0.88], [0.24, 0.28]],
    lines: [[2, 1], [1, 3], [1, 8], [8, 0], [0, 4], [3, 5], [5, 6], [6, 7]],
  },
  lyre: {
    stars: [[0.06, 0.92], [-0.14, 0.52], [0.24, 0.38], [0.1, -0.74], [-0.28, -0.6]],
    lines: [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [4, 1]],
  },
  sun: {
    stars: [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * TAU) * 0.8, Math.sin((i / 8) * TAU) * 0.8])],
    lines: Array.from({ length: 8 }, (_, i) => [i + 1, ((i + 3) % 8) + 1]),
  },
  boat: {
    stars: [[0, 0.92], [-0.92, 0.1], [-0.62, -0.46], [0.62, -0.46], [0.92, 0.1], [0, 0.1]],
    lines: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [5, 0]],
  },
  blade: {
    stars: [[0, 0.96], [0, -0.42], [-0.34, -0.42], [0.34, -0.42], [0, -0.88]],
    lines: [[0, 1], [2, 1], [1, 3], [1, 4]],
  },
  tower: {
    stars: [[0, 0.94], [-0.24, 0.52], [0.24, 0.52], [-0.4, -0.86], [0.4, -0.86], [0, 0.52]],
    lines: [[0, 5], [1, 5], [5, 2], [1, 3], [2, 4], [3, 4]],
  },
};

/** Figure of the star that each pilot has signed with. */
const SIGNED = { ilan: "perseus", nova: "blade", suri: "lyre", watcher: "tower" };

/**
 * Creates the staging of the dark powers.
 * @param {object} d the director
 * @param {object} stage
 * @param {object} blows what each enemy receives, see blows.js
 * @param {{ calm: boolean }} taste settings of the player
 */
export function createHeavens(d, stage, blows, taste) {
  const { bit, sparks, cut, lightning, shock, lamp, freeze, tremble, strike } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  /** The sky on the picture: what it is, how far it has opened, where from. It outlives the one of the rules while it closes. */
  const seen = { key: null, deep: 0, open: 0, x: 0, y: 0, beat: 0, leaving: false };
  /** Figures being drawn. */
  let figures = [];
  /** Threads that last a moment: [points, seconds]. */
  let sewn = [];

  const rod = (...a) => d.cues.rod(...a);

  /** Draws a figure star after star. */
  const figure = (name, x, y, size, hue, life = 2.2) => figures.push({ name, x, y, size, hue, life, t: 0 });

  /** What a scene shows of the ship that the player flies. */
  const shipOf = (w) => ({
    pilot: w.pilot,
    light: lightOf(w.pilot, w.coat),
    skin: SKIN[w.pilot],
    state: { pacts: d.memory?.pacts, scars: d.memory?.scars },
  });

  /** The field comes back: the sky opens from its owner, wide and at once, and swallows the city. */
  const opens = (key, deep, x, y, hue, name) => {
    // A sky that breaks under this one breaks first.
    d.early("skyBreak");
    Object.assign(seen, { key, deep, open: 0.4, x, y, leaving: false });
    Object.assign(d.cam, { x: x * 0.7, y: y * 0.75, zoom: 1.9, roll: 0.14, yaw: 0.3, pitch: -0.26 });
    Object.assign(d.aim, { x: 0, y: 0, zoom: 0.92, roll: 0, yaw: 0, pitch: 0, speed: 7 });
    d.barsWanted = 0;
    shock(x, y, 2.6, 1.2);
    shock(x, y, 1.8, 2.4);
    tremble(1.2);
    d.sound?.("slam");
    for (let i = 0; i < 16; i++) lightning(x, y, any(9, 4), { angle: (i / 16) * TAU, hue, life: 0.45, wide: 0.22 });
    figure(name, 0, 0.6, 3.9, hue, deep ? 3 : 2.4);
  };

  /** What the first degree lets go when the eye has blinked, before each enemy takes its blow. */
  const MURMURS = {
    // The cone that turns to stone: from the ship to the top of the sky.
    ilan(x, y, hue) {
      for (const s of [-1, 1]) cut(x + s * 2.6, y + 5.6, Math.PI / 2 - s * 0.42, 8, 0.36, { hue, life: 0.5, power: 2 });
      for (let i = -3; i < 4; i++) sparks(x, y + 0.6, 7, 30, { angle: Math.PI / 2 + i * 0.14, spread: 0.2, hue, size: 1.8 });
    },
    nova(x, y, hue) {
      cut(x, y + 6, Math.PI / 2, 12, 1.7, { hue: HUE.bone, life: 0.5, power: 2.6 });
      cut(x, y + 6, Math.PI / 2, 12, 0.6, { hue, life: 0.7, power: 2.2, wait: 0.05 });
      sparks(x, y + 1, 40, 34, { angle: Math.PI / 2, spread: 0.3, hue, size: 2 });
    },
    suri(x, y, hue) {
      for (let i = 0; i < 9; i++) cut(x, y, (i / 9) * TAU, 3.4, 0.14, { hue, life: 0.4, power: 1.8, wait: i * 0.012 });
      bit(FX.wave, x, y, { w: 1, h: 1, grow: 6, life: 0.5, hue: HUE.pale, power: 1.6 });
    },
    watcher(x, y, hue) {
      for (const wait of [0, 0.09, 0.18]) bit(FX.wave, x, y, { w: 3, h: 3, grow: 7, life: 0.7, hue, power: 2, wait });
      lamp(x, y, 6, [0.7, 1.4, 1.1], 0.6);
    },
  };

  // What fills the sky after the last blow of a murmur or a reversal: the ordinary strike must never look stronger.
  const CROWNS = {
    // Rays of stone, all around.
    ilan(x, y, hue, k) {
      for (let i = 0; i < 14; i++)
        cut(x, y, (i / 14) * TAU, 15, 0.42 * k, { hue: i % 2 ? HUE.bone : hue, life: 0.42 * k, power: 2, wait: i * 0.008 });
      d.chips(0, 3, 16, 1.6 * k);
    },
    // The whole sky is cut, one blade after the other.
    nova(x, y, hue, k) {
      for (let i = 0; i < 8; i++)
        cut(any(3, -3), 5 - i * 1.7, 0.5 * (i % 2 ? 1 : -1) + any(0.16, -0.16), 14, 0.6 * k, {
          hue: i % 2 ? HUE.bone : hue,
          life: 0.36 * k,
          power: 2.3,
          wait: i * 0.025,
        });
    },
    // The threads cross from one edge to the other, then pull.
    suri(x, y, hue, k) {
      for (let i = 0; i < 16; i++)
        cut(0, -7 + i, (i % 2 ? 1 : -1) * 0.62, 15, 0.2 * k, { hue: i % 3 ? HUE.bone : hue, life: 0.4 * k, power: 2, wait: i * 0.01 });
    },
    // Three columns of light walk across the city.
    watcher(x, y, hue, k) {
      for (const [i, s] of [0, -1, 1].entries()) {
        cut(x * 0.5 + s * 3.4, 0, Math.PI / 2, 18, 1.1 * k, { hue, life: 0.4 * k, power: 1.8, wait: i * 0.05 });
        cut(x * 0.5 + s * 3.4, 0, Math.PI / 2, 18, 0.4 * k, { hue: HUE.bone, life: 0.3 * k, power: 2.2, wait: i * 0.05 });
      }
    },
  };

  /**
   * The last picture of one of the first two degrees.
   * @param {string} who the pilot
   * @param {number} degree 1 or 2
   * @param {number[]} from where the ship is
   */
  d.crown = (who, degree, [x, y]) => {
    const hue = OWN[who];
    const k = degree === 1 ? 1 : 1.35;
    strike(...(degree === 1 ? [1, 3, 3] : [1, 3, 3, 2, 3]));
    freeze(degree === 1 ? 0.4 : 0.6);
    tremble(0.9 * k);
    Object.assign(d.cam, { zoom: 1 + 0.3 * k, roll: 0.07 * k });
    Object.assign(d.aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 5 });
    if (!taste.calm) CROWNS[who](x, y, hue, k);
    figure(SIGNED[who], 0, 1.6, 3.9 * Math.min(k, 1.15), hue, 0.9 * k);
    for (let i = 0; i < degree + 1; i++)
      bit(FX.wave, x, y, { w: 2, h: 2, grow: 13, life: 0.45 * k, hue: i % 2 ? HUE.bone : hue, power: 2, wait: i * 0.08 });
    lamp(x, y, 7, [1, 1.2, 1.3], 0.7 * k);
    shock(x, y, 1.6 * k, 1.8);
    d.sound?.("slam");
  };

  /**
   * The sky of the pilot is on the ground: the picture breaks, and the city is still behind it.
   * @param {object} s the scene, with the step of the fury
   * @param {number[]} from where the ship is
   */
  d.collapse = (s, [x, y]) => {
    const k = 1 + 0.22 * s.step + 0.25 * s.deep;
    closes(s.hue, x, y, s.who);
    strike(1, 3, 2, 3);
    freeze(0.22 + 0.06 * s.step);
    tremble(1.5 * k);
    Object.assign(d.cam, { zoom: 1.35 + 0.1 * s.step, roll: 0.12 });
    Object.assign(d.aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 3 });
    Object.assign(d, { cityFlash: 1.6, facade: 1.6, speed: 1, speedAt: [x, y] });
    for (const [i, speed] of [1.1, 1.9, 2.8].entries()) shock(x, y, (2.8 - i * 0.6) * k, speed);
    for (let i = 0; i < 3 + s.step; i++)
      bit(FX.wave, x, y, { w: 2, h: 2, grow: 12 + 3 * i, life: 0.8, hue: i % 2 ? HUE.bone : s.hue, power: 2.2, wait: i * 0.09 });
    for (let i = 0; i < 18; i++) lightning(x, y, any(13, 6), { angle: (i / 18) * TAU, hue: s.hue, life: 0.6, wide: 0.26 });
    for (let i = 0; i < 2 + s.step; i++)
      d.blast(any(3.6, -3.6), any(5, -1), any(3.4, 2) * k, { hue: i % 2 ? HUE.bone : s.hue, wait: 0.1 + i * 0.11 });
    for (const spot of [-2.4, 0, 2.4]) stage.smashes.push([spot, any(3, -3), 3]);
    sparks(x, y, 70, 30, { hue: s.hue, size: 2.2 });
    lamp(x, y, 9, [1.2, 1.25, 1.3], 1);
    d.sound?.("doom");
  };

  /** What a scene needs to know of a power of the pilot. */
  const sceneOf = (e, w) => {
    const hue = OWN[e.who];
    const { name, text, law } = POWERS[e.who][e.degree - 1];
    return {
      ...shipOf(w),
      key: e.who,
      who: e.who,
      degree: e.degree,
      hue,
      colour: NAMES[hue],
      kind: SCENES[e.who][0],
      deep: e.degree === 4 ? 1 : 0,
      name,
      over: DEGREES[e.degree - 1].name,
      text: law ?? text,
    };
  };

  const shows = {
    // The sky is about to fall: everything stops, and for a moment there is nothing to hear.
    fall(e, w) {
      const s = {
        ...sceneOf(e, w),
        fallen: true,
        step: e.step,
        at: [e.x, e.y],
        name: FALLS[e.who],
        over: e.n ? `${STEPS[e.step - 1]?.name ?? "Fureur"} ×${e.n}` : "Le ciel tombe",
        text: "",
      };
      d.perform(w, e.degree === 4 ? "ruin" : "fall", s);
    },
    fury(e, w) {
      const k = 1 + 0.25 * e.step;
      const hue = OWN[w.pilot];
      tremble(0.2 * k);
      freeze(0.02);
      d.cam.zoom = Math.min(1.22, d.cam.zoom + 0.022 * k);
      const a = any(TAU);
      cut(e.x, e.y, a, 3.2 * k, 0.3 * k, { hue: HUE.bone, life: 0.26, power: 2 });
      cut(e.x, e.y, a + 1.4, 2.1 * k, 0.2 * k, { hue, life: 0.3, power: 2, wait: 0.03 });
      bit(FX.wave, e.x, e.y, { w: 0.8, h: 0.8, grow: 3.4 * k, life: 0.26, hue, power: 1.8 });
    },
    furyStep(e) {
      const hue = OWN[e.who];
      strike(3, 1);
      freeze(0.14);
      tremble(0.9 + 0.2 * e.step);
      d.cam.zoom = 1.25;
      shock(e.x, e.y, 1.6 + 0.4 * e.step, 1.8);
      figure(SIGNED[e.who], 0, 0.6, 3.2 + 0.5 * e.step, hue, 1.1);
      for (let i = 0; i < 10 + 2 * e.step; i++)
        bit(FX.flame, e.x + any(1, -1), e.y - 0.6, { w: 0.7, h: 2.4, vy: any(18, 9), life: any(0.6, 0.3), hue, power: 1.5, seed: any() });
      for (let i = 0; i < 10; i++) lightning(e.x, e.y, any(7, 3), { angle: (i / 10) * TAU, hue, life: 0.35, wide: 0.2 });
      d.show?.("fury", STEPS[e.step - 1].name, { hue: NAMES[hue] });
    },
    // Each time the law falls, the whole sky beats.
    toll(e) {
      seen.beat = 1;
      tremble(0.22 + 0.13 * e.step + 0.1 * (e.degree - 3));
      shock(e.x, e.y, 0.6 + 0.3 * e.step, 2.3);
    },
    bounty: (e, w) =>
      d.later(0.55, () =>
        d.show?.("dark", `${STEPS[e.step - 1].name} ×${e.n}`, { text: STEPS[e.step - 1].gift, hue: NAMES[OWN[w.pilot]] }),
      ),
    dark(e, w) {
      const s = sceneOf(e, w);
      const { hue, deep } = s;
      const { x, y } = e;
      // A closed sky: everything is said in the scene, and the field comes back under it.
      if (e.degree > 2) return d.perform(w, e.degree, s, { enter: () => opens(e.who, deep, x, y, hue, SIGNED[e.who]) });
      strike(3);
      tremble(0.6);
      Object.assign(d.aim, { x: x * 0.3, y: y * 0.3, zoom: 1.12, roll: 0.03, yaw: 0, pitch: -0.08, speed: 6 });
      const land = () => {
        shock(x, y, 1.6, 2);
        strike(e.degree === 1 ? 1 : 2);
        tremble(0.9);
        d.sound?.("slam");
        Object.assign(d.aim, { x: 0, y: 0, zoom: 0.96, roll: 0, pitch: 0, speed: 8 });
        if (e.degree === 1) return MURMURS[e.who](x, y, hue);
        // The reversal opens like a shell: it closes on the ship, then pushes everything back.
        bit(FX.wave, x, y, { w: WARD.reach * 4, h: WARD.reach * 4, life: 0.3, hue, grow: -0.55, power: 2.4 });
        bit(FX.wave, x, y, { w: WARD.reach, h: WARD.reach, life: 0.6, hue, grow: 5, power: 2, wait: 0.2 });
        for (let i = 0; i < 12; i++) lightning(x, y, any(5, 3), { angle: (i / 12) * TAU, hue, life: 0.45, wide: 0.22 });
        lamp(x, y, 5, [1, 1.3, 1.3], 0.5);
        figure(SIGNED[e.who], x, y, 2.4, hue, 1.3);
      };
      const enter = () => {
        if (e.degree === 1) return;
        // The camera falls from the eyes of the pilot onto the ship.
        Object.assign(d.cam, { x, y, zoom: 2.6, roll: 0.3, yaw: 0.4, pitch: -0.4 });
        Object.assign(d.aim, { x: x * 0.8, y: y * 0.8, zoom: 1.7, roll: 0.05, yaw: 0.1, pitch: -0.15, speed: 5 });
      };
      d.perform(w, e.degree, s, { enter, land });
    },
    sewn: (e) => sewn.push({ points: e.points, t: 0 }),
    darkHit: (e, w) => w.realm && blows.graze(e.who, e),
    // The scene has already said it all: see dark.
    realm: () => 0,
    realmEnd: (e) => closes(OWN[e.who], e.x, e.y),
    sky(e, w) {
      const [kind, hue] = SCENES[e.key];
      const { name, law, figure: drawn } = SKIES[e.key];
      const sister = e.key === "nova";
      const s = {
        ...shipOf(w),
        ...(sister && { light: lightOf("nova"), skin: SKIN.nova }),
        flame: FLAME[w.pilot],
        key: e.key,
        who: sister ? "nova" : undefined,
        star: !sister,
        other: true,
        hue,
        colour: NAMES[hue],
        kind,
        deep: 0,
        name,
        over: "Son ciel se ferme",
        text: law,
        figure: drawn,
        crust: { uCrusted: 1, ...d.crusts[e.key] },
      };
      d.perform(w, sister ? "sister" : "star", s, { enter: () => opens(e.key, 0, e.x, e.y, hue, drawn) });
    },
    skyBreak(e) {
      const [, hue] = SCENES[e.key];
      closes(hue, e.x, e.y);
      freeze(0.3);
      strike(1, 3, 1);
      tremble(1.4);
      for (let i = 0; i < 18; i++) cut(e.x, e.y, any(TAU), any(10, 4), 0.24, { hue: HUE.bone, life: 0.5, wait: any(0.12) });
      sparks(e.x, e.y, 70, 24, { hue, size: 1.8 });
      d.blast(e.x, e.y, 3, { hue });
      d.show?.("rompu", e.how);
    },
    skyEnd: (e) => closes(SCENES[e.key][1], e.x, e.y),
    warded(e) {
      const hue = OWN[e.who];
      bit(FX.wave, e.x, e.y, { w: 0.8, h: 0.8, life: 0.22, hue, grow: 1.6, power: 1.5 });
      sparks(e.x, e.y, 3, 7, { hue });
    },
    wardEnd: (e) => bit(FX.wave, e.x, e.y, { w: WARD.reach * 2, h: WARD.reach * 2, life: 0.3, hue: HUE.bone, grow: 0.6 }),
    darkCut(e) {
      cut(e.x, e.y, e.angle, any(6, 3.2), 0.34, { hue: HUE.bone, life: 0.28, power: 1.8 });
      cut(e.x, e.y, e.angle + any(0.3, -0.3), 2.6, 0.2, { hue: HUE.violet, life: 0.24, wait: 0.03 });
      tremble(0.12);
    },
    beatSky(e) {
      seen.beat = 1;
      shock(e.x, e.y, 0.8, e.near ? 1.2 : 2.4);
    },
    recite: (e) => ((seen.key = e.key), (seen.beat = 1), strike(3), tremble(0.5)),
  };

  /** The sky breaks, as its owner would break it, or like glass. */
  const closes = (hue, x, y, kind = "glass") => {
    if (!seen.key || seen.leaving) return;
    // Still there for one image: the one whose pieces fly away.
    seen.leaving = true;
    d.shatterAt = [x, y];
    d.smash(kind);
    strike(3);
    tremble(0.8);
    shock(x, y, 1.6, 2);
    d.sound?.("break");
  };

  /** A figure over the field, drawn line after line, then star after star. */
  const draw = (f, dt) => {
    f.t += dt;
    const k = f.t / f.life;
    const { stars, lines } = FIGURES[f.name];
    const at = ([x, y]) => [f.x + x * f.size, f.y + y * f.size * 1.25];
    const fade = 1 - smooth(0.72, 1, k);
    const drawn = clamp(k * 2.6) * lines.length;
    lines.forEach(([a, b], i) => {
      const part = clamp(drawn - i);
      if (part <= 0) return;
      const [from, to] = [at(stars[a]), at(stars[b])];
      rod(from[0], from[1], mix(from[0], to[0], part), mix(from[1], to[1], part), 0.07, f.hue, 0.9 * fade, i * 0.3, -0.4);
    });
    stars.forEach((s, i) => {
      const [x, y] = at(s);
      const r = (i ? 0.15 : 0.34) * easeOut(clamp(k * 5 - i * 0.12)) * (1 + 0.15 * Math.sin(f.t * 14 + i));
      stage.signs.add(x, y, -0.3, r, r, 0, 0, SIGN.orb, 0, f.hue, fade, 0.3);
      if (!i) stage.fx.add(x, y, -0.3, 1.6, 1.6, 0, 0, FX.glow, 0, f.hue, 1.4 * fade, 0);
    });
  };

  /** What holds the sky of a star: shards around a heart, and threads that go to the four corners. */
  const knot = (f, hue) => {
    const [x, y] = [f.x, f.y];
    const held = f.shut ? 0.35 : 1;
    [[-6, 9], [6, 9], [-6, -9], [6, -9]].forEach(([cx, cy], i) => rod(x, y, cx, cy, 0.035 + 0.02 * f.hit, hue, 0.5 * held, i * 0.2, -0.5)); // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + d.time * 1.1;
      const r = 0.62 + 0.1 * Math.sin(d.time * 3 + i) + 0.25 * f.hit;
      stage.model("shard", place([x + Math.cos(a) * r, y + Math.sin(a) * r, 0.2], [d.time * 1.4 + i, i, a], 0.36), {
        tint: [0.75, 0.74, 0.72],
        flash: f.hit * 0.7,
        stone: f.stone > 0 ? 1 : 0,
        seed: i,
      });
    }
    const beat = 0.34 + 0.05 * Math.sin(d.time * 9);
    stage.signs.add(x, y, 0.3, beat, beat, 0, 0, SIGN.orb, 0, hue, held, 0.2);
    stage.fx.add(x, y, 0.1, 1.5, 1.5, 0, 0, FX.glow, 0, hue, 0.9 * held, 0);
    stage.signs.add(x, y, 0.3, 1.05, 1.05, -d.time, 0, SIGN.arc, clamp(f.life / f.full), hue, held, 0.02);
  };

  /** The signs of the law in force, each one drawn as what the player must do. */
  const LAWS = {
    antares(w, k) {
      // The sand closes on a ship that stands still.
      const idle = clamp((k.idle ?? 0) / 0.6);
      if (idle > 0.15)
        stage.signs.add(w.me.x, w.me.y, 0.2, 1.5 - 0.6 * idle, 1.5 - 0.6 * idle, d.time * 3, 0, SIGN.arc, idle, HUE.gold, 0.9, 0.01);
    },
    mira(w, k) {
      if (k.door === undefined) return;
      stage.fx.add(k.door, 6.5, -0.4, 1.3, 7, 0, 0, FX.glow, 0, HUE.pale, 0.7, 0);
      for (const s of [-1, 1]) rod(k.door + s * 1.05, 8.6, k.door + s * 1.05, 6.6, 0.06, HUE.pale, 0.9, 0.1);
    },
    sol(w, k) {
      const [x, y] = shadeAt(k.t);
      stage.signs.add(x, y, -0.2, 1.7, 1.7, 0, 0, SIGN.orb, 0, HUE.ink, 0.5, 0.4);
      const [nx, ny] = shadeAt(k.t + 1);
      rod(x, y, nx, ny, 0.05, HUE.pale, 0.9, 0.2);
    },
  };

  /** The ship lets go: it burns, leaves its own image behind, and the more the fury climbs, the higher it burns. */
  const rage = (w, me, r) => {
    const hue = OWN[r.who];
    const k = 1 + 0.45 * r.step;
    const beat = 1 + 0.12 * Math.sin(d.time * 22);
    stage.fx.add(me.x, me.y, -0.3, 1.9 * k * beat, 2.3 * k * beat, 0, 0, FX.glow, 0, hue, 0.9, 0);
    if (Math.random() < 0.35 + 0.15 * r.step)
      bit(FX.flame, me.x + any(0.5, -0.5), me.y + any(0.2, -0.4), {
        w: 0.34 * k,
        h: 1.1 * k,
        vy: any(-4, -9),
        life: any(0.34, 0.18),
        hue: Math.random() < 0.4 ? HUE.bone : hue,
        power: 1.5,
        seed: any(),
      });
    if (Math.hypot(me.vx ?? 0, me.vy ?? 0) > 2 && Math.random() < 0.6)
      d.ghosts.push({ x: me.x, y: me.y, turn: 0, t: 0, life: 0.16 + 0.05 * r.step });
  };

  return {
    shows,

    /**
     * Draws what belongs to the powers in this image.
     * @param {object} w
     * @param {object} me
     * @param {number} dt
     */
    draw(w, me, dt) {
      seen.beat = chase(seen.beat, 0, 3, dt);
      if (w.sky) {
        const [, hue] = SCENES[w.sky.key];
        if (seen.key && !w.sky.knot.dead) knot(w.sky.knot, hue);
        if (w.sky.t > SKY.wait) LAWS[w.sky.key]?.(w, w.sky);
      }
      const own = OWN[w.pilot];
      // The reversal is seen when it lands, not while its scene is being played.
      if (w.ward && !d.due) {
        const [x, y] = w.ward.at ?? [me.x, me.y];
        const r = WARD.reach * (0.96 + 0.03 * Math.sin(d.time * 7));
        const left = clamp(w.ward.t / 4);
        stage.signs.add(x, y, 0.2, r, r, d.time * 0.8, 0, SIGN.arc, left, own, 1, -0.05);
        stage.signs.add(x, y, 0.2, r * 1.06, r * 1.06, 0, 0, SIGN.ring, 0, own, 0.7, 0.004);
        stage.fx.add(x, y, -0.3, r * 1.3, r * 1.3, 0, 0, FX.glow, 0, own, 0.55, 0);
      }
      const r = w.realm;
      if (r && seen.key) {
        if (r.who === "watcher" && r.degree === 3) {
          const a = rayOf(r);
          for (const [wide, power] of [[1.5, 0.8], [0.7, 1.4]]) stage.fx.add(me.x, me.y, -0.2, 14, wide, a, 0, FX.trail, 0, own, power, 0.3); // prettier-ignore
          stage.fx.add(me.x, me.y, -0.2, 14, 1.5, a + Math.PI, 0, FX.trail, 0, own, 0.8, 0.3);
          rod(
            me.x - Math.cos(a) * 13,
            me.y - Math.sin(a) * 13,
            me.x + Math.cos(a) * 13,
            me.y + Math.sin(a) * 13,
            0.22,
            own,
            0.9,
            d.time % 1,
          );
        }
        if (r.who === "suri") {
          // Everyone is sewn to the next one.
          const list = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul");
          list.forEach((f, i) => {
            const g = list[(i + 1) % list.length];
            if (g !== f && i < 24) rod(f.x, f.y, g.x, g.y, 0.05 + 0.04 * f.hit, HUE.pale, 0.9, i * 0.17);
          });
        }
      }
      for (const s of sewn) {
        s.t += dt;
        const fade = 1 - s.t / 0.9;
        s.points.forEach(([x, y], i) => {
          const [fx, fy] = i ? s.points[i - 1] : [me.x, me.y];
          rod(fx, fy, x, y, 0.09, HUE.bone, fade, i * 0.2);
        });
      }
      sewn = sewn.filter((s) => s.t < 0.9);
      for (const f of figures) draw(f, dt);
      figures = figures.filter((f) => f.t < f.life);
      if (r && !d.due) rage(w, me, r);
      if (seen.key && !w.sky && !w.realm && seen.open > 0.5 && !d.busy) closes(HUE.bone, 0, 0);
    },

    /**
     * The scenery for this image, or null when the city is there.
     * @param {number} dt
     * @param {object | null} w
     */
    scene(dt, w) {
      if (!w) seen.key = null;
      if (!seen.key) return null;
      seen.open = Math.min(1, seen.open + dt * 1.7);
      const [kind] = SCENES[seen.key];
      const z = w?.zones.find((o) => o.shape === "gaze");
      const beat = seen.key === "algol" ? (z ? clamp(z.t / 0.3) : 0) : seen.beat;
      const state = { kind, deep: seen.deep, open: easeOut(seen.open), at: [seen.x, seen.y], beat, hue: SCENES[seen.key][1] };
      if (seen.leaving) Object.assign(seen, { key: null, open: 0, leaving: false });
      return state;
    },
  };
}
