/**
 * Four pilots, four weapons. Each one leaves by itself and marks what it touches: the thumb keeps the same gesture.
 *
 * Ilan throws needles, Nova swings a blade that cuts shots, Suri drags a thread hooked to an enemy, and a watcher burns
 * the sky at a fixed pace. A weapon has two evolutions, and each one is a choice between two forms that change the way
 * it goes. Everything that makes a ship stronger (qualities, shards, spoils, reinforcements, fervour) serves the four.
 */
import { heat } from "./boosts.js";
import { counter, windup } from "./counter.js";
import { clamp, TAU } from "./math.js";
import { stepOf } from "./spoils.js";
import { away, guarded, mark, orbless, relive, say, wound } from "./world.js";

/** Who flies in the survival. arm: weapon, text: how it plays, from: what opens it, in one line, swatch: its own paint in the menu. */
export const PILOTS = {
  ilan: {
    name: "Ilan",
    arm: "needles",
    hue: "pale",
    swatch: "#39434f",
    text: "Des aiguilles, de loin. Il vise tout seul, toi tu esquives.",
    from: "",
  },
  nova: {
    name: "Nova",
    arm: "blade",
    hue: "violet",
    swatch: "#64202a",
    text: "Une lame courte qui coupe aussi les tirs. Va au contact : ses ripostes la soignent.",
    from: "Croise Nova dans l'histoire.",
  },
  suri: {
    name: "Suri",
    arm: "thread",
    hue: "bone",
    swatch: "#ece4d5",
    text: "Un fil accroché à l'ennemi. Tourne autour de lui, le fil tranche ce qu'il balaie.",
    from: "Vole une fois avec Suri dans l'histoire.",
  },
  watcher: {
    name: "Le Veilleur",
    arm: "beam",
    hue: "jade",
    swatch: "#4a6b60",
    text: "Un rayon énorme qui brûle aussi les tirs, à rythme fixe. Écoute-le monter, et place-toi.",
    from: "Croise un Veilleur dans l'histoire.",
  },
};

/** The two choices of each weapon, in the order they come. */
export const FORMS = {
  needles: [
    {
      fan: { name: "Éventail", text: "Les aiguilles s'ouvrent sur tout le ciel, et il en part deux de plus." },
      twist: { name: "Vrille", text: "Elles s'enroulent l'une autour de l'autre et traversent un premier corps." },
    },
    {
      bounce: { name: "Ricochet", text: "Chaque aiguille qui touche repart vers un autre ennemi." },
      return: { name: "Retour", text: "Celles qui ratent font demi-tour en haut du ciel et frappent dans le dos." },
    },
  ],
  blade: [
    {
      scythe: { name: "Faux", text: "La lame fait le tour complet du vaisseau." },
      lunge: { name: "Estoc", text: "Elle s'allonge et transperce tout sur sa ligne." },
    },
    {
      crescent: { name: "Croissant", text: "Un coup sur trois s'envole et fauche le ciel devant toi." },
      send: { name: "Renvoi", text: "Les tirs coupés repartent vers l'ennemi." },
    },
  ],
  thread: [
    {
      web: { name: "Toile", text: "Le fil s'accroche à deux ennemis à la fois, et se tend aussi entre eux." },
      lash: { name: "Fouet", text: "Le fil dépasse l'ennemi accroché et fouette ce qui est derrière." },
    },
    {
      noose: { name: "Noeud coulant", text: "Le fil tire vers toi l'ennemi accroché, et le garde ouvert." },
      shuttle: { name: "Navette", text: "Une navette court le long du fil, blesse et efface les tirs." },
    },
  ],
  beam: [
    {
      fork: { name: "Fourche", text: "Le rayon part en trois branches." },
      sweep: { name: "Balayage", text: "Il balaie le ciel d'un bord à l'autre." },
    },
    {
      prism: { name: "Prisme", text: "Il se brise sur les ennemis et repart sur les côtés." },
      wake: { name: "Traîne", text: "Le ciel continue de brûler là où il est passé." },
    },
  ],
};

/** Waves of the survival after which a weapon evolves. */
export const EVOLVES = [3, 10];

/** Pace of the needles of a ship without any quality: the other weapons are compared to it. */
const PACE = 0.098;

