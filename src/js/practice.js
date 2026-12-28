/**
 * Flights where nothing can be lost: the first one, that teaches the five gestures, and the ten seconds given to try
 * a rite.
 *
 * They run on the same rules as a fight. Only what comes, and what makes them end, is decided here.
 */
import { newWorld, orb, say, spawn } from "./world.js";

/** The five gestures, in the order in which they are taught. */
export const LESSONS = ["fly", "mark", "strike", "pierce", "counter"];

/** Failures after which the help says more. */
export const HELP = 2;

/** Seconds given to try a rite. */
export const TRIAL = 10;

/** Seconds without success that count as a failure. Nothing stops: only the help changes. */
const SLOW = 10;

/** Seconds between two gestures, long enough to see that the first one was right. */
const BREATH = 1.3;

/** Where the ship is asked to go, one light after the other. */
const LIGHTS = [
  [-2.6, -3.4],
  [2.7, -1.6],
  [0, -5.4],
];

/** Enemies that wait to be marked: far apart, so that the ship has to move. */
const DUMMIES = [
  [-3.1, 2.2],
  [0, 3.6],
  [3.1, 2.2],
];

/**
 * The first flight.
 * @param {object} hero
 */
export function newLesson(hero) {
  const w = newWorld({ seed: 11, fight: "lesson", night: 1, hero: { ...hero, worn: [null, null] }, level: "tale" });
  w.drill = { kind: "lesson", i: 0, t: 0, fails: 0, lights: 0, rest: 0.6, goal: null, wall: null, passed: false };
  return w;
}

/**
 * Ten seconds with one rite, in front of enemies that shoot without hurting.
 * @param {object} hero
 * @param {string} id
 */
export function newTrial(hero, id) {
  const w = newWorld({ seed: 23, fight: "trial", night: 1, hero: { ...hero, worn: [id, null] }, level: "tale" });
  w.drill = { kind: "trial", id, left: TRIAL, wave: 0, casts: 0 };
  return w;
}

/**
 * Name of the gesture being learnt, or null.
 * @param {object} w
 */
export const gesture = (w) => (w.drill?.kind === "lesson" ? (LESSONS[w.drill.i] ?? null) : null);

/** What each gesture brings in when its turn comes. */
const OPEN = {
  fly: (w, d) => (d.goal = LIGHTS[0]),
  mark: (w) => DUMMIES.forEach(([x, y]) => dummy(w, "mask", x, y)),
  // Whoever is already there stays: the marks just made are the ones to link.
  strike: () => 0,
  pierce: (w, d) => raise(w, d),
  counter: (w) => dummy(w, "horned", 0, 2.8, { pace: 1.7 }),
};

/** What keeps each gesture possible for as long as the player needs. */
const HOLD = {
  fly(w, d) {
    const [x, y] = d.goal;
    if (Math.hypot(w.me.x - x, w.me.y - y) > 0.95) return;
    d.lights++;
    d.t = 0;
    d.goal = LIGHTS[d.lights] ?? null;
    say(w, "light", { x, y });
    if (!d.goal) succeed(w, d);
  },
  mark(w, d) {
    if (w.foes.filter((f) => f.mark > 0).length >= DUMMIES.length) succeed(w, d, 0);
  },
  strike(w) {
    // Time goes by while the player reads: the marks wait.
    for (const f of w.foes) f.mark = w.build.markTime;
  },
  pierce(w, d) {
    const { me } = w;
    if (me.leap && (me.leap.from[1] - d.wall) * (me.leap.to[1] - d.wall) < 0) d.passed = true;
    if (d.passed && !me.leap) {
      w.orbs = [];
      succeed(w, d);
    } else if (!d.passed && !me.leap && !w.orbs.some((o) => !o.gone) && me.safe <= 0) raise(w, d);
  },
  counter(w, d) {
    if (d.fails >= HELP && w.foes.some((f) => f.state === "aim")) w.slow = 0.1;
  },
};

/**
 * Pushes the ship back in front of the wall, on the same side as at the beginning.
 * @param {object} w
 * @param {{ wall: number }} d
 */
function before(w, d) {
  w.me.y = Math.max(-7, d.wall - 2.4);
  w.me.safe = 0.5;
}

