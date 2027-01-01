/**
 * The drowned crew: six enemies that each ask for another answer than shooting straight ahead.
 *
 * The door of a bearer must be broken, a thief caught, a ferrier interrupted, a shoal linked, an eel awaited, and two
 * moored ones brought down together. Same contract as foes.js: act(world, enemy, seconds).
 */
import { scatter } from "./boosts.js";
import { crown, fan } from "./foes.js";
import { chase, clamp, TAU } from "./math.js";
import { pry } from "./counter.js";
import { between, guarded, orb, say, spawn, threat, toward } from "./world.js";

/** Embers that fill the net of a thief, then seconds after which it leaves with what it has. */
export const NET = { full: 9, wait: 12 };

/** Members under which a shoal gives up, and how much of a blow each one passes on to the others. */
export const SHOAL = { min: 4, share: 0.55 };

/** Seconds between the fall of two moored ones for them to count as fallen together. */
export const TOGETHER = 3.5;

/** Enemies that a ferrier can bring back. */
const RAISED = ["mask", "horned", "watcher", "lantern", "bearer", "thief", "weaver", "bell", "pilgrim", "quill"];

/** How many times it can do it. */
const CALLS = 3;

/**
 * Remembers who fell, for the ferrier.
 * @param {object} w
 * @param {object} f
 */
export function bury(w, f) {
  if (f.raised || f.elite || !RAISED.includes(f.kind)) return;
  w.fallen.push({ kind: f.kind, x: clamp(f.x, -3.8, 3.8), y: clamp(f.y, 2.6, 7) });
  if (w.fallen.length > 4) w.fallen.shift();
}

/**
 * Breaks the rush of a whole shoal, or the pull of two moored ones: they had one attack for all. A thief lets go
 * of its net.
 * @param {object} w
 * @param {object} f the one that was hit
 */
export function loosen(w, f) {
  if (f.school) {
    const ids = w.foes.filter((o) => o.school === f.school).map((o) => (((o.charge = 0), (o.rush = false)), o.id));
    Object.assign(f.school, { state: "drift", clock: 0 });
    w.zones = w.zones.filter((z) => !ids.includes(z.by));
  }
  if (f.sack) {
    scatter(w, { x: f.x, y: f.y, embers: 0, sack: f.sack }, "cut");
    f.sack = 0;
  }
  if (!f.mate) return;
  Object.assign(f.mate, { state: "", clock: 0, charge: 0 });
  w.zones = w.zones.filter((z) => z.by !== f.mate.id);
}

/**
 * Moves a shoal: it drifts, gathers, then dives on the ship all together. Its first member does it for all.
 * @param {object} w
 * @param {object} s
 * @param {object} f
 * @param {object[]} all
 * @param {number} dt
 */
function swim(w, s, f, all, dt) {
  s.t += dt;
  s.clock += dt * Math.sqrt(w.hard);
  if (s.state === "dive") {
    s.x += Math.cos(s.aim) * 15 * dt;
    s.y += Math.sin(s.aim) * 15 * dt;
    if (s.y < -11 || Math.abs(s.x) > 9) Object.assign(s, { state: "drift", clock: 0, x: clamp(s.tx, -3, 3), y: 11 });
    return;
  }
  s.x = chase(s.x, s.tx + Math.sin(s.t * 0.8) * 1.7, 2, dt);
  s.y = chase(s.y, s.ty + Math.sin(s.t * 1.3) * 0.6, 2, dt);
  if (s.state === "drift" && s.clock > 2.5 && s.t > 1.8 && all.length >= SHOAL.min) {
    Object.assign(s, { state: "gather", clock: 0, aim: toward(w, s.x, s.y) });
    const [x2, y2] = [s.x + Math.cos(s.aim) * 22, s.y + Math.sin(s.aim) * 22];
    threat(w, { by: f.id, shape: "line", x: s.x, y: s.y, x2, y2, r: 0.75, warn: 0.85, last: 0 });
    say(w, "lock", { x: s.x, y: s.y });
  }
  if (s.state === "gather" && s.clock > 0.85) {
    Object.assign(s, { state: "dive", clock: 0 });
    say(w, "rush", { x: s.x, y: s.y, angle: s.aim });
  }
}