/** Numbers of each weapon. force: wound of one hit, before what the ship adds. */
export const EDGE_OF = {
  needles: { force: 2.7, speed: 25 },
  blade: { force: 25, every: 0.34, reach: 2.5, wide: 1.25, lasts: 0.13, heals: 9 },
  thread: { force: 10.6, every: 0.3, tick: 0.1, reach: 13, dart: 5 },
  beam: { force: 21.5, charge: 0.85, lasts: 0.55, wide: 0.8, tick: 0.05 },
};

/**
 * What a new fight starts with.
 * @param {string} pilot
 * @param {(string | null)[]} forms
 */
export const armOf = (pilot = "ilan", forms = []) => ({
  kind: PILOTS[pilot].arm,
  forms: new Set(forms.filter(Boolean)),
  /** Blade: the blow in the air, and how many have left. Thread: enemies held. Beam: time in its cycle. */
  swing: null,
  count: 0,
  held: [],
  clock: 0,
  lit: 0,
  /** Lines of light in the air: the drawing and the wounds both read them. */
  rays: [],
  ripostes: 0,
});

/**
 * Whether a blow comes from the weapon of the ship.
 * @param {string} how
 */
export const armed = (how) => how === "shot" || how === "cut";

/**
 * One hit of a weapon: the wound, the mark, and everything that spoils and shards add to it.
 * @param {object} w
 * @param {object} f
 * @param {number} force
 * @param {{ how?: string, x?: number, y?: number, angle?: number, back?: boolean, through?: boolean }} hit
 *   back: it comes from behind a door, through: nothing stops it
 */
export function touch(w, f, force, { how = "shot", x = f.x, y = f.y, angle = 0, back = false, through = false } = {}) {
  const { build } = w;
  const shut = !through && (!!f.shut || f.lit > 0 || (guarded(f) && !back));
  say(w, "touch", { x, y, id: f.id, shut, arm: w.arm.kind, angle });
  wound(w, f, force, { how: through || back ? "back" : how, angle });
  const live = w.foes.filter((o) => !o.dead && !o.away && o.kind !== "soul");
  if (!f.dead && !f.shut && !f.unmarked && !guarded(f)) {
    mark(w, f);
    for (let i = 0; i < (w.boons.thread ?? 0); i++) {
      const far = (o) => Math.hypot(o.x - f.x, o.y - f.y);
      const next = live.filter((o) => !o.mark && !o.shut && !o.unmarked && !guarded(o) && far(o) < 5);
      if (next.length) mark(w, next.sort((a, b) => far(a) - far(b) || a.id - b.id)[0]);
    }
  }
  const tied = (build.has("string") ? 0.3 : 0) + stepOf(w, "knot", 0);
  if (tied && f.mark > 0) for (const o of live) if (o !== f && o.mark > 0) wound(w, o, force * tied, { how: "echo" });
}

/**
 * Everything a weapon can reach, the closest to a point first.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 */
const targets = (w, x, y) =>
  w.foes
    .filter((f) => !f.dead && !f.away && f.kind !== "soul" && f.y < 8.6)
    .map((f) => [f, Math.hypot(f.x - x, f.y - y)])
    .sort((a, b) => a[1] - b[1] || a[0].id - b[0].id);

/**
 * What makes a weapon bigger, whatever it is: shards, reinforcements and fervour, counted in needles.
 * @param {object} w
 */
export const extra = (w) =>
  w.build.lanes +
  (w.build.has("tooth") ? 1 : 0) +
  (w.tier > 0 ? 1 : 0) +
  (w.tier > 2 ? 1 : 0) +
  Math.max(0, (w.boons.scale ?? 0) - 1) +
  (w.whole ? 1 : 0);

/**
 * Places from which the weapon leaves: the ship, then the ghost that a full reinforcement gives it.
 * @param {object} w
 */
export const muzzles = (w) => (w.build.surge.has("twins") ? [w.me, { x: -w.me.x, y: w.me.y, ghost: true }] : [w.me]);

/**
 * One step of the weapon. Everything already in the air goes on, even when the thumb is up.
 * @param {object} w
 * @param {boolean} firing
 * @param {number} dt
 */
