/**
 * The dark powers of the pilots: what the hold of a star is worth when one dares to use it.
 *
 * The hold used to be a threat and nothing else. It is now a fuel. The higher it is, the deeper the power that answers,
 * and calling it brings the hold down. At a hundred, the beast still takes the ship: the whole game is to wait long
 * enough, and not one second more. Each pilot has four degrees: a murmur that strikes, a reversal that protects, a sky
 * closed around the enemies where the pilot makes the law, and the bare sky, which has no edge. What the player does under
 * these two is in fury.js.
 *
 * The stars do the same against the player: see skies.js. A sky opened under another one breaks both open.
 */
import { counter } from "./counter.js";
import { between, mark, orbless, relive, say, wound } from "./world.js";
import { vary } from "./interest.js";
import { cheaper } from "./passengers.js";
import { clamp, TAU } from "./math.js";
import { breakSky } from "./skies.js";
import { FURY, grown, reward, ripe, unleash } from "./fury.js";

/** need: hold from which the degree answers, cost: hold it takes back, tired: seconds before the next call, lasts: seconds. */
export const DEGREES = [
  { name: "Murmure", need: 20, cost: 15, tired: 7, lasts: 0 },
  { name: "Revers", need: 42, cost: 26, tired: 11, lasts: 4 },
  { name: "Ciel clos", need: 64, cost: 42, tired: 20, lasts: 8 },
  { name: "Ciel nu", need: 86, cost: 100, tired: 34, lasts: 9 },
];

/** What each pilot calls, one degree after the other. law: what the sky imposes, written when it opens. */
export const POWERS = {
  ilan: [
    { name: "Clin d'oeil", text: "Algol cligne. Tout ce qui est devant toi devient pierre, tirs compris." },
    { name: "Paupière close", text: "Rien ne te touche. Dix tirs avalés te rendent une vie." },
    { name: "Le quai des pierres", text: "Un par un, tes ennemis deviennent pierre.", law: "Ce qui attend devient pierre" },
    {
      name: "L'oeil sans paupière",
      text: "Elle voit tout. Plus rien ne bouge, plus rien ne te touche.",
      law: "Rien n'échappe à son regard",
    },
  ],
  nova: [
    { name: "Entaille", text: "Une coupure ouvre le ciel tout droit et tranche les attaques." },
    { name: "Contre-lame", text: "Chaque tir qui approche est coupé et rendu." },
    { name: "La salle des lames", text: "Les coupes tombent seules et ne ratent jamais.", law: "Ici, chaque coup touche" },
    { name: "Sans fourreau", text: "Le ciel entier n'est plus qu'une lame.", law: "Tout est à portée" },
  ],
  suri: [
    { name: "Point de suture", text: "Un fil coud les ennemis proches, les marque et les ralentit." },
    { name: "Berceuse", text: "Une vie revient. Tout ralentit autour de toi." },
    { name: "La chambre aux fils", text: "Blesse un ennemi, et tous les autres le sentent.", law: "Une blessure pour tous" },
    { name: "La corde qui casse", text: "Tout est cousu ensemble. À la fin, le fil lâche.", law: "Un seul corps, une seule fin" },
  ],
  watcher: [
    { name: "Coup de semonce", text: "Une lueur marque tout le ciel et souffle les tirs proches." },
    { name: "Tour de garde", text: "Un cercle reste où tu l'as posé. Aucun tir n'y entre." },
    { name: "Le phare", text: "Deux faisceaux tournent autour de toi et brûlent tout.", law: "Ce qui est éclairé brûle" },
    { name: "Minuit plein jour", text: "Une lumière sans ombre. Plus personne n'ose bouger.", law: "Personne ne se cache" },
  ],
};

/** Strength of what each power does. A mask has about two hundred lives on the first night. */
const FORCE = { blink: 150, stone: 95, stare: 150, slash: 260, cut: 85, stitch: 80, thread: 45, flare: 80, ray: 75, noon: 80 };

/** Reach of the reversal around the ship, and shots to swallow for a life. */
export const WARD = { reach: 2.1, eaten: 10 };

/** How much slower shots fly under a closed sky, and part of each wound that the threads of Suri carry to the others. */
export const UNDER = { shots: 0.5, shared: [0.3, 0.5] };

