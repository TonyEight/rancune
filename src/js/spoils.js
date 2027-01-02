/**
 * Spoils: what each enemy leaves, tied to its power. It acts as soon as it is taken, then the ship wears it.
 *
 * Needles only give embers. A constellation also gives one spoil, and whoever falls right after its attack was
 * cut leaves a stronger one.
 *
 * Everything that is worn adds up: another spoil acts beside the others, the same one again goes one step deeper, three at
 * most. One clock holds them all. A spoil or a riposte fills it, a wound takes half of the steps, and when it stops
 * everything goes out together. Three shapes say what matters: a point strikes, a shield protects, a drop helps. The three
 * at once change the whole ship.
 */
import { clamp } from "./math.js";
import { orbless, relive, say, wound } from "./world.js";
import { TOGETHER } from "./crew.js";
import { doubled } from "./surges.js";

/** The three families, in the order of their shapes: see the signs in shaders.js. */
export const FAMILIES = {
  point: { name: "Pointe", text: "frappe" },
  shield: { name: "Bouclier", text: "protège" },
  drop: { name: "Goutte", text: "aide" },
};

/** most: steps of one spoil. clock: seconds that hold them all. strong: steps of a stronger one. heat: force of the ship once whole. */
export const WORN = { most: 3, clock: 9, strong: 2, heat: 1.25 };

/** Most spoils on the field. */
const FIELD_MAX = 5;

/** Seconds during which the enemies aim at the false face. */
const FACE = 3;

/**
 * Every spoil. steps: what each step gives, read by the rules. fall: units per second, 0 when it stays up there. life:
 * seconds before it burns out. family: its shape, and the part of the ship that wears it. pierce: useless without a
 * breakthrough.
 */
export const SPOILS = {
  bone: { name: "Os", family: "shield", text: "Chaque cran arrête un tir", hue: "bone" },
  blood: { name: "Sang", family: "point", text: "Tes coups frappent plus fort", hue: "gold", steps: [1.6, 2.1, 2.7] },
  breath: { name: "Souffle", family: "drop", text: "Réserve pleine, qui baisse à peine", hue: "pale", steps: [0.5, 0.25, 0] },
  hush: { name: "Silence", family: "shield", text: "Les tirs ennemis ralentissent", hue: "jade", steps: [0.65, 0.5, 0.35] },
  face: { name: "Faux visage", family: "shield", text: "Les ennemis visent ton masque", hue: "violet" },
  wick: { name: "Mèche", family: "shield", text: "Brûle les tirs qui t'approchent", hue: "gold", steps: [1.3, 1.6, 2] },
  thread: { name: "Fil", family: "point", text: "Ton arme marque plusieurs ennemis à la fois", hue: "violet" },
  wing: { name: "Aile", family: "drop", text: "La percée revient plus vite", hue: "bone", steps: [0.55, 0.4, 0.25], pierce: true },
  powder: {
    name: "Poudre",
    family: "point",
    text: "Tout éclate autour de toi, sans cesse",
    hue: "gold",
    fall: 0,
    life: 7,
    steps: [4, 3.2, 2.4],
  },
  rail: {
    name: "Rail",
    family: "point",
    text: "Ton arme traverse tout, et s'élargit",
    hue: "pale",
    fall: 0,
    life: 7,
    steps: [1.4, 1.7, 2],
  },
  gaze: {
    name: "Regard",
    family: "shield",
    text: "Plus rien ne bouge, riposte pour recommencer",
    hue: "violet",
    life: 4.5,
    steps: [0.5, 0.8, 1.1],
  },
  ink: {
    name: "Encre",
    family: "point",
    text: "Ta percée coupe plus fort et brûle les tirs",
    hue: "pale",
    pierce: true,
    steps: [1.8, 2.4, 3],
  },
  purse: { name: "Bourse", family: "drop", text: "Les braises viennent à toi et valent plus", hue: "gold", embers: true },
  obol: { name: "Obole", family: "drop", text: "L'emprise recule, trois crans rendent une vie", hue: "jade", life: 4.5 },
  scale: { name: "Écaille", family: "point", text: "Ton arme cherche sa proie, et grossit", hue: "jade" },
  fang: {
    name: "Croc",
    family: "point",
    text: "Toute percée ouvre sa cible",
    hue: "jade",
    fall: 0,
    life: 7,
    pierce: true,
  },
  knot: { name: "Noeud", family: "point", text: "Ce que tu blesses blesse les autres marqués", hue: "violet", steps: [0.3, 0.45, 0.6] },
};