export function shoot(w, firing, dt) {
  const mad = w.domain > 0 || w.seized > 0;
  const { build, arm } = w;
  const force = build.damage * heat(w) * (mad ? 2.1 : 1) * (w.oaths.has("still") ? 1.33 : 1) * (w.rush > 0 ? 1.25 : 1);
  // One for a ship without any quality, less when it is faster.
  const haste = (build.pace / PACE) * (mad ? 0.6 : 1) * (w.rush > 0 ? 0.5 : 1);
  w.me.fire -= dt;
  WAYS[arm.kind](w, { firing: firing && !w.mute, dt, force, haste, mad });
  fly(w, dt, force);
}

/** What each weapon does at each step. */
const WAYS = {
  needles(w, { firing, haste, mad }) {
    const { me, build, arm } = w;
    if (!firing || me.fire > 0) return;
    me.fire = PACE * haste;
    const lanes = build.has("tooth") ? [-0.26, 0, 0.26] : [-0.2, 0.2];
    for (let i = 1; i <= build.lanes; i++) lanes.push((i % 2 ? 1 : -1) * (0.36 + 0.13 * i));
    // Each step of fervour opens the fire a little more.
    if (w.tier > 0) lanes.push(-0.5, 0.5);
    if (w.tier > 2) lanes.push(-0.95, 0.95);
    if (mad) lanes.push(-0.75, 0.75);
    const [fan, twist] = [arm.forms.has("fan"), arm.forms.has("twist")];
    if (fan) lanes.push(-0.62, 0.62);
    arm.count++;
    for (const at of muzzles(w))
      lanes.forEach((x, i) =>
        w.shots.push({
          x: at.x + x,
          y: at.y + 1.1 - Math.abs(x),
          vx: x * (fan ? 9 : mad ? 5 : 0.6),
          vy: 25,
          t: 0,
          seek: w.boons.scale > 0,
          loose: fan,
          ...(twist && { spin: i % 2 ? 1 : -1, axis: at.x, wide: 0.42 + 0.1 * (i >> 1), more: 1 }),
          bounce: arm.forms.has("bounce") ? 1 : 0,
          comes: arm.forms.has("return"),
          k: arm.forms.size ? 0.92 : 1,
        }),
      );
    say(w, "fire", { x: me.x, y: me.y + 1.2, arm: "needles" });
  },

  // It leaves as soon as something is at hand: a body, or a shot to cut.
  blade(w, { firing, dt, force, haste, mad }) {
    const { me, arm } = w;
    const { every, lasts } = EDGE_OF.blade;
    if (arm.swing && (arm.swing.t += dt) > lasts + 0.1) arm.swing = null;
    if (arm.swing && arm.swing.t <= lasts) cut(w, arm.swing);
    if (!firing || me.fire > 0) return;
    const lunge = arm.forms.has("lunge");
    const big = (1 + 0.07 * extra(w)) * stepOf(w, "rail") * (mad ? 1.3 : 1);
    const reach = EDGE_OF.blade.reach * big * (lunge ? 2 : arm.forms.has("scythe") ? 0.95 : 1);
    const near = targets(w, me.x, me.y);
    const prey = near.find(([f, d]) => d < reach + f.r + 0.4)?.[0];
    const shot = w.orbs.find((o) => Math.hypot(o.x - me.x, o.y - me.y) < reach && toMe(me, o));
    if (!prey && !shot && !mad) return;
    me.fire = every * haste;
    arm.count++;
    const goal = w.boons.scale > 0 ? (near[0]?.[0] ?? shot) : (prey ?? shot);
    const angle = goal ? Math.atan2(goal.y - me.y, goal.x - me.x) : TAU / 4;
    arm.swing = {
      t: 0,
      way: arm.count % 2 ? 1 : -1,
      angle,
      reach,
      half: arm.forms.has("scythe") ? Math.PI : lunge ? 0 : EDGE_OF.blade.wide,
      wide: lunge ? 0.62 * big : 0,
      force: EDGE_OF.blade.force * force * (lunge ? 1.25 : 1),
      met: [],
    };
    if (w.boons.scale > 0 && goal?.id) arm.swing.reach = Math.min(8, Math.max(reach, Math.hypot(goal.x - me.x, goal.y - me.y)));
    say(w, "swing", { x: me.x, y: me.y, angle, way: arm.swing.way, reach: arm.swing.reach, half: arm.swing.half, count: arm.count });
    cut(w, arm.swing);
    if (arm.forms.has("crescent") && arm.count % 3 === 0)
      for (const at of muzzles(w))
        w.shots.push({
          ...{ x: at.x, y: at.y + 0.6, vx: Math.cos(angle) * 15, vy: Math.sin(angle) * 15, t: 0, arc: true, r: 1.05 * big },
          ...{ met: [], force: EDGE_OF.blade.force * 0.8 * force, how: "cut", loose: true },
        });
  },

  // Darts look for someone; once hooked, the thread cuts what the ship makes it sweep.
  thread(w, { firing, dt, force, haste, mad }) {
    const { me, arm } = w;
    const E = EDGE_OF.thread;
    const reach = w.boons.scale > 0 || mad ? 30 : E.reach;
    arm.held = arm.held.filter((h) => !h.f.dead && !h.f.away && Math.hypot(h.f.x - me.x, h.f.y - me.y) < reach && h.f.y < 9.4);
    const most = (arm.forms.has("web") ? 2 : 1) + (mad ? 1 : 0);
    if (firing && me.fire <= 0) {
      me.fire = E.every * haste;
      for (const at of muzzles(w))
        for (const x of arm.held.length < most ? [-0.16, 0.16] : [0])
          w.shots.push({ x: at.x + x, y: at.y + 1.1, vx: 0, vy: 25, t: 0, seek: w.boons.scale > 0, hook: true, force: E.dart * force });
      say(w, "fire", { x: me.x, y: me.y + 1.2, arm: "thread" });
    }
    arm.rays = strands(w);
    if (!arm.held.length) return;
    const big = 0.12 * (1 + 0.16 * extra(w)) * stepOf(w, "rail");
    arm.clock += dt;
    if (arm.forms.has("noose"))
      for (const { f } of arm.held) {
        if (f.boss || f.limb || Math.hypot(f.x - me.x, f.y - me.y) < 3.2) continue;
        const d = Math.hypot(me.x - f.x, me.y - f.y);
        for (const k of ["x", "y"]) {
          const v = ((me[k] - f[k]) / d) * 2.4 * dt;
          f[k] += v;
          if (f[`t${k}`] !== undefined) f[`t${k}`] += v;
        }
        f.slow = Math.max(f.slow || 0, 0.1);
      }
    for (const r of arm.rays) {
      const [dx, dy] = [r.x2 - r.x, r.y2 - r.y];
      const l = Math.hypot(dx, dy) || 1;
      for (const [f] of targets(w, me.x, me.y)) {
        if (f.dead || away(r.x, r.y, r.x2, r.y2, f.x, f.y) > f.r * 0.8 + big) continue;
        const sewn = r.ids.includes(f.id);
        if ((f.sliced ?? -9) > w.t - E.tick) continue;
        f.sliced = w.t;
        // How fast the thread crosses this point: the hand gives the speed, the enemies too.
        const at = clamp(((f.x - r.x) * dx + (f.y - r.y) * dy) / (l * l));
        const sweep = Math.abs((me.vx * dy - me.vy * dx) / l) * (1 - at);
        const pull = sewn ? 1 : clamp(sweep / 5, w.boons.rail > 0 ? 1.4 : 0.35, 2.4);
        touch(w, f, E.force * force * pull * (r.long && !sewn ? 1.3 : 1) * (1 + 0.16 * extra(w)), {
          angle: Math.atan2(dy, dx),
          through: w.boons.rail > 0,
          back: guarded(f) && r.long && at > 0.6,
        });
      }
    }
    if (arm.forms.has("shuttle"))
      for (const r of arm.rays) {
        const k = Math.abs(((arm.clock * 1.6) % 2) - 1);
        r.shuttle = [r.x + (r.x2 - r.x) * k, r.y + (r.y2 - r.y) * k];
        orbless(w, (o) => Math.hypot(o.x - r.shuttle[0], o.y - r.shuttle[1]) < 0.75);
        for (const [f] of targets(w, ...r.shuttle).filter(([f, d]) => d < f.r + 0.6)) {
          if ((f.shuttled ?? -9) > w.t - 0.35) continue;
          f.shuttled = w.t;
          touch(w, f, 15 * force);
        }
      }
  },

  // It climbs, then burns. The pace never depends on what is in front.
  beam(w, { firing, dt, force, haste }) {
    const { me, arm } = w;
    const E = EDGE_OF.beam;
    const [fork, sweep] = [arm.forms.has("fork"), arm.forms.has("sweep")];
    const lasts = E.lasts * (sweep ? 1.6 : 1);
    if (arm.lit <= 0) {
      arm.rays = [];
      if (!firing) return;
      const was = arm.clock;
      arm.clock += dt / (E.charge * haste);
      // Three beats, then the blow: the ear knows when it leaves.
      for (const [i, k] of [0.25, 0.5, 0.75].entries()) if (was < k && arm.clock >= k) say(w, "climb", { x: me.x, y: me.y, i });
      if (arm.clock < 1) return;
      Object.assign(arm, { clock: 0, lit: lasts, count: arm.count + 1, bite: 0 });
      say(w, "beam", { x: me.x, y: me.y, lasts });
    }
    arm.lit -= dt;
    const k = 1 - Math.max(0, arm.lit) / lasts;
    const half = (E.wide + 0.09 * extra(w)) * stepOf(w, "rail") * (fork ? 0.7 : 1);
    const prey = w.boons.scale > 0 && targets(w, me.x, me.y).find(([f]) => f.y > me.y)?.[0];
    const lean = prey ? clamp(Math.atan2(prey.x - me.x, prey.y - me.y), -0.7, 0.7) : 0;
    const ways = sweep ? [(arm.count % 2 ? 1 : -1) * (0.75 - 1.5 * k)] : fork ? [-0.34, 0, 0.34] : [0];
    arm.rays = muzzles(w).flatMap((at) =>
      ways.map((a) => ({
        ...{ x: at.x, y: at.y + 0.9, half },
        ...{ x2: at.x + Math.sin(a + lean) * 19, y2: at.y + 0.9 + Math.cos(a + lean) * 19 },
      })),
    );
    if (arm.lit <= 0) {
      if (arm.forms.has("wake")) for (const r of arm.rays) burn(w, r, 1.3, 26 * force);
      arm.rays = [];
      return;
    }
    const bite = (arm.bite -= dt) <= 0;
    if (bite) arm.bite = E.tick;
    // What it breaks on: the light leaves again on both sides.
    if (arm.forms.has("prism")) {
      const broken = targets(w, me.x, me.y).filter(([f]) => arm.rays.some((r) => !r.side && f.y > r.y && inRay(r, f)));
      for (const [f] of broken.slice(0, 3))
        for (const s of [-1, 1]) arm.rays.push({ x: f.x, y: f.y, x2: f.x + s * 9, y2: f.y + 1.6, half: half * 0.42, side: true, id: f.id });
    }
    if (!bite) return;
    // No shot survives in the light: nothing dangerous can hide behind it either.
    w.tally.cuts += orbless(w, (o) => arm.rays.some((r) => away(r.x, r.y, r.x2, r.y2, o.x, o.y) < r.half));
    for (const r of arm.rays)
      for (const [f] of targets(w, me.x, me.y))
        if (!f.dead && r.id !== f.id && f.y > me.y - 0.6 && inRay(r, f))
          touch(w, f, E.force * force * (r.side ? 0.5 : fork ? 0.75 : 1), { through: w.boons.rail > 0 });
  },
};

