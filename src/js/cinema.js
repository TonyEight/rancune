/**
 * The short scenes that come before a power: a few shots in front of the camera while the fight holds its breath.
 *
 * The rules know nothing about them. The director stops the fight for as long as a scene lasts, then lets each enemy
 * take its blow. Three things are held here: a list of shots, what each pilot and each star shows in them, and the
 * way back to the field. A scene is played in full the first time it is called in a fight, then in its short cut.
 */
import { createFace, LOOKS, MODEL } from "./faces.js";
import { FIGURES } from "./heavens.js";
import { clamp, easeBack, easeIn, easeOut, mix, multiply, place, smooth, TAU } from "./math.js";
import { PIGMENTS } from "./pigments.js";
import { FX, HUE, SIGN } from "./render.js";
import { FLESH } from "./ships.js";

/** Light of each colour on a face or on a hull: the one that strikes, then the one that is sent back. */
const LIT = {
  [HUE.pale]: { key: [0.85, 1.12, 1.45], fill: [0.12, 0.3, 0.55] },
  [HUE.violet]: { key: [1.3, 0.62, 1.7], fill: [0.5, 0.08, 0.2] },
  [HUE.bone]: { key: [1.5, 1.3, 1.02], fill: [0.12, 0.3, 0.6] },
  [HUE.jade]: { key: [0.5, 1.6, 1.15], fill: [0.05, 0.3, 0.24] },
  [HUE.gold]: { key: [1.7, 1.12, 0.45], fill: [0.45, 0.14, 0.05] },
  [HUE.red]: { key: [1.8, 0.62, 0.34], fill: [0.45, 0.06, 0.05] },
};

/** Who stands in front of the camera. The Watcher keeps his visor down: a black head, and one line of light. */
const CAST = {
  ilan: { face: "ilan", side: 1, eyes: [1, 0.25] },
  nova: { face: "nova", side: -1, eyes: [1, 0.25] },
  suri: { face: "suri", side: 1, eyes: [0.55, 0.55] },
  watcher: { face: "josue", side: -1, visor: true },
};

/** A head that no light enters. */
const VISOR = {
  uSkin: [0.016, 0.022, 0.024],
  uHair: [0.01, 0.014, 0.015],
  uTips: [0.014, 0.02, 0.021],
  uCloth: [0.03, 0.07, 0.06],
  uTrim: [0.012, 0.02, 0.018],
  uIris: [0, 0, 0],
  uLips: [0.014, 0.018, 0.02],
  uBrowInk: [0.01, 0.01, 0.01],
  uMarks: [0, 0, 0, 0],
};

/** Seconds of each shot for each degree and for the skies of the others, in full, then in the short cut. The last one is always the field. */
export const CUTS = {
  1: [{ field: 0.8 }, { field: 0.42 }],
  2: [
    { eyes: 0.6, ship: 0.45, field: 0.45 },
    { eyes: 0.32, field: 0.3 },
  ],
  3: [
    { black: 0.25, face: 0.85, ship: 0.6, vision: 0.8, field: 0.5 },
    { eyes: 0.34, vision: 0.5, field: 0.3 },
  ],
  4: [
    { black: 0.3, iris: 1.1, eyes: 0.5, face: 0.75, ship: 0.6, vision: 1.25, field: 0.5 },
    { iris: 0.45, eyes: 0.3, vision: 0.6, field: 0.32 },
  ],
  // The sky of the pilot falls, closed then bare: a look, then the field without a sound.
  fall: [{ eyes: 0.4, last: 0.5 }, { last: 0.42 }],
  ruin: [
    { black: 0.2, iris: 0.65, eyes: 0.35, last: 0.6 },
    { iris: 0.3, last: 0.45 },
  ],
  // Nova is a pilot, not a star: her eyes, then her face.
  sister: [
    { black: 0.3, eyes: 0.6, limb: 0.85, vision: 0.95, field: 0.5 },
    { eyes: 0.35, vision: 0.55, field: 0.32 },
  ],
  star: [
    { black: 0.3, iris: 0.95, limb: 0.75, vision: 0.95, field: 0.5 },
    { iris: 0.45, vision: 0.55, field: 0.32 },
  ],
};

/**
 * Length of a scene.
 * @param {number | "star" | "sister" | "fall" | "ruin"} what degree, the sky of somebody else, or the end of one's own
 * @param {boolean} brief
 */