/** What each enemy leaves. */
export const LEFT = {
  mask: "face",
  horned: "blood",
  pilgrim: "breath",
  lantern: "wick",
  bell: "hush",
  weaver: "thread",
  watcher: "wing",
  buoy: "powder",
  wagon: "rail",
  mistress: "gaze",
  quill: "ink",
  bearer: "bone",
  thief: "purse",
  ferrier: "obol",
  fry: "scale",
  eel: "fang",
  moored: "knot",
};

/** Blows of a constellation. */
const LINKED = ["slash", "blow", "medusa", "eclipse"];

/**
 * Puts a spoil on the field. One that the oaths make useless becomes a bone.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 * @param {string} kind
 * @param {boolean} strong
 */
export function leave(w, x, y, kind, strong = false) {
  const from = [x, y];
  const s = SPOILS[kind];
  if ((s.pierce && w.oaths.has("still")) || (s.embers && w.oaths.has("fast"))) kind = "bone";
  if (w.spoils.length >= FIELD_MAX) w.spoils.shift();
  [x, y] = [clamp(x, -4, 4), clamp(y, -7, 6.4)];
  // Two spoils never cover each other: the second one falls beside.
  const way = x > 0 ? -1.4 : 1.4;
  for (let i = 0; i < 5 && w.spoils.some((o) => Math.hypot(o.x - x, o.y - y) < 1.1); i++) x += way;
  w.spoils.push({ x, y, t: 0, kind, strong });
  w.tally.dropped++;
  say(w, "left", { kind, strong, x, y, from });
}

/**
 * Decides what a fallen enemy leaves, from the way it fell.
 * @param {object} w
 * @param {object} f
 * @param {string} how
 */
export function strip(w, f, how) {
  const kind = LEFT[f.kind];
  // Nothing falls in a flight without danger: one thing to learn at a time.
  if (!kind || f.raised || f.boss || f.limb || w.drill) return;
  let linked = LINKED.includes(how) && w.mode === "strike";
  let strong = !!f.elite || (f.open > 0 && !!f.cut);
  if (f.school) {
    // A shoal leaves one spoil for all, with its last member.
    f.school.linked ||= linked;
    f.school.strong ||= strong;
    if (w.foes.some((o) => o.school === f.school && !o.dead)) return;
    [linked, strong] = [f.school.linked, f.school.strong];
  }
  if (f.mate) {
    // Two moored ones leave one, stronger when they fell together.
    f.fell = w.t;
    if (!f.mate.dead) return;
    strong ||= f.fell - f.mate.fell < TOGETHER;
  }
  if (!linked && !strong) return;
  if (w.strike && !f.elite) {
    // One constellation leaves one spoil: it is waited for, and worth going after.
    if (w.strike.spoil) return;
    w.strike.spoil = kind;
  }
  leave(w, f.x, f.y, kind, strong);
}

/** What is done at once, when a spoil is taken, and again by a riposte for those that say it. n: its step. */
const ACTS = {
  bone: (w, n) => (w.me.veil = Math.max(w.me.veil, n)),
  breath: (w) => (w.charge = 100),
  face: (w, n) => (w.lure = { x: w.me.x, y: w.me.y, t: FACE + n }),
  gaze: (w, n, again) => (w.still = Math.max(w.still, again ? stepOf(w, "gaze") : 0.9 + 0.5 * n)),
  obol(w, n) {
    w.grip = Math.max(w.build.gripStart, w.grip - 25);
    if (n === WORN.most) relive(w);
  },
  powder: (w, n) => burst(w, 3.6 + 1.2 * n),
};

/** What a riposte starts again. */
const AGAIN = ["face", "gaze"];

/**
 * Everything bursts around the ship.
 * @param {object} w
 * @param {number} reach
 */
function burst(w, reach) {
  const near = (o) => Math.hypot(o.x - w.me.x, o.y - w.me.y) < reach;
  orbless(w, near);
  for (const f of w.foes) if (!f.dead && !f.away && near(f)) wound(w, f, 70 * w.build.damage, { how: "wave" });
  say(w, "powder", { x: w.me.x, y: w.me.y, reach });
}