/**
 * Whether a body stands in a line of light.
 * @param {object} r the line
 * @param {object} f
 */
const inRay = (r, f) => away(r.x, r.y, r.x2, r.y2, f.x, f.y) < r.half + f.r * 0.75;

/**
 * Whether a shot comes toward the ship, or is already very close.
 * @param {object} me
 * @param {object} o the shot
 */
const toMe = (me, o) => (me.x - o.x) * o.vx + (me.y - o.y) * o.vy > 0 || Math.hypot(o.x - me.x, o.y - me.y) < 1.2;

/**
 * Whether a point is under the blade.
 * @param {object} s the blow
 * @param {{ x: number, y: number }} at place of the ship
 * @param {number} x
 * @param {number} y
 * @param {number} r size of what is there
 */
export function under(s, at, x, y, r) {
  const [dx, dy] = [x - at.x, y - at.y];
  if (s.wide) return away(at.x, at.y, at.x + Math.cos(s.angle) * s.reach, at.y + Math.sin(s.angle) * s.reach, x, y) < s.wide + r;
  const d = Math.hypot(dx, dy);
  if (d > s.reach + r) return false;
  const off = Math.abs(((Math.atan2(dy, dx) - s.angle + 3 * Math.PI) % TAU) - Math.PI);
  return off < s.half + r / (d || 1);
}

