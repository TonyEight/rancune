/**
 * The seven stars. They share a body, an eyelid and a few old gestures; each one then has its own law.
 *
 * Betelgeuse throws out her own flesh. Antares strikes with a tail. Mira goes out and comes back. Capella
 * weighs: one side of the field or the other. Algol looks, and only her sister's shadow protects from it. The painted sun
 * strikes noon. Vesper knows the player: she closes figures, and calls their own rites by their name.
 */
import { bareStar } from "./bare.js";
import { crown, fan } from "./foes.js";
import { actGiant } from "./giant.js";
import { besiege, horde } from "./horde.js";
import { hold, left } from "./limbs.js";
import { closesIn } from "./skies.js";
import { chase, clamp, TAU } from "./math.js";
import { RITES } from "./rites.js";
import { between, orb, say, spawn, threat, toward } from "./world.js";

/** A limb: its life, the part of each blow that the star feels, and how much faster she acts for each one she has lost. */
export const LIMB = { life: 300, r: 0.51, size: 0.82, share: 0.25, xp: 20, embers: 2, haste: 0.14 };

/** What the stars have in common. */
const STAR = { r: 1.6, size: 1.97, boss: true, star: true, xp: 400, embers: 14 };

/**
 * The stars and what turns around them. acts: gestures of each phase, in order. bound: how many bodies turn
 * around the star, linked to its life.
 */
export const STARS = {
  betelgeuse: {
    ...STAR,
    title: "Bételgeuse",
    life: 5600,
    bound: 7,
    look: "mask",
    acts: [
      ["rings", "tears", "closed", "spiral", "gaze"],
      ["gaze", "spiral", "closed", "rings", "gaze", "tears"],
      ["collapse", "gaze", "spiral", "collapse", "tears"],
    ],
  },
  antares: {
    ...STAR,
    title: "Antarès",
    life: 5900,
    r: 1.31,
    size: 1.64,
    bound: 7,
    look: "vertebra",
    acts: [
      ["lash", "rings", "closed", "lash", "spiral"],
      ["lash", "coil", "closed", "gaze", "lash", "tears"],
      ["coil", "lash", "spiral", "lash", "collapse"],
    ],
  },
  mira: {
    ...STAR,
    title: "Mira",
    life: 6600,
    r: 1.43,
    size: 1.8,
    bound: 5,
    look: "mask",
    acts: [
      ["comet", "gone", "rings", "comet", "gone"],
      ["gone", "comet", "spiral", "gone", "rings"],
      ["comet", "gone", "comet", "gone", "collapse"],
    ],
  },
  capella: {
    ...STAR,
    title: "Capella",
    life: 6000,
    r: 1.23,
    size: 1.56,
    bound: 3,
    look: "sun",
    acts: [
      ["scale", "rings", "bridge", "closed"],
      ["bridge", "scale", "spiral", "closed", "scale"],
      ["scale", "bridge", "scale", "gaze", "collapse"],
    ],
  },
  algol: {
    ...STAR,
    title: "Algol",
    life: 7200,
    bound: 5,
    look: "echo",
    xp: 600,
    acts: [
      ["regard", "rings", "cage", "closed"],
      ["cage", "regard", "spiral", "gaze", "regard"],
      ["regard", "collapse", "cage", "regard", "gaze"],
    ],
  },
  sol: {
    ...STAR,
    title: "Le soleil peint",
    life: 7300,
    bound: 6,
    look: "mask",
    xp: 600,
    acts: [
      ["noon", "rings", "closed", "blot"],
      ["blot", "noon", "tears", "closed", "noon"],
      ["noon", "blot", "collapse", "noon", "spiral"],
    ],
  },
  vesper: {
    ...STAR,
    title: "Vesper",
    life: 8300,
    r: 1.31,
    size: 1.68,
    bound: 6,
    look: "echo",
    xp: 900,
    acts: [
      ["figure", "rings", "closed", "mirror"],
      ["mirror", "figure", "spiral", "closed", "regard"],
      ["figure", "mirror", "regard", "collapse", "mirror"],
    ],
  },
  /** One of the three limbs of a star. It carries an attack: see limbs.js. */
  limb: { ...LIMB, limb: true },
  /** What holds the sky of a star together: see skies.js. */
  knot: { life: 1150, r: 0.6, size: 0.8, xp: 30, embers: 6, touch: false },
  /** What shows between two plates of crust when a star fills the sky: see giant.js. It is linked, never killed. */
  /** Somebody left on a quay of the crossing: see crew.js. */
  stayed: { life: 1e9, r: 0.8, size: 1.2, xp: 0, embers: 0 },
  nerve: { life: 1e9, r: 0.5, size: 0.7, share: 0.9, xp: 0, embers: 0, limb: true, touch: false },
  /** A body bound to a star: mask, vertebra, sting, sun or echo. */
  moon: { life: 125, r: 0.57, xp: 6, size: 0.7, share: 0.24, limb: true, embers: 2 },
};

