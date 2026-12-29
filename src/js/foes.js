/** Common enemies: what they are worth, how they move, how they attack. Bosses are in bosses.js. */
import { warm } from "./boosts.js";
import { actBoss, BOSSES } from "./bosses.js";
import { lead, pile } from "./chiefs.js";
import { CREW } from "./crew.js";
import { drift } from "./horde.js";
import { chase, clamp, TAU } from "./math.js";
import { actStar, STARS } from "./stars.js";
import { between, orb, relive, say, threat, toward } from "./world.js";

/**
 * Life, radius and experience of each kind. size: of the drawing. The two go together, or a needle would hit the air.
 * A phone only shows ten units across: the big ones are kept small, and the smallest ones stay big enough to be seen.
 */
export const KINDS = {
  mask: { life: 38, r: 0.63, xp: 6, size: 0.7, embers: 2 },
  horned: { life: 70, r: 0.65, xp: 10, size: 0.74, embers: 3 },
  pilgrim: { life: 210, r: 0.78, xp: 22, size: 0.86, embers: 6 },
  echo: { life: 60, r: 0.61, xp: 4, size: 0.7, embers: 1 },
  watcher: { life: 105, r: 0.65, xp: 14, size: 0.7, embers: 4 },
  lantern: { life: 120, r: 0.7, xp: 18, size: 0.83, embers: 5 },
  bell: { life: 260, r: 0.78, xp: 24, size: 0.82, embers: 7 },
  weaver: { life: 150, r: 0.7, xp: 20, size: 0.83, embers: 5 },
  buoy: { life: 46, r: 0.61, xp: 8, size: 0.74, embers: 2 },
  wagon: { life: 170, r: 0.7, xp: 12, size: 0.82, embers: 3 },
  mistress: { life: 520, r: 0.78, xp: 40, size: 0.94, embers: 9 },
  quill: { life: 130, r: 0.61, xp: 16, size: 0.83, embers: 4 },
  bearer: { life: 115, r: 0.78, xp: 18, size: 0.82, embers: 5, guard: true },
  thief: { life: 90, r: 0.7, xp: 15, size: 0.8, embers: 3 },
  ferrier: { life: 140, r: 0.7, xp: 20, size: 0.86, embers: 5 },
  fry: { life: 20, r: 0.5, xp: 3, size: 0.72, embers: 1 },
  eel: { life: 150, r: 0.61, xp: 18, size: 0.82, embers: 5, away: true },
  moored: { life: 115, r: 0.7, xp: 14, size: 0.83, embers: 4 },
  husk: { life: 5, r: 0.5, xp: 1, size: 0.62, embers: 0.5 },
  soul: { life: 1e9, r: 0.6, xp: 0, size: 0.8, embers: 0, unmarked: true, limb: true, touch: false },
};

/** Distance at which a lantern protects the others. */
export const LIGHT = 2.9;

/** Oaths that an enemy can take by itself. */
export const SWEARS = ["swift", "heavy", "spite"];

/** Sworn enemies: what the oath changes, besides the spoil they always leave. A clad one waits for a riposte: see world.js. */
export const SWORN = {
  swift: { haste: 1.7 },
  heavy: { life: 2.3, size: 1.22 },
  spite: { life: 1.3 },
  clad: { life: 1.2 },
};

/**
 * Turns an enemy into a sworn one.
 * @param {object} f
 * @param {string} oath
 */
export function swear(f, oath) {
  const o = SWORN[oath];
  f.elite = oath;
  f.haste = o.haste ?? 1;
  f.life *= o.life ?? 1;
  f.full = f.life;
  f.size *= o.size ?? 1;
  f.r *= o.size ?? 1;
  f.xp = Math.round(f.xp * 1.6);
}

/** Hardness, reached only far into the survival, where the life of the enemies grows slower: the danger must kill, not the wait. */
const DEEP = 12;

/**
 * Starting values of an enemy.
 * @param {string} kind
 * @param {number} hard
 */
