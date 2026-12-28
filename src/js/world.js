/**
 * Rules of a fight, without any drawing, sound or clock of their own.
 *
 * step() advances the world by one sixtieth of a second from the gestures of the player and writes
 * what happened in world.events. The same seed and the same gestures always give the same fight: that
 * is what lets tests replay it and robots set the difficulty.
 */
import { cool, gather, heat, scatter, TIERS } from "./boosts.js";
import { buildOf } from "./build.js";
import { counter, pry, RAGE, ready } from "./counter.js";
import { bury, SHOAL } from "./crew.js";
import { advance, FIGHTS } from "./fights.js";
import { actFoe, foeOf } from "./foes.js";
import { LEVELS } from "./levels.js";
import { ALLIES, escort, fallen, lend, sever, wield } from "./limbs.js";
import { reap } from "./horde.js";
import { chance, clamp, mix, newChance, TAU } from "./math.js";
import { drill } from "./practice.js";
import { castSlot, endure, pay, unleash } from "./rites.js";
import { collect, strip } from "./spoils.js";
import { FIELD, turning } from "./turns.js";

/**
 * Weight of each night. The day of the sixth one is lighter: the player rests before the quay, without knowing it.
 */
const CLIMB = [0, 1, 2, 3, 4, 3.5, 4.4];

/** Length of a step, in seconds. */
export const STEP = 1 / 60;

/** Limits of the field for the ship. */
export const EDGE = { x: 4.45, top: 7.2, low: -7.9 };

/** Marks needed for the smallest constellation, which cuts. */
export const BLADE = 3;
/** Marks needed to turn the field to stone. */
export const MEDUSA = 5;
/** Marks needed to erase the sky. */
export const ECLIPSE = 7;

/** Time for the circle to close on the constellation. */
export const RING = 0.85;

/**
 * The breakthrough: how far it looks for an enemy about to attack, how far it goes without one, then the
 * seconds of the way out, of the way back, and of the moment of grace. still: speed of the hand under which it rests.
 * cone: how straight an enemy must stand on the way asked, 1 for exactly.
 */
export const PIERCE = { reach: 8.5, leap: 2.6, out: 0.12, back: 0.16, grace: 0.3, still: 2.2, cone: 0.8 };

/** Kills in a row that open each step of the frenzy. */
export const SPREE = [15, 40, 80];

/** Reserve that comes back each second, and for each enemy that falls. */
const REGEN = { flow: 3.2, kill: 1.2 };

/** How long Algol holds the controls. */
export const SEIZED = 7;

/**
 * A world ready for a fight.
 * @param {{ seed: number, fight: string, night: number, hero: object, lives?: number, grip?: number, level?: string,
 *   fine?: object, oaths?: string[], cycle?: number, ally?: "suri" | "nova" | null, act?: number, lost?: string[],
 *   script?: object, boost?: (build: object) => void, hard?: number }} from act: where to start again. lost: limbs that a star
 *   no longer has. script: a fight that is not in the story. boost: what changes the build. hard: hardness asked for.
 */
export function newWorld({
  seed,
  fight,
  night,
  hero,
  lives,
  grip,
  level = "fair",
  fine = {},
  oaths = [],
  cycle = 1,
  ally = null,
  act = 0,
  lost = [],
  script = FIGHTS[fight],
  boost,
  hard,
}) {
  const build = buildOf(hero, level, fine);
  boost?.(build);
  const l = LEVELS[level];
  const climb = CLIMB[night - 1] ?? 0;
  const sworn = new Set(oaths);
  const max = sworn.has("one") ? 1 : build.lives;
  if (sworn.has("short")) build.drain *= 2;
  const fervor = sworn.has("fast") ? TIERS[2] : build.has("kindling") ? TIERS[0] : 0;
  return {
    t: 0,
    fight,
    night,
    level,
    oaths: sworn,
    /** What comes, and when. from: act where this fight starts, act: the one in progress, breath: seconds of rest left. */
    script,
    from: act,
    act,
    lost,
    breath: 0,
    /** Limits of the field, and what the place does to whoever flies there: see turns.js. */
    edge: { ...FIELD },
    turn: null,
    wind: [0, 0],
    dark: 0,
    mute: false,
    tempo: 1,
    /** A life that falls between two acts. */
    gift: null,
    /** Enemies brought down before this fight, in the same attempt of the survival. */
    before: 0,
    /** Hardness: grows with the nights, with the level, and each time the story starts again. */
    hard: hard ?? (1 + 0.36 * climb + 0.4 * (cycle - 1)) * l.hard,
    /** Speed and number of enemy shots. thin: remainder that decides which ones are left out. */
    pace: l.speed * (fine.speed ?? 1) * (1 + 0.06 * climb),
    shots_: fine.shots ?? 1,
    thin: 0,
    reward: l.reward * (1 + 0.5 * sworn.size),
    luck: newChance(seed),
    build,
    me: {
      x: 0,
      y: -5,
      vx: 0,
      vy: 0,
      lives: Math.min(lives ?? max, max),
      max,
      safe: 1.5,
      /** Way asked by the hand, in units per second. It outlives the movement a little, and lasts while the thumb is up. */
      push: [0, 0],
      /** The breakthrough: seconds left of it, seconds before the next one, way of the last movement. */
      dash: 0,
      dashWait: 0,
      way: [0, 1],
      leap: null,
      fire: 0,
      veil: 0,
    },
    foes: [],
    shots: [],
    orbs: [],
    zones: [],
    /** Embers and spoils to pick up, then the seconds left to what they give. */
    embers: [],
    spoils: [],
    fervor,
    tier: TIERS.filter((t) => fervor >= t).length,
    boons: { blood: 0, breath: 0, hush: 0 },
    /** Face left behind, that the enemies aim at. */
    lure: null,
    /** Enemies that a ferrier can call back. */
    fallen: [],
    /** Limbs cut from a star, then the one that the ship wears. */
    severed: [],
    graft: null,
    /** Who flies beside the ship. wait: seconds before Suri can heal again, lent: seconds since she was part of a drawing. */
    ally: ally && { who: ally, x: ALLIES.side[ally] * 1.7, y: -9, vx: 0, vy: 0, wait: 0, lent: 0 },
    /** Rites worn, and those at work. */
    rites: (hero?.worn || []).filter(Boolean).map((id) => ({ id, rank: hero.rites?.[id] ?? 1, wait: 0 })),
    spells: [],
    decoy: null,
    /** Seconds left during which nothing moves but the ship. */
    still: 0,
    /** Frozen time in reserve, from 0 to 100. */
    charge: 60,
    grip: clamp(Math.max(grip ?? 0, build.gripStart), 0, 95),
    flow: 1,
    mode: "fight",
    held: null,
    strike: null,
    seized: 0,
    domain: 0,
    chain: 0,
    combo: 0,
    comboTime: 0,
    /** Steps of the frenzy: the more enemies fall in a row, the more everything runs wild. */
    spree: 0,
    /** Last rite cast, for the accords. */
    sung: null,
    healed: false,
    tally: {
      kills: 0,
      strikes: 0,
      perfect: 0,
      best: 0,
      xp: 0,
      grazes: 0,
      hurt: 0,
      longest: 0,
      embers: 0,
      rites: 0,
      saved: 0,
      lost: 0,
      pierces: 0,
      counters: 0,
      spoils: 0,
      dropped: 0,
      stolen: 0,
      limbs: 0,
      grafts: 0,
      reaped: 0,
      accords: 0,
      chiefs: 0,
    },
    beat: { i: act ? Math.max(-1, script.beats.findIndex((b) => b.act === act) - 1) : -1, t: 0, wait: act ? 0.7 : undefined },
    next: 1,
    events: [],
  };
}