/**
 * Next gesture of a star.
 * @param {object} s
 * @param {string} state
 */
const go = (s, state) => Object.assign(s, { state, clock: 0, step: 0 });

/** What a star calls between two phases: a horde, her eyelid down, while the player gets the upper hand back. */
const CALLS = {
  betelgeuse: ["rain", "bloom"],
  antares: ["snake", "cross"],
  mira: ["bloom", "rain"],
  capella: ["cross", "wall"],
  algol: ["bloom", "snake"],
  sol: ["wall", "rain"],
  vesper: ["snake", "bloom"],
};

/** Those who stand before each star while she rests. */
const GUARDS = {
  betelgeuse: ["lantern", "pilgrim", "bearer"],
  antares: ["horned", "eel", "weaver"],
  mira: ["bell", "ferrier", "watcher"],
  capella: ["watcher", "thief", "bearer"],
  algol: ["bell", "pilgrim", "eel"],
  sol: ["quill", "bearer", "bell"],
  vesper: ["quill", "watcher", "ferrier"],
};

/** Seconds that a star may stay behind her horde. */
const BEHIND = 17;

/** Who comes with the hordes of the stars, and for how long. */
const GUARD = { last: 15, at: 4 };

/** Gestures. Each one ends by a moment of rest, except those that chain by themselves. */
const ACTS = {
  wake(w, s) {
    if (s.clock > 1.2) s.next();
  },
  rest(w, s) {
    if (s.clock > 1.5) s.next();
  },
  // Between two phases, she draws back and sends a horde. The third act of the fight starts when it has fallen.
  call(w, s, dt) {
    if (s.step === 0) {
      s.step = 1;
      s.called = { t: 0 };
      const path = CALLS[s.kind][s.phase - 2];
      horde(path, path === "wall" ? 36 : 26 + 2 * Math.min(w.night, 6))(w);
    }
    s.called.t += dt;
    besiege(w, s.called, { ...GUARD, kinds: GUARDS[s.kind] }, dt);
    if (s.clock > GUARD.last && (s.clock > BEHIND || !w.foes.some((f) => !f.dead && !f.boss && !f.limb && f.kind !== "soul")))
      go(s, "rest");
  },
  rings(w, s) {
    if (s.clock < (s.phase > 1 ? 0.72 : 0.9)) return;
    s.clock = 0;
    s.gap = clamp((s.gap ?? toward(w, s.x, s.y)) + between(w, -0.55, 0.55), -Math.PI / 2 - 0.75, -Math.PI / 2 + 0.75);
    crown(w, s, 34, 4.3, 0, { gap: s.gap, wide: s.phase > 1 ? 0.27 : 0.34 });
    if (++s.step >= 5) go(s, "rest");
  },
  spiral(w, s) {
    if (s.clock < 0.085) return;
    s.clock = 0;
    s.step++;
    const [arms, way] = [s.phase === 1 ? 3 : 4, s.turnOf % 2 ? 1 : -1];
    for (let i = 0; i < arms; i++) orb(w, s.x, s.y, s.step * 0.137 * way + (i * TAU) / arms, 3.9, { turn: 0.12 * way });
    if (s.step % 3 === 0) say(w, "tick", { x: s.x, y: s.y });
    if (s.step > 46) go(s, "rest");
  },
  // Tears rise, then fall in columns.
  tears(w, s) {
    if (s.clock < 0.12) return;
    s.clock = 0;
    s.step++;
    orb(w, between(w, -4.6, 4.6), 8.6, -Math.PI / 2, 2.2, { fall: 2.6, shape: 1, r: 0.15 });
    if (s.step % 8 === 0) fan(w, s, 5, 0.9, 5.6);
    if (s.step > 40) go(s, "rest");
  },
  // Eyelid down: the bodies around fire in turn, only a constellation or a rite still hurts.
  closed(w, s) {
    if (s.clock < 0.3) return;
    s.clock = 0;
    s.step++;
    const m = s.moons[s.step % Math.max(1, s.moons.length)];
    if (m) fan(w, m, 1, 0, 5);
    if (s.step > 15 || !s.moons.length) go(s, "rest");
  },
  // The gaze follows the ship, locks, then burns everything on its line.
  gaze(w, s) {
    s.charge = clamp(s.clock / 1.1);
    if (s.clock < 0.75) s.aim = toward(w, s.x, s.y);
    if (s.step === 0 && s.clock >= 0.75) {
      s.step = 1;
      const rays = [[0], [-0.42, 0.42, 0], [-0.75, -0.36, 0, 0.36, 0.75]][s.phase - 1];
      rays.forEach((d, i) => beam(w, s, s.aim + d, 0.62, 0.6 + i * 0.12, 0.55));
      say(w, "lock", { x: s.x, y: s.y });
    }
    if (s.clock < (s.phase === 3 ? 2.1 : 1.9)) return;
    s.volley = (s.volley || 0) + 1;
    go(s, s.volley % (s.phase === 1 ? 1 : 2) === 0 ? "rest" : "gaze");
  },
  // The star falls in on itself: it pulls the ship, then everything bursts.
  collapse(w, s) {
    w.pull = s.clock < 2.1 ? 2.6 : 0;
    s.charge = clamp(s.clock / 2.1);
    if (s.step === 0) {
      s.step = 1;
      say(w, "collapse", { x: s.x, y: s.y });
    }
    if (s.clock > 2.1 && s.step === 1) {
      s.step = 2;
      const gap = toward(w, s.x, s.y);
      for (let k = 0; k < 4; k++) crown(w, s, 30, 3 + k * 1.05, k * 0.07, { gap: gap + (k - 1.5) * 0.24, wide: 0.3 });
      say(w, "burst", { x: s.x, y: s.y });
    }
    if (s.clock > 3.6) go(s, "rest");
  },

  // Antares: the tail rises, aims, strikes. Two, three, then four times.
  lash(w, s) {
    const tip = s.moons.find((m) => m.tip);
    const [from, strikes] = [tip ?? s, s.phase + 1];
    if (s.step === 0) {
      s.step = 1;
      s.hits = (s.hits || 0) + 1;
      s.whip = null;
      s.coilOf = [clamp(w.me.x * -0.7, -3.4, 3.4), 6.6];
    }
    if (s.step === 1 && s.clock > 0.5) {
      s.step = 2;
      s.aim = toward(w, from.x, from.y);
      s.goal = [w.me.x + Math.cos(s.aim) * 1.2, w.me.y + Math.sin(s.aim) * 1.2];
      threat(w, {
        by: s.id,
        shape: "line",
        x: from.x,
        y: from.y,
        x2: s.goal[0],
        y2: s.goal[1],
        r: 0.55,
        warn: 0.55,
        last: 0.16,
        slash: true,
      });
      threat(w, { by: s.id, shape: "circle", x: s.goal[0], y: s.goal[1], r: 1.15, warn: 0.55, last: 0.16, claw: true });
      say(w, "lock", { x: from.x, y: from.y });
    }
    if (s.step === 2 && s.clock > 1.02) {
      s.step = 3;
      s.whip = s.goal;
      crown(w, { x: s.goal[0], y: s.goal[1] }, s.phase > 1 ? 14 : 10, 2.7, between(w, 0, 1), { more: { push: 0.35 } });
    }
    if (s.clock > 1.45) {
      s.whip = null;
      go(s, s.hits % strikes === 0 ? "rest" : "lash");
    }
  },
  // Antares: a ring of venom closes around the ship, with one way out.
  coil(w, s) {
    if (s.step >= s.phase + 1) return void (s.clock > 1.2 && go(s, "rest"));
    if (s.clock < (s.step ? 1.25 : 0.4)) return;
    s.clock = 0;
    s.step++;
    const [gap, n] = [between(w, 0, TAU), 26];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.5) continue;
      orb(w, w.me.x + Math.cos(a) * 3.6, w.me.y + Math.sin(a) * 3.6, a + Math.PI, 0.5, { push: 1.15, life: 2.6 });
    }
    say(w, "cage", { x: w.me.x, y: w.me.y });
  },

  // Mira: she crosses the sky, and her tail falls as a curtain with a door in it.
  comet(w, s, dt) {
    if (s.step === 0) {
      s.step = 1;
      s.side = Math.sign(s.x) || 1;
      s.door = between(w, -2.6, 2.6);
      say(w, "lock", { x: s.x, y: s.y });
    }
    if (s.clock < 0.7) return void (s.x = chase(s.x, s.side * 3.6, 4, dt));
    s.free = true;
    s.x -= s.side * 5 * dt;
    s.trail = (s.trail || 0) + dt;
    if (s.trail > 0.075) {
      s.trail = 0;
      if (Math.abs(s.x - s.door) > 0.95)
        orb(w, s.x + between(w, -0.2, 0.2), s.y - 0.5, -Math.PI / 2 + s.side * 0.12, 3.1, { fall: 0.7, r: 0.16 });
      if (s.phase > 1 && Math.abs(s.x + s.door) > 1.1)
        orb(w, s.x, s.y + 0.4, -Math.PI / 2 - s.side * 0.2, 1.9, { fall: 0.5, shape: 1, r: 0.14 });
    }
    if (Math.abs(s.x) < 3.8 || Math.sign(s.x) === s.side) return;
    s.passes = (s.passes || 0) + 1;
    go(s, s.passes % (s.phase + 1) ? "comet" : "rest");
  },
  // Mira goes out. What she wept keeps falling, and she lights up again somewhere else.
  gone(w, s, dt) {
    s.hidden = clamp(s.clock < 2.6 ? s.clock * 2.4 : (3.2 - s.clock) * 1.8);
    s.away = s.hidden > 0.55;
    if (s.step === 0) {
      s.step = 1;
      say(w, "vanish", { x: s.x, y: s.y });
    }
    s.trail = (s.trail || 0) + dt;
    if (s.away && s.trail > 0.16 / Math.sqrt(s.phase)) {
      s.trail = 0;
      orb(w, between(w, -4.4, 4.4), 8.8, -Math.PI / 2 + between(w, -0.2, 0.2), 3.4, { shape: 1, r: 0.14 });
    }
    if (s.clock > 1.4 && s.step === 1) {
      s.step = 2;
      s.x = clamp(-w.me.x, -2.8, 2.8);
    }
    if (s.clock < 3.2) return;
    s.hidden = 0;
    s.away = false;
    crown(w, s, 28, 4.6, between(w, 0, 1), { gap: toward(w, s.x, s.y) + 0.5, wide: 0.42 });
    say(w, "burst", { x: s.x, y: s.y });
    go(s, "rest");
  },

  // Capella: one side of the field pays, then the other. The middle is never safe for long.
  scale(w, s) {
    const count = s.phase + 2;
    if (s.step >= count) return void (s.clock > 1.1 && go(s, "rest"));
    if (s.clock < (s.step ? 0.95 : 0.25)) return;
    s.clock = 0;
    s.pan = s.step === 0 ? Math.sign(w.me.x) || 1 : -s.pan;
    if (s.step && between(w, 0, 1) < 0.25) s.pan *= -1;
    s.step++;
    threat(w, { by: s.id, shape: "line", x: s.pan * 2.5, y: 9.5, x2: s.pan * 2.5, y2: -9.5, r: 2.35, warn: 0.95, last: 0.2, scale: true });
    fan(w, { x: -s.pan * 2.6, y: s.y + 1 }, s.phase + 1, 0.5, 4.4);
    say(w, "scale", { side: s.pan });
  },
  // Capella: her suns stretch bridges of light that turn around her.
  bridge(w, s) {
    if (s.step === 0) s.way = between(w, 0, 1) < 0.5 ? 1 : -1;
    const count = 5 + s.phase;
    if (s.step >= count) return void (s.clock > 1.2 && go(s, "rest"));
    if (s.clock < 0.42) return;
    s.clock = 0;
    const a = -Math.PI / 2 + s.way * (-0.85 + (1.7 * s.step) / (count - 1));
    beam(w, s, a, 0.4, 0.75, 0.34);
    if (s.phase > 1) beam(w, s, -Math.PI - a, 0.4, 0.75, 0.34);
    s.step++;
    say(w, "tick", { x: s.x, y: s.y });
  },

  // Algol opens wide. Everything she sees burns, except in the shadow of the sister she ate.
  regard(w, s) {
    s.charge = clamp(s.clock / 1.9);
    if (s.step === 0) {
      s.step = 1;
      const n = s.phase === 1 ? 2 : 1;
      const safe = Array.from({ length: n }, (_, i) => {
        const x = clamp(w.me.x + (i ? -1 : 1) * (Math.sign(-w.me.x) || 1) * between(w, 2.2, 3.8), -3.8, 3.8);
        return [x, clamp(w.me.y + between(w, -1.4, 2.6), -7, -0.5), 1.35 - 0.1 * s.phase];
      });
      s.shade = safe;
      threat(w, { by: s.id, shape: "gaze", safe, x: s.x, y: s.y, warn: 1.9, last: 0.35, after: 0.3 });
      say(w, "regard", { x: s.x, y: s.y, safe });
    }
    if (s.clock < 2.7) return;
    s.looks = (s.looks || 0) + 1;
    go(s, s.phase === 3 && s.looks % 2 ? "regard" : "rest");
  },
  // Algol draws around the ship the figure she was taught.
  cage(w, s) {
    if (s.step >= s.phase + 1) return void (s.clock > 1.4 && go(s, "rest"));
    if (s.clock < (s.step ? 0.85 : 0.3)) return;
    s.clock = 0;
    s.step++;
    const [from, sides] = [between(w, 0, TAU), 5];
    const points = Array.from({ length: sides }, (_, i) => [
      w.me.x + Math.cos(from + (i / sides) * TAU) * 1.9,
      w.me.y + Math.sin(from + (i / sides) * TAU) * 1.9,
    ]);
    threat(w, { by: s.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1.05, last: 0.16, after: 0.25 });
    fan(w, s, 3 + s.phase, 1.2, 4.2);
    say(w, "cage", { x: w.me.x, y: w.me.y });
  },
};