/**
 * Degrees that a pilot has learnt: the second after one star, the third after two, the last one after four.
 * @param {number} stars stars already beaten
 */
export const depthOf = (stars) => (stars > 3 ? 4 : Math.min(3, 1 + stars));

/**
 * Degree that would answer now: 0 when the hold is too low, or when the ship is worn out.
 * @param {object} w
 */
export function degreeOf(w) {
  if (w.drill || w.tired > 0 || w.seized > 0 || w.domain > 0 || w.realm || w.mode === "over" || w.mode === "won") return 0;
  return DEGREES.reduce((best, d, i) => (i < w.depth && w.grip >= d.need ? i + 1 : best), 0);
}

/**
 * Enemies that a power can reach.
 * @param {object} w
 */
const alive = (w) => w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul");

/**
 * Turns an enemy to stone. A boss only hesitates.
 * @param {object} f
 * @param {number} seconds
 */
const petrify = (f, seconds) => (f.stone = Math.max(f.stone, f.boss ? seconds * 0.35 : seconds));

/**
 * Empties the sky of what flies and of what was about to fall.
 * @param {object} w
 * @param {boolean} [stone] what falls has turned to stone
 */
const hush = (w, stone = false) => {
  for (const o of w.orbs) say(w, "ash", { x: o.x, y: o.y, stone });
  w.orbs = [];
  w.zones = w.zones.filter((z) => z.lasting || z.turn);
};

/**
 * Wounds an enemy with a power, and says so: the picture gives each one its own blow.
 * @param {object} w
 * @param {object} f
 * @param {number} force
 * @param {{ how: string, angle?: number }} how
 */
const bite = (w, f, force, how) => {
  say(w, "darkHit", { id: f.id, x: f.x, y: f.y, who: w.pilot });
  return wound(w, f, force, how);
};

/** First two degrees: what happens at once, for each pilot. */
const CALLS = {
  ilan: [
    (w, k) => {
      const seen = (o, more = 0) => o.y > w.me.y && Math.abs(o.x - w.me.x) < 1.3 + 0.45 * (o.y - w.me.y) + more;
      for (const f of alive(w))
        if (seen(f, f.r)) {
          counter(w, f);
          petrify(f, 2);
          bite(w, f, FORCE.blink * k, { how: "medusa" });
        }
      w.orbs = w.orbs.filter((o) => !seen(o) || void say(w, "ash", { x: o.x, y: o.y, stone: true }));
    },
    (w) => (w.ward = { t: DEGREES[1].lasts, eaten: 0 }),
  ],
  nova: [
    (w, k) => {
      for (const f of alive(w))
        if (f.y > w.me.y - 1 && Math.abs(f.x - w.me.x) < 1.15 + f.r * 0.6) {
          counter(w, f);
          bite(w, f, FORCE.slash * k, { how: "slash", angle: Math.PI / 2 });
        }
      orbless(w, (o) => Math.abs(o.x - w.me.x) >= 1.3);
      w.me.safe = Math.max(w.me.safe, 0.4);
    },
    (w) => (w.ward = { t: DEGREES[1].lasts, eaten: 0 }),
  ],
  suri: [
    (w, k) => {
      const sewn = alive(w)
        .sort((a, b) => Math.hypot(a.x - w.me.x, a.y - w.me.y) - Math.hypot(b.x - w.me.x, b.y - w.me.y))
        .slice(0, 5);
      for (const f of sewn) {
        f.slow = 2.5;
        if (!bite(w, f, FORCE.stitch * k, { how: "wave" }) && !f.unmarked && !f.shut) mark(w, f);
      }
      say(w, "sewn", { points: sewn.map((f) => [f.x, f.y]) });
    },
    (w) => {
      relive(w);
      for (const f of alive(w)) f.slow = DEGREES[1].lasts;
      w.ward = { t: DEGREES[1].lasts - 1, eaten: 0 };
    },
  ],
  watcher: [
    (w, k) => {
      for (const f of alive(w)) if (!bite(w, f, FORCE.flare * k, { how: "wave" }) && !f.unmarked && !f.shut) mark(w, f);
      orbless(w, (o) => Math.hypot(o.x - w.me.x, o.y - w.me.y) >= 4.2);
    },
    (w) => (w.ward = { t: DEGREES[1].lasts + 1.5, eaten: 0, at: [w.me.x, w.me.y] }),
  ],
};