/**
 * Tells the outside what has just happened.
 * @param {object} w
 * @param {string} type
 * @param {object} more
 */
export const say = (w, type, more = {}) => w.events.push({ type, ...more });

/**
 * Next number between two bounds, from the chance of this world.
 * @param {object} w
 * @param {number} a
 * @param {number} b
 */
export const between = (w, a, b) => a + (b - a) * chance(w.luck);

/**
 * Brings an enemy in.
 * @param {object} w
 * @param {string} kind
 * @param {number} x
 * @param {number} y
 * @param {object} more
 */
export function spawn(w, kind, x, y, more = {}) {
  const foe = {
    id: w.next++,
    kind,
    x,
    y,
    t: 0,
    clock: 0,
    step: 0,
    turn: 0,
    mark: 0,
    stone: 0,
    hit: 0,
    dead: false,
    ...foeOf(kind, w.hard),
    ...more,
  };
  foe.full = foe.life;
  w.foes.push(foe);
  say(w, "enter", { id: foe.id, kind, x, y });
  return foe;
}

/**
 * Sends an enemy shot.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 * @param {number} angle
 * @param {number} speed
 * @param {object} more
 */
export function orb(w, x, y, angle, speed, more = {}) {
  if (w.orbs.length > 420 || w.domain > 0) return;
  // Fewer shots when the player asked for it, always the same ones for the same fight.
  w.thin += w.shots_;
  if (w.thin < 1) return;
  w.thin -= 1;
  const s = speed * (0.88 + 0.12 * Math.min(w.hard, 5)) * w.pace;
  w.orbs.push({ x, y, vx: Math.cos(angle) * s, vy: Math.sin(angle) * s, r: 0.17, t: 0, grazed: false, shape: 0, ...more });
}

/**
 * Direction from a point to the ship, or to the skin or the face it left behind.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 */
export function toward(w, x, y) {
  const at = w.decoy ?? w.lure ?? w.me;
  return Math.atan2(at.y - y, at.x - x);
}

/**
 * Turns to ash the enemy shots that answer a question.
 * @param {object} w
 * @param {(o: object) => boolean} which
 */
export function orbless(w, which) {
  w.orbs = w.orbs.filter((o) => !which(o) || (say(w, "ash", { x: o.x, y: o.y }), false));
}

/**
 * Enemies that a mark can link, in the order of the drawing: around their centre, from the nearest.
 * @param {object} w
 */
export function constellation(w) {
  const marked = w.foes.filter((f) => f.mark > 0 && !f.dead && !f.away);
  if (!marked.length) return [];
  const cx = marked.reduce((s, f) => s + f.x, 0) / marked.length;
  const cy = marked.reduce((s, f) => s + f.y, 0) / marked.length;
  const round = marked.map((f) => ({ f, a: Math.atan2(f.y - cy, f.x - cx) })).sort((p, q) => p.a - q.a || p.f.id - q.f.id);
  const near = round.reduce(
    (best, p, i) =>
      Math.hypot(p.f.x - w.me.x, p.f.y - w.me.y) < Math.hypot(round[best].f.x - w.me.x, round[best].f.y - w.me.y) ? i : best,
    0,
  );
  return [...round.slice(near), ...round.slice(0, near)].map((p) => p.f);
}

/**
 * Name of the blow for a number of marks.
 * @param {number} n
 */
export const blowOf = (n) => (n >= ECLIPSE ? "eclipse" : n >= MEDUSA ? "medusa" : n >= BLADE ? "blade" : null);

/**
 * Whether the door of a bearer still stands between it and the ship.
 * @param {object} f
 */
export const guarded = (f) => !!f.guard && !(f.open > 0) && !(f.stone > 0) && !(f.low > 0);

/**
 * Hurts an enemy. Returns true when it dies.
 * @param {object} w
 * @param {object} f
 * @param {number} amount
 * @param {{ how?: string, angle?: number }} by
 */
