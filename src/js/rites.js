/**
 * Occult powers. Each one is torn from an enemy, given by someone, or left by a star.
 *
 * Two of them are worn at a time. Cast alone, a rite costs reserve. Cast while time is frozen, it is set
 * in the constellation and falls with it, twice as strong. Without enough reserve, Algol lends the rest.
 */
import { accord } from "./accords.js";
import { vary } from "./interest.js";
import { clamp, TAU } from "./math.js";
import { stepOf } from "./spoils.js";
import { SURGE } from "./surges.js";
import { away, mark, orbless, say, wound } from "./world.js";

/** Highest rank of a rite. */
export const RANK_MAX = 3;

/**
 * Ashes needed to raise one of the two places where a rite is worn. The rank belongs to the place: another rite takes
 * it as it is, so that changing is never punished.
 * @param {number} rank
 */
export const rankCost = (rank) => [0, 40, 90][rank] ?? Infinity;

/** The fifteen rites. from: where it is found, said without telling how. */
export const RITES = {
  swarm: {
    name: "Essaim",
    cost: 28,
    hue: "pale",
    text: "Des aiguilles vivantes partent chercher chacune leur cible.",
    from: "Sous un marché",
  },
  suture: {
    name: "Suture",
    cost: 34,
    hue: "bone",
    text: "Coud ensemble six ennemis. Ce que l'un subit, les autres le sentent.",
    from: "Dans une clinique",
  },
  grasp: {
    name: "Poigne",
    cost: 42,
    hue: "red",
    text: "Une main géante se referme sur tout ce qui te fait face.",
    from: "Au bout d'une jetée",
  },
  call: { name: "Appel", cost: 46, hue: "red", text: "Quelqu'un répond, et traverse le ciel quatre fois.", from: "Dans une radio éteinte" },
  web: {
    name: "Toile",
    cost: 32,
    hue: "violet",
    text: "Un filet où les tirs et les ennemis s'engluent pendant cinq secondes.",
    from: "Entre deux grues",
  },
  toll: {
    name: "Glas",
    cost: 38,
    hue: "gold",
    text: "Une onde s'élargit : les tirs tombent en cendres, les ennemis se figent.",
    from: "Dans une cour d'école",
  },
  witness: {
    name: "Témoin",
    cost: 12,
    hue: "pale",
    text: "Algol voit tout : chaque ennemi est marqué. L'emprise monte.",
    from: "Dans un mensonge",
  },
  crown: {
    name: "Couronne",
    cost: 40,
    hue: "red",
    text: "Un cercle de feu explose autour de toi.",
    from: "Bételgeuse, dévorée",
    star: true,
  },
  palm: {
    name: "Paume",
    cost: 30,
    hue: "red",
    text: "Une main ouverte arrête les tirs et les renvoie. Chaque tir renvoyé marque, puis la main gifle le ciel.",
    from: "Bételgeuse, apaisée",
    star: true,
  },
  sting: {
    name: "Dard",
    cost: 44,
    hue: "jade",
    text: "Un seul trait, droit devant, qui traverse tout.",
    from: "Antarès, dévorée",
    star: true,
  },
  slough: {
    name: "Mue",
    cost: 38,
    hue: "jade",
    text: "Tu laisses ta peau derrière toi. Les ennemis la visent, puis elle éclate. Ta coque neuve arrête un tir.",
    from: "Antarès, apaisée",
    star: true,
  },
  trail: {
    name: "Traîne",
    cost: 46,
    hue: "violet",
    text: "Une traîne de comète brûle au-dessus de toi pendant cinq secondes.",
    from: "Mira, dévorée",
    star: true,
  },
  absence: {
    name: "Absence",
    cost: 40,
    hue: "violet",
    text: "Tu n'es plus là pendant trois secondes. Tu marques ce que tu traverses, et ton retour souffle tout autour.",
    from: "Mira, apaisée",
    star: true,
  },
  suns: {
    name: "Quatre soleils",
    cost: 48,
    hue: "gold",
    text: "Quatre astres tournent autour de toi, arrêtent les tirs et brûlent ce qu'ils touchent.",
    from: "Capella, dévorée",
    star: true,
  },
  scales: {
    name: "Balance",
    cost: 20,
    hue: "gold",
    text: "L'emprise devient un coup porté à tous, puis tombe de moitié.",
    from: "Capella, apaisée",
    star: true,
  },
};

/**
 * Enemies that can be hurt now, the nearest first.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 */
