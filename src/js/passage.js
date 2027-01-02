/**
 * Flights between the fights: the city flown over, the voices of the radio, the places without a fight, and the choices.
 *
 * Nobody shoots here and nothing can be lost. A flight is a list of moments: a voice, a gesture, or lights to fly into.
 * Voices follow the time of the ship: a raised thumb slows them down. They never speak while something has to be dodged.
 * Nothing here draws: see beacons.js for the picture and voice.js for the words.
 */
import { between, EDGE, newWorld, say } from "./world.js";
import { clamp, mix } from "./math.js";

/** Seconds a voice stays: at least, then for each letter. About two hundred words in a minute. */
export const VOICE = { least: 1.1, letter: 0.05 };

/** A light to fly into: its size, and the seconds the ship stays in it. heavy: for a choice that cannot be undone. */
export const DOOR = { r: 1.25, hold: 0.75, heavy: 1.5 };

/** What the ship can light around itself, and the seconds that show what was hidden. */
export const LAMP = { r: 1.35, hold: 0.55, dark: 0.8 };

/** How near the ship must be to hear a voice that moves. */
export const TUNE = { r: 1.7 };

/** Somebody carried: how near to take them, where they go, and the speed that makes them fall. */
export const LOAD = { r: 0.8, home: 1.1, fast: 17 };

/** Searchlights: seconds to hold out, seconds between two beams, and what being seen costs. */
export const HUNT = { last: 12, every: 1.1, seen: 0.8, most: 18 };

/** Where the hidden things are, for three or four of them. */
const SPOTS = [
  [
    [-3, 1.6],
    [3.1, 3.2],
    [0.6, -1.2],
    [-2.6, -5],
  ],
  [
    [2.9, 0.4],
    [-3.1, 3],
    [-0.8, -2],
    [2.8, -5.2],
  ],
];

/** Where those who must be carried wait, then where they are brought. */
const QUAY = { from: [[-3.2, -5.4], [3.2, -3.4], [-3, -0.6]], to: [1.6, 3] }; // prettier-ignore

/**
 * A moment of a flight. say: one line. task: a gesture, with the lines it brings. doors: lights to choose from, with what
 * is asked and the lines heard meanwhile. then: lines that follow each light.
 * @typedef {{ say?: [string | null, string], task?: string, lines?: Array<[string | null, string]>, doors?: object[], ask?: string,
 *   then?: Record<string, Array<[string | null, string]>>, heavy?: boolean }} Moment
 */

/**
 * Starts a flight without danger.
 * @param {object} how
 * @param {object} how.hero
 * @param {number} how.night
 * @param {Moment[]} how.moments
 * @param {number} [how.seed]
 * @param {{ x: number, y: number } | null} [how.from] where the ship already is
 * @param {number} [how.fervor] kept from the flight before
 * @param {number} [how.voices] how long the voices stay, 1 for the ordinary time, 0 to wait for the player
 * @param {object | null} [how.map] what the city shows when it is seen from above: see city() in voyage.js
 * @param {string[]} [how.forms]
 */
export function newPassage({ hero, night, moments, seed = 1, from = null, fervor = 0, voices = 1, map = null, forms }) {
  const w = newWorld({ seed, fight: "lesson", night, hero: { ...hero, worn: [null, null] }, level: "tale", warmth: fervor, forms });
  if (from) Object.assign(w.me, { x: from.x, y: clamp(from.y, EDGE.low, EDGE.top) });
  w.mute = true;
  w.me.safe = 0;
  w.drill = {
    kind: "passage",
    moments: [...moments],
    i: -1,
    /** Lines that wait for their turn, the one being said, and its time. */
    queue: [],
    voice: null,
    voices,
    /** Asked from outside: go to the next line. */
    next: false,
    task: null,
    doors: null,
    ask: "",
    chosen: null,
    /** Everything chosen, in order. */
    picks: [],
    /** True until the hand has touched the ship: voices do not wait for it. */
    idle: false,
    map,
    /** Times the ship was seen, and seconds since the last ember on the way. */
    seen: 0,
    trail: 0,
    t: 0,
  };
  return w;
}

/**
 * Cuts lines into as many parts as there are things to do, without changing their order.
 * @param {any[]} lines
 * @param {number} most
 */
export function parts(lines, most) {
  const n = Math.max(1, Math.min(most, lines.length));
  return Array.from({ length: n }, (_, i) => lines.slice(Math.round((i * lines.length) / n), Math.round(((i + 1) * lines.length) / n)));
}