export function wound(w, f, amount, { how = "shot", angle = 0 } = {}) {
  if (f.dead || f.away || f.kind === "soul") return false;
  // A closed eyelid, or the light of a lantern: needles slide off, blows and rites still bite a little.
  if (f.shut || f.lit > 0) {
    if (how === "shot") say(w, "clang", { x: f.x, y: f.y, id: f.id });
    amount *= how === "shot" ? 0 : f.shut ? 0.35 : 0.6;
  }
  // The door of a bearer: nothing comes through from the front, and a blow that falls from above is halved.
  if (guarded(f)) {
    if (how === "shot") say(w, "clang", { x: f.x, y: f.y - 0.6, id: f.id });
    amount *= how === "shot" ? 0 : 0.5;
  }
  // Clad in bone: blows slide until a riposte has broken it open.
  if (f.elite === "clad" && !f.bare) {
    if (how === "shot") say(w, "clang", { x: f.x, y: f.y, id: f.id });
    amount *= 0.3;
  }
  if (how !== "stitch" && how !== "echo") {
    const sewn = w.spells.find((s) => s.id === "suture" && s.ids.includes(f.id));
    if (sewn) for (const o of w.foes) if (o !== f && sewn.ids.includes(o.id)) wound(w, o, amount * 0.4 * sewn.k, { how: "stitch" });
  }
  if (f.stone > 0) amount *= 1.8;
  else if (f.open > 0) amount *= f.boss ? 1.25 : 1.5;
  f.life -= amount;
  f.hit = how === "burn" ? Math.max(f.hit, 0.3) : 1;
  // A constellation that bites one of a shoal bites them all.
  if (f.school && (how === "slash" || how === "blow") && w.mode === "strike")
    for (const o of w.foes) if (o !== f && o.school === f.school && !o.dead) wound(w, o, amount * SHOAL.share, { how: "medusa" });
  if (f.of && !f.of.dead) wound(w, f.of, amount * (f.share ?? 0.4), { how: "echo" });
  if (f.life > 0) return false;
  if (f.flees) {
    // It only showed itself: it leaves, whole.
    f.left = f.away = true;
    w.zones = w.zones.filter((z) => z.by !== f.id);
    for (const o of w.foes) if (o.of === f) [o.dead, o.away] = [true, true];
    say(w, "vanish", { x: f.x, y: f.y });
    return false;
  }
  f.dead = true;
  w.tally.kills++;
  w.tally.xp += f.xp;
  w.combo++;
  w.comboTime = 4;
  if (w.combo >= SPREE[w.spree]) {
    // Running wild feeds itself: the reserve comes back whole.
    w.charge = 100;
    say(w, "spree", { step: ++w.spree, x: w.me.x, y: w.me.y });
  }
  if (f.kind !== "husk") w.charge = Math.min(100, w.charge + REGEN.kill);
  if (f.chief) w.tally.chiefs++;
  // What was brought down in the former waves counts too.
  if (w.build.leech && (w.before + w.tally.kills) % (100 - 18 * w.build.leech) === 0) relive(w);
  w.tally.longest = Math.max(w.tally.longest, w.combo);
  if (w.build.has("hunger")) w.grip = Math.max(w.build.gripStart, w.grip - 1.5);
  scatter(w, f, how);
  // Threads fall with whoever stretches them.
  if (f.kind === "weaver" || f.kind === "quill") w.zones = w.zones.filter((z) => z.by !== f.id);
  strip(w, f, how);
  if (f.kind === "limb") sever(w, f);
  bury(w, f);
  reap(w, f, how);
  // A mine that needles have opened throws out what it held.
  if (f.kind === "buoy" && how === "shot") for (let i = 0; i < 10; i++) orb(w, f.x, f.y, (i / 10) * TAU + f.turn, 2.4, { push: 0.3 });
  if (f.elite === "spite" && w.mode !== "strike") for (let i = 0; i < 12; i++) orb(w, f.x, f.y, (i / 12) * TAU, 2.6, { push: 0.25 });
  say(w, "kill", {
    id: f.id,
    kind: f.kind,
    x: f.x,
    y: f.y,
    how,
    angle,
    turn: f.turn,
    stone: f.stone > 0,
    size: f.size ?? 1,
    look: f.look ?? f.star_,
    sky: f.sky,
    boss: !!f.boss,
    chief: !!f.chief,
    xp: f.xp,
  });
  if (f.boss) {
    w.orbs.forEach((o) => say(w, "ash", { x: o.x, y: o.y }));
    w.orbs = [];
    w.zones = [];
    w.severed = [];
    w.foes.forEach((o) => o !== f && !o.dead && ((o.dead = true), say(w, "kill", { ...o, how: "echo", angle: 0, boss: false })));
  }
  return true;
}

/**
 * Gives one life back, when one is missing.
 * @param {object} w
 */
export function relive(w) {
  if (w.me.lives >= w.me.max) return;
  w.me.lives++;
  say(w, "heal", { x: w.me.x, y: w.me.y });
}

/**
 * Hurts the player, unless something protects them.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 */
export function hurt(w, x, y) {
  const { me } = w;
  if (me.safe > 0 || w.seized > 0 || w.domain > 0 || w.mode !== "fight") return;
  if (me.dash > 0) return;
  // In a flight without danger, a hit is only a sign.
  if (w.drill) {
    me.safe = 0.9;
    return say(w, "hurt", { x, y, lives: me.lives });
  }
  w.orbs = w.orbs.filter((o) => Math.hypot(o.x - me.x, o.y - me.y) > 3.4 || (say(w, "ash", { x: o.x, y: o.y }), false));
  if (me.veil) {
    me.veil--;
    me.safe = 1;
    say(w, "veil", { x: me.x, y: me.y, broken: true });
    return;
  }
  me.lives--;
  me.safe = 1.9;
  w.tally.hurt++;
  // Half of the momentum survives a wound: one mistake does not put out the whole fight.
  w.combo = Math.floor(w.combo / 2);
  w.spree = SPREE.filter((n) => w.combo >= n).length;
  addGrip(w, 5);
  cool(w);
  if (w.graft) {
    // The graft takes the blow with it.
    say(w, "torn", { x: me.x, y: me.y, star: w.graft.star });
    w.graft = null;
  }
  say(w, "hurt", { x, y, lives: me.lives });
  if (w.build.has("thorn")) for (const f of w.foes) if (Math.hypot(f.x - me.x, f.y - me.y) < 4.5) wound(w, f, 60, { how: "wave" });
  if (me.lives <= 0) {
    w.mode = "over";
    say(w, "over", { x: me.x, y: me.y });
  }
}