export const lengthOf = (what, brief) => Object.values(CUTS[what][brief ? 1 : 0]).reduce((s, v) => s + v, 0);

/**
 * Any number between two bounds, for looks only: it never changes a fight.
 * @param {number} a
 * @param {number} b
 */
const any = (a = 1, b = 0) => b + Math.random() * (a - b);

/**
 * Creates the scenes of a stage.
 * @param {object} d the director
 * @param {object} stage
 * @param {{ calm: boolean }} taste settings of the player
 */
export function createCinema(d, stage, taste) {
  const actor = createFace();
  /** What has already been seen in full since the fight started. */
  const seen = new Set();
  /** The scene in progress: { shots, i, t, who, hue, ... }, or null. */
  let now = null;
  /** Effects of the field, put aside while the camera is elsewhere. */
  let kept = null;
  const { rod } = d.cues;

  const size = () => ({ W: stage.half * stage.aspect, H: stage.half });
  /** Height of a head that fills the picture without leaving it. */
  const unit = () => Math.min(stage.half / 0.92, (stage.half * stage.aspect) / 0.74);

  // --- What a shot can show ----------------------------------------------------------------------

  /** A head, and the light of the power in its eyes. */
  const head = (s, at, lit) => {
    const own = CAST[s.who];
    const k = unit() * at.size;
    const { W, H } = size();
    const base = place([at.x * W * own.side, at.y * H, 0], [at.nod, at.turn * own.side, at.roll * own.side], k);
    // Behind a visor nobody sees two eyes: they stay shut, as dark as the rest.
    if (own.visor) actor.blink = 0.08;
    const pose = actor.pose();
    pose.uGaze = [-0.1 * own.side * at.turn, 0.02, 0.22, 0];
    stage.faces.push([MODEL[own.face] ?? own.face, base, { ...LOOKS[own.face], ...pose, ...(own.visor ? VISOR : {}) }]);
    const spot = (x, y, z) => {
      const m = multiply(base, multiply(place([0, -0.72, -0.16], pose.uNeck.slice(0, 3), 1), place([x, y, z], [0, 0, 0], 1)));
      return [m[12], m[13], m[14]];
    };
    if (own.visor) {
      // The line of the visor: it opens from the middle to both ends.
      const [l, r] = [spot(-0.36 * lit, 0.725, 0.66), spot(0.36 * lit, 0.725, 0.66)];
      const [x, y, deep] = spot(0, 0.725, 0.72);
      const z = deep + 0.25 * k;
      const a = Math.atan2(r[1] - l[1], r[0] - l[0]);
      const long = Math.hypot(r[0] - l[0], r[1] - l[1]) / 2;
      stage.fx.add(x, y, z, long * 1.7, k * 0.13, a, 0, FX.trail, 0, s.hue, 2.6 * lit, 0.3);
      stage.fx.add(x, y, z, long * 1.05, k * 0.045, a, 0, FX.trail, 0, HUE.bone, 3.2 * lit, 0.6);
      stage.fx.add(x, y, z, k * 0.75, k * 0.4, 0, 0, FX.glow, 0, s.hue, 0.6 * lit, 0);
      return;
    }
    // The eye that is no longer theirs is on the same side for both: the other one only catches its light.
    own.eyes.forEach((force, i) => {
      // The place of the iris itself, then a step towards the camera: a point taken in front of it would slide up.
      const [x, y, deep] = spot(i ? -0.215 : 0.215, 0.725, 0.66);
      const z = deep + 0.25 * k;
      const r = k * (0.17 + 0.14 * lit) * (0.94 + 0.06 * Math.sin(d.time * 31));
      stage.fx.add(x, y, z, r, r * 0.8, 0, 0, FX.glow, 0, s.hue, 1.25 * force * lit, 0);
      if (force < 0.5) return;
      // A blade of light on each side of the eye.
      stage.fx.add(x, y, z, k * 0.75 * lit, k * 0.024, 0.04 * own.side, 0, FX.trail, 0, s.hue, 2.4 * lit * force, 0.4);
    });
  };

  /** The hull of the pilot in front of the camera, with the fire of its engines. */
  const hull = (s, at, turn, big, open) => {
    d.exhaust(s.who, at[0], at[1], big, 1.6, turn[2], turn[1], s.hue);
    d.ship(s.who, [at[0], at[1], 0], turn, big, s.light, { form: 2.4, beat: 0.5 + 0.5 * Math.sin(d.time * 9), rush: 1 - open, ...s.state });
    stage.fx.add(at[0], at[1], -big, big * 2.4, big * 2.4, 0, 0, FX.glow, 0, s.hue, 0.9, 0);
  };

  /** A star, or Algol, so near that only her eye fits in the picture. */
  const iris = (hue, open, k, more = {}) => {
    const { W, H } = size();
    const r = Math.max(W, H * 0.62) * mix(1.02, 1.5, k);
    stage.discs.push({
      x: any(0.05, -0.05) * k,
      y: H * 0.05,
      size: r,
      look: {
        uTint: hue,
        uOpen: open,
        uPupil: mix(0.17, 0.05, smooth(0.45, 0.8, k)),
        uReach: 1.5,
        uHot: 1.1 + 0.5 * k,
        uLook: [0, mix(-0.5, 0, smooth(0.3, 0.55, k))],
        ...more,
      },
    });
  };

  /** Lines that rush towards the middle of the picture. */
  const rush = (look, force, x = 0.5, y = 0.5) => (look.speed = [x, y, taste.calm ? force * 0.3 : force]);

  /** The sky of whoever calls, all around. */
  const sky = (look, s, open = 1, beat = 0) => (look.realm = { kind: s.kind, deep: s.deep, open, at: [0.5, 0.42], beat, hue: s.hue });

  /** The figure of a sky, line after line then star after star. */
  const figure = (s, k) => {
    const { W, H } = size();
    const { stars, lines } = FIGURES[s.figure];
    const r = Math.min(W * 0.78, H * 0.52);
    const at = ([x, y]) => [x * r, H * 0.12 + y * r * 1.2];
    const drawn = clamp(k * 1.9) * lines.length;
    lines.forEach(([a, b], i) => {
      const part = clamp(drawn - i);
      if (part <= 0) return;
      const [from, to] = [at(stars[a]), at(stars[b])];
      rod(from[0], from[1], mix(from[0], to[0], part), mix(from[1], to[1], part), 0.1, s.hue, 1.3, i * 0.3, 0.4);
    });
    stars.forEach((p, i) => {
      const [x, y] = at(p);
      const big = (i ? 0.24 : 0.52) * easeOut(clamp(k * 4 - i * 0.1));
      stage.signs.add(x, y, 0.5, big, big, 0, 0, SIGN.orb, 0, s.hue, 1, 0.3);
      stage.fx.add(x, y, 0.5, big * 5, big * 5, 0, 0, FX.glow, 0, s.hue, 1.1, 0);
    });
  };

  // --- What each power looks like when it is about to fall ------------------------------------------

  /** Enemies in line, and the stone that goes from one to the next. */
  const queue = (s, k) => {
    const { W, H } = size();
    for (let i = 0; i < 7; i++) {
      const far = i / 6;
      const side = i % 2 ? 1 : -1;
      const made = k * 1.5 > far * 0.75 + 0.2;
      const fresh = made ? clamp(1 - (k * 1.5 - far * 0.75 - 0.2) * 5) : 0;
      if (made && !s.told[i]) {
        s.told[i] = true;
        d.tremble(0.4);
        d.sound?.("stone");
        d.sparks(side * W * mix(0.62, 0.12, far), H * mix(-0.34, 0.3, far), 12, 9, { hue: HUE.bone, size: 1.4 });
      }
      stage.model(
        "mask",
        place(
          [side * W * mix(0.62, 0.12, far), H * mix(-0.34, 0.3, far) + (made ? 0 : Math.sin(d.time * 5 + i) * 0.12), -far * 7],
          [0.15, side * mix(0.7, 0.2, far), made ? side * 0.12 : Math.sin(d.time * 7 + i) * 0.12],
          W * mix(0.4, 0.24, far),
        ),
        { ...PIGMENTS.mask, stone: made ? 1 : 0, flash: fresh, seed: i * 0.21 },
      );
    }
  };

  /** Blades that come down one after the other and stay planted. */
  const blades = (s, k) => {
    const { W, H } = size();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const q = clamp((k * 1.35 - (i / n) * 0.8) / 0.16);
      if (q <= 0) continue;
      const far = 1 - i / (n - 1);
      const [x, y] = [W * [-0.18, 0.62, -0.66, 0.24, -0.4, 0.74, 0][i], H * mix(-0.3, 0.02, far)];
      const big = W * mix(0.62, 0.3, far);
      if (q >= 1 && !s.told[i]) {
        s.told[i] = true;
        d.tremble(0.7);
        d.sound?.("blade");
        d.cut(x, y, Math.PI / 2, H, 0.5, { hue: s.hue, life: 0.3, power: 2 });
        d.sparks(x, y - big * 0.8, 16, 15, { hue: HUE.bone, size: 1.6 });
      }
      stage.model("nova.harpoon", place([x, mix(H * 1.9, y, easeIn(q)), -far * 5], [0.12, 0.5 + i, Math.PI + (i - 3) * 0.07], big), {
        ...s.light,
        tint: [1, 1, 1],
        skin: s.skin,
        flash: 0.4 * (1 - clamp((k * 1.35 - (i / n) * 0.8 - 0.16) * 5)),
        seed: i,
      });
    }
  };

  /** Threads that come from every side and pull tight. snap: from this instant they give way. */
  const threads = (s, k, snap = 2) => {
    const { W, H } = size();
    const tight = easeOut(clamp(k * 2.4));
    const gone = clamp((k - snap) / 0.16);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + 0.13 * Math.sin(i * 7);
      const far = [Math.cos(a) * W * 1.9, Math.sin(a) * H * 1.3];
      const shake = (1 - tight) * 1.2 * Math.sin(i * 3 + d.time * 30) + 0.05 * Math.sin(d.time * 60 + i);
      const near = 0.1 + 0.05 * (i % 3);
      const end = [far[0] * mix(1, near, tight) + shake, H * 0.1 + far[1] * mix(1, near, tight) + shake * 0.5];
      const hue = i % 5 ? HUE.bone : HUE.pale;
      if (gone > 0) {
        const back = easeOut(gone);
        rod(...end.map((v, j) => mix(v, far[j] * 1.2, back)), far[0] * 1.3, far[1] * 1.3, 0.1 * (1 - gone), hue, 1.6, i * 0.2, 0.6);
      } else rod(far[0], far[1], end[0], end[1], 0.045 + 0.05 * tight, hue, 1.2, i * 0.2, i % 2 ? 0.8 : -1);
    }
    if (gone > 0 && !s.told.snap) {
      s.told.snap = true;
      d.strike(3, 1, 2);
      d.tremble(1.4);
      d.sound?.("break");
      d.shock(0, H * 0.1, 2.6, 2);
      d.sparks(0, H * 0.1, 90, 34, { hue: HUE.bone, size: 2.4 });
    }
    // The scissors that wait in the middle.
    const shut = mix(0.75, 0.1, smooth(0.35, 0.75, k));
    for (const side of [1, -1])
      stage.model("suri.blade", place([0, H * 0.1, 1], [0.5, 0, side * shut + Math.PI / 2], W * 0.62), {
        ...s.light,
        skin: s.skin,
        tint: [1, 1, 1],
        ghost: 1,
        seed: side,
      });
  };

  /** The rays of the lighthouse go round, then stop on the camera. */
  const rays = (s, k, all = 0) => {
    const { W, H } = size();
    const a = mix(-2.6, Math.PI / 2, easeOut(clamp(k * 1.25)));
    const y = H * 0.08;
    const n = all ? 8 : 2;
    for (let i = 0; i < n; i++) {
      const way = a + (i / n) * TAU;
      const [c, z] = [Math.cos(way) * H * 1.1, Math.sin(way) * H * 1.1];
      const wide = (all ? 1.1 + 2.4 * k : 1.6 + 1.2 * k) * (0.9 + 0.1 * Math.sin(d.time * 40));
      stage.fx.add(c, y + z, 0.4, H * 1.15, wide, way, 0, FX.trail, 0, s.hue, 2.2, 0.3);
      stage.fx.add(c, y + z, 0.5, H * 1.15, wide * 0.34, way, 0, FX.trail, 0, HUE.bone, 3, 0.6);
    }
    const r = W * (0.5 + 0.9 * k * k);
    stage.fx.add(0, y, 0.6, r * 1.8, r * 1.8, 0, 0, FX.glow, 0, s.hue, 1.8, 0);
    stage.fx.add(0, y, 0.7, r * 0.8, r * 0.8, 0, 0, FX.glow, 0, HUE.bone, 2.6, 0);
    for (let i = 1; i < 4; i++) stage.signs.add(0, y, 0.2, r * 0.45 * i, r * 0.45 * i, 0, 0, SIGN.ring, 0, s.hue, 0.7 / i, 0.012);
  };

  /** One blade for the whole sky: it goes through the picture, and the picture opens. */
  const oneBlade = (s, k) => {
    const { W, H } = size();
    const q = easeIn(clamp((k - 0.12) / 0.42));
    const along = mix(-2.6, 0.12, q);
    const a = 0.62;
    stage.model(
      "nova.harpoon",
      place([Math.sin(-a) * -1 * along * H * 0.9, Math.cos(a) * along * H * 0.9, 2], [0.1, d.time * 2.4 * (1 - q), -a], W * 1.15),
      { ...s.light, skin: s.skin, tint: [1, 1, 1], flash: 0.25 + 0.6 * q },
    );
    if (q >= 1 && !s.told.cut) {
      s.told.cut = true;
      d.strike(3, 1, 2);
      d.tremble(1.6);
      d.sound?.("blade");
      d.sound?.("break");
      for (let i = -3; i < 4; i++)
        d.cut(i * 0.5, 0, Math.PI / 2 - a + i * 0.02, H * 1.5, 0.9 - Math.abs(i) * 0.2, {
          hue: i ? s.hue : HUE.bone,
          life: 0.6,
          power: 2.6,
        });
      Object.assign(d, { shatter: 0.001, shatterAt: [0, 0] });
    }
  };

  /** The eye without a lid: everything it sees turns to stone, the picture included. */
  const lidless = (s, k) => {
    iris(HUE.pale, easeBack(clamp(k * 3)) * 1.3, 0.35 + 0.6 * k, { uPupil: mix(0.14, 0.025, smooth(0.2, 0.6, k)), uReach: 2.2, uHot: 1.5 });
    if (k > 0.5 && !s.told.eye) {
      s.told.eye = true;
      d.strike(3, 1, 0, 1);
      d.tremble(1.5);
      d.sound?.("stone");
      d.shock(0, 0, 3, 1.4);
      for (let i = 0; i < 14; i++) d.lightning(0, 0, any(12, 6), { angle: (i / 14) * TAU, hue: HUE.pale, life: 0.5, wide: 0.24 });
    }
  };

  /** What the pilot is about to drop on the field: closed sky, then bare sky. */
  const VISIONS = {
    ilan: [queue, lidless],
    nova: [blades, oneBlade],
    suri: [threads, (s, k) => threads(s, k, 0.62)],
    watcher: [rays, (s, k) => rays(s, k, 1)],
  };

  // --- Shots ---------------------------------------------------------------------------------------

  /** How a head comes to the camera in each scene: where the frame starts, then where it ends. */
  const FRAMES = {
    eyes: [
      { size: 1.75, x: 0.02, y: 0.03, turn: 0.14, nod: 0.02, roll: 0.09 },
      { size: 2.05, x: -0.02, y: 0.03, turn: 0.04, nod: -0.02, roll: 0.05 },
    ],
    face: [
      { size: 1.02, x: 0.2, y: 0.08, turn: 0.62, nod: 0.24, roll: 0.14 },
      { size: 1.5, x: 0.04, y: 0.12, turn: 0.2, nod: -0.12, roll: 0.05 },
    ],
  };

  /** The name of the power on the glass, once. */
  const title = (s) => {
    if (s.told.title) return;
    s.told.title = true;
    // It leaves with the scene: nothing may cover the shots of the enemies once they move again.
    const left = s.shots.slice(s.i).reduce((sum, [, last]) => sum + last, 0) - s.t;
    d.show?.("ultimate", s.name, { over: s.over, text: s.text, hue: s.colour, last: Math.max(0.95, left + 0.3) });
  };

  /** One shot of each kind. away: the field is out of the picture. */
  const SHOTS = {
    // Nothing, not even music: one heart, and the picture gone.
    black: {
      away: true,
      start: () => d.sound?.("heart"),
      draw: (s, k, look) => Object.assign(look, { fade: 1 - easeOut(clamp(k * 5)) }),
    },
    iris: {
      away: true,
      start(s) {
        d.sound?.(s.star ? "wake" : "gaze");
        d.tremble(0.5);
      },
      draw(s, k, look) {
        const lift = s.brief ? clamp(k * 3) : smooth(0.16, 0.5, k);
        // Before it opens, the lid shivers.
        const shiver = s.brief ? 0 : 0.05 * smooth(0, 0.14, k) * Math.abs(Math.sin(d.time * 26));
        iris(s.star ? s.hue : HUE.pale, Math.max(shiver, easeBack(lift) * 1.15), k, s.star ? s.crust : {});
        if (lift > 0.3 && !s.told.lid) {
          s.told.lid = true;
          d.strike(3, 1);
          d.shock(0, 0, 2.2, 1.6);
          d.tremble(1.1);
        }
        rush(look, 0.55 * smooth(0.5, 1, k), 0.5, 0.52);
      },
    },
    eyes: {
      away: true,
      start(s) {
        actor.say(CAST[s.who].face, "hard", "");
        d.sound?.("lock");
      },
      draw(s, k, look, dt) {
        actor.live(dt, d.time);
        const [a, b] = FRAMES.eyes;
        const q = easeOut(k);
        const lit = smooth(0.12, 0.45, k);
        head(s, Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], q)])), lit);
        if (lit > 0.4 && !s.told.lit) {
          s.told.lit = true;
          d.strike(3);
          d.tremble(0.6);
        }
        Object.assign(look, { back: 0, focus: 1, bars: s.degree === 2 ? 0.2 : 0.14 });
        sky(look, s);
        rush(look, 0.35 * lit);
      },
    },
    face: {
      away: true,
      start(s) {
        // They say the name of the power, all of it.
        actor.say(CAST[s.who].face, "hard", CAST[s.who].visor ? "" : s.name);
        d.sound?.("rise");
      },
      draw(s, k, look, dt) {
        actor.live(dt * 1.5, d.time);
        if (k > 0.42 && !s.told.cry) {
          s.told.cry = true;
          if (!CAST[s.who].visor) actor.say(CAST[s.who].face, "angry", `${s.name} aaa`);
          d.tremble(0.8);
          d.strike(1);
          const { H } = size();
          for (let i = 0; i < 10; i++) d.bit(FX.flame, any(4, -4), -H * any(1.1, 0.7), { w: 1.3, h: 4, vy: any(24, 12), life: any(0.8, 0.4), hue: s.hue, power: 1.5, z: -3, seed: any() }); // prettier-ignore
        }
        const [a, b] = FRAMES.face;
        const q = smooth(0.1, 0.62, k);
        head(s, Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], q)])), smooth(0.36, 0.55, k));
        Object.assign(look, { focus: 1, back: 4 });
        rush(look, 0.75 * smooth(0.4, 0.55, k), 0.5, 0.6);
      },
    },
    // The ship comes up from under the camera, and the sky opens behind it.
    ship: {
      away: true,
      start(s) {
        d.sound?.("open");
        d.tremble(0.7);
        s.side = CAST[s.who].side;
        // The second degree has no sky to show: its name falls on the ship.
        if (s.degree === 2) title(s);
      },
      draw(s, k, look) {
        const { W, H } = size();
        const up = easeOut(clamp(k * 1.5));
        const big = W * mix(0.95, 0.42, up);
        const at = [s.side * W * mix(-0.6, 0, up), H * mix(-1.3, -0.12, up) + k * 0.6];
        hull(s, at, [mix(-0.95, -0.5, up), s.side * mix(1.3, 0.25, up), s.side * mix(-0.5, 0.08, up)], big, smooth(0.4, 0.9, k));
        const open = smooth(0.3, 0.95, k);
        if (open > 0) sky(look, s, easeIn(open));
        if (k > 0.3 && !s.told.wave) {
          s.told.wave = true;
          d.shock(0, 0, 2.6, 1.5);
          for (let i = 0; i < 12; i++) d.lightning(at[0], at[1], any(11, 5), { angle: (i / 12) * TAU, hue: s.hue, life: 0.4, wide: 0.24 });
        }
        rush(look, 0.8 * (1 - k * 0.5), 0.5, 0.42);
      },
    },
    // What holds a star reaches for the ship, which has never been so small.
    limb: {
      away: true,
      start(s) {
        d.sound?.("rise");
        d.tremble(0.6);
        if (s.who) actor.say("nova", "angry", `${s.name} aaa`);
      },
      draw(s, k, look, dt) {
        const { W, H } = size();
        sky(look, s, easeIn(clamp(k * 1.7)), 0.4 + 0.6 * Math.sin(k * Math.PI));
        rush(look, 0.6 * k, 0.5, 0.3);
        if (s.who) {
          // A pilot, not a star: her face, and no more pity in it.
          actor.live(dt * 1.5, d.time);
          const [a, b] = FRAMES.face;
          look.focus = 1;
          return head(s, Object.fromEntries(Object.keys(a).map((n) => [n, mix(a[n], b[n], smooth(0, 0.6, k))])), smooth(0.1, 0.4, k)); // prettier-ignore
        }
        const reach = easeOut(clamp(k * 1.6));
        for (const side of [1, -1])
          stage.model(
            `limb.${s.key}`,
            place(
              [side * W * mix(2, 0.78 - 0.12 * k, reach), H * mix(1.3, 0.2 - 0.12 * k, reach), 1.5],
              [0.3 + 0.2 * Math.sin(d.time * 6), side * 0.5, side * mix(3, 2.5, reach) + 0.06 * Math.sin(d.time * 9)],
              [W * 0.92 * side, W * 0.92, W * 0.92],
            ),
            { ...FLESH[s.key], rim: LIT[s.hue].fill, flash: 0.3 * smooth(0.6, 1, k), seed: side },
          );
        d.exhaust(s.pilot, 0, -H * 0.52, 0.9, 1.2, 0, 0, s.flame);
        d.ship(s.pilot, [0, -H * 0.52, 2], [-0.35, 0.12 * Math.sin(d.time * 4), 0], 0.9, s.light, { form: 1.5, rush: 0, ...s.state });
      },
    },
    // What is about to fall, and its name.
    vision: {
      away: true,
      start(s) {
        title(s);
        d.sound?.("slam");
        d.strike(3, 1);
        d.tremble(1.2);
        d.shock(0, 0, 2, 1.6);
      },
      draw(s, k, look) {
        sky(look, s, 1, Math.sin(k * Math.PI));
        rush(look, 0.35 + 0.4 * k, 0.5, 0.54);
        // The picture never stops coming closer.
        look.camera.zoom = 1 + 0.12 * k;
        look.camera.roll = (s.other ? -1 : 1) * 0.05 * (1 - k);
        if (s.other) figure(s, k);
        if (s.other && s.who) blades(s, k);
        if (!s.other) VISIONS[s.who][s.degree - 3](s, k);
      },
    },
    // The negative of the field, and the camera that comes closer: the last thing before the sky falls.
    last: {
      start(s) {
        title(s);
        d.sound?.("hold");
      },
      draw(s, k, look) {
        const near = easeIn(k);
        Object.assign(look, { void: 1, bars: 0.13, hold: 0 });
        Object.assign(look.camera, { x: s.at[0] * 0.5 * near, y: s.at[1] * 0.4 * near, zoom: 1 + 0.38 * near, roll: 0.06 * near });
        rush(look, 0.25 + 0.6 * near, ...stage.seen(...s.at));
      },
    },
    // Back in front of the enemies, who have not moved.
    field: {
      start(s) {
        s.enter();
        if (s.degree < 3) title(s);
        if (s.other || s.degree > 2) d.strike(1, 2, ...(s.deep ? [0, 1] : []));
      },
      draw(s, k, look) {
        if (s.degree !== 1) return;
        // The first degree is only a wink: the eye of Algol, behind everybody.
        const { W, H } = size();
        const open = easeBack(clamp((k - 0.08) / 0.3)) * (1 - 0.85 * smooth(0.86, 1, k));
        stage.discs.push({
          x: 0,
          y: H * 0.26,
          size: W * 0.92 * mix(0.8, 1, easeOut(k)),
          look: {
            uTint: HUE.pale,
            uOpen: open * 1.15,
            uPupil: mix(0.16, 0.05, smooth(0.35, 0.6, k)),
            uReach: 1.7,
            uHot: 1.25,
            uFade: smooth(0, 0.1, k),
          },
        });
        look.city.shown = 0;
        look.star.power = 0;
        rush(look, 0.45 * smooth(0.3, 0.6, k), 0.5, 0.5);
      },
    },
  };

  /** Puts the effects of the field aside, or brings them back. */
  const leave = (gone) => {
    if (gone && !kept) {
      kept = { bits: d.bits, halves: d.halves, ghosts: d.ghosts, shocks: d.shocks, lamps: d.lamps, gleams: d.gleams };
      Object.assign(d, { bits: [], halves: [], ghosts: [], shocks: [], lamps: [], gleams: [] });
      d.show?.("scene", true);
    } else if (!gone && kept) {
      Object.assign(d, kept);
      kept = null;
    }
  };

  const enter = (s) => {
    const shot = SHOTS[s.shots[s.i][0]];
    leave(!!shot.away);
    shot.start?.(s);
  };

  const c = {
    /** Whether a scene is being played. */
    get on() {
      return !!now;
    },
    /** Whether the field is out of the picture. */
    get away() {
      return !!kept;
    },

    /**
     * Plays a scene. Gives back whether it is the short cut.
     * @param {number | "star" | "sister"} what degree, or the sky of somebody else
     * @param {object} s who, hue, kind of sky, name, law, light of the ship
     * @param {() => void} enter_ what the field shows when it comes back
     * @param {(brief: boolean) => void} after what happens once it is over
     */
    play(what, s, enter_, after) {
      const key = `${s.key}.${what}`;
      const brief = taste.calm || seen.has(key);
      seen.add(key);
      now = { ...s, brief, after, enter: enter_, told: {}, shots: Object.entries(CUTS[what][brief ? 1 : 0]), i: 0, t: 0 };
      d.eye = null;
      enter(now);
      return brief;
    },

    /** Leaves everything as it was, at once. */
    stop() {
      now = null;
      leave(false);
      // The display comes back with the blows, not before: the return to the field is still a picture.
      d.show?.("scene", false);
    },

    /** A new fight: every scene is new again. */
    clear() {
      seen.clear();
      c.stop();
    },

    /** Empties the picture of what belongs to the field, before the effects of the scene are laid on it. */
    wipe() {
      for (const list of [stage.models, stage.faces, stage.discs, stage.smashes]) list.length = 0;
      stage.fx.count = stage.signs.count = 0;
    },

    /**
     * Goes on to the next shot when it is time. Called before anything is drawn.
     * @param {number} dt
     */
    tick(dt) {
      if (!now) return;
      now.t += dt;
      while (now && now.t >= now.shots[now.i][1]) {
        now.t -= now.shots[now.i][1];
        if (++now.i < now.shots.length) enter(now);
        else {
          const { after, brief } = now;
          c.stop();
          after(brief);
        }
      }
    },

    /**
     * Draws the shot of this instant over what the director has prepared.
     * @param {object} look
     * @param {number} dt
     */
    frame(look, dt) {
      if (!now) return;
      const [name, life] = now.shots[now.i];
      const shot = SHOTS[name];
      if (shot.away) {
        const lit = LIT[now.hue];
        const side = CAST[now.who]?.side ?? 1;
        Object.assign(look.camera, { x: d.kick[0] * 0.5, y: d.kick[1] * 0.5, zoom: 1, yaw: 0, pitch: 0 });
        Object.assign(look, {
          realm: null,
          heat: null,
          field: null,
          rear: 0,
          hurt: 0,
          hold: 0,
          void: 0,
          day: 0,
          focus: 0,
          bars: 0.07,
          gaze: null,
        });
        look.key.way = [0.5 * side, -0.62, 0.62];
        look.key.light = lit.key;
        look.fill.way = [-0.85 * side, 0.4, 0.2];
        look.fill.light = lit.fill;
        look.city.shown = 0;
        look.star.power = 0;
        look.speed = [0.5, 0.5, 0];
        look.zoom = 0;
      }
      look.air = c.air(look.air, now.hue, shot.away ? 1 : 0.7);
      shot.draw(now, clamp(now.t / life), look, dt);
    },

    /**
     * The colours of the place, drowned in the ones of the power. The place finds its own again afterwards.
     * @param {Record<string, number[]>} air
     * @param {number} hue
     * @param {number} k
     */
    air(air, hue, k) {
      const { key, fill } = LIT[hue];
      const own = {
        key,
        fill,
        rim: key.map((v) => v * 0.6),
        top: fill.map((v) => v * 0.12),
        low: fill.map((v) => v * 0.5),
        cloud: key.map((v) => v * 0.16),
        wall: fill.map((v) => v * 0.2),
        lamp: key.map((v) => v * 0.8),
        neon: key,
      };
      return Object.fromEntries(Object.entries(air).map(([n, v]) => [n, v.map((x, i) => mix(x, (own[n] ?? v)[i], k))]));
    },
  };
  return c;
}