/** Laws of the closed sky, then of the bare one. every: seconds between two applications. */
const REIGNS = {
  ilan: [
    {
      every: 0.5,
      go(w, k) {
        const next = alive(w)
          .filter((f) => !(f.stone > 0))
          .sort((a, b) => Math.hypot(a.x - w.me.x, a.y - w.me.y) - Math.hypot(b.x - w.me.x, b.y - w.me.y));
        for (const f of next.slice(0, 2)) petrify(f, 2.4);
        for (const f of alive(w)) if (f.stone > 0) bite(w, f, FORCE.stone * 0.6 * k, { how: "medusa" });
      },
    },
    {
      every: 0.8,
      go(w, k) {
        for (const f of alive(w)) {
          petrify(f, 1.3);
          bite(w, f, FORCE.stare * k, { how: "medusa" });
        }
      },
    },
  ],
  nova: [
    { every: 0.2, go: (w, k) => slice(w, k) },
    { every: 0.09, go: (w, k) => slice(w, k * 1.1) },
  ],
  suri: [
    {
      every: 1,
      go(w, k) {
        for (const f of alive(w)) {
          f.slow = 1.2;
          bite(w, f, FORCE.thread * k, { how: "wave" });
        }
      },
    },
    {
      every: 0.7,
      go(w, k) {
        for (const f of alive(w)) {
          f.slow = 1;
          bite(w, f, FORCE.thread * 1.4 * k, { how: "wave" });
        }
      },
    },
  ],
  watcher: [
    {
      every: 0.08,
      go(w, k) {
        const a = rayOf(w.realm);
        const lit = (o, wide) => Math.abs((o.x - w.me.x) * Math.sin(a) - (o.y - w.me.y) * Math.cos(a)) < wide;
        for (const f of alive(w)) if (lit(f, 0.7 + f.r)) wound(w, f, FORCE.ray * k, { how: "burn" });
        orbless(w, (o) => !lit(o, 0.75));
      },
    },
    {
      every: 0.5,
      go(w, k) {
        w.still = Math.max(w.still, 0.7);
        for (const f of alive(w)) bite(w, f, FORCE.noon * k, { how: "burn" });
      },
    },
  ],
};

/**
 * Angle of the two rays of the lighthouse.
 * @param {{ t: number }} realm
 */
export const rayOf = (realm) => Math.PI / 2 + realm.t * 2.5;

/**
 * One cut of Nova: it chooses its enemy, and it lands.
 * @param {object} w
 * @param {number} k strength
 */
function slice(w, k) {
  const list = alive(w);
  if (!list.length) return;
  const f = list[Math.min(list.length - 1, Math.floor(between(w, 0, list.length)))];
  const angle = between(w, 0, Math.PI);
  counter(w, f);
  wound(w, f, FORCE.cut * k, { how: "slash", angle });
  say(w, "darkCut", { x: f.x, y: f.y, angle });
}

/**
 * Strength of a call, from what the pilot is worth.
 * @param {object} w
 */
const forceOf = (w) => w.build.damage * w.build.dark;

/**
 * Calls the deepest degree that the hold allows, or brings down the sky that is already open. Returns the degree, or 0.
 * @param {object} w
 */
export function callDark(w) {
  if (ripe(w) && w.mode !== "strike") {
    if (w.mode === "held") [w.mode, w.held] = ["fight", null];
    w.realm.t = w.realm.last;
    return w.realm.degree;
  }
  const degree = degreeOf(w);
  if (!degree || w.mode === "strike") return 0;
  const { me, pilot } = w;
  const law = DEGREES[degree - 1];
  // Frozen time breaks at once: the power is the answer.
  if (w.mode === "held") [w.mode, w.held] = ["fight", null];
  w.grip = Math.max(w.build.gripStart, w.grip - law.cost * cheaper(w));
  w.tired = law.tired * w.build.darkWait + law.lasts;
  w.tally.dark++;
  vary(w, "dark");
  w.tally.deepest = Math.max(w.tally.deepest, degree);
  say(w, "dark", { who: pilot, degree, x: me.x, y: me.y });
  if (degree < 3) CALLS[pilot][degree - 1](w, forceOf(w));
  else {
    const under = !!w.sky;
    if (under) breakSky(w, "clash");
    hush(w, pilot === "ilan");
    for (const f of alive(w)) counter(w, f);
    me.safe = Math.max(me.safe, 0.8);
    // A sky that has broken another one is already worn.
    w.realm = { who: pilot, degree, t: 0, last: law.lasts * (under ? 0.6 : 1), clock: 0, n: 0, step: 0, sight: 0 };
    say(w, "realm", { who: pilot, degree, x: me.x, y: me.y, clash: under });
  }
  return degree;
}