const near = (w, x, y) =>
  w.foes
    .filter((f) => !f.dead && !f.away && f.kind !== "soul" && f.y < 9.5)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y) || a.id - b.id);

/**
 * Keeps an effect alive for a while.
 * @param {object} w
 * @param {string} id
 * @param {number} last
 * @param {object} more
 */
const lasting = (w, id, last, more) => {
  w.spells = w.spells.filter((s) => s.id !== id);
  w.spells.push({ id, t: 0, last, ...more });
};

/** What each rite does when it leaves the hand. at: where, k: strength. */
const CASTS = {
  swarm(w, at, k) {
    const n = Math.round(8 + 3 * k);
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i / (n - 1) - 0.5) * 2.6;
      w.shots.push({ x: at.x, y: at.y + 0.6, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16, t: -0.6, seek: true, force: 15 * k });
    }
  },
  suture: (w, at, k) =>
    lasting(w, "suture", 6, {
      k,
      ids: near(w, at.x, at.y)
        .slice(0, 6)
        .map((f) => f.id),
    }),
  grasp: (w, at, k) => lasting(w, "grasp", 0.7, { k, x: at.x, y: clamp(at.y + 9.5, 2.5, 5.5) }),
  call: (w, at, k) => lasting(w, "call", 1.1, { k, i: 0, x: at.x }),
  web: (w, at, k) => lasting(w, "web", 5, { k, x: clamp(at.x, -2.4, 2.4), y: clamp(at.y + 6.5, 1, 4.5), r: 3.1 + 0.4 * k }),
  toll: (w, at, k) => lasting(w, "toll", 0.95, { k, x: at.x, y: at.y, r: 0, met: [] }),
  witness(w) {
    for (const f of near(w, 0, 0)) if (!f.unmarked) mark(w, f);
    w.grip = Math.min(99, w.grip + 9);
    w.charge = Math.min(100, w.charge + 14);
  },
  crown(w, at, k) {
    for (const f of near(w, at.x, at.y)) if (Math.hypot(f.x - at.x, f.y - at.y) < 7.5) wound(w, f, 105 * k, { how: "wave" });
    orbless(w, (o) => Math.hypot(o.x - at.x, o.y - at.y) < 3.4);
  },
  palm: (w, at, k) => lasting(w, "palm", 2.6, { k }),
  sting: (w, at, k) => lasting(w, "sting", 0.55, { k, x: at.x, y: at.y }),
  slough(w, at, k) {
    w.me.veil = Math.max(w.me.veil, 1);
    lasting(w, "slough", 4.5, { k, x: at.x, y: at.y });
  },
  trail: (w, at, k) => lasting(w, "trail", 5, { k, x: at.x }),
  absence: (w, at, k) => lasting(w, "absence", 2.4 + 0.6 * k, { k }),
  suns: (w, at, k) => lasting(w, "suns", 7, { k, spin: 0 }),
  scales(w, at, k) {
    const debt = Math.max(12, w.grip);
    for (const f of near(w, at.x, at.y)) wound(w, f, debt * 1.9 * k, { how: "wave" });
    w.grip = Math.max(w.build.gripStart, w.grip * 0.5);
  },
};