/** What each gesture prepares. */
const OPEN = {
  light(w, d, m) {
    const shape = SPOTS[w.night % 2];
    return { left: parts(m.lines, 4), spots: shape.slice(0, Math.max(3, Math.min(4, m.lines.length))).map(([x, y]) => ({ x, y, held: 0, found: false })) }; // prettier-ignore
  },
  signal: (w, d, m) => ({ left: [m.lines], at: [0, 0], phase: between(w, 0, 6), tuned: 0 }),
  carry: (w, d, m) => ({
    left: parts(m.lines, 3),
    loads: QUAY.from.slice(0, Math.max(2, Math.min(3, m.lines.length))).map(([x, y]) => ({ x, y, home: false, held: false })),
    to: QUAY.to,
  }),
  flee: () => ({ left: [], rest: HUNT.last, past: 0, wait: 1.2, n: 0 }),
};

/**
 * One part of the lines, for one thing done. What is left over comes with the last one.
 * @param {object} d the flight
 * @param {{ left: object[][] }} k the gesture
 * @param {boolean} [last]
 */
const earn = (d, k, last) => {
  const part = last ? k.left.splice(0).flat() : (k.left.shift() ?? []);
  d.queue.push(...part);
};

/** Follows each gesture. Returns true once it is over. */
const HOLD = {
  light(w, d, k, dt) {
    w.dark = mix(w.dark, LAMP.dark, 0.04);
    const { me } = w;
    for (const s of k.spots) {
      if (s.found) continue;
      const near = Math.hypot(me.x - s.x, me.y - s.y) < LAMP.r;
      s.held = clamp(s.held + (near ? dt : -dt) / LAMP.hold);
      if (s.held < 1) continue;
      s.found = true;
      say(w, "light", { x: s.x, y: s.y });
      earn(
        d,
        k,
        k.spots.every((o) => o.found),
      );
    }
    return k.spots.every((s) => s.found);
  },
  signal(w, d, k, dt) {
    const { me } = w;
    if (k.left.length) earn(d, k, true);
    k.phase += dt;
    k.at = [3.1 * Math.sin(k.phase * 0.43), -1 + 3 * Math.sin(k.phase * 0.71 + 1)];
    const near = Math.hypot(me.x - k.at[0], me.y - k.at[1]) < TUNE.r;
    k.tuned = clamp(k.tuned + (near ? 3 : -2) * dt);
    return !d.queue.length && !d.voice;
  },
  carry(w, d, k) {
    const { me } = w;
    const load = k.loads.find((l) => l.held);
    if (load) {
      // Whoever is carried hangs under the ship, and lets go when it is thrown about.
      [load.x, load.y] = [mix(load.x, me.x, 0.3), mix(load.y, me.y - 0.7, 0.3)];
      if (Math.hypot(me.vx, me.vy) > LOAD.fast || me.leap) {
        Object.assign(load, { held: false, loose: 0.7 });
        say(w, "slip", { x: load.x, y: load.y });
      } else if (Math.hypot(load.x - k.to[0], load.y - k.to[1]) < LOAD.home) {
        Object.assign(load, { held: false, home: true });
        say(w, "light", { x: k.to[0], y: k.to[1] });
        earn(
          d,
          k,
          k.loads.every((l) => l.home),
        );
      }
    } else
      for (const l of k.loads) {
        if (l.home) continue;
        if ((l.loose = Math.max(0, (l.loose ?? 0) - 1 / 60)) > 0) continue;
        if (Math.hypot(me.x - l.x, me.y - l.y) > LOAD.r) continue;
        l.held = true;
        say(w, "lift", { x: l.x, y: l.y });
        break;
      }
    return k.loads.every((l) => l.home);
  },
  flee(w, d, k, dt) {
    const { me } = w;
    // The last word said before is heard to its end: nothing falls on a voice.
    if (d.voice || d.queue.length) return false;
    if (w.events.some((e) => e.type === "hurt")) {
      d.seen++;
      // It lasts longer for whoever is seen, and it always ends.
      if (k.past + k.rest < HUNT.most) k.rest += HUNT.seen;
      say(w, "seen", { x: me.x, y: me.y });
    }
    k.rest -= dt;
    k.past += dt;
    if (k.rest <= 0) {
      w.zones = [];
      return true;
    }
    k.wait -= dt;
    if (k.wait > 0 || k.rest < 1.4) return false;
    k.wait = HUNT.every;
    const beam = (x, y, x2, y2, r = 0.55) => w.zones.push({ t: 0, live: false, shape: "line", x, y, x2, y2, r, warn: 1.05, last: 0.22, from: "tower:line" }); // prettier-ignore
    const lean = between(w, -2.6, 2.6);
    // One looks for the ship, the others close the ways around it.
    if (k.n % 3 === 2) beam(-6, me.y - lean * 0.5, 6, me.y + lean * 0.5);
    else beam(me.x - lean, 9, me.x + lean, -9);
    if (k.n > 4 && k.n % 2) beam(me.x + (me.x > 0 ? -2.6 : 2.6), 9, me.x + (me.x > 0 ? -2.6 : 2.6), -9, 0.45);
    k.n++;
    return false;
  },
};