/**
 * Chooses where an eel comes from next, and shows its way before it does.
 * @param {object} w
 * @param {object} f
 */
function lurk(w, f) {
  f.turns = (f.turns ?? f.id) + 1;
  const side = f.turns % 3 === 0 ? 0 : f.turns % 3 === 1 ? 1 : -1;
  // From below first in the back of the ship, then from one side, then from the other.
  const from = side ? [side * 7.6, clamp(w.me.y + between(w, 0.4, 2), -6, 4)] : [clamp(w.me.x + between(w, -1, 1), -4, 4), -10.5];
  const to = side
    ? [-side * between(w, 1, 2.6), between(w, 3, 5.4)]
    : [clamp(from[0] + between(w, -1.6, 1.6), -3.6, 3.6), between(w, 3, 5.4)];
  Object.assign(f, { state: "lurk", clock: 0, away: true, rush: false, x: from[0], y: from[1], to });
  f.aim = Math.atan2(to[1] - from[1], to[0] - from[0]);
  f.turn = f.aim + Math.PI / 2;
  threat(w, { by: f.id, shape: "line", x: from[0], y: from[1], x2: to[0], y2: to[1], r: 0.6, warn: 1.15, last: 0 });
  say(w, "lurk", { x: clamp(from[0], -4.6, 4.6), y: clamp(from[1], -8, 8), angle: f.aim });
}

/** Seconds of steady fire that split the door of a bearer. */
export const DOOR = 6;

/** Seconds during which a hit counts as steady fire. */
export const KNOCK = 0.7;