/** Gestures of the painted sun and of Vesper. */
Object.assign(ACTS, {
  // Noon strikes: rays all around, then the same ones shifted by half a step.
  noon(w, s) {
    const strikes = 3 + s.phase;
    s.charge = clamp(s.clock / 0.8);
    if (s.step >= strikes) return void (s.clock > 1.2 && go(s, "rest"));
    if (s.clock < (s.step ? 0.85 : 0.3)) return;
    s.clock = 0;
    const rays = 9 + s.phase;
    const from = (s.step % 2 ? 0.5 : 0) * (TAU / rays) - Math.PI / 2;
    for (let i = 0; i < rays; i++) {
      const a = from + (i / rays) * TAU;
      if (Math.sin(a) < 0.2) beam(w, s, a, 0.36, 0.8, 0.26);
    }
    s.step++;
    say(w, "lock", { x: s.x, y: s.y });
  },
  // The sky drips where the ship stands: stay, and the stain takes it.
  blot(w, s) {
    const drops = 6 + s.phase * 2;
    if (s.step >= drops) return void (s.clock > 1.2 && go(s, "rest"));
    if (s.clock < 0.42) return;
    s.clock = 0;
    s.step++;
    threat(w, { by: s.id, shape: "circle", x: w.me.x, y: w.me.y, r: 1 + 0.12 * s.phase, warn: 0.95, last: 0.7, after: 0.3, claw: true });
    if (s.step % 3 === 0) crown(w, { x: w.me.x * -0.8, y: 6.4 }, 10 + 2 * s.phase, 3.1, between(w, 0, 1));
    say(w, "tick", { x: s.x, y: s.y });
  },

  // Vesper closes three marks around the ship, then five, then seven.
  figure(w, s) {
    if (s.step >= Math.min(3, s.phase + 1)) return void (s.clock > 1.4 && go(s, "rest"));
    if (s.clock < (s.step ? 1 : 0.3)) return;
    s.clock = 0;
    const sides = [3, 5, 7][s.step];
    const [from, r] = [between(w, 0, TAU), 1.7 + 0.45 * s.step];
    const points = Array.from({ length: sides }, (_, i) => [
      w.me.x + Math.cos(from + (i / sides) * TAU) * r,
      w.me.y + Math.sin(from + (i / sides) * TAU) * r,
    ]);
    threat(w, { by: s.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1.1 + 0.12 * s.step, last: 0.16, after: 0.25 });
    fan(w, s, 3 + s.phase, 1.1, 4.4);
    s.step++;
    say(w, "cage", { x: w.me.x, y: w.me.y });
  },
  // Vesper casts what the player wears. Each colour of rite has its own answer.
  mirror(w, s) {
    if (s.step === 0) {
      s.step = 1;
      s.calls = (s.calls ?? -1) + 1;
      const worn = w.rites.length ? w.rites : [{ id: "witness" }, { id: "swarm" }];
      s.rite = worn[s.calls % worn.length].id;
      say(w, "mirror", { id: s.rite, x: s.x, y: s.y });
    }
    s.charge = clamp(s.clock / 0.9);
    if (s.clock < 0.9) return;
    const k = s.step++;
    const { hue } = RITES[s.rite];
    if (hue === "red") {
      // A hand, a sting, a call: something crosses the field, three times.
      if (k % 26 === 1 && k < 80) {
        const a = between(w, -0.5, 0.5);
        const [x, y] = [w.me.x, w.me.y];
        const [c, d] = [Math.cos(a) * 10, Math.sin(a) * 10];
        threat(w, {
          by: s.id,
          shape: "line",
          x: x - c,
          y: y - d,
          x2: x + c,
          y2: y + d,
          r: 0.5,
          warn: 0.75,
          last: 0.16,
          after: 0.2,
          slash: true,
        });
      }
    } else if (hue === "pale") {
      // Needles that turn toward the ship.
      if (k % 5 === 1 && k < 70)
        for (const side of [-1, 1]) {
          const from = { x: side * 4.6, y: 6 - (k / 70) * 6 };
          orb(w, from.x, from.y, toward(w, from.x, from.y) + side * 0.25, 4.6, { shape: 1, r: 0.14, turn: side * -0.18 });
        }
    } else if (hue === "gold") {
      if (k % 22 === 1 && k < 80) for (const d of [-0.5, 0, 0.5]) beam(w, s, toward(w, s.x, s.y) + d, 0.42, 0.75, 0.3);
    } else if (hue === "violet") {
      // A ring closes around the ship, with one way out.
      if (k === 1 || k === 50) {
        const gap = between(w, 0, TAU);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU;
          if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.55) continue;
          orb(w, w.me.x + Math.cos(a) * 3.6, w.me.y + Math.sin(a) * 3.6, a + Math.PI, 0.5, { push: 1.1, life: 2.6 });
        }
      }
    } else if (k % 18 === 1 && k < 80) crown(w, s, 24, 3.4 + k * 0.02, k * 0.11, { gap: toward(w, s.x, s.y) + (k % 36 < 18 ? 0.4 : -0.4) });
    if (s.clock > 2.9) go(s, "rest");
  },
});