/**
 * The blade goes through everything it covers: each body once, and every shot.
 * @param {object} w
 * @param {object} s the blow
 */
function cut(w, s) {
  const { arm } = w;
  for (const at of muzzles(w)) {
    for (const [f] of targets(w, at.x, at.y)) {
      if (s.met.includes(f.id) || !under(s, at, f.x, f.y, f.r * 0.8)) continue;
      s.met.push(f.id);
      // An attack that has begun is cut by the blade itself: that is what she lives on.
      const caught = windup(w, f) > 0.35 && counter(w, f);
      if (caught && ++arm.ripostes % EDGE_OF.blade.heals === 0) relive(w);
      touch(w, f, s.force * (caught ? 1.6 : 1), {
        how: "cut",
        angle: s.angle + (s.way * Math.PI) / 2,
        back: at.y > f.y + 0.3,
        through: w.boons.rail > 0,
      });
    }
    const sent = [];
    orbless(w, (o) => under(s, at, o.x, o.y, o.r + 0.1) && sent.push(o));
    if (!sent.length) continue;
    w.tally.cuts += sent.length;
    w.charge = Math.min(100, w.charge + 0.5 * sent.length);
    if (!arm.forms.has("send")) continue;
    for (const o of sent) {
      const f = targets(w, o.x, o.y)[0]?.[0];
      const a = f ? Math.atan2(f.y - o.y, f.x - o.x) : TAU / 4;
      w.shots.push({ x: o.x, y: o.y, vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, t: 0, seek: true, force: 9 * w.build.damage, sent: true });
    }
  }
}