/** What a rite that lasts does at each step. */
const LASTS = {
  suture: () => 0,
  grasp(w, s) {
    if (s.t < 0.32 || s.done) return;
    s.done = true;
    for (const f of near(w, s.x, s.y)) if (Math.abs(f.x - s.x) < 1.75 + f.r * 0.5) wound(w, f, 190 * s.k, { how: "slash", angle: 0.1 });
    orbless(w, (o) => Math.abs(o.x - s.x) < 2.1);
    say(w, "riteHit", { id: "grasp", x: s.x, y: s.y });
  },
  call(w, s) {
    if (s.i >= 4 || s.t < 0.16 + s.i * 0.2) return;
    const a = [0.35, -0.42, 0.1, -0.2][s.i] + (s.i % 2 ? Math.PI : 0);
    const prey = near(w, w.me.x, 4)[0];
    const [x, y] = [prey?.x ?? 0, prey?.y ?? 4];
    const line = [x - Math.cos(a) * 8, y - Math.sin(a) * 8, x + Math.cos(a) * 8, y + Math.sin(a) * 8];
    for (const f of near(w, x, y)) if (away(...line, f.x, f.y) < 1 + f.r * 0.5) wound(w, f, 62 * s.k, { how: "slash", angle: a });
    orbless(w, (o) => away(...line, o.x, o.y) < 1);
    say(w, "riteHit", { id: "call", x, y, angle: a, i: s.i });
    s.i++;
  },
  web(w, s, dt) {
    for (const f of near(w, s.x, s.y)) {
      if (Math.hypot(f.x - s.x, f.y - s.y) > s.r + f.r * 0.5) continue;
      f.slow = 0.12;
      wound(w, f, 20 * s.k * dt, { how: "burn" });
    }
    for (const o of w.orbs) if (Math.hypot(o.x - s.x, o.y - s.y) < s.r) o.slow = 0.1;
  },
  toll(w, s) {
    s.r = 14 * s.t;
    orbless(w, (o) => Math.hypot(o.x - s.x, o.y - s.y) < s.r);
    for (const f of near(w, s.x, s.y))
      if (!s.met.includes(f.id) && Math.hypot(f.x - s.x, f.y - s.y) < s.r) {
        s.met.push(f.id);
        f.stone = Math.max(f.stone, (f.boss ? 0.5 : 1.3) * Math.min(1.6, s.k));
        wound(w, f, 34 * s.k, { how: "wave" });
      }
  },
  palm(w, s) {
    for (const o of w.orbs) {
      if (o.gone || Math.hypot(o.x - w.me.x, o.y - w.me.y - 1.1) > 1.7) continue;
      o.gone = true;
      w.shots.push({ x: o.x, y: o.y, vx: 0, vy: 20, t: -0.4, seek: true, force: 20 * s.k });
      const prey = near(w, o.x, o.y).find((f) => !(f.mark > 0) && !f.unmarked && !f.shut);
      if (prey) mark(w, prey);
    }
    // The hand closes on what is left in front of it.
    if (s.t < s.last - 0.05 || s.done) return;
    s.done = true;
    for (const f of near(w, w.me.x, w.me.y))
      if (f.y > w.me.y && Math.abs(f.x - w.me.x) < 3.2 + f.r * 0.5) wound(w, f, 90 * s.k, { how: "wave" });
    say(w, "riteHit", { id: "palm", x: w.me.x, y: w.me.y + 3 });
  },
  sting(w, s, dt) {
    [s.x, s.y] = [w.me.x, w.me.y];
    for (const f of near(w, s.x, s.y))
      if (f.y > s.y - 0.5 && Math.abs(f.x - s.x) < 0.75 + f.r * 0.6) wound(w, f, 620 * s.k * dt, { how: "burn" });
    orbless(w, (o) => Math.abs(o.x - s.x) < 0.8 && o.y > s.y);
  },
  slough(w, s) {
    w.decoy = s.t < s.last - 0.05 ? s : null;
    if (w.decoy) return;
    for (const f of near(w, s.x, s.y)) if (Math.hypot(f.x - s.x, f.y - s.y) < 9) wound(w, f, 85 * s.k, { how: "wave" });
    orbless(w, (o) => Math.hypot(o.x - s.x, o.y - s.y) < 4);
    say(w, "riteHit", { id: "slough", x: s.x, y: s.y });
    s.t = s.last;
  },
  trail(w, s, dt) {
    s.x += (w.me.x - s.x) * Math.min(1, dt * 5);
    for (const f of near(w, s.x, 5))
      if (f.y > w.me.y && Math.abs(f.x - s.x) < 1.05 + f.r * 0.5) wound(w, f, 105 * s.k * dt, { how: "burn" });
  },
  absence(w, s, dt) {
    w.me.safe = Math.max(w.me.safe, 0.1);
    for (const f of near(w, w.me.x, w.me.y))
      if (Math.hypot(f.x - w.me.x, f.y - w.me.y) < 1 + f.r) {
        if (!(f.mark > 0) && !f.unmarked && !f.shut) mark(w, f);
        wound(w, f, 260 * s.k * dt, { how: "burn" });
      }
    // Whoever comes back does it with a crash.
    if (s.t >= s.last - 0.05 && !s.back) {
      s.back = true;
      for (const f of near(w, w.me.x, w.me.y)) if (Math.hypot(f.x - w.me.x, f.y - w.me.y) < 6) wound(w, f, 110 * s.k, { how: "wave" });
      orbless(w, (o) => Math.hypot(o.x - w.me.x, o.y - w.me.y) < 4);
      say(w, "riteHit", { id: "absence", x: w.me.x, y: w.me.y });
    }
    for (const o of w.orbs)
      if (Math.hypot(o.x - w.me.x, o.y - w.me.y) < 1.1) {
        o.gone = true;
        w.embers.push({ x: o.x, y: o.y, vx: 0, vy: 1, t: 0.2 });
      }
  },
  suns(w, s, dt) {
    s.spin += dt * 3.4;
    s.points = [0, 1, 2, 3].map((i) => {
      const r = 1.75 + Math.sin(s.t * 1.9 + (i % 2) * Math.PI) * (i % 2 ? 0.5 : 0.5) + 1.1 * Math.min(1, s.t);
      return [w.me.x + Math.cos(s.spin + (i * TAU) / 4) * r, w.me.y + Math.sin(s.spin + (i * TAU) / 4) * r];
    });
    for (const [x, y] of s.points) {
      orbless(w, (o) => Math.hypot(o.x - x, o.y - y) < 0.75);
      for (const f of near(w, x, y)) if (Math.hypot(f.x - x, f.y - y) < 0.7 + f.r) wound(w, f, 170 * s.k * dt, { how: "burn" });
    }
    // Each sun also throws a flame at what stays out of reach.
    if (Math.floor(s.t / 0.22) !== s.last_) {
      s.last_ = Math.floor(s.t / 0.22);
      const [x, y] = s.points[s.last_ % 4];
      w.shots.push({ x, y, vx: 0, vy: 18, t: -0.4, seek: true, force: 8 * s.k });
    }
  },
};

