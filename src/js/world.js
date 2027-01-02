/**
 * Rules of a fight, without any drawing, sound or clock of their own.
 *
 * step() advances the world by one sixtieth of a second from the gestures of the player and writes
 * what happened in world.events. The same seed and the same gestures always give the same fight: that
 * is what lets tests replay it and robots set the difficulty.
 */
import { armed, armOf, shoot } from "./arms.js";
import { cool, gather, heat, scatter, TIERS } from "./boosts.js";
import { fence, fetching, lean, moored, sail } from "./boat.js";
import { buildOf } from "./build.js";
import { actorOf } from "./causes.js";
import { counter, pry, RAGE, ready, strikes } from "./counter.js";
import { bury, KNOCK, SHOAL } from "./crew.js";
import { callDark, depthOf, reign, shared, UNDER, warded } from "./dark.js";
import { feed, FURY } from "./fury.js";
import { spread } from "./crowd.js";
import { advance, FIGHTS } from "./fights.js";
import { actFoe, foeOf } from "./foes.js";
import { LEVELS } from "./levels.js";
import { ALLIES, escort, fallen, lend, sever, wield } from "./limbs.js";
import { reap } from "./horde.js";
import { felled, forgive, lapse, vary } from "./interest.js";
import { chance, clamp, mix, newChance, TAU } from "./math.js";
import { counted, doubleOf, duo, gift, pierced, rung, slower, wider } from "./passengers.js";
import { newVisit, visit } from "./echoes.js";
import { drill } from "./practice.js";
import { castSlot, endure, pay, unleash } from "./rites.js";
import { GIANT } from "./giant.js";
import { HOLDS, underSky } from "./skies.js";
import { chip, collect, spill, stepOf, strip } from "./spoils.js";
import { fell, grazed, landed, rises, shattered, snaps, swell, trailed } from "./surges.js";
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

/** Frozen time that each enemy held by a figure gives back, and the most that one figure can give. */
export const HELD = { breath: 11, most: 44 };

/** Time for the circle to close on the constellation. */
export const RING = 0.85;

/**
 * The breakthrough: how far it looks for an enemy about to attack, how far it goes without one, then the
 * seconds of the way out, of the way back, and of the moment of grace. still: speed of the hand under which it rests.
 * cone: how straight an enemy must stand on the way asked, 1 for exactly. charge: speed of the hand that throws the
 * ship by itself into an enemy about to attack, then how close this enemy, or a closed door, must be.
 */
export const PIERCE = { reach: 8.5, leap: 2.6, out: 0.12, back: 0.16, grace: 0.3, still: 2.2, cone: 0.8, charge: 4, near: 5, door: 3 };