/**
 * Announces a beam of light.
 * @param {object} w
 * @param {object} s the star it comes from
 * @param {number} a
 * @param {number} r
 * @param {number} warn
 * @param {number} last
 */
function beam(w, s, a, r, warn, last) {
  const { x, y } = s;
  threat(w, { by: s.id, shape: "line", x, y, x2: x + Math.cos(a) * 24, y2: y + Math.sin(a) * 24, r, warn, last, beam: true });
}

/** Where the bodies bound to each star stand. grown: from 0 to 1 while they come out. */
const ORBITS = {
  ring(w, s, m, grown) {
    const a = s.spin + (m.i * TAU) / m.of_;
    const r = 3.25 * grown + Math.sin(s.t * 1.4) * 0.18;
    return [s.x + Math.cos(a) * Math.min(r, 3.4) * 1.08, s.y + Math.sin(a) * r * 0.86];
  },
  // A tail of seven bones, from the star to the sting.
  tail(w, s, m, grown) {
    const rest = [s.x + Math.sin(s.t * 0.9) * 3.1, s.y - 0.4 + Math.cos(s.t * 1.3) * 1.1];
    const to = s.whip ?? (s.state === "lash" && s.coilOf ? s.coilOf : rest);
    s.tipAt ??= [s.x, s.y];
    if (m.tip) {
      const k = s.whip ? 0.42 : 0.07;
      s.tipAt = [s.tipAt[0] + (to[0] - s.tipAt[0]) * k, s.tipAt[1] + (to[1] - s.tipAt[1]) * k];
    }
    const k = ((m.i + 1) / m.of_) * grown;
    const bow = Math.sin(k * Math.PI) * (s.whip ? 0.4 : 1.7);
    const side = Math.sign(s.tipAt[0] - s.x) || 1;
    return [s.x + (s.tipAt[0] - s.x) * k + side * bow * 0.7, s.y + (s.tipAt[1] - s.y) * k + bow];
  },
  // Two pairs: Capella and one sun, then the two others, further out.
  pairs(w, s, m, grown) {
    const far = m.i === 0 ? 2.35 : 3.5;
    const a = m.i === 0 ? s.spin * 2.2 : s.spin + Math.PI * 0.5 + (m.i === 1 ? -0.42 : 0.42);
    return [s.x + Math.cos(a) * far * grown, s.y + Math.sin(a) * far * 0.8 * grown];
  },
};