/**
 * The threads that are stretched right now, from the ship to those it holds.
 * @param {object} w
 */
function strands(w) {
  const { arm } = w;
  const out = [];
  for (const at of muzzles(w))
    for (const { f } of arm.held) {
      const d = Math.hypot(f.x - at.x, f.y - at.y) || 1;
      const long = arm.forms.has("lash") ? 1 + 4.6 / d : 1;
      out.push({
        x: at.x,
        y: at.y + 0.5,
        x2: at.x + (f.x - at.x) * long,
        y2: at.y + 0.5 + (f.y - at.y - 0.5) * long,
        ids: [f.id],
        long: long > 1,
      });
    }
  const [a, b] = arm.held;
  if (b) out.push({ x: a.f.x, y: a.f.y, x2: b.f.x, y2: b.f.y, ids: [a.f.id, b.f.id] });
  return out;
}

/**
 * Leaves a line that burns the enemies who cross it.
 * @param {object} w
 * @param {{ x: number, y: number, x2: number, y2: number, half?: number }} line
 * @param {number} last seconds
 * @param {number} force wound per second
 */
export function burn(w, { x, y, x2, y2, half = 0.5 }, last, force) {
  w.burns.push({ x, y, x2, y2, half, t: 0, last, force });
  if (w.burns.length > 24) w.burns.shift();
}

/**
 * Shots of the ship: they fly, bend a little toward the enemy, hit.
 * @param {object} w
 * @param {number} dt
 * @param {number} force
 */