/** The first circle of a fight slows the world down, for whoever has not cut three attacks yet: seconds, and distance. */
const FIRST = { last: 1.1, near: 7.5 };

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
 *   script?: object, boost?: (build: object) => void, hard?: number, pilot?: string, forms?: (string | null)[], coat?: string | null, green?: boolean, warmth?: number }} from act: where to start again. lost: limbs that a star
 *   no longer has. script: a fight that is not in the story. boost: what changes the build. hard: hardness asked for.
 *   warmth: fervour kept from the way that leads here. pilot: who flies, forms: evolutions of the weapon already chosen. green: the first circle slows the world down.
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
  echoes = null,
  act = 0,
  lost = [],
  script = FIGHTS[fight],
  boost,
  hard,
  pilot: who = "ilan",
  coat = null,
  forms = [],
  green = false,
  depth = depthOf(night - 1),
  warmth = 0,
}) {
  const build = buildOf(hero, level, fine);
  boost?.(build);
  const l = LEVELS[level];
  const climb = CLIMB[night - 1] ?? 0;
  const sworn = new Set(oaths);
  const max = sworn.has("one") ? 1 : build.lives;
  if (sworn.has("short")) build.drain *= 2;
  const fervor = Math.max(warmth, sworn.has("fast") ? TIERS[2] : build.has("kindling") ? TIERS[0] : 0);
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
    /** Slowest speed chosen by the player since the start. The rules never read it: it is told beside the record. */
    slowest: 1,
    /** Whether the first circle is still to come, for a player who learns to cut attacks. */
    green,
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
    /** Lives when the act in progress began: what a defeat gives back. */
    stand: Math.min(lives ?? max, max),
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
    /** Who flies, and the weapon: see arms.js. */
    pilot: who,
    /** Paint of the hull, drawn and nothing else. */
    coat,
    arm: armOf(who, forms),
    /** Lines that burn the enemies who cross them. */
    burns: [],
    /** What complete reinforcements keep going, see surges.js: seconds of a faster weapon, rites that leave again, a free rite. */
    rush: 0,
    again: [],
    free: false,
    risen: false,
    /** Late in the survival, nothing heals and no veil holds. */
    dry: false,
    shots: [],
    orbs: [],
    zones: [],
    /** Embers and spoils to pick up, then the seconds left to what they give. */
    embers: [],
    spoils: [],
    fervor,
    tier: TIERS.filter((t) => fervor >= t).length,
    /** What the ship wears, by steps, and the seconds that hold it all: see spoils.js. */
    boons: {},
    clock: 0,
    whole: false,
    /** Face left behind, that the enemies aim at. */
    lure: null,
    /** Enemies that a ferrier can call back. */
    fallen: [],
    /** Limbs cut from a star, then the one that the ship wears. */
    severed: [],
    graft: null,
    /** The ferry of the crossing, see boat.js. */
    boat: null,
    /** Who flies beside the ship. wait: seconds before Suri can heal again, lent: seconds since she was part of a drawing. */
    ally: ally && { who: ally, gap: echoes?.gap ?? "plain", x: ALLIES.side[ally] * 1.7, y: -9, vx: 0, vy: 0, wait: 0, lent: 0 },
    /** What the answers of the story bring here: somebody who crosses the sky once, or Nova who only watches. See echoes.js. */
    echo: newVisit(echoes?.visit ?? null),
    aloof: !!echoes?.aloof,
    /** Rites worn, and those at work. */
    rites: (hero?.worn || []).map((id, i) => ({ id, rank: hero.slots?.[i] ?? 1, wait: 0 })).filter((r) => r.id),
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
    /** The circle where the beast can be held, until it is used: one chance in a fight. */
    reins: null,
    reined: false,
    /** Shots grazed while the reserve was full: each one widens the next right moment. */
    keen: { n: 0, t: 0 },
    domain: 0,
    /** Dark powers, see dark.js: degrees learnt, seconds before the next call, reversal and sky of the pilot. */
    depth,
    tired: 0,
    ward: null,
    realm: null,
    /** Sky that a star has closed over the field: see skies.js. */
    sky: null,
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
      /** Enemies caught between the lines of a figure. */
      enclosed: 0,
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
      cuts: 0,
      /** Dark powers called, the deepest of them, then the skies of the stars: broken, and lived through. */
      dark: 0,
      deepest: 0,
      skies: 0,
      lived: 0,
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
  const from = actorOf(w, w.actor);
  w.orbs.push({ x, y, vx: Math.cos(angle) * s, vy: Math.sin(angle) * s, r: 0.17, t: 0, grazed: false, shape: 0, from, ...more });
}

/** Whether a fight has nothing to do with the story: survival, challenge of the day, crossing. @param {object} w */
export const outside = (w) => !!(w.survival || w.crossing);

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
  const before = w.orbs.length;
  w.orbs = w.orbs.filter((o) => !which(o) || (say(w, "ash", { x: o.x, y: o.y }), false));
  return before - w.orbs.length;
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
    if (armed(how)) say(w, "clang", { x: f.x, y: f.y, id: f.id });
    amount *= armed(how) ? 0 : f.shut ? 0.35 : 0.6;
  }
  // Under her crust, a star that fills the sky hardly feels the needles. Struck by a constellation, a nerve goes out.
  if (f.giant && armed(how)) amount *= GIANT.crust;
  if (f.kind === "nerve" && (how === "slash" || how === "back") && w.mode === "strike") [f.out, f.away] = [GIANT.dark, true];
  // The door of a bearer: nothing comes through from the front, and a blow that falls from above is halved.
  if (guarded(f)) {
    // Needles that keep falling on it end up splitting it: see crew.js.
    if (armed(how)) f.knock = KNOCK;
    if (armed(how)) say(w, "clang", { x: f.x, y: f.y - 0.6, id: f.id });
    amount *= armed(how) ? 0 : 0.5;
  }
  // Clad in bone: blows slide until a riposte has broken it open.
  if (f.elite === "clad" && !f.bare) {
    if (armed(how)) say(w, "clang", { x: f.x, y: f.y, id: f.id });
    amount *= 0.3;
  }
  if (how !== "stitch" && how !== "echo") {
    const sewn = w.spells.find((s) => s.id === "suture" && s.ids.includes(f.id));
    if (sewn) for (const o of w.foes) if (o !== f && sewn.ids.includes(o.id)) wound(w, o, amount * 0.4 * sewn.k, { how: "stitch" });
  }
  // Under the sky of Suri, what one feels, the others feel.
  const pain = how !== "stitch" && how !== "echo" ? shared(w) : 0;
  if (pain) for (const o of w.foes) if (o !== f && !o.dead && !o.of) wound(w, o, amount * pain, { how: "stitch" });
  if (f.dead) return false;
  if (f.stone > 0) amount *= 1.8;
  else if (f.open > 0) amount *= f.boss ? 1.25 : 1.5;
  f.life -= amount;
  // A duel is short: she holds until she has shown her sky.
  if (HOLDS[f.kind] && !f.skies) f.life = Math.max(f.life, f.full * HOLDS[f.kind]);
  if (f.holds) f.life = Math.max(f.life, f.holds);
  f.hit = how === "burn" ? Math.max(f.hit, 0.3) : 1;
  // A constellation that bites one of a shoal bites them all.
  if (f.school && (how === "slash" || how === "blow") && w.mode === "strike")
    for (const o of w.foes) if (o !== f && o.school === f.school && !o.dead) wound(w, o, amount * SHOAL.share, { how: "medusa" });
  if (f.of && !f.of.dead) wound(w, f.of, amount * (f.share ?? 0.4), { how: "echo" });
  if (f.life > 0 && !(f.snapped = snaps(w, f))) return false;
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
  feed(w, f);
  if (w.combo >= SPREE[w.spree]) {
    // Running wild feeds itself: the reserve comes back whole.
    w.charge = 100;
    say(w, "spree", { step: ++w.spree, x: w.me.x, y: w.me.y });
  }
  if (f.kind !== "husk") w.charge = Math.min(100, w.charge + REGEN.kill);
  if (f.chief) w.tally.chiefs++;
  felled(w, f);
  counted(w);
  // What was brought down in the former waves counts too.
  if (w.build.leech && (w.before + w.tally.kills) % (100 - 18 * w.build.leech) === 0) relive(w);
  w.tally.longest = Math.max(w.tally.longest, w.combo);
  scatter(w, f, how);
  // Threads fall with whoever stretches them.
  if (f.kind === "weaver" || f.kind === "quill") w.zones = w.zones.filter((z) => z.by !== f.id);
  strip(w, f, how);
  if (f.kind === "limb") sever(w, f);
  bury(w, f);
  reap(w, f, how);
  fell(w, f, how);
  // A mine that needles have opened throws out what it held.
  if (f.kind === "buoy" && how === "shot")
    for (let i = 0; i < 10; i++) orb(w, f.x, f.y, (i / 10) * TAU + f.turn, 2.4, { push: 0.3, from: "buoy" });
  if (f.elite === "spite" && w.mode !== "strike")
    for (let i = 0; i < 12; i++) orb(w, f.x, f.y, (i / 12) * TAU, 2.6, { push: 0.25, from: "spite" });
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
  if (w.me.lives >= w.me.max || w.dry) return false;
  w.me.lives++;
  say(w, "heal", { x: w.me.x, y: w.me.y });
  return true;
}