/** What each gesture learns from what has just happened. */
const HEAR = {
  strike: {
    release(w, d, e) {
      if (e.forced) return fail(w, d);
      // The blow falls on bodies that were kept standing until now.
      for (const f of w.foes) f.life = 1;
      succeed(w, d, 0.4);
    },
  },
  pierce: {
    hurt(w, d) {
      before(w, d);
      fail(w, d);
    },
  },
  counter: {
    counter(w, d) {
      for (const f of w.foes) f.life = Math.min(f.life, 40);
      succeed(w, d);
    },
    rush: (w, d) => fail(w, d),
  },
};

/**
 * An enemy that waits, that needles alone cannot beat.
 * @param {object} w
 * @param {string} kind
 * @param {number} x
 * @param {number} y
 * @param {object} more
 */
const dummy = (w, kind, x, y, more) => spawn(w, kind, x * 1.4, 10, { tx: x, ty: y, life: 1e5, pace: 1e6, stay: 1e6, ...more });

/**
 * Raises the wall of shots, above the ship or under it.
 * @param {object} w
 * @param {object} d
 */
function raise(w, d) {
  d.wall ??= -1.2;
  w.orbs = [];
  for (let i = 0; i < 17; i++) orb(w, -4.8 + i * 0.6, d.wall + (i % 2 ? 0.24 : -0.24), 0, 0, { life: 1e6, r: 0.24 });
  if (w.me.y > d.wall - 1.4) w.me.safe = Math.max(w.me.safe, 0.2);
}

/**
 * A gesture made: the next one comes after a breath.
 * @param {object} w
 * @param {object} d
 * @param {number} rest seconds before the next one
 */
function succeed(w, d, rest = BREATH) {
  say(w, "learned", { i: d.i, name: LESSONS[d.i], x: w.me.x, y: w.me.y });
  Object.assign(d, { i: d.i + 1, t: 0, fails: 0, goal: null, rest, open: false });
}

/**
 * A gesture missed: the help says more after the second time.
 * @param {object} w
 * @param {object} d
 */
function fail(w, d) {
  d.fails++;
  d.t = 0;
  say(w, "missed", { i: d.i, fails: d.fails });
}

/**
 * Follows a flight without danger, after each step of the rules.
 * @param {object} w
 * @param {number} dt
 */
export function drill(w, dt) {
  const d = w.drill;
  if (w.mode === "won") return;
  // What the player spends always comes back: a gesture is learnt by doing it again.
  if (w.mode === "fight") w.charge = 100;
  if (d.kind === "trial") return test(w, d, dt);
  const heard = d.open ? HEAR[LESSONS[d.i]] : null;
  for (const e of [...w.events]) if (heard && d.open) heard[e.type]?.(w, d, e);
  if (w.mode !== "fight") return;
  if (!d.open) {
    if ((d.rest -= dt) > 0) return;
    const name = LESSONS[d.i];
    if (!name) {
      w.mode = "won";
      return say(w, "won", {});
    }
    if (name !== "strike") w.foes = w.foes.filter((f) => f.life < 1e4);
    d.open = true;
    OPEN[name](w, d);
    return say(w, "lesson", { i: d.i, name });
  }
  d.t += dt;
  HOLD[LESSONS[d.i]](w, d);
  if (!d.open || d.t <= SLOW) return;
  // Gone past the wall without piercing it: whoever keeps going forward would never meet it again.
  if (LESSONS[d.i] === "pierce" && w.me.y > d.wall && !w.me.leap) before(w, d);
  fail(w, d);
}

/**
 * Ten seconds of trial: enough bodies and shots for every rite to have something to do.
 * @param {object} w
 * @param {object} d
 * @param {number} dt
 */
function test(w, d, dt) {
  d.casts += w.events.filter((e) => e.type === "rite").length;
  if (w.mode !== "fight") return;
  // The scales strike with the hold: without any, the rite would show nothing.
  if (d.id === "scales") w.grip = 60;
  if (w.foes.filter((f) => !f.dead).length < 3) {
    const y = 1.6 + (d.wave++ % 2);
    [-2.8, 0, 2.8].forEach((x, i) => spawn(w, "mask", x * 1.5, 9.4, { tx: x, ty: y + (i % 2), pace: 1.3, shots: 3, life: 90 }));
  }
  if ((d.left -= dt) > 0) return;
  w.mode = "won";
  say(w, "won", {});
}
