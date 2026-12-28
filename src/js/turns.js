/**
 * The turn of each place: the moment when it stops being a mere background and changes the way to fly.
 *
 * A turn starts with the second act of a fight. It can move the walls, blow, put out the lights, silence the needles
 * or strike by itself. Everything that hurts is announced on the field first, like the attacks of the enemies.
 */
import { chase, clamp } from "./math.js";
import { between, orb, say, spawn, threat } from "./world.js";

/** Limits of the field for the ship when nothing pushes them. */
export const FIELD = { left: -4.45, right: 4.45, low: -7.9, top: 7.2 };

/** Seconds for a turn to settle, or to go away. */
const EASE = 1.6;

/**
 * True once every so many seconds, faster when the fight is harder.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 * @param {number} every
 */
function due(w, s, dt, every) {
  s.clock += dt * Math.min(1.45, w.hard ** 0.3);
  if (s.clock < every) return false;
  s.clock = 0;
  s.n++;
  return true;
}

/**
 * A dangerous strip from one point to another.
 * @param {object} w
 * @param {number[]} from
 * @param {number[]} to
 * @param {number} r
 * @param {object} more
 */
const strip = (w, [x, y], [x2, y2], r, more) => threat(w, { shape: "line", x, y, x2, y2, r, turn: true, ...more });

/**
 * A dangerous rectangle.
 * @param {object} w
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 * @param {object} more
 */
const box = (w, x1, y1, x2, y2, more) =>
  threat(w, {
    shape: "poly",
    points: [
      [x1, y1],
      [x2, y1],
      [x2, y2],
      [x1, y2],
    ],
    x: (x1 + x2) / 2,
    y: (y1 + y2) / 2,
    turn: true,
    ...more,
  });

/**
 * Every turn. name and text: what the player reads when it starts. step: what it does, k going from 0 to 1 while it
 * settles. kind: how it is drawn, when the field alone does not tell it.
 */