/**
 * Raises the hold of Algol. When it is complete, she takes the controls.
 * @param {object} w
 * @param {number} amount
 */
export function addGrip(w, amount) {
  if (w.seized > 0 || w.drill) return;
  w.grip = clamp(w.grip + amount * w.build.grip, w.build.gripStart, 100);
  if (w.grip >= 100) {
    w.seized = SEIZED;
    say(w, "seized", { x: w.me.x, y: w.me.y });
  }
}

/**
 * Starts the blow that links the marks.
 * @param {object} w
 * @param {boolean} perfect
 * @param {boolean} forced whether time ran out before the player struck
 */
function release(w, perfect, forced = false) {
  const links = w.held.links.filter((f) => !f.dead);
  const count = links.length + (w.ally ? 1 : 0);
  const { me } = w;
  const rite = w.rites[w.held.rite] ?? null;
  if (rite) pay(w, rite, w.build.has("setting") ? 0.5 : 1);
  w.mode = "strike";
  w.held = null;
  w.strike = {
    links,
    rite,
    ally: !!w.ally,
    blow: blowOf(count),
    perfect,
    i: 0,
    t: 0,
    from: [me.x, me.y],
    home: [me.x, me.y],
    done: false,
    wait: 0,
  };
  w.tally.strikes++;
  if (perfect) {
    w.chain++;
    w.tally.perfect++;
    w.tally.best = Math.max(w.tally.best, w.chain);
    if ((w.oaths.has("short") || (w.build.has("ash") && !w.healed)) && me.lives < me.max) {
      w.healed = true;
      me.lives++;
      say(w, "heal", { x: me.x, y: me.y });
    }
  } else w.chain = 0;
  say(w, "release", { blow: w.strike.blow, perfect, chain: w.chain, count, forced });
}

/**
 * Seconds spent on each leg of the blow: it speeds up.
 * @param {number} i
 */
const leg = (i) => Math.max(0.055, 0.13 - i * 0.016);

/** Seconds the last picture of each blow is held. */
export const LANDING = { blade: 0.42, medusa: 1.55, eclipse: 1.5 };

/**
 * The ship crosses its marks one by one, then the constellation falls.
 * @param {object} w
 * @param {number} dt
 */
function strike(w, dt) {
  const s = w.strike;
  const { me } = w;
  s.t += dt;
  const force = w.build.damage * heat(w) * (w.oaths.has("bare") ? 2 : 1) * (s.perfect ? 2.5 * (1 + 0.15 * Math.min(w.chain - 1, 4)) : 1);
  if (s.i < s.links.length) {
    const f = s.links[s.i];
    const k = clamp(s.t / leg(s.i));
    me.x = mix(s.from[0], f.x, k);
    me.y = mix(s.from[1], f.y, k);
    if (k < 1) return;
    const angle = Math.atan2(f.y - s.from[1], f.x - s.from[0]);
    say(w, "slash", { x: f.x, y: f.y, from: s.from, angle, i: s.i, n: s.links.length, perfect: s.perfect });
    counter(w, f);
    wound(w, f, 30 * force, { how: "slash", angle });
    f.mark = 0;
    s.from = [f.x, f.y];
    s.i++;
    s.t = 0;
    return;
  }
  if (s.ally) {
    // The last point of the drawing is a friend.
    s.ally = false;
    lend(w, s.links, force);
  }
  if (!s.done) {
    s.done = true;
    s.wait = LANDING[s.blow];
    say(w, "blow", { blow: s.blow, perfect: s.perfect, points: pointsOf(w, s), chain: w.chain });
    land(w, s, force);
    if (w.build.echo) s.echo = w.build.echo;
    if (s.rite) {
      const n = s.links.length;
      unleash(
        w,
        s.rite,
        { x: s.links.reduce((a, f) => a + f.x, 0) / n, y: s.links.reduce((a, f) => a + f.y, 0) / n - 3 },
        s.perfect ? 2.4 : 1.8,
      );
    }
    s.t = 0;
    return;
  }
  // Some constellations fall twice.
  if (s.echo && s.t > 0.2) {
    for (const f of w.foes) if (!f.dead && !f.away) wound(w, f, 14 * s.echo * force, { how: "eclipse" });
    say(w, "echo", { x: s.from[0], y: s.from[1], points: pointsOf(w, s) });
    s.echo = 0;
  }
  // The ship comes back during the last part of the landing.
  const k = clamp((s.t - s.wait + 0.2) / 0.2);
  me.x = mix(s.from[0], s.home[0], k);
  me.y = mix(s.from[1], s.home[1], k);
  if (s.t < s.wait) return;
  w.mode = "fight";
  w.strike = null;
  w.flow = 0.05;
  me.safe = Math.max(me.safe, 0.9);
  addGrip(w, s.perfect ? 5 : 8 + s.links.length * 2.6);
  if (s.perfect) w.charge = Math.min(100, w.charge + 34);
  say(w, "resume", {});
}

/**
 * Effect of each constellation on the field.
 * @param {object} w
 * @param {{ links: object[], blow: string, perfect: boolean }} s
 * @param {number} force
 */