/**
 * Hurts the player, unless something protects them.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 * @param {object} [cause] what did it: see causes.js
 */
export function hurt(w, x, y, cause = { key: "", how: "zone" }) {
  const { me } = w;
  if (me.safe > 0 || w.seized > 0 || w.domain > 0 || w.mode !== "fight") return;
  if (me.dash > 0 || warded(w, me.x, me.y) || w.realm?.degree === 4) return;
  // In a flight without danger, a hit is only a sign.
  if (w.drill) {
    me.safe = 0.9;
    return say(w, "hurt", { x, y, lives: me.lives });
  }
  // The last blow leaves everything in the air: the player is shown what it was.
  const fatal = me.lives <= 1 && !me.veil;
  // A complete shell sends back what a wound would only have put out.
  if (me.veil) shattered(w);
  if (!fatal) orbless(w, (o) => Math.hypot(o.x - me.x, o.y - me.y) <= 3.4);
  if (me.veil) {
    me.veil--;
    chip(w);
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
  spill(w);
  forgive(w);
  if (w.graft) {
    // The graft takes the blow with it.
    say(w, "torn", { x: me.x, y: me.y, star: w.graft.star });
    w.graft = null;
  }
  say(w, "hurt", { x, y, lives: me.lives });
  if (w.build.has("thorn")) for (const f of w.foes) if (Math.hypot(f.x - me.x, f.y - me.y) < 4.5) wound(w, f, 60, { how: "wave" });
  if (me.lives <= 0 && !rises(w)) {
    w.mode = "over";
    w.fatal = { ...cause, x, y };
    say(w, "over", { x: me.x, y: me.y });
  }
}

/**
 * Stands the ship up where it has fallen: the price has been paid, and the loan is at hand.
 * @param {object} w
 * @param {{ depth: number, grip: number }} loan
 */
export function rally(w, loan) {
  const { me } = w;
  orbless(w, () => true);
  w.zones = [];
  Object.assign(me, { lives: Math.min(me.max, 3), safe: 3 });
  Object.assign(w, { mode: "fight", fatal: null, tired: 0, seized: 0, stand: me.lives });
  w.depth = Math.max(w.depth, loan.depth);
  w.grip = Math.max(Math.min(w.grip, 90), loan.grip);
  say(w, "stood", { x: me.x, y: me.y });
}

/**
 * Raises the hold of Algol. When it is complete, she takes the controls.
 * @param {object} w
 * @param {number} amount
 */
export function addGrip(w, amount) {
  // Under a sky of one's own, she holds nobody.
  if (w.seized > 0 || w.drill || w.realm) return;
  // A calm hunger stays at the door: the hold is kept for the dark powers.
  w.grip = clamp(w.grip + amount * w.build.grip, w.build.gripStart, w.build.has("hunger") || gift(w, "watch") ? 99 : 100);
  if (w.grip >= 100) {
    w.seized = SEIZED * (w.build.surge.has("leash") ? 1.7 : 1);
    w.reins = w.reined ? null : { x: clamp(w.me.x, -2.6, 2.6), y: clamp(w.me.y, EDGE.low + REINS.r, 0), t: 0 };
    say(w, "seized", { x: w.me.x, y: w.me.y, reins: !!w.reins });
  }
}

/** The circle where the beast is held: how wide, how long she must stay there, and how hard she pulls. */
export const REINS = { r: 1.7, hold: 2.5, pull: 5.5 };

/**
 * The seconds when Algol flies. She tears what is near her, unless the hand keeps her in the circle: then she takes no
 * life, but the blow is lost and the reserve with it.
 * @param {object} w
 * @param {number} dt
 */
function possess(w, dt) {
  const { me, reins } = w;
  w.seized -= dt;
  const held = reins && Math.hypot(me.x - reins.x, me.y - reins.y) < REINS.r;
  if (reins) reins.t = held ? reins.t + dt : Math.max(0, reins.t - dt * 0.5);
  if (reins?.t >= REINS.hold) {
    [w.seized, w.reins, w.reined, w.charge] = [0, null, true, 0];
    w.grip = Math.max(30, w.build.gripStart);
    me.safe = 1.6;
    return say(w, "reined", { x: me.x, y: me.y });
  }
  if (!held)
    for (const f of w.foes)
      if (!f.dead && !f.away && Math.hypot(f.x - me.x, f.y - me.y) < 2.6 + f.r)
        (f.claw = (f.claw || 0) - dt) <= 0 &&
          ((f.claw = 0.22),
          say(w, "claw", { x: f.x, y: f.y }),
          wound(w, f, 24 * w.build.damage, { how: "slash", angle: between(w, 0, TAU) }));
  if (w.seized > 0) return;
  w.seized = 0;
  w.reins = null;
  w.grip = Math.max(30, w.build.gripStart);
  me.safe = 1.6;
  if (!w.build.surge.has("leash")) {
    // The last life is not hers to take: she empties the reserve instead.
    if (me.lives > 1) me.lives--;
    else w.charge = 0;
  }
  say(w, "freed", { lives: me.lives });
}

/**
 * Enemies that a figure touches or surrounds, without a mark of their own. Each one counts as a mark: three corners
 * around two enemies are worth five. Empty faces count for nothing, they come by dozens.
 * @param {object} w
 * @param {number[][]} points corners of the figure
 * @param {object[]} links enemies that are corners
 */
export const enclosed = (w, points, links) =>
  points.length < BLADE
    ? []
    : w.foes.filter(
        (f) =>
          !f.dead &&
          !f.away &&
          !f.unmarked &&
          f.kind !== "husk" &&
          f.kind !== "soul" &&
          !links.includes(f) &&
          reach(points, f.x, f.y) <= f.r * 0.8,
      );

/**
 * The figure that a raised thumb would close right now: corners, enemies inside, and the blow it is worth.
 * @param {object} w
 */
export function figure(w) {
  const links = constellation(w).slice(0, w.build.links);
  const points = pointsOf(w, { links, boat: moored(w) });
  const inside = enclosed(w, points, links);
  return { links, points, inside, blow: links.length < BLADE ? null : blowOf(points.length + inside.length) };
}

/** Corners of a figure that are not enemies: who flies beside the ship, the ferry, the double. @param {object} w @param {boolean} boat */
const others = (w, boat) => (w.ally ? 1 : 0) + (boat ? 1 : 0) + (doubleOf(w) ? 1 : 0);

/**
 * Starts the blow that links the marks.
 * @param {object} w
 * @param {boolean} perfect
 * @param {boolean} forced whether time ran out before the player struck
 */
function release(w, perfect, forced = false) {
  const links = w.held.links.filter((f) => !f.dead);
  const boat = moored(w);
  const count = links.length + others(w, boat);
  const inside = enclosed(w, pointsOf(w, { links, boat }), links);
  const { me } = w;
  const rite = w.rites[w.held.rite] ?? null;
  if (rite) pay(w, rite, w.build.has("setting") ? 0.5 : 1);
  w.mode = "strike";
  w.held = null;
  w.strike = {
    links,
    rite,
    ally: !!w.ally,
    /** Whether the ferry is a corner of this figure. */
    boat,
    blow: blowOf(count + inside.length),
    inside: inside.length,
    perfect,
    /** Under a sky of one's own, a strike never misses: it is only weaker when the moment was not right. */
    free: !perfect && !!w.realm,
    i: 0,
    t: 0,
    from: [me.x, me.y],
    home: [me.x, me.y],
    done: false,
    wait: 0,
  };
  w.tally.strikes++;
  w.tally.enclosed += inside.length;
  w.charge = Math.min(100, w.charge + Math.min(HELD.most, inside.length * HELD.breath));
  w.keen = { n: 0, t: 0 };
  if (perfect) {
    w.chain++;
    w.tally.perfect++;
    w.tally.best = Math.max(w.tally.best, w.chain);
    vary(w, "strike");
    if ((w.oaths.has("short") || (w.build.has("ash") && !w.healed)) && relive(w)) w.healed = true;
  } else if (!w.realm) w.chain = 0;
  if (w.realm) w.realm.t += FURY.cost;
  say(w, "release", { blow: w.strike.blow, perfect, chain: w.chain, count, inside: inside.map((f) => [f.x, f.y]), forced });
}

/**
 * Seconds spent on each leg of the blow: it speeds up.
 * @param {number} i
 */
const leg = (i) => Math.max(0.055, 0.13 - i * 0.016);

/** Shots grazed on a full reserve: what each one adds to the right moment, how many count, and for how long. */
export const KEEN = { share: 0.1, most: 4, last: 4 };

/**
 * Half of the right moment of the next strike, in seconds.
 * @param {object} w
 */
export const windowOf = (w) => w.build.window * (1 + KEEN.share * w.keen.n) * wider(w);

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
  const force =
    w.build.damage *
    heat(w) *
    (w.oaths.has("bare") ? 2 : 1) *
    (s.perfect ? 2.5 * (1 + 0.15 * Math.min(w.chain - 1, 4)) : s.free ? FURY.blow : 1);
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
    feed(w, f);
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
    // The next strike is already waiting under a sky of one's own.
    s.wait = LANDING[s.blow] * (w.realm ? FURY.land : 1);
    say(w, "blow", { blow: s.blow, wait: s.wait, perfect: s.perfect, points: pointsOf(w, s), chain: w.chain });
    land(w, s, force);
    landed(w, pointsOf(w, s), s.links.length + (w.ally ? 1 : 0));
    if (w.build.echo) s.echo = Math.max(s.echo ?? 0, w.build.echo);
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
  if (w.boat && (s.boat || gift(w, "seam"))) fence(w, points);
  if (s.boat) lean(w, points);
  rung(w, s);
  if (s.blow === "blade") {
    for (const f of alive) {
      if (reach(points, f.x, f.y) >= 0.8) continue;
      counter(w, f);
      wound(w, f, 34 * force, { how: "blow", angle: 0.6 });
    }
    w.orbs = w.orbs.filter((o) => reach(points, o.x, o.y) > 1.3 || (say(w, "ash", { x: o.x, y: o.y }), false));
    return;
  }
  // What is already on its way to the ferry does not stop for so little.
  w.orbs = w.orbs.filter((o) => o.boat || void say(w, "ash", { x: o.x, y: o.y, stone: s.blow === "medusa" }));
  for (const f of alive) counter(w, f);
  w.zones = w.zones.filter((z) => z.lasting);
  for (const f of alive) {
    if (s.blow === "medusa") {
      f.stone = f.boss ? 1.8 : 3.2;
      wound(w, f, 52 * force * (f.boss ? 0.8 : 1), { how: "medusa" });
    } else wound(w, f, 85 * force, { how: "eclipse" });
  }
  if (s.blow === "eclipse" && !w.realm) {
    w.domain = 5.5;
    say(w, "domain", {});
  }
}