export const TURNS = {
  quay: {
    name: "La houle se lève",
    text: "Elle te porte d'un bord à l'autre. Corrige sans arrêt.",
    step: (w, s, k) => (w.wind = [Math.sin(s.t * 1.15) * 3 * k, Math.cos(s.t * 0.8) * 0.9 * k]),
  },
  market: {
    name: "Le toit de la halle lâche",
    text: "Les poutres tombent là où tu te tiens. Ne reste pas en place.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 1.5)) return;
      const x = clamp(w.me.x + between(w, -0.6, 0.6), -4, 4);
      const slope = between(w, -0.8, 0.8);
      strip(w, [x - 1.5, w.me.y - slope], [x + 1.5, w.me.y + slope], 0.5, { warn: 1.05, last: 0.22, slash: true });
    },
  },
  clinic: {
    name: "La lumière se coupe",
    text: "Tu ne vois plus que ce que ton vaisseau éclaire. Les tirs, eux, brillent.",
    step: (w, s, k) => (w.dark = 0.94 * k),
  },
  pier: {
    name: "La jetée casse en deux",
    text: "Une moitié du ciel disparaît, puis l'autre. Suis celle qui reste.",
    step(w, s, k, dt) {
      // One half closes slowly, stays shut for a moment, then the other one takes its turn.
      const way = Math.sin(s.t * 0.62);
      const shut = clamp(Math.abs(way) * 1.7) * k;
      w.edge.left = chase(w.edge.left, way > 0 ? FIELD.left + 4.3 * shut : FIELD.left, 3, dt);
      w.edge.right = chase(w.edge.right, way < 0 ? FIELD.right - 4.3 * shut : FIELD.right, 3, dt);
    },
  },
  tank: {
    name: "La cuve se vide",
    text: "Des colonnes d'eau tombent. Glisse entre deux.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 2.1)) return;
      const lanes = [-3.6, -1.2, 1.2, 3.6];
      const open = Math.floor(between(w, 0, 3.999));
      lanes.forEach((x, i) => {
        if (i !== open && i !== (open + 2) % 4) strip(w, [x, 9.5], [x, -9.5], 0.85, { warn: 1.15, last: 0.75, water: true });
      });
    },
  },
  tunnel: {
    name: "Le tunnel se resserre",
    text: "Les parois avancent et reculent. Garde le milieu.",
    step(w, s, k) {
      const tight = (1.55 + 0.75 * Math.sin(s.t * 0.9)) * k;
      [w.edge.left, w.edge.right] = [FIELD.left + tight, FIELD.right - tight];
    },
  },
  cranes: {
    name: "Une grue tombe",
    text: "Elle coupe le ciel en deux et brûle un moment. Perce pour passer de l'autre côté.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, s.n ? 9 : 1.2)) return;
      const way = s.n % 2 ? 1 : -1;
      const y = clamp(w.me.y + 2.4, -4.5, 0.5);
      strip(w, [-way * 5.2, y - 1.3], [way * 5.2, y + 1.3], 0.42, { warn: 1.5, last: 3.6, mast: true });
      say(w, "crane", { x: 0, y });
    },
  },
  register: {
    name: "L'encre te suit",
    text: "Chaque endroit où tu passes devient mortel. Ne reviens pas sur tes pas.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 0.5)) return;
      threat(w, { shape: "circle", x: w.me.x, y: w.me.y, r: 0.62, warn: 1.25, last: 1.3, turn: true, blot: true });
    },
  },
  dam: {
    name: "L'eau monte",
    text: "Le fond du ciel se remplit. Tu te bats de plus en plus près d'eux.",
    kind: "water",
    step: (w, s, k) => (w.edge.low = FIELD.low + (2.6 + 2.2 * Math.sin(s.t * 0.45 - 0.9)) * k),
  },
  school: {
    name: "La marelle",
    text: "Au coup de cloche, une case sur deux s'ouvre. Saute dans l'autre.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 3.6)) return;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          if ((i + j + s.n) % 2)
            box(w, -4.8 + i * 2.4, -9 + j * 3.4, -2.4 + i * 2.4, -5.6 + j * 3.4, { warn: 1.35, last: 0.4, tile: true });
      say(w, "tollFoe", { x: 0, y: 6.5 });
    },
  },
  ferry: {
    name: "Le bac se couche",
    text: "Tout glisse d'un côté, puis de l'autre.",
    kind: "tilt",
    step: (w, s, k) => (w.wind = [clamp(Math.sin(s.t * 0.7) * 2.2, -1, 1) * 3.9 * k, 0]),
  },
  hush: {
    name: "Le silence",
    text: "Quand le stade se tait, tes aiguilles aussi. Perce, et fige le temps.",
    step(w, s, k) {
      const was = w.mute;
      w.mute = s.t % 8.5 > 4.2;
      // What the needles do not spend comes back to the hand.
      if (w.mute) [w.charge, w.me.dashWait] = [Math.min(100, w.charge + 0.16), Math.max(0, w.me.dashWait - 0.012)];
      if (w.mute !== was) say(w, "mute", { on: w.mute, x: w.me.x, y: w.me.y });
    },
  },
  chapel: {
    name: "Les cierges s'éteignent",
    text: "Il en reste deux. Dans leur lumière, les tirs brûlent.",
    step(w, s, k, dt) {
      w.dark = 0.86 * k;
      s.lights ??= [
        [-2.4, -4],
        [2.4, -2.4],
      ];
      s.lights.forEach((l, i) => {
        l[0] = chase(l[0], Math.sin(s.t * 0.42 + i * 2.6) * 3.4, 1.2, dt);
        l[1] = chase(l[1], -3.6 + Math.cos(s.t * 0.55 + i * 2.1) * 2.6, 1.2, dt);
      });
      for (const o of w.orbs)
        if (s.lights.some(([x, y]) => Math.hypot(o.x - x, o.y - y) < 1.35 * k)) ((o.gone = true), say(w, "ash", { x: o.x, y: o.y }));
    },
  },
  islet: {
    name: "Le tourbillon",
    text: "Il t'aspire vers le milieu. Tourne avec lui.",
    kind: "whirl",
    step(w, s, k, dt) {
      const [dx, dy] = [w.me.x, w.me.y + 3];
      const d = Math.hypot(dx, dy) || 1;
      w.wind = [((-dx * 0.75 - dy * 1.15) / d) * 2.7 * k, ((-dy * 0.75 + dx * 1.15) / d) * 2.7 * k];
      if (due(w, s, dt, 2.4)) threat(w, { shape: "circle", x: 0, y: -3, r: 1.25, warn: 1, last: 1.2, turn: true, blot: true });
    },
  },
  guard: {
    name: "Les projecteurs s'allument",
    text: "Sors de la lumière : elle guide leurs tirs.",
    step(w, s, k, dt) {
      s.beams = [0, 1].map((i) => {
        const a = -Math.PI / 2 + Math.sin(s.t * 0.75 + i * 2.4) * 0.5;
        return { x: i ? 3.4 : -3.4, y: 9, a };
      });
      const lit = s.beams.some((b) => {
        const [dx, dy] = [w.me.x - b.x, w.me.y - b.y];
        return Math.abs(Math.atan2(dy, dx) - b.a) < 0.115;
      });
      s.seen = lit ? (s.seen || 0) + dt : Math.max(0, (s.seen || 0) - dt * 2);
      if (s.seen < 0.45) return;
      s.seen = 0;
      for (const b of s.beams) {
        const a = Math.atan2(w.me.y - 8.6, w.me.x - b.x);
        for (const d of [-0.12, 0, 0.12]) orb(w, b.x, 8.6, a + d, 7, { shape: 1, r: 0.14 });
      }
      say(w, "lock", { x: w.me.x, y: w.me.y });
    },
  },
  names: {
    name: "Le tampon",
    text: "Il frappe une rangée entière. Change d'étage avant lui.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 2.3)) return;
      const rows = [-7, -4, -1];
      const at = rows.reduce((best, y) => (Math.abs(y - w.me.y) < Math.abs(best - w.me.y) ? y : best));
      const more = s.n % 3 === 0 ? rows.filter((y) => y !== at)[Math.floor(between(w, 0, 1.999))] : null;
      for (const y of [at, more]) if (y !== null) strip(w, [-5.5, y], [5.5, y], 1.35, { warn: 1.25, last: 0.25, scale: true });
    },
  },
  viaduct: {
    name: "Un train sur ta voie",
    text: "Il arrive par derrière, sur deux voies. La troisième est libre.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 3.1)) return;
      const open = Math.floor(between(w, 0, 2.999));
      [-3.1, 0, 3.1].forEach((x, i) => i !== open && strip(w, [x, -9.5], [x, 9.5], 1.2, { warn: 1.2, last: 0.4, beam: true }));
      say(w, "rush", { x: 0, y: -8, angle: Math.PI / 2 });
    },
  },
  house: {
    name: "Le couloir",
    text: "Il n'y a plus qu'un passage, et il bouge. Reste dedans.",
    step(w, s, k) {
      const x = Math.sin(s.t * 0.85) * 2.3;
      w.edge.left = FIELD.left + (x - 2.05 - FIELD.left) * k;
      w.edge.right = FIELD.right + (x + 2.05 - FIELD.right) * k;
    },
  },
  water: {
    name: "Tu coules",
    text: "Le fond t'attire, et il mord. Remonte.",
    kind: "sink",
    step(w, s, k, dt) {
      w.wind = [Math.sin(s.t * 0.6) * 0.8 * k, -3.1 * k];
      if (due(w, s, dt, 1.6)) strip(w, [-5.5, -8.4], [5.5, -8.4], 1.5, { warn: 0.9, last: 0.5, water: true });
    },
  },
  roof: {
    name: "L'orage éclate",
    text: "La foudre tombe droit sur toi, une seconde après. Bouge, puis reviens.",
    kind: "storm",
    step(w, s, k, dt) {
      w.wind = [Math.sign(Math.sin(s.t * 0.9)) * 1.7 * k, 0];
      if (!due(w, s, dt, 2.1)) return;
      for (const x of [w.me.x, clamp(-w.me.x + between(w, -1, 1), -4, 4)])
        strip(w, [x + between(w, -0.8, 0.8), 9.5], [x, -9.5], 0.55, { warn: 1, last: 0.24, beam: true });
    },
  },
  abyss: {
    name: "La pression",
    text: "Le ciel rétrécit de tous les côtés à la fois.",
    kind: "press",
    step(w, s, k) {
      const tight = (1.9 + 0.5 * Math.sin(s.t * 1.3)) * k;
      Object.assign(w.edge, {
        left: FIELD.left + tight,
        right: FIELD.right - tight,
        low: FIELD.low + tight * 0.9,
        top: FIELD.top - tight * 2.4,
      });
    },
  },
  beach: {
    name: "Midi tape",
    text: "Mets-toi à l'ombre avant que la lumière tombe.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 4.6)) return;
      const x = clamp(w.me.x + (w.me.x > 0 ? -1 : 1) * between(w, 1.6, 3.2), -3.6, 3.6);
      const safe = [
        [x, clamp(w.me.y + between(w, -1, 2), -6.6, -1), 1.45],
        [-x, clamp(w.me.y + between(w, -1, 2), -6.6, -1), 1.2],
      ];
      threat(w, { shape: "gaze", safe, x: 0, y: 7, warn: 1.9, last: 0.3, after: 0.3, turn: true });
      say(w, "regard", { x: 0, y: 7, safe });
    },
  },
  outing: {
    name: "La marée",
    text: "Les vagues avancent d'un bloc. Trouve le trou, ou perce.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 4.4)) return;
      const hole = clamp(w.me.x + between(w, -2.6, 2.6), -3, 3);
      const more = { warn: 0.9, last: 4.4, move: [0, -3.9], water: true };
      strip(w, [-6, 5.6], [hole - 1.35, 5.6], 0.3, more);
      strip(w, [hole + 1.35, 5.6], [6, 5.6], 0.3, more);
    },
  },
  edge: {
    name: "Le décor s'efface",
    text: "Des morceaux du ciel disparaissent. Quitte-les avant.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 3.6)) return;
      const [i, j] = [w.me.x > 0 ? 1 : 0, w.me.y > -4 ? 1 : 0];
      for (const [a, b] of s.n % 3
        ? [[i, j]]
        : [
            [i, j],
            [1 - i, 1 - j],
          ])
        box(w, -4.9 + a * 4.9, -8.6 + b * 4.6, a * 4.9, -4 + b * 4.6, { warn: 1.35, last: 1.6, tile: true });
    },
  },
  queue: {
    name: "La foule pousse",
    text: "Ils arrivent aussi par derrière. Perce, ils éclatent en chaîne.",
    step(w, s, k, dt) {
      if (due(w, s, dt, 1.05))
        for (const side of [-1, 1]) spawn(w, "husk", 0, -12, { stray: true, path: "rise", px: side * between(w, 0.6, 4) });
    },
  },
  second: {
    name: "Le temps bégaie",
    text: "Il traîne, puis il se rattrape. Frappe quand il traîne.",
    step(w, s, k) {
      const slow = s.t % 6 < 3;
      if (s.slow !== slow) say(w, "stutter", { slow, x: w.me.x, y: w.me.y });
      s.slow = slow;
      w.tempo = 1 + (slow ? -0.45 : 0.32) * k;
    },
  },
  ledger: {
    name: "Les lignes du registre",
    text: "Elles se tracent d'un bord à l'autre et coupent. Perce pour changer de ligne.",
    step(w, s, k, dt) {
      if (!due(w, s, dt, 5.6)) return;
      const from = s.n % 2 ? 0 : 1.5;
      for (const y of [-6.4, -3.4, -0.4]) strip(w, [-5.2, y + from], [5.2, y + from], 0.1, { warn: 1.35, last: 2.1, thread: true });
    },
  },
};

/**
 * Starts the turn of a place.
 * @param {object} w
 * @param {string} id
 */
export function turnOver(w, id) {
  if (!TURNS[id]) return;
  w.turn = { id, t: 0, k: 0, clock: 0, n: 0, over: false };
  say(w, "turn", { id, name: TURNS[id].name, text: TURNS[id].text });
}

/**
 * Lets the place come back to itself.
 * @param {object} w
 */
export const settleDown = (w) => w.turn && (w.turn.over = true);

/**
 * One step of the turn in progress. What it bends goes back to rest by itself once it is over.
 * @param {object} w
 * @param {number} dt
 */
export function turning(w, dt) {
  const s = w.turn;
  if (!s) return;
  s.k = clamp(s.k + (s.over ? -dt : dt) / EASE);
  if (s.over && s.k === 0) {
    w.turn = null;
    Object.assign(w, { edge: { ...FIELD }, wind: [0, 0], dark: 0, mute: false, tempo: 1 });
    return;
  }
  s.t += dt;
  // A turn that leaves strikes no more, but its walls go back slowly.
  if (s.over) s.clock = -99;
  TURNS[s.id].step(w, s, s.k, dt);
}