function land(w, s, force) {
  const alive = w.foes.filter((f) => !f.dead && !f.away);
  const points = pointsOf(w, s);
  if (s.blow === "blade") {
    for (const f of alive) {
      if (reach(points, f.x, f.y) >= 0.8) continue;
      counter(w, f);
      wound(w, f, 34 * force, { how: "blow", angle: 0.6 });
    }
    w.orbs = w.orbs.filter((o) => reach(points, o.x, o.y) > 1.3 || (say(w, "ash", { x: o.x, y: o.y }), false));
    return;
  }
  for (const o of w.orbs) say(w, "ash", { x: o.x, y: o.y, stone: s.blow === "medusa" });
  w.orbs = [];
  for (const f of alive) counter(w, f);
  w.zones = w.zones.filter((z) => z.lasting);
  for (const f of alive) {
    if (s.blow === "medusa") {
      f.stone = f.boss ? 1.8 : 3.2;
      wound(w, f, 52 * force * (f.boss ? 0.8 : 1), { how: "medusa" });
    } else wound(w, f, 85 * force, { how: "eclipse" });
  }
  if (s.blow === "eclipse") {
    w.domain = 5.5;
    say(w, "domain", {});
  }
}

/**
 * Corners of a constellation: the enemies, then whoever flies beside the ship.
 * @param {object} w
 * @param {{ links: object[] }} s
 */
export const pointsOf = (w, s) => [...s.links.map((f) => [f.x, f.y]), ...(w.ally ? [[w.ally.x, w.ally.y]] : [])];

/**
 * Distance from a point to a closed drawing, zero inside.
 * @param {number[][]} points
 * @param {number} x
 * @param {number} y
 */
export function reach(points, x, y) {
  let [inside, best] = [false, Infinity];
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    best = Math.min(best, away(ax, ay, bx, by, x, y));
  });
  return inside ? 0 : best;
}

/**
 * Distance from a point to a segment.
 * @param {number} ax
 * @param {number} ay
 * @param {number} bx
 * @param {number} by
 * @param {number} x
 * @param {number} y
 */
export function away(ax, ay, bx, by, x, y) {
  const [dx, dy] = [bx - ax, by - ay];
  const k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - ax - dx * k, y - ay - dy * k);
}

/**
 * Moves the ship, handles the breakthrough and the hold of Algol.
 * @param {object} w
 * @param {{ dx: number, dy: number, hold: boolean }} input
 * @param {number} dt
 */
function pilot(w, input, dt) {
  const { me } = w;
  let [dx, dy] = [input.dx || 0, input.dy || 0];
  // What the hand asks for: it fades when the hand rests, and waits when the thumb is up.
  const asked = Math.hypot(dx, dy) / dt > PIERCE.still;
  if (asked) me.push = [mix(me.push[0], dx / dt, 0.5), mix(me.push[1], dy / dt, 0.5)];
  else if (input.hold) me.push = me.push.map((v) => v * 0.86);
  me.safe = Math.max(0, me.safe - dt);
  me.dash = Math.max(0, me.dash - dt);
  me.dashWait = Math.max(0, me.dashWait - dt);
  if (w.seized > 0) {
    // She chooses the way; the player only leans on it.
    const prey = w.foes.filter((f) => !f.dead && !f.away).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x) || a.id - b.id)[0];
    const tx = prey ? prey.x : 0;
    const ty = prey ? clamp(prey.y - 3.2, EDGE.low + 1, 2.5) : -4;
    dx = dx * 0.35 + clamp(tx - me.x, -1, 1) * 11 * dt;
    dy = dy * 0.35 + clamp(ty - me.y, -1, 1) * 9 * dt;
  }
  if (me.leap) return leap(w, dx, dy, dt);
  if (w.pull) dy += w.pull * dt * w.flow;
  const { edge, wind } = w;
  const [ox, oy] = [me.x, me.y];
  me.x = clamp(me.x + dx + wind[0] * dt * w.flow, edge.left, edge.right);
  me.y = clamp(me.y + dy + wind[1] * dt * w.flow, edge.low, edge.top);
  me.vx = mix(me.vx, (me.x - ox) / dt, 0.22);
  me.vy = mix(me.vy, (me.y - oy) / dt, 0.22);
  const speed = Math.hypot(me.vx, me.vy);
  if (speed > 2.5) me.way = [me.vx / speed, me.vy / speed];
}

/**
 * Way asked by the hand, or null when it rests.
 * @param {object} w
 */
export function heading(w) {
  const [x, y] = w.me.push;
  const speed = Math.hypot(x, y);
  return speed > PIERCE.still ? [x / speed, y / speed] : null;
}

/**
 * The enemy that a breakthrough would go for right now: the nearest one about to attack, else a door to open.
 * While the hand moves, only what stands that way counts.
 * @param {object} w
 */
export function prey(w) {
  const way = heading(w);
  const far = (f) => Math.hypot(f.x - w.me.x, f.y - w.me.y);
  const ahead = (f) => !way || (f.x - w.me.x) * way[0] + (f.y - w.me.y) * way[1] > PIERCE.cone * far(f);
  const near = (which) =>
    w.foes.filter((f) => far(f) < PIERCE.reach && ahead(f) && which(f)).sort((a, b) => far(a) - far(b) || a.id - b.id)[0];
  // A closed door right in front is always worth it: nothing else opens it.
  return near((f) => ready(w, f)) ?? near((f) => guarded(f) && !f.dead && Math.abs(f.x - w.me.x) < 2.2);
}

/**
 * Throws the ship through shots and enemies, the way the hand goes. An enemy about to attack on that way is hit, and
 * the ship comes back. When the hand rests, it goes for the nearest one by itself.
 * @param {object} w
 */