/**
 * Corners of a constellation: the enemies, whoever flies beside the ship, then the ferry when it is close enough.
 * @param {object} w
 * @param {{ links: object[] }} s
 */
export const pointsOf = (w, s) => [
  ...s.links.map((f) => [f.x, f.y]),
  ...(w.ally ? [[w.ally.x, w.ally.y]] : []),
  ...(s.boat ? [[w.boat.x, w.boat.y]] : []),
  ...(s.links.length && doubleOf(w) ? [[doubleOf(w).x, doubleOf(w).y]] : []),
];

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
    // She chooses the way, the player leans on it. Pulled back towards the circle, she gives way.
    const prey = w.foes.filter((f) => !f.dead && !f.away).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x) || a.id - b.id)[0];
    const tx = prey ? prey.x : 0;
    const ty = prey ? clamp(prey.y - 3.2, EDGE.low + 1, 2.5) : 2.5;
    const { reins } = w;
    const back = reins && dx * (reins.x - me.x) + dy * (reins.y - me.y) > 0;
    const held = reins && Math.hypot(me.x - reins.x, me.y - reins.y) < REINS.r;
    const hand = back || held ? 0.85 : 0.35;
    const pull = back ? 0.25 : held ? REINS.pull / 11 : 1;
    dx = dx * hand + clamp(tx - me.x, -1, 1) * 11 * pull * dt;
    dy = dy * hand + clamp(ty - me.y, -1, 1) * 9 * pull * dt;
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
 * Distance from the ship to an enemy.
 * @param {object} w
 * @param {object} f
 */
