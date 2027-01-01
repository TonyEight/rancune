/**
 * Spoils: what each enemy leaves, tied to its power. It acts as soon as it is taken, and nothing is stored.
 *
 * Needles only give embers. A constellation also gives the spoil, and whoever falls right after its attack was
 * cut leaves a stronger one.
 *
 * A player in a fight cannot learn fifteen drawings. Three shapes say what matters: a point strikes, a shield protects,
 * a drop helps. One effect at a time works in each family, so the shape also tells what will be lost.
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

/** Effects of one family that work at the same time. */
export const EACH = 1;

/** Most spoils on the field. */
const FIELD_MAX = 5;

/** How much longer a stronger spoil works. */
const STRONGER = 1.6;

/**
 * Every spoil. last: seconds of effect, 0 when it is immediate. fall: units per second, 0 when it stays up there.
 * life: seconds before it burns out. family: its shape, and the effect it takes the place of. pierce: useless without a
 * breakthrough.
 */
export const SPOILS = {
  bone: { name: "Os", family: "shield", text: "Absorbe le prochain tir", strong: "Absorbe les deux prochains tirs", hue: "bone", last: 0 },
  blood: { name: "Sang", family: "point", text: "Dégâts doublés", hue: "gold", last: 8 },
  breath: { name: "Souffle", family: "drop", text: "Réserve pleine, qui ne baisse plus", hue: "pale", last: 6 },
  hush: { name: "Silence", family: "shield", text: "Tirs ennemis deux fois plus lents", hue: "jade", last: 7 },
  face: { name: "Faux visage", family: "shield", text: "Les ennemis visent ton masque", hue: "violet", last: 6 },
  wick: { name: "Mèche", family: "shield", text: "Brûle les tirs qui t'approchent", hue: "gold", last: 8 },
  thread: { name: "Fil", family: "point", text: "Ton arme marque deux ennemis à la fois", hue: "violet", last: 9 },
  wing: { name: "Aile", family: "drop", text: "La percée revient deux fois plus vite", hue: "bone", last: 11, pierce: true },
  powder: {
    name: "Poudre",
    family: "point",
    text: "Tout éclate autour de toi",
    strong: "Tout éclate, partout",
    hue: "gold",
    last: 0,
    fall: 0,
    life: 7,
  },
  rail: { name: "Rail", family: "point", text: "Ton arme traverse tout", hue: "pale", last: 8, fall: 0, life: 7 },
  gaze: { name: "Regard", family: "shield", text: "Plus rien ne bouge", hue: "violet", last: 0, life: 4.5 },
  ink: { name: "Encre", family: "point", text: "Ta percée coupe deux fois plus fort", hue: "pale", last: 10, pierce: true },
  purse: { name: "Bourse", family: "drop", text: "Les braises viennent à toi et comptent double", hue: "gold", last: 9, embers: true },
  obol: {
    name: "Obole",
    family: "drop",
    text: "L'emprise recule",
    strong: "L'emprise recule et rend une vie",
    hue: "jade",
    last: 0,
    life: 4.5,
  },
  scale: { name: "Écaille", family: "point", text: "Ton arme cherche sa proie toute seule", hue: "jade", last: 7 },
  fang: { name: "Croc", family: "point", text: "Toute percée ouvre sa cible", hue: "jade", last: 10, fall: 0, life: 7, pierce: true },
  knot: { name: "Noeud", family: "point", text: "Ce que tu blesses blesse les autres marqués", hue: "violet", last: 8 },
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
  const s = SPOILS[kind];
  if ((s.pierce && w.oaths.has("still")) || (s.embers && w.oaths.has("fast"))) kind = "bone";
  if (w.spoils.length >= FIELD_MAX) w.spoils.shift();
  [x, y] = [clamp(x, -4, 4), clamp(y, -7, 6.4)];
  // Two spoils never cover each other: the second one falls beside.
  const way = x > 0 ? -1.4 : 1.4;
  for (let i = 0; i < 5 && w.spoils.some((o) => Math.hypot(o.x - x, o.y - y) < 1.1); i++) x += way;
  w.spoils.push({ x, y, t: 0, kind, strong });
  w.tally.dropped++;
  say(w, "left", { kind, strong, x, y });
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
    // One constellation leaves two spoils at most, never twice the same.
    w.strike.spoils ??= [];
    if (w.strike.spoils.length > 1 || w.strike.spoils.includes(kind)) return;
    w.strike.spoils.push(kind);
  }
  leave(w, f.x, f.y, kind, strong);
}

/** What the immediate ones do. */
const ACTS = {
  bone: (w, strong) => (w.me.veil = Math.max(w.me.veil, strong ? 2 : 1)),
  breath: (w) => (w.charge = 100),
  face: (w) => (w.lure = { x: w.me.x, y: w.me.y }),
  gaze: (w, strong) => (w.still = Math.max(w.still, strong ? 2.6 : 1.6)),
  obol(w, strong) {
    w.grip = Math.max(w.build.gripStart, w.grip - 25);
    if (strong) relive(w);
  },
  powder(w, strong) {
    const near = (o) => strong || Math.hypot(o.x - w.me.x, o.y - w.me.y) < 4.8;
    orbless(w, near);
    for (const f of w.foes) if (!f.dead && !f.away && near(f)) wound(w, f, 70 * w.build.damage, { how: "wave" });
  },
};

/**
 * Effects at work in the same family as a spoil: one of them gives way when it is taken.
 * @param {object} w
 * @param {string} kind
 */
export const rivals = (w, kind) =>
  SPOILS[kind].last ? Object.keys(w.boons).filter((k) => w.boons[k] > 0 && k !== kind && SPOILS[k].family === SPOILS[kind].family) : [];

/**
 * Takes a spoil: its effect starts now.
 * @param {object} w
 * @param {{ kind: string, strong?: boolean, x: number, y: number }} s
 */
export function take(w, { kind, strong = false, x, y }) {
  const { last } = SPOILS[kind];
  const ended = [];
  ACTS[kind]?.(w, strong);
  if (last) {
    const running = rivals(w, kind);
    if (running.length >= EACH + w.build.effects) ended.push(running.sort((a, b) => w.boons[a] - w.boons[b])[0]);
    for (const k of ended) w.boons[k] = 0;
    w.boons[kind] = Math.max(w.boons[kind] ?? 0, last * (strong ? STRONGER : 1) * w.build.lasts);
  }
  w.tally.spoils++;
  say(w, "spoil", { kind, strong, x, y, ended });
  doubled(w, kind);
}

/**
 * Moves the spoils, gives them to the ship when it touches them, and lets time eat the effects.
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
  // Time stops eating them between two acts.
  if (!w.breath) for (const k of Object.keys(w.boons)) w.boons[k] = Math.max(0, w.boons[k] - dt);
  if (!(w.boons.face > 0)) w.lure = null;
}