function pierce(w) {
  const { me } = w;
  if (me.dashWait > 0 || w.seized > 0 || w.oaths.has("still")) return;
  const far = (f) => Math.hypot(f.x - me.x, f.y - me.y);
  const goal = prey(w);
  const d = goal ? far(goal) || 1 : 0;
  const way = goal ? [(goal.x - me.x) / d, (goal.y - me.y) / d] : (heading(w) ?? me.way);
  const long = goal ? d + 0.9 : PIERCE.leap;
  const { edge } = w;
  const to = [clamp(me.x + way[0] * long, edge.left, edge.right), clamp(me.y + way[1] * long, edge.low, edge.top + 1)];
  me.leap = { t: 0, from: [me.x, me.y], to, home: goal ? (me.leap?.home ?? [me.x, me.y]) : [...to], met: [] };
  me.dash = PIERCE.out + PIERCE.back;
  me.dashWait = (w.build.dashWait + 0.3) * (w.boons.wing > 0 ? 0.45 : 1);
  w.tally.pierces++;
  // At the last moment, frozen time comes back and the world holds its breath.
  const close =
    w.orbs.some((o) => Math.hypot(o.x - me.x, o.y - me.y) < 1.15) ||
    w.zones.some((z) => z.live && inZone(z, me.x, me.y, 0.7)) ||
    w.foes.some((f) => !f.dead && f.rush && far(f) < 2.6);
  if (close) {
    w.charge = Math.min(100, w.charge + 22);
    w.slow = 0.55;
  }
  if ((close || goal) && w.build.has("mirror"))
    w.foes
      .filter((f) => !f.dead && !f.away && !f.mark && f.y < 8.4)
      .sort((a, b) => far(a) - far(b) || a.id - b.id)
      .slice(0, 3)
      .forEach((f) => mark(w, f));
  say(w, "pierce", { x: me.x, y: me.y, way, to, close, prey: goal?.id });
}

/**
 * One step of the breakthrough: out through everything, then to the place the hand asks for.
 * @param {object} w
 * @param {number} dx
 * @param {number} dy
 * @param {number} dt
 */
function leap(w, dx, dy, dt) {
  const { me } = w;
  const l = me.leap;
  l.t += dt;
  l.home = [clamp(l.home[0] + dx, w.edge.left, w.edge.right), clamp(l.home[1] + dy, w.edge.low, w.edge.top)];
  const [k, back] = [clamp(l.t / PIERCE.out), clamp((l.t - PIERCE.out) / PIERCE.back)];
  const at = [mix(l.from[0], l.to[0], k), mix(l.from[1], l.to[1], k)];
  [me.x, me.y] = [mix(at[0], l.home[0], back), mix(at[1], l.home[1], back)];
  const angle = Math.atan2(l.to[1] - l.from[1], l.to[0] - l.from[0]);
  for (const f of w.foes) {
    if (f.dead || f.away || f.kind === "soul" || l.met.includes(f.id)) continue;
    if (away(...l.from, ...at, f.x, f.y) > 0.35 + f.r * 0.6) continue;
    l.met.push(f.id);
    const cut = counter(w, f) || ((f.guard || w.boons.fang > 0) && pry(w, f));
    const force = (cut ? 60 : 24) * w.build.pierce * w.build.damage * heat(w) * (w.boons.ink > 0 ? 2 : 1);
    if (!wound(w, f, force, { how: "slash", angle }) && !f.unmarked && !f.shut) mark(w, f);
    if (cut) w.slow = Math.max(w.slow || 0, 0.35);
  }
  // The ink burns the shots all along the way.
  if (w.boons.ink > 0) orbless(w, (o) => away(...l.from, ...at, o.x, o.y) < 0.9);
  if (back < 1) return;
  me.leap = null;
  me.vx = me.vy = 0;
  me.safe = Math.max(me.safe, PIERCE.grace);
}

/**
 * Whether a point is in a dangerous zone.
 * @param {object} z
 * @param {number} x
 * @param {number} y
 * @param {number} more
 */
export function inZone(z, x, y, more = 0) {
  // The gaze of Algol burns everything, except what stands in the shadow of her sister.
  if (z.shape === "gaze") return z.safe.every(([sx, sy, r]) => Math.hypot(x - sx, y - sy) > r - more);
  if (z.shape === "circle") return Math.hypot(x - z.x, y - z.y) < z.r + more;
  if (z.shape === "poly") return reach(z.points, x, y) < more + 0.05;
  return away(z.x, z.y, z.x2, z.y2, x, y) < z.r + more;
}

/**
 * Puts a mark on an enemy.
 * @param {object} w
 * @param {object} f
 */
export function mark(w, f) {
  const first = !(f.mark > 0);
  f.mark = w.build.markTime;
  if (!first) return;
  const n = w.foes.filter((o) => o.mark > 0 && !o.dead && !o.away).length;
  say(w, "mark", { x: f.x, y: f.y, id: f.id, n });
}

/**
 * Shots of the ship: they leave, bend a little toward the enemy, hit.
 * @param {object} w
 * @param {boolean} firing
 * @param {number} dt
 */