/**
 * The first degree, called by itself: it costs nothing and tires nobody.
 * @param {object} w
 */
export function callFree(w) {
  CALLS[w.pilot][0](w, forceOf(w));
  say(w, "lent", { gift: "watch", x: w.me.x, y: w.me.y });
}

/**
 * Whether a point is behind the reversal of the pilot.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 */
export const warded = (w, x, y) => {
  if (!w.ward) return false;
  const [cx, cy] = w.ward.at ?? [w.me.x, w.me.y];
  return Math.hypot(x - cx, y - cy) < WARD.reach;
};

/**
 * Shots that reach the reversal: swallowed by Ilan, given back by Nova, put out by the others.
 * @param {object} w
 */
function repel(w) {
  w.orbs = w.orbs.filter((o) => {
    if (!warded(w, o.x, o.y)) return true;
    w.ward.eaten++;
    say(w, "warded", { x: o.x, y: o.y, who: w.pilot });
    if (w.pilot === "ilan" && w.ward.eaten === WARD.eaten) relive(w);
    if (w.pilot === "nova") {
      const f = alive(w).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
      if (f) {
        wound(w, f, 40 * forceOf(w), { how: "slash", angle: Math.atan2(f.y - o.y, f.x - o.x) });
        say(w, "darkCut", { x: f.x, y: f.y, angle: Math.atan2(f.y - o.y, f.x - o.x) });
      }
    }
    return false;
  });
}

/**
 * Keeps the dark powers going for one step.
 * @param {object} w
 * @param {number} dt
 */
export function reign(w, dt) {
  w.tired = Math.max(0, w.tired - dt);
  if (w.ward) {
    repel(w);
    if ((w.ward.t -= dt) <= 0) {
      w.ward = null;
      say(w, "wardEnd", { x: w.me.x, y: w.me.y });
    }
  }
  const r = w.realm;
  if (!r) return;
  r.t += dt;
  const law = REIGNS[r.who][r.degree - 3];
  if (r.degree === 4) orbless(w, () => false);
  unleash(w, dt);
  for (r.clock += dt; r.clock >= law.every; r.clock -= law.every) {
    law.go(w, forceOf(w) * grown(r, FURY.law));
    if (law.every > 0.4) say(w, "toll", { who: r.who, degree: r.degree, step: r.step, x: w.me.x, y: w.me.y });
  }
  if (r.t >= r.last) fall(w, r);
}

/**
 * The sky of the pilot falls: one last blow for everybody, as strong as the fury was high, then what it gives back.
 * @param {object} w
 * @param {object} r
 */
function fall(w, r) {
  const at = { x: w.me.x, y: w.me.y };
  const force = FURY.fall[r.degree - 3] * forceOf(w) * grown(r, FURY.bonus);
  w.realm = null;
  w.me.safe = Math.max(w.me.safe, 1.2);
  say(w, "fall", { who: r.who, degree: r.degree, n: r.n, step: r.step, ...at });
  hush(w, r.who === "ilan");
  for (const f of alive(w)) bite(w, f, force, { how: "blow", angle: between(w, 0, TAU) });
  say(w, "realmEnd", { who: r.who, degree: r.degree, ...at });
  reward(w, r);
}

/**
 * Part of a wound that the threads of Suri carry to every other enemy.
 * @param {object} w
 */
export const shared = (w) => (w.realm?.who === "suri" ? UNDER.shared[w.realm.degree - 3] : 0);

/**
 * How far the sky of the pilot has opened, from 0 to 1.
 * @param {{ t: number, last: number }} s
 */
export const openness = (s) => clamp(Math.min(s.t / 0.5, (s.last - s.t) / 0.4 + 0.02));