const gap = (w, f) => Math.hypot(f.x - w.me.x, f.y - w.me.y);

/**
 * Whether an enemy stands on the way asked by the hand. At rest, every way is good.
 * @param {object} w
 * @param {object} f
 */
const ahead = (w, f) => {
  const way = heading(w);
  return !way || (f.x - w.me.x) * way[0] + (f.y - w.me.y) * way[1] > PIERCE.cone * gap(w, f);
};

/**
 * Whether an enemy can be charged right now: it is about to attack, or its door is closed.
 * @param {object} w
 * @param {object} f
 */
export const charged = (w, f) => !f.dead && !f.away && (ready(w, f) || guarded(f));

/**
 * The enemy that a breakthrough would go for right now: the nearest one about to attack, else a door to break.
 * While the hand moves, only what stands that way counts.
 * @param {object} w
 */
export function prey(w) {
  const near = (which) =>
    w.foes.filter((f) => gap(w, f) < PIERCE.reach && ahead(w, f) && which(f)).sort((a, b) => gap(w, a) - gap(w, b) || a.id - b.id)[0];
  return near((f) => ready(w, f)) ?? near((f) => guarded(f) && !f.dead && Math.abs(f.x - w.me.x) < 2.2);
}

/**
 * Distance still to fly before the ship throws itself at an enemy. Zero or less: it is close enough.
 * @param {object} w
 * @param {object} f
 */