function fly(w, dt, force) {
  const { arm } = w;
  const live = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul");
  for (const b of w.burns) {
    b.t += dt;
    for (const f of live)
      if (!f.dead && !((f.burnt ?? -9) > w.t - 0.12) && away(b.x, b.y, b.x2, b.y2, f.x, f.y) < b.half + f.r * 0.7) {
        f.burnt = w.t;
        wound(w, f, b.force * 0.12, { how: "burn" });
      }
  }
  w.burns = w.burns.filter((b) => b.t < b.last);
  const strong = EDGE_OF.needles.force * force;
  const V = EDGE_OF.needles.speed;
  for (const s of w.shots) {
    s.t += dt;
    const seek = w.domain > 0 || s.seek;
    const pull = seek ? 90 : w.tier > 1 ? 24 : 14;
    let [best, near] = [null, seek ? 30 : 3.4];
    if (!s.loose || seek)
      for (const f of live) {
        const d = Math.abs(f.x - s.x) + (f.y < s.y && !s.back ? 9 : 0) * (seek ? 0 : 1);
        if (d < near && f.y < 8.6 && s.last !== f.id) [best, near] = [f, d];
      }
    if (best && !s.arc) {
      const a = Math.atan2(best.y - s.y, best.x - s.x);
      s.vx += Math.cos(a) * pull * dt;
      s.vy += Math.sin(a) * pull * dt;
      const v = Math.hypot(s.vx, s.vy);
      [s.vx, s.vy] = [(s.vx / v) * V, (s.vy / v) * V];
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    // Two strands that turn around each other, seen from the side.
    if (s.spin && !best) {
      s.axis += s.vx * dt;
      s.x = s.axis + Math.sin(s.t * 21 + (s.spin > 0 ? 0 : Math.PI)) * s.wide;
    }
    if (s.comes && s.y > 8.4 && !s.back) {
      // At the top of the sky it turns around, and falls on the backs.
      Object.assign(s, {
        back: true,
        spin: 0,
        last: undefined,
        vy: -V * 0.8,
        vx: clamp((w.me.x - s.x) * 1.2, -8, 8),
        t: 0.4,
        loose: false,
      });
      if (s.met) s.met = [];
    }
    if (Math.abs(s.x) > 7 || s.y > 9.4 || s.y < -10 || s.t > 1.6) s.gone = true;
    if (s.arc) orbless(w, (o) => Math.hypot(o.x - s.x, o.y - s.y) < s.r);
    for (const f of live) {
      const size = s.r ?? 0.22;
      if (s.gone || f.dead || s.last === f.id || s.met?.includes(f.id) || Math.hypot(f.x - s.x, (f.y - s.y) * 0.85) > f.r + size) continue;
      // In a trance, needles go through a first body.
      if (w.boons.rail > 0 || s.arc) (s.met ??= []).push(f.id);
      else if ((w.tier > 2 || s.more) && s.last === undefined) s.last = f.id;
      else s.gone = true;
      // What comes back from behind does not meet the door.
      const back = f.guard && s.vy < 0;
      touch(w, f, (s.force ?? strong) * (s.k ?? 1) * (s.back ? 0.7 : 1), {
        how: s.how ?? "shot",
        x: s.x,
        y: s.y,
        back,
        angle: Math.atan2(s.vy, s.vx),
      });
      if (w.seized <= 0) w.charge = Math.min(100, w.charge + 0.12);
      if (s.hook && !f.dead) hook(w, arm, f);
      if (s.bounce > 0) {
        const next = live
          .filter((o) => o !== f && !o.dead && Math.hypot(o.x - f.x, o.y - f.y) < 5.5)
          .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y) || a.id - b.id)[0];
        if (next) {
          const a = Math.atan2(next.y - s.y, next.x - s.x);
          Object.assign(s, {
            bounce: 0,
            gone: false,
            last: f.id,
            vx: Math.cos(a) * V,
            vy: Math.sin(a) * V,
            t: 0.6,
            k: 0.6,
            spin: 0,
            loose: true,
          });
        }
      }
    }
  }
  w.shots = w.shots.filter((s) => !s.gone);
}

/**
 * A dart has touched someone: the thread moves to the last one touched.
 * @param {object} w
 * @param {object} arm
 * @param {object} f
 */
function hook(w, arm, f) {
  if (arm.held.some((h) => h.f === f)) return;
  arm.held.push({ f });
  if (arm.held.length > (arm.forms.has("web") ? 2 : 1)) arm.held.shift();
  say(w, "hook", { x: f.x, y: f.y, id: f.id });
}
