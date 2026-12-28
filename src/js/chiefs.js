/**
 * Chiefs: an enemy that the player knows, bigger, with one more attack. They end the places that matter.
 *
 * The body, the ways and the ordinary attack are the ones of its kind. Only what it adds is written here.
 */
import { crown } from "./foes.js";
import { horde } from "./horde.js";
import { clamp, TAU } from "./math.js";
import { between, say, threat } from "./world.js";

/** What every chief has: life, size, and the seconds between two of its own attacks. */
const CHIEF = { life: 1080, grow: 1.45, every: 5.2, xp: 90, embers: 14 };

/** Ways of the hordes that a chief calls, one attack in two. */
const CALLS = ["cross", "rain", "snake"];

/** Attacks that only chiefs have. Each one is announced by the enemy itself: a riposte can cut it. */
const MORE = {
  // Three strips, one after the other, across the place of the ship.
  rake(w, f) {
    const a = between(w, -0.5, 0.5);
    for (const i of [-1, 0, 1]) {
      const [x, y] = [w.me.x + i * 1.7, w.me.y + i * 0.4];
      line(w, f, x, y, a + Math.PI / 2, { r: 0.45, warn: 0.95 + (i + 1) * 0.22, last: 0.18, slash: true });
    }
  },
  // A figure that closes around the ship.
  cage(w, f) {
    const [from, sides] = [between(w, 0, TAU), 6];
    const points = Array.from({ length: sides }, (_, i) => [
      w.me.x + Math.cos(from + (i / sides) * TAU) * 2.1,
      w.me.y + Math.sin(from + (i / sides) * TAU) * 2.1,
    ]);
    threat(w, { by: f.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1.2, last: 0.2, after: 0.25 });
    say(w, "cage", { x: w.me.x, y: w.me.y });
  },
  // Steps that walk toward the ship.
  steps(w, f) {
    const [dx, dy] = [w.me.x - f.x, w.me.y - f.y];
    for (let i = 1; i <= 5; i++)
      threat(w, {
        by: f.id,
        shape: "circle",
        x: f.x + (dx * i) / 4.4,
        y: f.y + (dy * i) / 4.4,
        r: 1.15,
        warn: 0.7 + i * 0.17,
        last: 0.18,
        after: 0.3,
        claw: true,
      });
  },
  // Three crowns whose doors are never in line.
  tolls(w, f) {
    threat(w, { by: f.id, shape: "circle", x: f.x, y: f.y, r: 1.9, warn: 1.1, last: 0.16, after: 0.2, claw: true });
    f.volley = 3;
  },
  // Two beams that open like scissors.
  scissors(w, f) {
    const a = Math.atan2(w.me.y - f.y, w.me.x - f.x);
    for (const [i, d] of [0.62, -0.62, 0.3, -0.3, 0].entries())
      line(w, f, f.x, f.y, a + d, { r: 0.42, warn: 0.9 + (i >> 1) * 0.3, last: 0.24, beam: true, one: true });
    say(w, "lock", { x: f.x, y: f.y });
  },
};

/**
 * A strip through a point, or that starts from it.
 * @param {object} w
 * @param {object} f
 * @param {number} x
 * @param {number} y
 * @param {number} a
 * @param {object} more one: it starts from the point instead of going through it
 */
function line(w, f, x, y, a, { one, ...more }) {
  const [c, s] = [Math.cos(a) * 22, Math.sin(a) * 22];
  threat(w, { by: f.id, shape: "line", x: one ? x : x - c, y: one ? y : y - s, x2: x + c, y2: y + s, ...more });
}

/** Attacks that the late stars of the survival add to their own, one more each time. */
const PILED = ["rake", "steps", "cage", "scissors", "tolls"];

/**
 * One step of what a late star adds: the further the attempt goes, the more she knows, and the closer the blows.
 * @param {object} w
 * @param {object} f
 * @param {number} dt
 */