export const left = (w, f) => gap(w, f) - (ready(w, f) ? PIERCE.near + 0.6 * f.r : PIERCE.door);

/**
 * Whether an enemy is close enough for the ship to throw itself at it.
 * @param {object} w
 * @param {object} f
 */
export const within = (w, f) => left(w, f) < 0;

/**
 * The hand flies straight into an enemy about to attack, or into a closed door: the ship throws itself at it, whatever
 * the marks. This is the whole gesture, the same one with a thumb, a mouse and a keyboard.
 * @param {object} w
 */
function charge(w) {
  if (w.me.dashWait > 0 || w.me.leap || Math.hypot(...w.me.push) < PIERCE.charge) return;
  const f = prey(w);
  if (f && within(w, f)) pierce(w);
}

/**
 * Says why a breakthrough asked for by the player met nobody.
 * @param {object} w
 * @param {string} why "far", "aside" or "early"
 * @param {object} f the enemy that was wanted
 */
const astray = (w, why, f) => say(w, "astray", { why, x: w.me.x, y: w.me.y, id: f.id, door: guarded(f) });

/**
 * Throws the ship through shots and enemies, the way the hand goes. An enemy about to attack on that way is hit, and
 * the ship comes back. When the hand rests, it goes for the nearest one by itself.
 * @param {object} w
 */
function pierce(w) {
  const { me } = w;
  if (me.dashWait > 0 || w.seized > 0 || w.oaths.has("still")) return;
  const far = (f) => gap(w, f);
  const goal = prey(w);
  if (!goal) {
    const missed = w.foes.filter((f) => charged(w, f) && f.y < 8.4).sort((a, b) => far(a) - far(b) || a.id - b.id)[0];
    if (missed) astray(w, far(missed) >= PIERCE.reach ? "far" : "aside", missed);
  }
  const d = goal ? far(goal) || 1 : 0;
  const way = goal ? [(goal.x - me.x) / d, (goal.y - me.y) / d] : (heading(w) ?? me.way);
  const long = goal ? d + 0.9 : PIERCE.leap;
  const { edge } = w;
  const to = [clamp(me.x + way[0] * long, edge.left, edge.right), clamp(me.y + way[1] * long, edge.low, edge.top + 1)];
  me.leap = { t: 0, from: [me.x, me.y], to, home: goal ? (me.leap?.home ?? [me.x, me.y]) : [...to], met: [], goal: goal?.id };
  me.dash = PIERCE.out + PIERCE.back;
  me.dashWait = (w.build.dashWait + 0.3) * stepOf(w, "wing");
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
  say(w, "pierce", { x: me.x, y: me.y, way, to, close, prey: goal?.id, cuts: !!goal && ready(w, goal) });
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
    const force = (cut ? 60 : 24) * w.build.pierce * w.build.damage * heat(w) * stepOf(w, "ink");
    // Gone through an enemy that was not gathering itself yet.
    if (!cut && l.goal === undefined && !(f.open > 0) && !(f.firm > 0) && strikes(f)) astray(w, "early", f);
    if (!wound(w, f, force, { how: "slash", angle }) && !f.unmarked && !f.shut) mark(w, f);
    feed(w, f);
    if (cut) w.slow = Math.max(w.slow || 0, 0.35);
    else vary(w, "pierce");
  }
  // The ink burns the shots all along the way.
  if (w.boons.ink > 0) orbless(w, (o) => away(...l.from, ...at, o.x, o.y) < 0.9);
  if (back < 1) return;
  trailed(w, l.from, l.to);
  pierced(w, l.from, l.to);
  me.leap = null;
  me.vx = me.vy = 0;
  me.safe = Math.max(me.safe, PIERCE.grace);
}