/**
 * Starts the next line that waits.
 * @param {object} w
 * @param {object} d
 */
function speak(w, d) {
  const line = d.queue.shift();
  if (!line) return void (d.voice = null);
  const [who, text] = line;
  d.voice = { who, text, t: 0, last: (VOICE.least + VOICE.letter * text.length) * (d.voices || 1) };
  say(w, "voice", { who, text });
}

/**
 * Goes to the next moment, or ends the flight.
 * @param {object} w
 * @param {object} d
 */
function forward(w, d) {
  const m = d.moments[++d.i];
  Object.assign(d, { task: null, doors: null, ask: "", t: 0 });
  if (!m) {
    w.zones = [];
    w.mode = "won";
    return say(w, "won", {});
  }
  if (m.say) d.queue.push(m.say);
  if (m.task) d.task = { kind: m.task, ...OPEN[m.task](w, d, m) };
  if (m.doors) {
    d.queue.push(...(m.lines ?? []));
    d.ask = m.ask ?? "";
    // A light lit on the ship itself waits until the ship has left it: nobody chooses without moving.
    d.doors = m.doors.map((o) => ({ ...o, held: 0, shut: Math.hypot(w.me.x - o.x, w.me.y - o.y) < DOOR.r }));
  }
  say(w, "moment", { task: m.task ?? null, doors: m.doors?.length ?? 0 });
}

/**
 * Lights to fly into: staying in one is choosing it.
 * @param {object} w
 * @param {object} d
 * @param {Moment} m
 * @param {number} dt
 */
function enter(w, d, m, dt) {
  const { me } = w;
  for (const o of d.doors) {
    const inside = Math.hypot(me.x - o.x, me.y - o.y) < DOOR.r;
    if (!inside) o.shut = false;
    o.held = clamp(o.held + (inside && !o.shut && !me.leap ? dt : -2 * dt) / (m.heavy ? DOOR.heavy : DOOR.hold));
    if (o.held < 1) continue;
    return pick(w, o.id);
  }
}

/**
 * Chooses a light, by flying into it or from the keyboard.
 * @param {object} w
 * @param {string | number} id
 */
export function pick(w, id) {
  const d = w.drill;
  const o = d.doors?.find((x) => x.id === id);
  if (!o) return;
  const m = d.moments[d.i];
  d.chosen = id;
  d.picks.push(id);
  // What was still to be said no longer matters: the answer does.
  d.queue = [...(m.then?.[id] ?? [])];
  d.voice = null;
  say(w, "chosen", { id, x: o.x, y: o.y });
  forward(w, d);
}

/**
 * Embers on the way: something to do with the hand while somebody speaks, and a little fervour for the fight.
 * @param {object} w
 * @param {object} d the flight
 * @param {number} dt
 */
function strew(w, d, dt) {
  if ((d.trail -= dt) > 0) return;
  d.trail = 0.34;
  w.embers.push({ x: 2.9 * Math.sin(w.t * 0.9 + w.night), y: 9, vx: 0, vy: -3.4, t: 0 });
}

/**
 * Follows the flight, after each step of the rules.
 * @param {object} w
 * @param {object} d
 * @param {number} dt
 */
export function passage(w, d, dt) {
  if (w.mode !== "fight") return;
  w.grip = Math.min(w.grip, 20);
  if (d.i < 0) return forward(w, d);
  const m = d.moments[d.i];
  const flow = dt * (d.idle ? 1 : Math.max(w.flow, 0.3));
  d.t += flow;
  if (m.task !== "light") w.dark = Math.max(0, mix(w.dark, 0, 0.06));
  const k = d.task;
  if (d.voice) {
    // A voice that moves is only heard near it.
    const near = k?.kind === "signal" ? k.tuned : 1;
    d.voice.t += flow * (near > 0.5 ? 1 : 0);
    if (d.next || (d.voices && d.voice.t >= d.voice.last)) {
      d.voice = null;
      if (d.next && !d.queue.length) say(w, "voice", { who: null, text: "" });
    }
  }
  d.next = false;
  if (!d.voice && d.queue.length) speak(w, d);
  if (d.doors) return enter(w, d, m, flow);
  if (k) {
    if (HOLD[k.kind](w, d, k, flow) && !d.queue.length && !d.voice) forward(w, d);
    return;
  }
  if (!d.map) strew(w, d, flow);
  if (!d.queue.length && !d.voice) forward(w, d);
}
