/** The Hand, Nova and Betelgeuse: long fights, each one with its own way to teach the constellation. */
import { crown, fan } from "./foes.js";
import { chase, clamp, mix, TAU } from "./math.js";
import { between, orb, say, spawn, threat, toward } from "./world.js";

/** Life, radius and experience of the bosses and of their limbs. */
export const BOSSES = {
  hand: { life: 1900, r: 1.15, xp: 120, size: 1.5, boss: true, title: "La Main" },
  finger: { life: 230, r: 0.62, xp: 12, size: 0.9, share: 0.35, limb: true },
  nova: { life: 1650, r: 0.8, xp: 160, size: 1.1, boss: true, title: "Nova" },
  star: { life: 6400, r: 1.95, xp: 400, size: 2.4, boss: true, title: "Bételgeuse" },
  moon: { life: 125, r: 0.7, xp: 6, size: 0.85, share: 0.24, limb: true },
};

/** Where the fingers leave the palm: position, resting angle, length. Thumb first. */
export const FINGERS = [
  [-1.32, -0.2, 0.85, 0.8],
  [-0.93, 0.85, 0.3, 1],
  [-0.33, 1.05, 0.08, 1.12],
  [0.3, 1.0, -0.12, 1.04],
  [0.9, 0.78, -0.36, 0.84],
];

/**
 * Tip of a finger of the Hand, in the world. The Hand hangs from the sky: its fingers point down.
 * @param {object} h
 * @param {number} i
 * @returns {number[]}
 */
export function fingertip(h, i) {
  const [bx, by, rest, long] = FINGERS[i];
  const open = 1 - 0.55 * h.fist;
  const a = rest * (1 + 0.5 * (1 - h.fist)) + Math.sin(h.t * 1.6 + i) * 0.07;
  const reach = 2.65 * long * open;
  const [lx, ly] = [bx * (1 - 0.25 * h.fist) - Math.sin(a) * reach, by + Math.cos(a) * reach];
  const turn = Math.PI + h.turn;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return [h.x + (lx * c - ly * s), h.y + (lx * s + ly * c)];
}