/**
 * The first circle of a fight: the world slows down long enough to see it and to fly into it.
 * @param {object} w
 */
function heed(w) {
  if (!w.green || w.drill || w.oaths.has("still") || w.seized > 0) return;
  const f = w.foes.find((o) => !o.dead && !o.away && ready(w, o) && o.y < 7.6 && gap(w, o) < FIRST.near);
  if (!f) return;
  w.green = false;
  w.slow = Math.max(w.slow || 0, FIRST.last);
  say(w, "first", { x: f.x, y: f.y, id: f.id });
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
 * Puts a mark on an enemy. The one before it may have taken the whole field down with it: nobody marks the dead.
 * @param {object} w
 * @param {object} f
 */
export function mark(w, f) {
  if (f.dead) return;
  const first = !(f.mark > 0);
  f.mark = w.build.markTime;
  if (!first) return;
  const n = w.foes.filter((o) => o.mark > 0 && !o.dead && !o.away).length;
  say(w, "mark", { x: f.x, y: f.y, id: f.id, n });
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
    dt = w.still > 0 ? 0 : whole * stepOf(w, "hush") * w.build.shots;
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
    if (d < stepOf(w, "wick", 0)) {
      // Each shot it burns eats a little of the clock.
      w.clock -= 0.15;
      o.gone = true;
      say(w, "ash", { x: o.x, y: o.y });
      continue;
    }
    if (d < o.r + 0.13) {
      if (me.dash <= 0 && me.safe <= 0 && w.seized <= 0) {
        hurt(w, o.x, o.y, { key: o.from, how: "shot" });
        // The one that brings the ship down stays on the picture.
        o.gone = w.mode !== "over";
      }
    } else if (d < 0.85 && !o.grazed && me.safe <= 0) {
      o.grazed = true;
      // A full reserve has nothing left to win: the courage goes into the next right moment.
      if (w.charge >= 100) w.keen = { n: Math.min(KEEN.most, w.keen.n + 1), t: KEEN.last };
      w.charge = Math.min(100, w.charge + 4.5);
      w.tally.grazes++;
      say(w, "graze", { x: o.x, y: o.y, n: w.keen.n });
      if (grazed(w, o)) o.gone = true;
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
    if (z.live && inZone(z, me.x, me.y, 0.1)) hurt(w, me.x, me.y, { key: z.from, how: "zone" });
  }
  w.zones = w.zones.filter((z) => z.t < z.warn + z.last + (z.after ?? 0));
}

/**
 * Announces a dangerous zone that strikes after a delay.
 * @param {object} w
 * @param {object} zone shape, position, r, warn (delay), last (duration)
 */
export function threat(w, zone) {
  w.zones.push({ t: 0, live: false, warn: 0.8, last: 0.18, from: `${actorOf(w, zone.turn ? null : w.actor)}:${zone.shape}`, ...zone });
}

/**
 * Advances the world by one step.
 * @param {object} w
 * @param {{ dx: number, dy: number, hold: boolean, press?: boolean, pierce?: boolean, rite?: number | null, resume?: boolean }} input pierce:
 *   the breakthrough asked for by itself, with the right button or shift, whatever the marks; resume: frozen time ends
 *   without a strike
 * @param {number} dt
 */
export function step(w, input, dt = STEP) {
  // Between two fights, a hand only flies: a thumb that lifts and comes back must not throw the ship forward.
  if (w.drill?.kind === "passage") input = { dx: input.dx, dy: input.dy, hold: input.hold };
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
  // A thumb that stays on a rite gives time back without a strike: the marks stay, and the rite leaves alone.
  if (input.resume && w.mode === "held") [w.mode, w.held] = ["fight", null];
  if (input.rite !== null && input.rite !== undefined) castSlot(w, input.rite);
  if (input.dark) callDark(w);
  if (w.mode === "held") {
    // The other hand can always break through: time starts again, and the marks stay.
    if (input.pierce && w.me.dashWait <= 0) [w.mode, w.held] = ["fight", null];
  }
  if (w.mode === "held") {
    const h = w.held;
    h.t += dt;
    w.flow = 0;
    w.charge -= w.build.drain * slower(w) * stepOf(w, "breath") * dt;
    // The circle closes, waits a little, then starts again.
    const turn = (h.t - 0.12) % (RING + 0.28);
    h.ring = turn / RING;
    if (input.press && h.t > 0.1) return release(w, Math.abs(turn - RING) < windowOf(w));
    if (w.charge <= 0) {
      w.charge = 0;
      release(w, false, true);
    }
    return;
  }

  w.slow = Math.max(0, (w.slow || 0) - dt);
  // A leap goes to its end: a thumb that lifts in the middle of a riposte does not cancel it.
  const links = input.hold || input.pierce || w.me.leap || w.seized > 0 ? null : constellation(w);
  if (links && links.length >= BLADE && w.charge > 6 && w.me.safe < 1.7) {
    w.mode = "held";
    Object.assign(w.me, { leap: null, dash: 0 });
    w.held = { t: 0, ring: 0, links: links.slice(0, w.build.links), rite: null };
    const n = w.held.links.length + others(w, moored(w));
    say(w, "hold", { n, blow: blowOf(n) });
    return;
  }
  // Without enough marks, a raised thumb only slows the world down, on the same reserve.
  // Once it is empty, time flows again until the thumb comes back.
  let wanted = 1;
  if (input.hold || w.seized > 0) w.spent = false;
  if (!input.hold && w.seized <= 0 && !w.spent) {
    wanted = 0.22;
    w.charge = Math.max(0, w.charge - w.build.drain * slower(w) * stepOf(w, "breath") * 0.55 * dt);
    w.spent = w.charge === 0;
  } else w.charge = Math.min(100, w.charge + REGEN.flow * w.build.regen * dt);
  if (w.slow > 0) wanted = Math.min(wanted, 0.25);
  if (w.domain > 0) wanted = 0.55;
  w.flow = mix(w.flow, wanted, wanted > w.flow ? 0.09 : 0.35);

  // Put back without a constellation, the thumb throws the ship forward. A charge needs no gesture of its own.
  if (input.press || input.pierce) pierce(w);
  else if (input.hold) charge(w);
  heed(w);
  pilot(w, input, dt);
  shoot(w, (input.hold && !fetching(w)) || w.seized > 0 || w.domain > 0, dt * Math.max(w.flow, 0.5) * (w.realm ? FURY.fire : 1));
  const flow = dt * w.flow;
  turning(w, flow);
  swell(w, flow);
  if (w.seized > 0) possess(w, dt);
  if (w.domain > 0 && (w.domain -= dt) <= 0) {
    w.domain = 0;
    w.me.safe = 1.2;
    say(w, "domainEnd", {});
  }
  if ((w.keen.t -= flow) <= 0) w.keen.n = 0;
  // Between two acts, the momentum waits for the player.
  if (!w.breath && (w.comboTime -= flow) <= 0) [w.combo, w.spree] = [0, 0];
  lapse(w, flow);
  // A trance pleases her: the hold rises faster.
  addGrip(w, (w.tier > 2 ? 0.7 : 0.3) * flow);
  endure(w, flow);
  reign(w, dt * Math.max(w.flow, 0.5));
  underSky(w, flow);
  gather(w, flow);
  collect(w, flow);
  escort(w, dt * Math.max(w.flow, 0.3));
  visit(w, dt * Math.max(w.flow, 0.3));
  if (w.boat) sail(w, flow);
  fallen(w, flow);
  wield(w, flow);
  w.still = Math.max(0, w.still - flow);
  for (const f of w.foes) f.lit = Math.max(0, (f.lit || 0) - flow);
  // A place where time stutters only plays with those who live there.
  const theirs = flow * w.tempo;

  for (const f of w.foes) {
    if (f.dead) continue;
    f.hit = Math.max(0, f.hit - dt * 7);
    if (f.mark > 0 && !duo(w, "open") && (f.mark -= flow) <= 0) say(w, "fade", { id: f.id });
    // A body as wide as the sky does not turn to stone, and its nerves follow it.
    if (f.giant || f.kind === "nerve") f.stone = 0;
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
    w.actor = f;
    actFoe(w, f, own);
    w.actor = null;
    // An open enemy is harmless: the ship has just been told to fly into it.
    if (!f.dead && !f.away && f.touch !== false && !(f.open > 0) && Math.hypot(f.x - w.me.x, f.y - w.me.y) < f.r * 0.7 + 0.15)
      // A blade lives against the bodies: only a charge or a star goes through it.
      if (w.arm.kind !== "blade" || f.rush || f.star)
        hurt(w, f.x, f.y, { key: f.kind, how: "shock", kind: f.kind, rush: !!f.rush, star: !!f.star });
  }
  w.foes = w.foes.filter((f) => !f.dead && !f.left);
  if (!(w.still > 0)) spread(w, w.realm ? theirs * UNDER.shots : theirs);
  threaten(w, theirs);
  if (w.mode === "fight" && !w.drill) advance(w, flow);
}
