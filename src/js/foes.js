/** Common enemies: what they are worth, how they move, how they attack. Bosses are in bosses.js. */
import { actBoss, BOSSES } from "./bosses.js";
import { chase, clamp, TAU } from "./math.js";
import { between, orb, say, threat, toward } from "./world.js";

/** Life, radius and experience of each kind. */
const KINDS = {
  mask: { life: 38, r: 0.72, xp: 6, size: 0.8 },
  horned: { life: 70, r: 0.75, xp: 10, size: 0.85 },
  pilgrim: { life: 210, r: 0.95, xp: 22, size: 1.05 },
  echo: { life: 60, r: 0.7, xp: 4, size: 0.8 },
};

/**
 * Starting values of an enemy.
 * @param {string} kind
 * @param {number} hard
 */
export function foeOf(kind, hard) {
  const base = KINDS[kind] || BOSSES[kind];
  return { ...base, life: base.life * (0.75 + 0.25 * hard ** 1.5) };
}

/**
 * Several shots in a fan toward the ship.
 * @param {object} w
 * @param {object} f
 * @param {number} n
 * @param {number} spread
 * @param {number} speed
 * @param {object} more
 */
export function fan(w, f, n, spread, speed, more = {}) {
  const a = toward(w, f.x, f.y);
  for (let i = 0; i < n; i++) orb(w, f.x, f.y - 0.2, a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), speed, more);
  say(w, "spit", { x: f.x, y: f.y, n });
}

/**
 * Shots all around, with a possible gap.
 * @param {object} w
 * @param {object} f
 * @param {number} n
 * @param {number} speed
 * @param {number} from
 * @param {{ gap?: number, wide?: number, more?: object }} hole
 */
export function crown(w, f, n, speed, from = 0, { gap, wide = 0.5, more = {} } = {}) {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    if (gap !== undefined && Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < wide) continue;
    orb(w, f.x, f.y, a, speed, more);
  }
  say(w, "spit", { x: f.x, y: f.y, n });
}

/**
 * Slides an enemy toward its place, with a slight sway.
 * @param {object} f
 * @param {number} dt
 * @param {number} speed
 */
function settle(f, dt, speed = 2.6) {
  f.x = chase(f.x, f.tx + Math.sin(f.t * 1.1 + f.id) * 0.45, speed, dt);
  f.y = chase(f.y, f.ty + Math.sin(f.t * 1.7 + f.id * 2) * 0.25, speed, dt);
}

/** Behaviour of each common enemy. */
const ACTS = {
  mask(w, f, dt) {
    if (f.orbit) {
      // A ring of masks turning around one point.
      f.angle += f.orbit.speed * dt;
      const r = f.orbit.r * clamp(f.t / 1.4);
      f.x = chase(f.x, f.orbit.x + Math.cos(f.angle) * r, 6, dt);
      f.y = chase(f.y, f.orbit.y + Math.sin(f.angle) * r, 6, dt);
    } else if (f.t > (f.stay ?? 15)) {
      f.y -= (3 + (f.t - (f.stay ?? 15)) * 6) * dt;
      f.x += Math.sign(w.me.x - f.x) * 1.4 * dt;
      if (f.y < -10) f.left = true;
      return;
    } else settle(f, dt);
    f.turn = clamp((w.me.x - f.x) * 0.06, -0.3, 0.3);
    f.clock += dt;
    const pace = (f.pace ?? 2.6) / Math.sqrt(w.hard);
    f.charge = clamp((f.clock - pace + 0.45) / 0.45);
    if (f.clock > pace && f.t > 1.1) {
      f.clock = between(w, 0, 0.5);
      fan(w, f, f.shots ?? 1, 0.42, 5.4);
    }
  },
  horned(w, f, dt) {
    f.clock += dt;
    if (f.state === "rush") {
      f.x += Math.cos(f.aim) * 21 * dt;
      f.y += Math.sin(f.aim) * 21 * dt;
      if ((f.trail = (f.trail || 0) + dt) > 0.085) {
        f.trail = 0;
        for (const s of [-1, 1]) orb(w, f.x, f.y, f.aim + (s * Math.PI) / 2, 0.7, { push: 1.1, r: 0.15 });
      }
      if (f.y < -10 || f.y > 11 || Math.abs(f.x) > 7.5)
        Object.assign(f, { state: "", rush: false, x: clamp(f.tx, -3.5, 3.5), y: 11, clock: 0, turn: 0 });
      return;
    }
    if (f.state === "aim") {
      f.turn = chase(f.turn, f.aim + Math.PI / 2, 12, dt);
      f.y += 0.9 * dt;
      f.charge = clamp(f.clock / 0.75);
      if (f.clock > 0.75) {
        Object.assign(f, { state: "rush", rush: true, charge: 0 });
        say(w, "rush", { x: f.x, y: f.y, angle: f.aim });
      }
      return;
    }
    settle(f, dt, 3.2);
    f.turn = chase(f.turn, 0, 5, dt);
    if (f.clock > (f.pace ?? 2.3) / Math.sqrt(w.hard) && f.t > 1) {
      Object.assign(f, { state: "aim", clock: 0, aim: toward(w, f.x, f.y) });
      threat(w, {
        shape: "line",
        x: f.x,
        y: f.y,
        x2: f.x + Math.cos(f.aim) * 22,
        y2: f.y + Math.sin(f.aim) * 22,
        r: 0.42,
        warn: 0.75,
        last: 0,
      });
      say(w, "lock", { x: f.x, y: f.y });
    }
  },
  pilgrim(w, f, dt) {
    settle(f, dt, 1.5);
    f.clock += dt;
    const cycle = f.clock % 4.6;
    f.charge = cycle < 0.7 ? cycle / 0.7 : cycle < 3.2 ? 1 : 0;
    if (cycle > 0.7 && cycle < 3.2 && f.t > 1.2) {
      f.beat = (f.beat || 0) + dt * Math.sqrt(w.hard);
      while (f.beat > 0.125) {
        f.beat -= 0.125;
        f.spin = (f.spin ?? between(w, 0, TAU)) + 0.31 * (f.way ?? 1);
        for (let i = 0; i < (f.arms ?? 2); i++) orb(w, f.x, f.y - 0.1, f.spin + (i * TAU) / (f.arms ?? 2), 3.5, { shape: 0 });
        say(w, "tick", { x: f.x, y: f.y });
      }
    }
    if (f.t > (f.stay ?? 40)) (f.ty += 2 * dt) > 12 && (f.left = true);
  },
  echo(w, f, dt) {
    settle(f, dt, 5);
    f.clock += dt;
    if (f.clock > 2.4) {
      f.clock = 0;
      fan(w, f, 2, 0.5, 6, { shape: 1, r: 0.14 });
    }
  },
};

/**
 * Lets an enemy act for one step.
 * @param {object} w
 * @param {object} f
 * @param {number} dt
 */
export function actFoe(w, f, dt) {
  if (ACTS[f.kind]) ACTS[f.kind](w, f, dt);
  else actBoss(w, f, dt);
}