/**
 * Lets a star act for one step.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 */
export function actStar(w, s, dt) {
  if (["moon", "limb", "knot", "nerve"].includes(s.kind)) return;
  const law = STARS[s.kind];
  s.clock += dt * Math.sqrt(w.hard) * (s.fury ?? 1);
  s.phase ??= 1;
  s.lid ??= 0;
  s.state ??= "wake";
  s.next ??= () => {
    const list = left(s, law.acts[s.phase - 1]);
    go(s, list[(s.turnOf = (s.turnOf ?? -1) + 1) % list.length]);
  };
  const share = s.life / s.full;
  const phase = share > 0.66 ? 1 : share > 0.33 ? 2 : 3;
  const calm = !["wake", "call"].includes(s.state) && phase === s.phase;
  const under = calm && closesIn(w, s);
  if (phase !== s.phase && !w.sky) {
    Object.assign(s, { phase, moonsAt: 0, hidden: 0, away: false, whip: null, free: false });
    w.orbs.forEach((o) => say(w, "ash", { x: o.x, y: o.y }));
    w.orbs = [];
    w.zones = [];
    say(w, "phase", { x: s.x, y: s.y, phase });
    // A phase is an act: a life falls, and a defeat starts again from here.
    if (!w.script.brief) {
      w.act = phase - 1;
      w.stand = w.me.lives;
      w.gift = { x: between(w, -2.6, 2.6), y: 4.5, t: 0 };
    }
    go(s, w.script.brief ? "rest" : "call");
  }
  // The last act: she fills the sky.
  if (s.phase === 3 && !under && !w.sky && !["wake", "call"].includes(s.state)) return actGiant(w, s, dt);
  const naked = s.lost?.length === 3 && s.state !== "call" && !under && !w.sky;
  if (naked) s.free = true;
  if (!s.free) s.x = chase(s.x, Math.sin(s.t * 0.35) * (phase === 3 ? 1.3 : 0.7), 1.5, dt);
  s.free = false;
  if (!naked) s.y = chase(s.y, (s.state === "call" ? 6.2 : 4.9) + Math.sin(s.t * 0.6) * 0.25, 1.5, dt);
  s.look_ = [clamp((w.me.x - s.x) / 5, -1, 1), clamp((w.me.y - s.y) / 9, -1, 1)];

  // The bodies around open the way to the great constellations. They come back a while after the last one falls.
  s.moonsAt ??= 0.7;
  s.moons = (s.moons || []).filter((m) => !m.dead);
  s.spin = (s.spin ?? 0) + dt * (0.42 + 0.12 * phase);
  if (!s.moons.length && !s.away) {
    s.moonsAt -= dt;
    if (s.moonsAt <= 0) {
      s.moonsAt = 7.5;
      s.tipAt = undefined;
      s.moons = Array.from({ length: law.bound }, (_, i) => {
        const tip = law.look === "vertebra" && i === law.bound - 1;
        const more = law.look === "sun" ? { life: 420 * w.hard, r: 0.85, share: 0.5 } : {};
        return spawn(w, "moon", s.x, s.y, { of: s, i, of_: law.bound, born: s.t, look: tip ? "sting" : law.look, tip, ...more });
      });
      say(w, "moons", { x: s.x, y: s.y, look: law.look });
    }
  }
  const orbit = ORBITS[{ vertebra: "tail", sun: "pairs" }[law.look] ?? "ring"];
  // The sting moves first: the rest of the tail follows it.
  for (const m of [...s.moons].reverse()) {
    const [x, y] = orbit(w, s, m, clamp((s.t - m.born) / 0.9));
    m.turn = law.look === "vertebra" ? Math.atan2(y - m.y || 0.01, x - m.x || 0.01) : 0;
    [m.x, m.y, m.away] = [x, y, !!s.away];
  }

  hold(w, s, dt);

  s.shut = ["closed", "wake", "call", "sky"].includes(s.state);
  s.lid = chase(s.lid, s.shut ? 0 : 1, 6, dt);
  s.charge = 0;
  if (s.state !== "collapse") w.pull = 0;
  if (naked) return bareStar(w, s, dt);
  if (s.state !== "sky") ACTS[s.state](w, s, dt);
}