/**
 * Lets a rite go.
 * @param {object} w
 * @param {{ id: string, rank: number }} rite
 * @param {{ x: number, y: number }} at
 * @param {number} force
 */
export function unleash(w, rite, at, force = 1) {
  const k = force * (1 + 0.35 * (rite.rank - 1)) * Math.sqrt(w.build.damage) * w.build.riteForce * accord(w, rite, at);
  w.tally.rites++;
  vary(w, "rite");
  say(w, "rite", { id: rite.id, x: at.x, y: at.y, set: force > 1, said: !!rite.said });
  CASTS[rite.id](w, { x: at.x, y: at.y }, k);
  // A full voice says everything twice.
  if (w.build.surge.has("voice") && !rite.said) w.again.push({ t: SURGE.again, rite: { ...rite, said: true }, at, force });
}

/**
 * Pays for a rite. What the reserve lacks is lent by Algol, and written in her hold.
 * @param {object} w
 * @param {{ id: string, rank: number }} rite
 * @param {number} share
 */
export function pay(w, rite, share = 1) {
  if (w.free) return void (w.free = false);
  const cost = RITES[rite.id].cost * share * (1 - 0.1 * (rite.rank - 1));
  const lack = Math.max(0, cost - w.charge);
  w.charge = Math.max(0, w.charge - cost * stepOf(w, "breath"));
  if (lack && !(w.boons.breath > 0)) {
    w.grip = Math.min(99, w.grip + lack * 0.7);
    say(w, "credit", { x: w.me.x, y: w.me.y });
  }
}

/**
 * Casts the rite of a slot, or sets it in the constellation while time is frozen.
 * @param {object} w
 * @param {number} slot
 */
export function castSlot(w, slot) {
  const rite = w.rites[slot];
  if (!rite || w.oaths.has("bare") || w.seized > 0) return;
  if (w.mode === "held") {
    w.held.rite = w.held.rite === slot ? null : slot;
    say(w, "set", { slot, on: w.held.rite === slot, id: rite.id });
    return;
  }
  if (w.mode !== "fight" || rite.wait > 0) return;
  rite.wait = 1.8 * w.build.riteWait;
  pay(w, rite);
  unleash(w, rite, w.me);
}

/**
 * Lets the rites that last do their work.
 * @param {object} w
 * @param {number} dt
 */
export function endure(w, dt) {
  for (const r of w.rites) r.wait = Math.max(0, r.wait - dt);
  for (const a of w.again)
    if ((a.t -= dt) <= 0) (unleash(w, a.rite, a.at, a.force), say(w, "surge", { id: "voice", x: a.at.x, y: a.at.y }));
  w.again = w.again.filter((a) => a.t > 0);
  for (const s of w.spells) {
    s.t += dt;
    LASTS[s.id](w, s, dt);
  }
  w.spells = w.spells.filter((s) => s.t < s.last);
  if (w.decoy && !w.spells.includes(w.decoy)) w.decoy = null;
}