function shoot(w, firing, dt) {
  const { me, build } = w;
  const mad = w.domain > 0 || w.seized > 0;
  me.fire -= dt;
  if (firing && me.fire <= 0 && !w.mute) {
    me.fire = build.pace * (mad ? 0.6 : 1);
    const lanes = build.has("tooth") ? [-0.26, 0, 0.26] : [-0.2, 0.2];
    for (let i = 1; i <= build.lanes; i++) lanes.push((i % 2 ? 1 : -1) * (0.36 + 0.13 * i));
    // Each step of fervour opens the fire a little more.
    if (w.tier > 0) lanes.push(-0.5, 0.5);
    if (w.tier > 2) lanes.push(-0.95, 0.95);
    if (mad) lanes.push(-0.75, 0.75);
    for (const x of lanes)
      w.shots.push({ x: me.x + x, y: me.y + 1.1 - Math.abs(x), vx: x * (mad ? 5 : 0.6), vy: 25, t: 0, seek: w.boons.scale > 0 });
    say(w, "fire", { x: me.x, y: me.y + 1.2 });
  }
  const live = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul");
  const strong = 2.7 * build.damage * heat(w) * (mad ? 2.1 : 1) * (w.oaths.has("still") ? 1.33 : 1);
  for (const s of w.shots) {
    s.t += dt;
    const seek = w.domain > 0 || s.seek;
    const pull = seek ? 90 : w.tier > 1 ? 24 : 14;
    let [best, near] = [null, seek ? 30 : 3.4];
    for (const f of live) {
      const d = Math.abs(f.x - s.x) + (f.y < s.y ? 9 : 0) * (seek ? 0 : 1);
      if (d < near && f.y < 8.6 && s.last !== f.id) [best, near] = [f, d];
    }
    if (best) {
      const a = Math.atan2(best.y - s.y, best.x - s.x);
      s.vx += Math.cos(a) * pull * dt;
      s.vy += Math.sin(a) * pull * dt;
      const v = Math.hypot(s.vx, s.vy);
      [s.vx, s.vy] = [(s.vx / v) * 25, (s.vy / v) * 25];
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (Math.abs(s.x) > 7 || s.y > 9.4 || s.y < -10 || s.t > 1.6) s.gone = true;
    for (const f of live) {
      if (s.gone || f.dead || s.last === f.id || s.met?.includes(f.id) || Math.hypot(f.x - s.x, (f.y - s.y) * 0.85) > f.r + 0.22) continue;
      // In a trance, needles go through a first body.
      if (w.boons.rail > 0) (s.met ??= []).push(f.id);
      else if (w.tier > 2 && s.last === undefined) s.last = f.id;
      else s.gone = true;
      const force = s.force ?? strong;
      // What comes back from behind does not meet the door.
      const back = f.guard && s.vy < 0;
      const shut = !!f.shut || f.lit > 0 || (guarded(f) && !back);
      say(w, "touch", { x: s.x, y: s.y, id: f.id, shut });
      wound(w, f, force, { how: back ? "back" : "shot" });
      if (!f.dead && !f.shut && !f.unmarked && !guarded(f)) {
        mark(w, f);
        if (w.boons.thread > 0) {
          const far = (o) => Math.hypot(o.x - f.x, o.y - f.y);
          const next = live.filter((o) => !o.dead && !o.mark && !o.shut && !o.unmarked && !guarded(o) && far(o) < 5);
          if (next.length) mark(w, next.sort((a, b) => far(a) - far(b) || a.id - b.id)[0]);
        }
      }
      const tied = (build.has("string") ? 0.3 : 0) + (w.boons.knot > 0 ? 0.35 : 0);
      if (tied && f.mark > 0) for (const o of live) if (o !== f && o.mark > 0) wound(w, o, force * tied, { how: "echo" });
      if (w.seized <= 0) w.charge = Math.min(100, w.charge + 0.12);
    }
  }
  w.shots = w.shots.filter((s) => !s.gone);
}

/**
 * Enemy shots: they fly, brush against the ship, or hit it.
 * @param {object} w
 * @param {number} dt
 */
function threaten(w, dt) {
  const { me } = w;
  const whole = dt;
  for (const o of w.orbs) {
    dt = w.still > 0 ? 0 : whole * (w.boons.hush > 0 ? 0.5 : 1) * w.build.shots;
    if (o.slow > 0) {
      o.slow -= whole;
      dt *= 0.25;
    }
    o.t += dt;
    if (o.turn) {
      const [c, s] = [Math.cos(o.turn * dt), Math.sin(o.turn * dt)];
      [o.vx, o.vy] = [o.vx * c - o.vy * s, o.vx * s + o.vy * c];
    }
    if (o.push) {
      const k = 1 + o.push * dt;
      o.vx *= k;
      o.vy *= k;
    }
    if (o.fall) o.vy -= o.fall * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (Math.abs(o.x) > 7.5 || Math.abs(o.y) > 11 || o.t > (o.life ?? 14)) o.gone = true;
    const d = Math.hypot(o.x - me.x, o.y - me.y);
    if (w.boons.wick > 0 && d < 1.5) {
      // Each shot it burns eats a little of the wick.
      w.boons.wick = Math.max(0, w.boons.wick - 0.4);
      o.gone = true;
      say(w, "ash", { x: o.x, y: o.y });
      continue;
    }
    if (d < o.r + 0.13) {
      if (me.dash <= 0 && me.safe <= 0 && w.seized <= 0) {
        o.gone = true;
        hurt(w, o.x, o.y);
      }
    } else if (d < 0.85 && !o.grazed && me.safe <= 0) {
      o.grazed = true;
      w.charge = Math.min(100, w.charge + 4.5);
      w.tally.grazes++;
      say(w, "graze", { x: o.x, y: o.y });
    }
  }
  w.orbs = w.orbs.filter((o) => !o.gone);
  dt = whole;
  for (const z of w.zones) {
    z.t += dt;
    if (z.move && z.t >= z.warn) {
      // A wave: the whole strip moves on.
      const [mx, my] = z.move.map((v) => v * dt);
      Object.assign(z, { x: z.x + mx, x2: z.x2 + mx, y: z.y + my, y2: z.y2 + my });
    }
    const was = z.live;
    z.live = z.t >= z.warn && z.t < z.warn + z.last;
    if (z.live && !was) say(w, "zone", { zone: z });
    if (z.live && inZone(z, me.x, me.y, 0.1)) hurt(w, me.x, me.y);
  }
  w.zones = w.zones.filter((z) => z.t < z.warn + z.last + (z.after ?? 0));
}

/**
 * Announces a dangerous zone that strikes after a delay.
 * @param {object} w
 * @param {object} zone shape, position, r, warn (delay), last (duration)
 */
export function threat(w, zone) {
  w.zones.push({ t: 0, live: false, warn: 0.8, last: 0.18, ...zone });
}

/**
 * Advances the world by one step.
 * @param {object} w
 * @param {{ dx: number, dy: number, hold: boolean, press?: boolean, rite?: number | null }} input
 * @param {number} dt
 */
export function step(w, input, dt = STEP) {
  live(w, input, dt);
  if (w.drill) drill(w, dt);
}

/**
 * One step of the fight itself.
 * @param {object} w
 * @param {object} input
 * @param {number} dt
 */
function live(w, input, dt) {
  w.t += dt;
  if (w.mode === "over") return;
  if (w.mode === "won") {
    // The ship still answers, and what was fired flies away.
    w.flow = 1;
    pilot(w, input, dt);
    gather(w, dt);
    collect(w, dt);
    w.shots = w.shots.filter((s) => (s.y += s.vy * dt) < 10);
    return;
  }
  if (w.mode === "strike") return strike(w, dt);
  if (input.rite !== null && input.rite !== undefined) castSlot(w, input.rite);
  if (w.mode === "held") {
    const h = w.held;
    h.t += dt;
    w.flow = 0;
    if (w.boons.breath <= 0) w.charge -= w.build.drain * dt;
    // The circle closes, waits a little, then starts again.
    const turn = (h.t - 0.12) % (RING + 0.28);
    h.ring = turn / RING;
    if (input.press && h.t > 0.1) return release(w, Math.abs(turn - RING) < w.build.window);
    if (w.charge <= 0) {
      w.charge = 0;
      release(w, false, true);
    }
    return;
  }

  w.slow = Math.max(0, (w.slow || 0) - dt);
  const links = input.hold || w.seized > 0 ? null : constellation(w);
  if (links && links.length >= BLADE && w.charge > 6 && w.me.safe < 1.7) {
    w.mode = "held";
    Object.assign(w.me, { leap: null, dash: 0 });
    w.held = { t: 0, ring: 0, links: links.slice(0, w.build.links), rite: null };
    const n = w.held.links.length + (w.ally ? 1 : 0);
    say(w, "hold", { n, blow: blowOf(n) });
    return;
  }
  // Without enough marks, a raised thumb only slows the world down, on the same reserve.
  // Once it is empty, time flows again until the thumb comes back.
  let wanted = 1;
  if (input.hold || w.seized > 0) w.spent = false;
  if (!input.hold && w.seized <= 0 && !w.spent) {
    wanted = 0.22;
    if (w.boons.breath <= 0) w.charge = Math.max(0, w.charge - w.build.drain * 0.55 * dt);
    w.spent = w.charge === 0;
  } else w.charge = Math.min(100, w.charge + REGEN.flow * w.build.regen * dt);
  if (w.slow > 0) wanted = Math.min(wanted, 0.25);
  if (w.domain > 0) wanted = 0.55;
  w.flow = mix(w.flow, wanted, wanted > w.flow ? 0.09 : 0.35);

  // Put back without a constellation, the thumb throws the ship forward.
  if (input.press) pierce(w);
  pilot(w, input, dt);
  shoot(w, input.hold || w.seized > 0 || w.domain > 0, dt * Math.max(w.flow, 0.5));
  const flow = dt * w.flow;
  turning(w, flow);
  if (w.seized > 0) {
    w.seized -= dt;
    for (const f of w.foes)
      if (!f.dead && !f.away && Math.hypot(f.x - w.me.x, f.y - w.me.y) < 2.6 + f.r)
        (f.claw = (f.claw || 0) - dt) <= 0 &&
          ((f.claw = 0.22),
          say(w, "claw", { x: f.x, y: f.y }),
          wound(w, f, 24 * w.build.damage, { how: "slash", angle: between(w, 0, TAU) }));
    if (w.seized <= 0) {
      w.seized = 0;
      w.grip = Math.max(30, w.build.gripStart);
      w.me.safe = 1.6;
      if (w.me.lives > 1) w.me.lives--;
      say(w, "freed", { lives: w.me.lives });
    }
  }
  if (w.domain > 0 && (w.domain -= dt) <= 0) {
    w.domain = 0;
    w.me.safe = 1.2;
    say(w, "domainEnd", {});
  }
  // Between two acts, the momentum waits for the player.
  if (!w.breath && (w.comboTime -= flow) <= 0) [w.combo, w.spree] = [0, 0];
  // A trance pleases her: the hold rises faster.
  addGrip(w, (w.tier > 2 ? 0.7 : 0.3) * flow);
  endure(w, flow);
  gather(w, flow);
  collect(w, flow);
  escort(w, dt * Math.max(w.flow, 0.3));
  fallen(w, flow);
  wield(w, flow);
  w.still = Math.max(0, w.still - flow);
  for (const f of w.foes) f.lit = Math.max(0, (f.lit || 0) - flow);
  // A place where time stutters only plays with those who live there.
  const theirs = flow * w.tempo;

  for (const f of w.foes) {
    if (f.dead) continue;
    f.hit = Math.max(0, f.hit - dt * 7);
    if (f.mark > 0 && (f.mark -= flow) <= 0) say(w, "fade", { id: f.id });
    if (f.stone > 0) {
      f.stone -= flow;
      if (f.stone <= 0) say(w, "thaw", { id: f.id, x: f.x, y: f.y });
      continue;
    }
    f.firm = Math.max(0, (f.firm || 0) - flow);
    if (f.open > 0) {
      f.open -= flow;
      if (f.open <= 0) f.cut = false;
      continue;
    }
    // Nearly beaten, it hurries: finish it, or stay away.
    const [share, haste] = f.boss ? RAGE.boss : RAGE.foe;
    if (!f.raging && !f.limb && f.life < f.full * share) {
      f.raging = true;
      say(w, "rage", { x: f.x, y: f.y, id: f.id, boss: !!f.boss });
    }
    const held = w.still > 0 && !f.looks && f.kind !== "soul";
    const own = held ? 0 : theirs * (f.slow > 0 ? 0.35 : 1) * (f.raging ? haste : 1);
    f.slow = Math.max(0, (f.slow || 0) - flow);
    f.t += own;
    actFoe(w, f, own);
    if (!f.dead && !f.away && f.touch !== false && Math.hypot(f.x - w.me.x, f.y - w.me.y) < f.r * 0.7 + 0.15) hurt(w, f.x, f.y);
  }
  w.foes = w.foes.filter((f) => !f.dead && !f.left);
  threaten(w, theirs);
  if (w.mode === "fight" && !w.drill) advance(w, flow);
}