/** Behaviour of each one. */
export const CREW = {
  // Its door stops whatever comes from the ship. A charge breaks it for good, and shots that insist end up doing it.
  bearer(w, f, dt) {
    if (guarded(f) && f.knock > 0) {
      f.knock -= dt;
      f.crack = (f.crack || 0) + dt / DOOR;
      if (f.crack >= 1) pry(w, f);
    }
    f.x = chase(f.x, clamp(f.tx + (w.me.x - f.tx) * 0.45, -3.6, 3.6), 0.9, dt);
    // It walks on you behind its door, step by step, until a breakthrough can reach it.
    if (f.t > 2.2) f.ty = Math.max(f.ty - 0.75 * dt, Math.min(f.ty, w.me.y + 4.4), -0.5);
    f.y = chase(f.y, f.ty + Math.sin(f.t * 1.2 + f.id) * 0.18, 1.8, dt);
    f.turn = clamp((w.me.x - f.x) * 0.05, -0.22, 0.22);
    f.clock += dt * Math.sqrt(w.hard);
    f.low = Math.max(0, (f.low || 0) - dt);
    f.charge = clamp((f.clock - 3.2) / 0.8);
    if (f.clock < 4 || f.t < 1.4) return;
    f.clock = 0;
    f.count = (f.count || 0) + 1;
    // A wall comes down with one hole in it, never at the same place.
    const hole = (f.count * 2 + f.id) % 5;
    for (let i = 0; i < 9; i++)
      if (i >> 1 !== hole) orb(w, f.x + (i - 4) * 0.52, f.y - 1 + 0.03 * (i - 4) ** 2, -Math.PI / 2 + (i - 4) * 0.025, 3.3, { push: 0.1 });
    // Whoever swore never to pierce gets the moment when the door comes back.
    if (w.oaths.has("still")) f.low = 1.5;
    say(w, "gate", { x: f.x, y: f.y - 1 });
  },

  // It takes the embers that nobody picked, then runs away with them.
  thief(w, f, dt) {
    f.sack ??= 0;
    f.clock += dt;
    if (f.state === "run") {
      f.charge = clamp(f.clock / 1.1);
      f.turn = Math.sin(f.t * 22) * 0.12 * f.charge;
      if (f.clock < 1.1) return;
      f.charge = 0;
      f.y += 15 * dt;
      if (f.y < 10.5) return;
      f.left = true;
      w.tally.stolen += f.sack;
      say(w, "stolen", { x: f.x, y: 8, n: f.sack });
      return;
    }
    if (f.sack >= NET.full || f.t > NET.wait) {
      Object.assign(f, { state: "run", clock: 0 });
      say(w, "lock", { x: f.x, y: f.y });
      return;
    }
    const far = (e) => Math.hypot(e.x - f.x, e.y - f.y);
    const goal = w.embers.filter((e) => !e.gone && e.t > 0.3 && e.y > -3.4).sort((a, b) => far(a) - far(b))[0];
    const [gx, gy] = goal ? [goal.x, goal.y] : [f.tx + Math.sin(f.t * 1.4) * 1.6, f.ty + Math.sin(f.t * 2.1) * 0.5];
    const d = Math.hypot(gx - f.x, gy - f.y) || 1;
    const go = Math.min(d, (goal ? 7.2 : 4) * dt);
    f.x += ((gx - f.x) / d) * go;
    f.y += ((gy - f.y) / d) * go;
    f.turn = chase(f.turn, clamp(((gx - f.x) / d) * 0.35, -0.35, 0.35), 6, dt);
    for (const e of w.embers)
      if (!e.gone && e.t > 0.3 && far(e) < 0.8) {
        e.gone = true;
        f.sack++;
        say(w, "steal", { x: e.x, y: e.y });
      }
    if (f.clock < 3 / Math.sqrt(w.hard) || f.t < 1.2) return;
    f.clock = 0;
    fan(w, f, 2, 0.5, 4.6);
  },

  // It calls back whoever fell. Without anyone to call, its oar throws the water at you.
  ferrier(w, f, dt) {
    f.x = chase(f.x, f.tx + Math.sin(f.t * 0.6 + f.id) * 0.9, 1.4, dt);
    f.y = chase(f.y, f.ty + Math.sin(f.t * 1.3) * 0.3, 1.4, dt);
    f.turn = Math.sin(f.t * 1.1 + f.id) * 0.1;
    f.clock += dt * Math.sqrt(w.hard);
    f.calls ??= 0;
    if (f.state === "call") {
      f.charge = clamp(f.clock / 1.9);
      if (f.clock < 1.9) return;
      const back = spawn(w, f.soul.kind, f.soul.x, f.soul.y, { tx: f.soul.x, ty: f.soul.y, raised: true, embers: 0, xp: 0 });
      back.life = back.full *= 0.55;
      f.calls++;
      say(w, "raised", { x: f.soul.x, y: f.soul.y, id: back.id });
      Object.assign(f, { state: "", clock: 0, charge: 0, soul: null });
      return;
    }
    if (f.clock > 1 && f.t > 1.6 && f.calls < CALLS && w.fallen.length) {
      Object.assign(f, { state: "call", clock: 0, soul: w.fallen.pop() });
      say(w, "call", { x: f.soul.x, y: f.soul.y });
      return;
    }
    f.charge = clamp((f.clock - 2.4) / 0.8);
    if (f.clock < 3.2 || f.t < 1.4) return;
    f.clock = 0;
    const a = toward(w, f.x, f.y);
    for (let i = -3; i <= 3; i++) orb(w, f.x, f.y - 0.4, a + i * 0.17, 4.3 - Math.abs(i) * 0.35, { turn: 0.05 * i });
    say(w, "spit", { x: f.x, y: f.y, n: 7 });
  },

  // Nothing alone, a column of teeth together.
  fry(w, f, dt) {
    const s = f.school;
    const all = w.foes.filter((o) => o.school === s && !o.dead);
    if (all[0] === f) swim(w, s, f, all, dt);
    if (all.length < SHOAL.min) {
      // The last ones forget why they came.
      f.lone = (f.lone || 0) + dt;
      f.charge = 0;
      f.rush = false;
      f.x = chase(f.x, f.tx + Math.sin(f.lone * 1.7 + f.id) * 2.2, 1.6, dt);
      f.y = chase(f.y, f.ty + Math.sin(f.lone * 2.3 + f.id * 2) * 0.9 + Math.max(0, f.lone - 6) * 3, 1.6, dt);
      f.turn = chase(f.turn, Math.sin(f.lone * 1.7 + f.id) * 0.8, 5, dt);
      if (f.y > 10.5) f.left = true;
      return;
    }
    const i = all.indexOf(f);
    const a = (i / all.length) * TAU + s.t * 1.7;
    const [diving, tight] = [s.state === "dive", s.state === "gather"];
    f.rush = diving;
    f.charge = tight ? clamp(s.clock / 0.85) : 0;
    const r = diving ? 0.5 : tight ? 1.5 - 0.8 * f.charge : 1.5;
    // In a dive they follow each other: the place where the head was, a little later.
    const late = diving ? i * 0.42 : 0;
    const goal = [
      s.x + Math.cos(a) * r - (diving ? Math.cos(s.aim) * late : 0),
      s.y + Math.sin(a) * r * 0.75 - (diving ? Math.sin(s.aim) * late : 0),
    ];
    f.x = chase(f.x, goal[0], diving ? 14 : 5, dt);
    f.y = chase(f.y, goal[1], diving ? 14 : 5, dt);
    const look = diving || tight ? s.aim + Math.PI / 2 : Math.sin(a) * 0.9;
    f.turn = chase(f.turn, Math.atan2(Math.sin(look), Math.cos(look)), 9, dt);
  },

  // It comes from where nobody looks, always after its shadow. Then it has to stay for a while.
  eel(w, f, dt) {
    f.clock += dt * (f.state === "rest" ? 1 : Math.sqrt(w.hard / 1.4));
    if (!f.state) return lurk(w, f);
    if (f.state === "lurk") {
      if (f.clock < 1.15) return;
      Object.assign(f, { state: "lunge", clock: 0, away: false, rush: true });
      say(w, "rush", { x: f.x, y: f.y, angle: f.aim });
      return;
    }
    if (f.state === "lunge" || f.state === "dive") {
      f.x += Math.cos(f.aim) * 19 * dt;
      f.y += Math.sin(f.aim) * 19 * dt;
      if (f.state === "dive") {
        if (Math.abs(f.x) > 7.6 || Math.abs(f.y) > 10.6) lurk(w, f);
      } else if ((f.to[0] - f.x) * Math.cos(f.aim) + (f.to[1] - f.y) * Math.sin(f.aim) < 0.3) {
        Object.assign(f, { state: "rest", clock: 0, rush: false, tx: f.to[0], ty: f.to[1] });
        fan(w, f, 5, 1.5, 3.4);
      }
      return;
    }
    if (f.state === "rest") {
      f.x = chase(f.x, f.tx + Math.sin(f.t * 1.9) * 0.7, 3, dt);
      f.y = chase(f.y, f.ty + Math.sin(f.t * 2.7) * 0.35, 3, dt);
      const look = toward(w, f.x, f.y) + Math.PI / 2 - f.turn;
      f.turn += Math.atan2(Math.sin(look), Math.cos(look)) * clamp(dt * 4);
      if (f.clock < 2.9) return;
      Object.assign(f, { state: "bend", clock: 0, aim: toward(w, f.x, f.y) });
      const [x2, y2] = [f.x + Math.cos(f.aim) * 22, f.y + Math.sin(f.aim) * 22];
      threat(w, { by: f.id, shape: "line", x: f.x, y: f.y, x2, y2, r: 0.6, warn: 0.85, last: 0 });
      say(w, "lock", { x: f.x, y: f.y });
      return;
    }
    f.charge = clamp(f.clock / 0.85);
    f.x -= Math.cos(f.aim) * 0.9 * dt;
    f.y -= Math.sin(f.aim) * 0.9 * dt;
    if (f.clock < 0.85) return;
    Object.assign(f, { state: "dive", clock: 0, charge: 0, rush: true });
    say(w, "rush", { x: f.x, y: f.y, angle: f.aim });
  },

  // Two of them hold one rope. They pull it across the place where you are.
  moored(w, f, dt) {
    f.clock += dt * Math.sqrt(w.hard);
    if (f.mate?.dead || !f.mate) {
      if (!f.widow) {
        Object.assign(f, { widow: true, clock: 0, state: "", life: Math.max(f.life, f.full * 0.6) });
        if (!f.raging) say(w, "rage", { x: f.x, y: f.y, id: f.id, boss: false });
        f.raging = true;
      }
      f.x = chase(f.x, clamp(w.me.x + Math.sin(f.t * 2.4) * 2.4, -4, 4), 2.6, dt);
      f.y = chase(f.y, f.ty + Math.sin(f.t * 3.1) * 0.6, 3, dt);
      f.turn = Math.sin(f.t * 5) * 0.22;
      f.charge = clamp((f.clock - 0.8) / 0.55);
      if (f.clock < 1.35) return;
      f.clock = 0;
      f.count = (f.count || 0) + 1;
      if (f.count % 3) fan(w, f, 3, 0.5, 6);
      else crown(w, f, 12, 3.2, f.count * 0.4);
      return;
    }
    const lead = f.id < f.mate.id;
    if (f.state === "pull") {
      f.charge = clamp(f.clock / 1.05);
      f.x = chase(f.x, f.hold[0], 7, dt);
      f.y = chase(f.y, f.hold[1], 7, dt);
      f.turn = chase(f.turn, f.side * -0.3 * f.charge, 8, dt);
      if (f.clock > 1.5) Object.assign(f, { state: "", clock: 0, charge: 0 });
      return;
    }
    f.x = chase(f.x, f.tx + Math.sin(f.t * 1.1 + (lead ? 0 : 2)) * 0.6, 2.2, dt);
    f.y = chase(f.y, f.ty + Math.sin(f.t * 1.5 + (lead ? 0 : 1)) * 0.4, 2.2, dt);
    f.turn = Math.sin(f.t * 1.2 + f.id) * 0.1;
    if (!lead || f.clock < 2.8 || f.t < 1.6) return;
    const m = f.mate;
    const slope = between(w, -1.3, 1.3);
    const y = clamp(w.me.y, -7, 1);
    for (const [o, side] of f.x < m.x
      ? [
          [f, -1],
          [m, 1],
        ]
      : [
          [m, -1],
          [f, 1],
        ])
      // prettier-ignore
      Object.assign(o, { state: "pull", clock: 0, side, hold: [side * 4.4, y + slope * side] });
    threat(w, {
      by: f.id,
      shape: "line",
      x: -4.4,
      y: y - slope,
      x2: 4.4,
      y2: y + slope,
      r: 0.2,
      warn: 1.05 / Math.sqrt(w.hard),
      last: 0.22,
      rope: true,
    });
    say(w, "lock", { x: f.x, y: f.y });
  },

  /**
   * Somebody left on a quay another night. No blow brings them down: only a figure that leans on the ferry brings them
   * back. They strike with the family of the power that they would have lent.
   */
  stayed(w, f, dt) {
    f.x = chase(f.x, f.tx + Math.sin(f.t * 0.45) * 1.9, 1.5, dt);
    f.y = chase(f.y, f.ty + Math.sin(f.t * 0.7) * 0.5, 1.5, dt);
    f.life = f.full;
    if (f.t < 1.5) return;
    f.clock += dt;
    f.charge = clamp((f.clock - 2.6) / 0.9);
    if (f.clock < 3.5) return;
    f.clock = f.charge = 0;
    const a = toward(w, f.x, f.y);
    if (f.family === "strike") for (let i = -3; i < 4; i++) orb(w, f.x, f.y, a + i * 0.17, 3.2, { from: "stayed" });
    else if (f.family === "guard") {
      for (const o of w.foes) if (o !== f && !o.dead && !o.boss) o.lit = Math.max(o.lit ?? 0, 2.2);
      for (let i = 0; i < 10; i++) orb(w, f.x, f.y, a + (i / 10) * TAU + 0.3, 2.5, { from: "stayed" });
    } else threat(w, { by: f.id, shape: "disc", x: w.me.x, y: w.me.y, r: 1.3, warn: 1, last: 0.25 });
    say(w, "fire", { x: f.x, y: f.y });
  },
};
