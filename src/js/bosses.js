/** The Hand, Nova and the shade: three duels, each with its own way to teach the constellation. The stars are in stars.js. */
import { crown, fan } from "./foes.js";
import { chase, clamp, mix, TAU } from "./math.js";
import { closesIn } from "./skies.js";
import { between, orb, say, spawn, threat, toward } from "./world.js";

/** Life, radius and experience of the bosses and of their limbs. */
export const BOSSES = {
  hand: { life: 1900, r: 0.94, xp: 120, embers: 14, size: 1.23, boss: true, title: "La Main" },
  finger: { life: 230, r: 0.52, xp: 12, size: 0.74, share: 0.35, limb: true, embers: 3 },
  nova: { life: 1390, r: 0.68, xp: 160, embers: 14, size: 0.9, boss: true, title: "Nova" },
  shade: { life: 1950, r: 0.68, xp: 220, embers: 14, size: 0.82, boss: true, title: "Ton ombre" },
};

/** Where the fingers leave the palm: position, resting angle, length. Thumb first. */
export const FINGERS = [
  [-1.08, -0.16, 0.85, 0.8],
  [-0.76, 0.7, 0.3, 1],
  [-0.27, 0.86, 0.08, 1.12],
  [0.25, 0.82, -0.12, 1.04],
  [0.74, 0.64, -0.36, 0.84],
];

/** Length of a stretched finger, for a length of 1. */
export const STRETCH = 2.17;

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
  const reach = STRETCH * long * open;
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
          threat(w, { by: h.id, shape: "line", x: h.x, y: 9, x2: h.x, y2: -4.6, r: 1.45, warn: 0.6, last: 0.22 });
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
        threat(w, { by: h.id, shape: "circle", x: w.me.x, y: w.me.y, r: 1.5, warn: 0.85, last: 0.16, after: 0.3, claw: true });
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
    // Her own sky, once: the first time that a pilot opens one in front of the player.
    if (["drift", "sky"].includes(n.state) && closesIn(w, n)) {
      n.shut = true;
      n.x = chase(n.x, 0, 2, dt);
      n.y = chase(n.y, 5.6 + Math.sin(n.t * 1.4) * 0.3, 2.5, dt);
      return;
    }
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
        n.cuts.forEach((c, i) =>
          threat(w, { by: n.id, shape: "line", ...c, r: 0.42, warn: 0.85 + i * 0.22, last: 0.14, after: 0.2, slash: true }),
        );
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
        threat(w, { by: n.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1.05, last: 0.16, after: 0.25 });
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
};

/**
 * The shade of the player. It answers gesture for gesture: where the ship goes, how it fires, when it strikes.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 */
ACTS.shade = (w, s, dt) => {
  s.clock += dt * Math.sqrt(w.hard);
  s.split ??= 0;
  s.struck ??= w.tally.strikes;
  s.crossed ??= 0;
  const angry = s.life < s.full * 0.5;
  // Its own reflections are what lets a constellation close on it.
  if (s.split < 3 && s.life < s.full * [0.9, 0.6, 0.3][s.split] && !w.foes.some((f) => f.kind === "echo" && !f.dead)) {
    s.split++;
    for (const [x, y] of [
      [-3.2, 5.4],
      [3.2, 5.4],
      [-1.8, 3.2],
      [1.8, 3.2],
    ])
      spawn(w, "echo", s.x, s.y, { tx: x, ty: y, of: s, share: 0.4 });
    say(w, "split", { x: s.x, y: s.y });
  }
  // Every constellation of the player is given back, a moment later, with one side more.
  if (w.tally.strikes > s.struck) {
    s.struck = w.tally.strikes;
    s.back = 0.7;
  }
  if (s.back > 0 && (s.back -= dt) <= 0) {
    const [from, sides] = [between(w, 0, TAU), angry ? 6 : 5];
    const points = Array.from({ length: sides }, (_, i) => [
      w.me.x + Math.cos(from + (i / sides) * TAU) * 2,
      w.me.y + Math.sin(from + (i / sides) * TAU) * 2,
    ]);
    threat(w, { by: s.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1.05, last: 0.16, after: 0.25 });
    say(w, "cage", { x: w.me.x, y: w.me.y });
  }
  // A breakthrough is answered by a cut across the way.
  if (w.me.dash > 0.2 && s.crossed <= 0) {
    s.crossed = 2.4;
    const a = toward(w, s.x, s.y);
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    threat(w, {
      by: s.id,
      shape: "line",
      x: s.x,
      y: s.y,
      x2: s.x + cos * 20,
      y2: s.y + sin * 20,
      r: 0.42,
      warn: 0.85,
      last: 0.14,
      slash: true,
    });
    say(w, "lock", { x: s.x, y: s.y });
  }
  s.crossed -= dt;
  const was = s.x;
  s.x = chase(s.x, w.me.x * (angry ? 1 : -1), 5, dt);
  s.y = chase(s.y, clamp(-w.me.y * 0.9, 3, 6.6), 3.4, dt);
  s.turn = chase(s.turn, clamp((s.x - was) / dt / 16, -0.6, 0.6), 7, dt);
  if (s.t < 1.2 || s.clock < (angry ? 0.24 : 0.32)) return;
  s.clock = 0;
  s.count = (s.count || 0) + 1;
  // It breathes, so that there is a moment to come closer.
  if (s.count % 14 > 9) return;
  for (const x of [-0.24, 0.24]) orb(w, s.x + x, s.y - 1, -Math.PI / 2 + x * 0.3, 7, { shape: 1, r: 0.14 });
  if (s.count % 14 === 9) crown(w, s, angry ? 20 : 14, 3.2, between(w, 0, 1));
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