/** What the ship wears now. @param {object} w */
export const worn = (w) => Object.keys(w.boons).filter((k) => w.boons[k] > 0);

/**
 * What a spoil gives at its step, or what the ship does without it.
 * @param {object} w
 * @param {string} kind
 * @param {number} [none]
 */
export const stepOf = (w, kind, none = 1) => (w.boons[kind] > 0 ? SPOILS[kind].steps[w.boons[kind] - 1] : none);

/** Seconds of a full clock. @param {object} w */
export const fullClock = (w) => WORN.clock * w.build.lasts;

/**
 * Whether the three families are worn, which changes the whole ship.
 * @param {object} w
 */
export const isWhole = (w) => new Set(worn(w).map((k) => SPOILS[k].family)).size === 3;

/**
 * Says when the ship becomes whole, or stops being so.
 * @param {object} w
 */
function weigh(w) {
  const now = isWhole(w);
  if (now === w.whole) return;
  w.whole = now;
  say(w, now ? "whole" : "parted", { x: w.me.x, y: w.me.y });
}

/**
 * Takes a spoil: it acts, then it is worn.
 * @param {object} w
 * @param {{ kind: string, strong?: boolean, x: number, y: number }} s
 */
export function take(w, { kind, strong = false, x, y }) {
  const n = Math.min(WORN.most, (w.boons[kind] ?? 0) + (strong ? WORN.strong : 1));
  w.boons[kind] = n;
  w.clock = fullClock(w);
  ACTS[kind]?.(w, n, false);
  w.tally.spoils++;
  say(w, "spoil", { kind, strong, x, y, n });
  weigh(w);
  doubled(w, kind);
}

/**
 * A riposte fills the clock, and some of what is worn starts again.
 * @param {object} w
 */
export function rewind(w) {
  if (!worn(w).length) return;
  w.clock = fullClock(w);
  for (const k of AGAIN) if (w.boons[k] > 0) ACTS[k](w, w.boons[k], true);
  say(w, "rewind", { x: w.me.x, y: w.me.y });
}

/**
 * A wound takes half of the steps, the deepest ones first. Deep pockets hold some of them back.
 * @param {object} w
 */
export function spill(w) {
  const all = worn(w).reduce((n, k) => n + w.boons[k], 0);
  let loss = Math.max(all ? 1 : 0, Math.ceil(all / 2) - w.build.effects);
  const lost = [];
  for (; loss > 0; loss--) {
    const k = worn(w).sort((a, b) => w.boons[b] - w.boons[a])[0];
    w.boons[k]--;
    lost.push(k);
  }
  if (!lost.length) return;
  say(w, "spill", { x: w.me.x, y: w.me.y, lost });
  weigh(w);
}

/**
 * A veil has just stopped a shot: the bone that made it loses a step.
 * @param {object} w
 */
export function chip(w) {
  if (!(w.boons.bone > 0)) return;
  w.boons.bone--;
  weigh(w);
}

/**
 * Moves the spoils, gives them to the ship when it touches them, and lets the clock turn.
 * @param {object} w
 * @param {number} dt
 */
export function collect(w, dt) {
  const { me } = w;
  for (const s of w.spoils) {
    const { fall = 1.25, life = 14 } = SPOILS[s.kind];
    s.t += dt;
    s.y -= fall * dt;
    s.x = clamp(s.x + Math.sin(s.t * 1.6) * 0.5 * dt, -4.4, 4.4);
    if (s.y < -9.5 || s.t > life) s.gone = true;
    if (s.gone || Math.hypot(s.x - me.x, s.y - me.y) > 0.95) continue;
    s.gone = true;
    take(w, s);
  }
  w.spoils = w.spoils.filter((s) => !s.gone);
  if (w.lure && (w.lure.t -= dt) <= 0) w.lure = null;
  if (!worn(w).length) return void (w.clock = 0);
  if (w.boons.powder > 0) {
    w.fuse = (w.fuse ?? 0) + dt;
    if (w.fuse > stepOf(w, "powder")) {
      w.fuse = 0;
      burst(w, 3 + 0.8 * w.boons.powder);
    }
  }
  // The clock waits between two acts.
  if (w.breath || (w.clock -= dt) > 0) return;
  const lost = worn(w);
  for (const k of lost) w.boons[k] = 0;
  say(w, "lapsed", { x: me.x, y: me.y, lost });
  weigh(w);
}