export function pile(w, f, dt) {
  const n = w.survival.late;
  toll(w, f, dt);
  if (f.shut || f.away || f.state === "call" || f.y > 8 || (f.wave = (f.wave ?? 3) - dt) > 0) return;
  f.wave = Math.max(1.5, 4.6 - 0.55 * n);
  f.piled = (f.piled ?? -1) + 1;
  w.leading = PILED[f.piled % Math.min(n, PILED.length)];
  MORE[w.leading](w, f);
  w.leading = null;
}

/**
 * Three crowns, one after the other.
 * @param {object} w
 * @param {object} f
 * @param {number} dt
 */
function toll(w, f, dt) {
  if (!f.volley || (f.beatOf = (f.beatOf || 0) - dt) > 0) return;
  f.beatOf = 0.42;
  f.volley--;
  w.leading = "tolls";
  crown(w, f, 24, 3.7, 0, { gap: clamp(Math.atan2(w.me.y - f.y, w.me.x - f.x), -2.6, -0.5) + (f.volley - 1) * 0.5, wide: 0.36 });
  w.leading = null;
}

/** The chiefs: title, words above the name, and the attack they add. */
export const CHIEFS = {
  bearer: { title: "Le Grand Battant", over: "Celui qui ferme", more: "steps", life: 0.8 },
  pilgrim: { title: "Le Doyen", over: "Celui qui marche devant", more: "tolls" },
  eel: { title: "La Vieille Murène", over: "Celle qui attendait", more: "cage", life: 0.8 },
  weaver: { title: "La Couturière", over: "Celle qui recoud", more: "rake" },
  bell: { title: "Le Bourdon", over: "Celui qui sonne la fin", more: "tolls" },
  ferrier: { title: "Le Grand Passeur", over: "Celui qui rappelle", more: "steps" },
  watcher: { title: "Le Chef de patrouille", over: "Celui qui a l'ordre", more: "scissors" },
  thief: { title: "Le Receleur", over: "Celui qui garde tout", more: "rake" },
  wagon: { title: "La Motrice", over: "Celle qui tire le convoi", more: "scissors", life: 0.8 },
  horned: { title: "Le Bélier", over: "Celui qui enfonce", more: "steps", life: 0.8 },
  mistress: { title: "La Directrice", over: "Celle qui compte", more: "cage" },
  quill: { title: "La Grande Plume", over: "Celle qui efface", more: "cage" },
  lantern: { title: "Le Phare", over: "Celui qui ne s'éteint pas", more: "scissors" },
};

/**
 * What a kind becomes when it leads. Merged into the enemy when it comes in.
 * @param {string} kind
 * @param {{ life: number, r: number, size: number }} base the ordinary one, as it would come now
 * @param {number} scale how much stronger than on paper enemies are now
 */
export const chiefOf = (kind, base, scale) => ({
  chief: true,
  boss: true,
  title: CHIEFS[kind].title,
  life: CHIEF.life * (CHIEFS[kind].life ?? 1) * scale,
  size: base.size * CHIEF.grow,
  r: base.r * 1.25,
  xp: CHIEF.xp,
  embers: CHIEF.embers,
  stay: 1e9,
  next: 3.4,
});

/**
 * One step of what a chief adds to its kind.
 * @param {object} w
 * @param {object} f
 * @param {number} dt
 */
export function lead(w, f, dt) {
  if (f.next < CHIEF.every - 1.1) toll(w, f, dt);
  if (f.away || (f.next -= dt * Math.min(1.5, Math.sqrt(w.hard))) > 0) return;
  f.next = CHIEF.every;
  w.leading = CHIEFS[f.kind].more;
  MORE[w.leading](w, f);
  w.leading = null;
  // It never fights alone: what it calls is also what a constellation needs.
  f.calls_ = (f.calls_ ?? 0) + 1;
  if (f.calls_ % 2) return;
  say(w, "rally", { x: f.x, y: f.y });
  horde(CALLS[(f.calls_ >> 1) % CALLS.length], 14)(w);
}