/** Behaviour of the bosses. */
const ACTS = {
  hand(w, h, dt) {
    h.fist ??= 0;
    if (!h.limbs) {
      h.limbs = FINGERS.map((_, i) => {
        const [x, y] = fingertip(h, i);
        return spawn(w, "finger", x, y, { of: h, i });
      });
      h.state = "wait";
    }
    h.clock += dt * Math.sqrt(w.hard);
    const angry = h.life < h.full * 0.5;
    const go = (state) => Object.assign(h, { state, clock: 0, step: 0 });
    h.fist = chase(h.fist, h.state === "slam" || h.state === "grab" ? 1 : 0, 7, dt);
    if (h.state === "wait") {
      h.x = chase(h.x, Math.sin(h.t * 0.7) * 1.9, 2, dt);
      h.y = chase(h.y, 5.9 + Math.sin(h.t * 1.3) * 0.3, 2.5, dt);
      h.turn = chase(h.turn, Math.sin(h.t * 0.9) * 0.12, 3, dt);
      if (h.clock > (angry ? 1.0 : 1.5)) go(["rain", "slam", "rain", "grab"][(h.turnOf = (h.turnOf ?? -1) + 1) % 4]);
    } else if (h.state === "rain") {
      // Each living finger lets its own thread of shots fall.
      h.x = chase(h.x, Math.sin(h.t * 1.1) * 1.6, 2, dt);
      if (h.clock > 0.17) {
        h.clock = 0;
        h.step++;
        const alive = h.limbs.filter((f) => !f.dead);
        const f = alive.length ? alive[h.step % alive.length] : h;
        const a = -Math.PI / 2 + Math.sin(h.step * 0.55) * 0.5;
        orb(w, f.x, f.y, a, 5.2);
        if (angry) orb(w, f.x, f.y, a + 0.32, 4.4, { shape: 1, r: 0.14 });
        say(w, "tick", { x: f.x, y: f.y });
        if (h.step > (angry ? 24 : 17)) go("wait");
      }
    } else if (h.state === "slam") {
      if (h.step === 0) {
        h.aim = clamp(w.me.x, -3, 3);
        h.x = chase(h.x, h.aim, 5, dt);
        h.y = chase(h.y, 7.4, 4, dt);
        if (h.clock > 0.55) {
          h.step = 1;
          h.clock = 0;
          threat(w, { shape: "line", x: h.x, y: 9, x2: h.x, y2: -4.6, r: 1.45, warn: 0.6, last: 0.22 });
          say(w, "lock", { x: h.x, y: h.y });
        }
      } else if (h.step === 1) {
        h.y += (h.clock < 0.55 ? 1.5 : -58) * dt;
        if (h.y < -1.2) {
          h.y = -1.2;
          h.step = 2;
          h.clock = 0;
          crown(w, { x: h.x, y: -4 }, angry ? 26 : 18, 4.6, between(w, 0, 1));
          if (angry) crown(w, { x: h.x, y: -4 }, 14, 2.9, between(w, 0, 1));
          say(w, "slam", { x: h.x, y: -4 });
        }
      } else if (h.clock > 0.55) {
        h.y = chase(h.y, 5.9, 4, dt);
        if (h.y > 5.2) go("wait");
      }
    } else if (h.state === "grab") {
      if (h.step === 0) {
        h.step = 1;
        h.spots = 0;
      }
      // The fist closes three times on the place of the ship.
      if (h.clock > 0.62 && h.spots < (angry ? 5 : 3)) {
        h.clock = 0;
        h.spots++;
        threat(w, { shape: "circle", x: w.me.x, y: w.me.y, r: 1.5, warn: 0.85, last: 0.16, after: 0.3, claw: true });
      }
      h.x = chase(h.x, 0, 2, dt);
      h.turn = Math.sin(h.t * 22) * 0.05;
      if (h.spots >= (angry ? 5 : 3) && h.clock > 1.2) go("wait");
    }
    for (const f of h.limbs) if (!f.dead) [f.x, f.y] = fingertip(h, f.i);
  },

  finger() {},

  nova(w, n, dt) {
    n.clock += dt * Math.sqrt(w.hard);
    n.state ??= "drift";
    const go = (state) => Object.assign(n, { state, clock: 0, step: 0 });
    const angry = n.life < n.full * 0.5;
    // Alone, she could not be linked: her reflections are also her weakness. They come twice.
    n.split ??= 0;
    if (n.split < 2 && n.life < n.full * [0.88, 0.45][n.split] && !w.foes.some((f) => f.kind === "echo" && !f.dead)) {
      n.split++;
      for (const [x, y] of [
        [-3, 5.6],
        [3, 5.6],
        [-1.7, 2.9],
        [1.7, 2.9],
      ])
        spawn(w, "echo", n.x, n.y, { tx: x, ty: y, of: n, share: 0.4 });
      say(w, "split", { x: n.x, y: n.y });
    }
    if (n.state === "drift") {
      n.tx ??= 0;
      n.x = chase(n.x, n.tx, 4.5, dt);
      n.y = chase(n.y, 5.1 + Math.sin(n.t * 2) * 0.5, 3, dt);
      n.turn = chase(n.turn, clamp((n.tx - n.x) * -0.25, -0.5, 0.5), 8, dt);
      if (n.clock > 0.26) {
        n.clock = 0;
        n.step++;
        fan(w, n, angry ? 3 : 2, 0.36, 6.4, { shape: 1, r: 0.14 });
        if (n.step % 3 === 0) n.tx = between(w, -3.6, 3.6);
        if (n.step >= 9) go(["cuts", "cage", "cuts", "bloom"][(n.turnOf = (n.turnOf ?? -1) + 1) % 4]);
      }
    } else if (n.state === "cuts") {
      // Three announced cuts across the field, then she runs along each of them.
      const count = angry ? 4 : 3;
      if (n.step === 0) {
        n.step = 1;
        n.cuts = Array.from({ length: count }, (_, i) => {
          const a = between(w, -0.55, 0.55) + (i % 2 ? Math.PI : 0);
          const [px, py] = [w.me.x + between(w, -0.8, 0.8), w.me.y + between(w, -0.6, 0.8) + (i === 0 ? 0 : between(w, -1.5, 1.5))];
          return { x: px - Math.cos(a) * 9, y: py - Math.sin(a) * 9, x2: px + Math.cos(a) * 9, y2: py + Math.sin(a) * 9, a };
        });
        n.cuts.forEach((c, i) => threat(w, { shape: "line", ...c, r: 0.42, warn: 0.85 + i * 0.22, last: 0.14, after: 0.2, slash: true }));
        n.away = true;
        say(w, "vanish", { x: n.x, y: n.y });
      }
      const i = Math.floor((n.clock - 0.85) / 0.22);
      if (i >= 0 && i < count) {
        const c = n.cuts[i];
        const k = clamp((n.clock - 0.85 - i * 0.22) / 0.14);
        [n.x, n.y, n.turn] = [mix(c.x, c.x2, k), mix(c.y, c.y2, k), c.a - Math.PI / 2];
      }
      if (n.clock > 0.85 + count * 0.22 + 0.25) {
        Object.assign(n, { away: false, x: clamp(w.me.x * -0.6, -3, 3), y: 8.8, turn: 0 });
        say(w, "appear", { x: n.x, y: 5.2 });
        go("drift");
      }
    } else if (n.state === "cage") {
      // She does to the player what the player does to others: a constellation that closes.
      n.y = chase(n.y, 6, 4, dt);
      if (n.step === 0) {
        n.step = 1;
        n.spots = 0;
      }
      if (n.clock > (n.spots ? 0.95 : 0.2) && n.spots < (angry ? 3 : 2)) {
        n.clock = 0;
        n.spots++;
        const [from, sides] = [between(w, 0, TAU), 5];
        const points = Array.from({ length: sides }, (_, i) => [
          w.me.x + Math.cos(from + (i / sides) * TAU) * 1.9,
          w.me.y + Math.sin(from + (i / sides) * TAU) * 1.9,
        ]);
        threat(w, { shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1.05, last: 0.16, after: 0.25 });
        say(w, "cage", { x: w.me.x, y: w.me.y });
      }
      if (n.clock > 1.5) go("drift");
    } else {
      n.x = chase(n.x, 0, 3, dt);
      n.y = chase(n.y, 4.4, 3, dt);
      n.turn += 9 * dt;
      if (n.clock > 0.11 && n.t > 1) {
        n.clock = 0;
        n.step++;
        for (let i = 0; i < 4; i++) orb(w, n.x, n.y, n.step * 0.23 + (i * TAU) / 4, 4.2, { shape: i % 2 });
        say(w, "tick", { x: n.x, y: n.y });
        if (n.step > (angry ? 34 : 24)) {
          n.turn = 0;
          go("drift");
        }
      }
    }
  },

  star(w, s, dt) {
    s.clock += dt * Math.sqrt(w.hard);
    s.phase ??= 1;
    s.lid ??= 0;
    s.state ??= "wake";
    const share = s.life / s.full;
    const phase = share > 0.66 ? 1 : share > 0.33 ? 2 : 3;
    const go = (state) => Object.assign(s, { state, clock: 0, step: 0 });
    if (phase !== s.phase) {
      s.phase = phase;
      s.moonsAt = 0;
      w.orbs.forEach((o) => say(w, "ash", { x: o.x, y: o.y }));
      w.orbs = [];
      w.zones = [];
      say(w, "phase", { x: s.x, y: s.y, phase });
      go("rest");
    }
    s.x = chase(s.x, Math.sin(s.t * 0.35) * (phase === 3 ? 1.3 : 0.7), 1.5, dt);
    s.y = chase(s.y, 4.9 + Math.sin(s.t * 0.6) * 0.25, 1.5, dt);
    s.look = [clamp((w.me.x - s.x) / 5, -1, 1), clamp((w.me.y - s.y) / 9, -1, 1)];

    // Seven masks turn around the star. Marked together, they open the way to the eclipse.
    // They come out once the eye has opened.
    s.moonsAt ??= 0.7;
    s.moons = (s.moons || []).filter((m) => !m.dead);
    s.spin = (s.spin ?? 0) + dt * (0.42 + 0.12 * phase);
    if (!s.moons.length) {
      s.moonsAt -= dt;
      if (s.moonsAt <= 0) {
        s.moonsAt = 7.5;
        s.moons = Array.from({ length: 7 }, (_, i) => spawn(w, "moon", s.x, s.y, { of: s, i, born: s.t }));
        say(w, "moons", { x: s.x, y: s.y });
      }
    }
    for (const m of s.moons) {
      const a = s.spin + (m.i * TAU) / 7;
      const r = 3.25 * clamp((s.t - m.born) / 0.9) + Math.sin(s.t * 1.4) * 0.18;
      m.x = s.x + Math.cos(a) * Math.min(r, 3.4) * 1.08;
      m.y = s.y + Math.sin(a) * r * 0.86;
    }

    s.shut = s.state === "closed" || s.state === "wake";
    s.lid = chase(s.lid, s.shut ? 0 : 1, 6, dt);
    s.charge = 0;
    const next = () => {
      const list = [
        ["rings", "tears", "closed", "spiral", "gaze"],
        ["gaze", "spiral", "closed", "rings", "gaze", "tears"],
        ["collapse", "gaze", "spiral", "collapse", "tears"],
      ][phase - 1];
      go(list[(s.turnOf = (s.turnOf ?? -1) + 1) % list.length]);
    };
    if (s.state === "wake") {
      if (s.clock > 1.2) next();
    } else if (s.state === "rest") {
      if (s.clock > 1.5) next();
    } else if (s.state === "rings") {
      if (s.clock > (phase > 1 ? 0.72 : 0.9)) {
        s.clock = 0;
        s.gap = (s.gap ?? toward(w, s.x, s.y)) + between(w, -0.55, 0.55);
        s.gap = clamp(s.gap, -Math.PI / 2 - 0.75, -Math.PI / 2 + 0.75);
        crown(w, s, 34, 4.3, 0, { gap: s.gap, wide: phase > 1 ? 0.27 : 0.34 });
        if (++s.step >= 5) go("rest");
      }
    } else if (s.state === "spiral") {
      if (s.clock > 0.085) {
        s.clock = 0;
        s.step++;
        const arms = phase === 1 ? 3 : 4;
        for (let i = 0; i < arms; i++)
          orb(w, s.x, s.y, s.step * 0.137 * (s.turnOf % 2 ? 1 : -1) + (i * TAU) / arms, 3.9, { turn: 0.12 * (s.turnOf % 2 ? 1 : -1) });
        if (s.step % 3 === 0) say(w, "tick", { x: s.x, y: s.y });
        if (s.step > 46) go("rest");
      }
    } else if (s.state === "tears") {
      // Tears rise, then fall in columns.
      if (s.clock > 0.12) {
        s.clock = 0;
        s.step++;
        orb(w, between(w, -4.6, 4.6), 8.6, -Math.PI / 2, 2.2, { fall: 2.6, shape: 1, r: 0.15 });
        if (s.step % 8 === 0) fan(w, s, 5, 0.9, 5.6);
        if (s.step > 40) go("rest");
      }
    } else if (s.state === "closed") {
      // Eyelid down: the masks fire in turn, only a constellation still hurts.
      if (s.clock > 0.3) {
        s.clock = 0;
        s.step++;
        const m = s.moons[s.step % Math.max(1, s.moons.length)];
        if (m) fan(w, m, 1, 0, 5);
        if (s.step > 15 || !s.moons.length) go("rest");
      }
    } else if (s.state === "gaze") {
      // The gaze follows the ship, locks, then burns everything on its line.
      s.charge = clamp(s.clock / 1.1);
      if (s.clock < 0.75) s.aim = toward(w, s.x, s.y);
      if (s.step === 0 && s.clock >= 0.75) {
        s.step = 1;
        const rays = phase === 1 ? [0] : phase === 2 ? [-0.42, 0.42, 0] : [-0.75, -0.36, 0, 0.36, 0.75];
        rays.forEach((d, i) =>
          threat(w, {
            shape: "line",
            x: s.x,
            y: s.y,
            x2: s.x + Math.cos(s.aim + d) * 24,
            y2: s.y + Math.sin(s.aim + d) * 24,
            r: 0.62,
            warn: 0.6 + i * 0.12,
            last: 0.55,
            beam: true,
          }),
        );
        say(w, "lock", { x: s.x, y: s.y });
      }
      if (s.clock > (phase === 3 ? 2.1 : 1.9)) {
        s.volley = (s.volley || 0) + 1;
        if (s.volley % (phase === 1 ? 1 : 2) === 0) go("rest");
        else go("gaze");
      }
    } else {
      // The star falls in on itself: it pulls the ship, then everything bursts.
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
      if (s.clock > 3.6) go("rest");
    }
    if (s.state !== "collapse") w.pull = 0;
  },

  moon() {},
};

/**
 * Lets a boss act for one step.
 * @param {object} w
 * @param {object} f
 * @param {number} dt
 */
export function actBoss(w, f, dt) {
  ACTS[f.kind](w, f, dt);
}