export function foeOf(kind, hard) {
  const base = KINDS[kind] || BOSSES[kind] || STARS[kind];
  const grown = Math.min(hard, DEEP) ** 1.5 + 1.5 * Math.max(0, hard - DEEP);
  return { ...base, life: base.life * (base.boss ? 1.45 : 1.6) * (0.6 + 0.4 * grown) };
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
  // Someone held in the air. Needles go through; only the ship can take them out.
  soul(w, f, dt) {
    f.y -= (f.fall ?? 0.95) * dt;
    f.x = chase(f.x, f.tx + Math.sin(f.t * 0.8 + f.id) * 0.9, 2, dt);
    if (Math.hypot(f.x - w.me.x, f.y - w.me.y) < 1.05) {
      f.left = true;
      w.tally.saved++;
      warm(w, 8);
      if (w.tally.saved % 3 === 0) relive(w);
      say(w, "saved", { x: f.x, y: f.y, n: w.tally.saved });
    } else if (f.y < -9.4) {
      f.left = true;
      w.tally.lost++;
      say(w, "lost", { x: f.x, y: -8 });
    }
  },

  // A pilot of the Watch: strafes, slips away from what comes, fires three needles in a row.
  watcher(w, f, dt) {
    f.clock += dt;
    if (f.clock > 0.9 && !f.burst) {
      f.clock = 0;
      f.burst = 3;
      f.tx = clamp(w.me.x + between(w, -2.6, 2.6), -3.9, 3.9);
    }
    if (f.burst && f.clock > 0.13) {
      f.clock = 0;
      if (--f.burst === 0) f.clock = -0.5;
      fan(w, f, 1, 0, 7.4, { shape: 1, r: 0.14 });
    }
    const was = f.x;
    f.x = chase(f.x, f.tx, 2.6, dt);
    f.y = chase(f.y, f.ty + Math.sin(f.t * 1.4 + f.id) * 0.5, 3, dt);
    f.turn = chase(f.turn, clamp((f.x - was) / dt / 14, -0.6, 0.6), 7, dt);
  },

  // Its light stops needles for everyone around, never for itself.
  lantern(w, f, dt) {
    settle(f, dt, 1.6);
    // It breathes: five seconds of light, two of dark. The dark is the moment to strike.
    f.dark = f.t > 2 && f.t % 7 > 5;
    f.charge = f.dark ? 0 : 0.5 + 0.2 * Math.sin(f.t * 3);
    for (const o of w.foes)
      if (!f.dark && o !== f && !o.dead && !o.boss && o.kind !== "lantern" && Math.hypot(o.x - f.x, o.y - f.y) < LIGHT) o.lit = 0.12;
    f.clock += dt;
    if (f.clock > 3.4 && f.t > 1.5) {
      f.clock = 0;
      for (let i = 0; i < 6; i++) orb(w, f.x, f.y, (i / 6) * TAU + f.t, 2.1, { turn: 0.5 });
      say(w, "spit", { x: f.x, y: f.y, n: 6 });
    }
  },

  // Each toll sends a ring, and hurries every other enemy.
  bell(w, f, dt) {
    settle(f, dt, 1.2);
    f.clock += dt * Math.sqrt(w.hard);
    f.turn = Math.sin(f.clock * 2.1) * 0.42;
    f.charge = clamp((f.clock - 2.2) / 0.7);
    if (f.clock < 2.9 || f.t < 1.4) return;
    f.clock = 0;
    f.count = (f.count || 0) + 1;
    crown(w, f, 20, 3.6, f.count * 0.4, { gap: toward(w, f.x, f.y) + (f.count % 2 ? 0.45 : -0.45), wide: 0.34 });
    for (const o of w.foes) if (o !== f && !o.dead && !o.boss) o.clock += 0.9;
    say(w, "tollFoe", { x: f.x, y: f.y });
  },

  // Threads stretched across the field: they cut it into rooms.
  weaver(w, f, dt) {
    settle(f, dt, 2);
    f.clock += dt * Math.sqrt(w.hard);
    f.charge = clamp((f.clock - 2.4) / 0.6);
    if (f.clock < 3 || f.t < 1.2) return;
    f.clock = 0;
    f.count = (f.count || 0) + 1;
    const [mx, my] = [w.me.x + between(w, -1.3, 1.3), w.me.y + between(w, -0.6, 1.6)];
    const a = Math.atan2(my - f.y, mx - f.x);
    threat(w, {
      shape: "line",
      x: f.x,
      y: f.y,
      x2: f.x + Math.cos(a) * 20,
      y2: f.y + Math.sin(a) * 20,
      r: 0.12,
      warn: 0.95,
      last: 2.6,
      thread: true,
      by: f.id,
    });
    if (f.count % 2 === 0) fan(w, f, 3, 0.7, 4.6);
    f.tx = clamp(-f.tx + between(w, -0.8, 0.8), -3.8, 3.8);
    say(w, "thread", { x: f.x, y: f.y });
  },

  // A mine of the harbour. Needles make it burst; the blade opens it without a sound.
  buoy(w, f, dt) {
    f.x = chase(f.x, f.tx + Math.sin(f.t * 0.7 + f.id) * 0.8, 1.5, dt);
    f.y = chase(f.y, f.ty + Math.sin(f.t * 1.2 + f.id * 2) * 0.3 - Math.max(0, f.t - 6) * 0.35, 1.4, dt);
    f.turn = Math.sin(f.t * 1.4 + f.id) * 0.3;
    f.charge = 0.5 + 0.5 * Math.sin(f.t * 5);
    if (f.y < -9.5) f.left = true;
  },

  // One car of a train: it crosses the field, comes back from the other side, and empties itself on the way.
  wagon(w, f, dt) {
    f.x += f.way * (f.speed ?? 3.4) * dt * Math.sqrt(w.hard / 2);
    f.y = chase(f.y, f.ty, 3, dt);
    if (f.x * f.way > 7.2) f.x -= f.way * 14.4;
    f.away = Math.abs(f.x) > 5.6;
    f.clock += dt;
    f.charge = clamp((f.clock - 1.3) / 0.5);
    if (f.clock < 1.8 || f.away) return;
    f.clock = 0;
    for (const a of [-0.22, 0.22]) orb(w, f.x, f.y - 0.5, -Math.PI / 2 + a, 3.6, { fall: 1.2, shape: 1, r: 0.15 });
    say(w, "spit", { x: f.x, y: f.y, n: 2 });
  },

  // She walks ahead of her class. When she turns round everything stops, and whoever moves is seen.
  mistress(w, f, dt) {
    settle(f, dt, 1);
    f.clock += dt;
    f.looks ??= false;
    f.charge = f.looks ? 1 : clamp((f.clock - 3) / 0.7);
    f.turn = chase(f.turn, f.looks ? Math.PI : 0, 9, dt);
    if (!f.looks) {
      f.beat = (f.beat || 0) + dt;
      if (f.beat > 0.55 && f.t > 1.4 && f.clock < 3) {
        f.beat = 0;
        f.count = (f.count || 0) + 1;
        crown(w, f, 9, 3, f.count * 0.31);
      }
      if (f.clock < 3.7 || f.t < 2) return;
      Object.assign(f, { looks: true, clock: 0, seen: 0, from: [w.me.x, w.me.y] });
      w.still = 1.7;
      say(w, "still", { x: f.x, y: f.y });
      return;
    }
    // Sliding a little is forgiven: the finger is never perfectly still.
    if (f.clock > 0.3 && !f.seen && Math.hypot(w.me.x - f.from[0], w.me.y - f.from[1]) > 0.7) {
      f.seen = 1;
      const a = toward(w, f.x, f.y);
      threat(w, {
        by: f.id,
        shape: "line",
        x: f.x,
        y: f.y,
        x2: f.x + Math.cos(a) * 24,
        y2: f.y + Math.sin(a) * 24,
        r: 0.7,
        warn: 0.55,
        last: 0.3,
        beam: true,
      });
      say(w, "lock", { x: f.x, y: f.y });
    }
    if (f.clock > 0.3 && f.clock < 0.34) f.from = [w.me.x, w.me.y];
    if (f.clock > 1.7) Object.assign(f, { looks: false, clock: 0 });
  },

  // It draws the scenery to close it: every stroke it leaves behind cuts for a while.
  quill(w, f, dt) {
    f.clock += dt * Math.sqrt(w.hard / 1.6);
    f.goal ??= [f.tx, f.ty];
    f.x = chase(f.x, f.goal[0], 2.4, dt);
    f.y = chase(f.y, f.goal[1], 2.4, dt);
    f.turn = Math.sin(f.t * 9) * 0.25;
    f.charge = clamp(f.clock / 1.15);
    if (f.clock < 1.15 || f.t < 1) return;
    f.clock = 0;
    f.count = (f.count || 0) + 1;
    const from = [f.x, f.y];
    // Two strokes high in the sky, then one that comes down to look for the ship.
    f.goal =
      f.count % 3 === 0
        ? [clamp(w.me.x + between(w, -1, 1), -4, 4), clamp(w.me.y + between(w, 2.4, 3.6), -4, 5)]
        : [between(w, -4, 4), between(w, 1.5, 7)];
    const a = Math.atan2(f.goal[1] - from[1], f.goal[0] - from[0]);
    const line = {
      shape: "line",
      x: from[0] - Math.cos(a),
      y: from[1] - Math.sin(a),
      r: 0.13,
      warn: 0.8,
      last: 2.4,
      thread: true,
      by: f.id,
    };
    threat(w, { ...line, x2: f.goal[0] + Math.cos(a) * 1.5, y2: f.goal[1] + Math.sin(a) * 1.5 });
    if (f.count % 2) fan(w, f, 3, 0.6, 4.4);
    say(w, "thread", { x: f.x, y: f.y });
  },

  husk: drift,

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
      f.charge = 0;
      if (f.y < -10) f.left = true;
      return;
    } else settle(f, dt);
    f.turn = clamp((w.me.x - f.x) * 0.06, -0.3, 0.3);
    f.clock += dt;
    const pace = (f.pace ?? 2.4) / Math.sqrt(w.hard);
    f.charge = clamp((f.clock - pace + 0.45) / 0.45);
    if (f.clock > pace && f.t > 1.1) {
      f.clock = between(w, 0, 0.5);
      fan(w, f, (f.shots ?? 1) + Math.floor((w.hard - 0.7) * 1.8), 0.42 + 0.1 * w.hard, 5.2);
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
        by: f.id,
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
  if (f.haste) dt *= f.haste;
  const act = ACTS[f.kind] ?? CREW[f.kind];
  if (f.chief) lead(w, f, dt);
  if (act) act(w, f, dt);
  else if (STARS[f.kind]) {
    actStar(w, f, dt);
    if (f.star && w.survival?.late) pile(w, f, dt);
  } else actBoss(w, f, dt);
}
