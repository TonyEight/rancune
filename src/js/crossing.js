/**
 * The crossing: one night, one ferry, five stretches of water, and always more people than seats.
 *
 * A night is a plain object that can be written down at each quay. It tells who waits where from its chance alone: the
 * same number gives the same sky, the same people and the same hull to somebody else. Nothing here goes to the story or
 * comes from it, except that it opens after the third star. The ferry itself is in boat.js, the people in passengers.js.
 */
import { PILOTS } from "./arms.js";
import { newBoat } from "./boat.js";
import { SHARDS } from "./build.js";
import { FIGHTS, leader, sent } from "./fights.js";
import { horde } from "./horde.js";
import { LEVELS } from "./levels.js";
import { chance, clamp, newChance } from "./math.js";
import { DUOS, GIFTS, muster, NAMES, PEOPLE, strengths } from "./passengers.js";
import { RITES } from "./rites.js";
import { met, pilotsOf } from "./survival.js";
import { newWorld, say, spawn } from "./world.js";

/** Stretches of a night. */
export const LEGS = 5;
/** The quay where somebody asks whether anybody waits for them. */
export const ASKED = 4;

/** Stretches after which somebody confides. */
export const TRUST = 2;

/** Stars to beat before the ferry leaves, then people who wait at that time and for each star after. */
export const OPENS = { stars: 3, people: 30, more: 5 };

/** People remembered among those who were left behind. */
const LEFT = 16;

/** Hardness of each stretch. */
const HARD = [2.1, 3, 4.3, 5.8, 7.6];

/** How much faster the shots fly at each stretch. */
const RUSH = 0.14;

/** Where the ferry sails: places that everybody has seen by then. */
const PLACES = ["1.quay", "1.pier", "2.cranes", "2.dam", "3.islet"];

/** Who comes, from one stretch to the next: everybody knows them after three stars. */
const KINDS = [
  ["mask", "horned", "lantern", "fry"],
  ["mask", "horned", "weaver", "pilgrim", "fry"],
  ["bearer", "eel", "mask", "buoy", "fry", "horned"],
  ["watcher", "weaver", "horned", "bell", "fry", "pilgrim"],
  ["watcher", "bearer", "eel", "bell", "horned", "ferrier"],
];

/** Who leads the last beat of a stretch. */
const CHIEFS = ["lantern", "bearer", "weaver", "watcher", "ferrier"];

/** The hull is the same for everybody, whatever the story has given: only the pilot, the rites and the shards are chosen. */
const HULL = { level: 9, qualities: { power: 2, rate: 2, reflex: 2, will: 2 }, slots: [2, 2], pacts: {} };

/**
 * Seats on board at a quay.
 * @param {number} leg
 */
export const seatsAt = (leg) => 3 + leg;

/**
 * Stars beaten, whatever the story.
 * @param {object} save
 */
const starsOf = (save) => met(save).stars.length;

/**
 * Whether the ferry leaves for this player.
 * @param {object} save
 */
export const sails = (save) => starsOf(save) >= OPENS.stars;

/**
 * How many people wait on the quays.
 * @param {object} save
 */
export const poolOf = (save) => clamp(OPENS.people + OPENS.more * (starsOf(save) - OPENS.stars), OPENS.people, NAMES.length);

/** What is kept of the crossings: the night in progress, the names brought back, those whose words were heard, those who still wait, the pairs of each pilot. */
export const newLog = () => ({ run: null, names: [], heard: [], left: [], duos: {}, nights: 0, saved: 0, invite: null, pilot: "ilan" });

/**
 * Who is where during a night: two people already on board, then four on each quay, who never bring the same power.
 * @param {number} seed
 * @param {number} pool
 */
export function nightOf(seed, pool) {
  const luck = newChance(seed * 7919 + 17);
  const all = NAMES.slice(0, pool);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(chance(luck) * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const take = (n) => {
    const out = [];
    while (out.length < n) {
      const i = all.findIndex((id) => !out.some((o) => PEOPLE[o].gift === PEOPLE[id].gift));
      out.push(...all.splice(Math.max(0, i), 1));
    }
    return out;
  };
  const start = take(2);
  const quays = Array.from({ length: LEGS }, () => take(4));
  const places = [...PLACES];
  for (let i = places.length - 1; i > 0; i--) {
    const j = Math.floor(chance(luck) * (i + 1));
    [places[i], places[j]] = [places[j], places[i]];
  }
  return { start, quays, places };
}

/**
 * A new night. Without a link, the chance leans toward the names that are still missing.
 * @param {object} save
 * @param {{ seed: number, pilot: string, worn: (string | null)[], set: string[], level: string, pool?: number, shared?: boolean }} how
 */
export function newNight(save, { seed, pilot, worn, set, level, pool = poolOf(save), shared = false }) {
  const { names, left } = save.crossing;
  if (!shared) {
    const missing = (s) => {
      const { start, quays } = nightOf(s, pool);
      return [...start, ...quays.flat()].filter((id) => !names.includes(id)).length;
    };
    const tries = Array.from({ length: 24 }, (_, i) => ((seed + i * 104729) % 1e8) + 1);
    seed = tries.reduce((best, s) => (missing(s) > missing(best) ? s : best));
  }
  const { start, quays } = nightOf(seed, pool);
  const tonight = [...start, ...quays.flat()];
  return {
    ...{ seed, pool, pilot, level, shared, leg: 1 },
    worn: [...worn],
    set: [...set],
    aboard: start.map((id) => ({ id, rode: 0, told: false })),
    /** Whether the crew has left the quay, then who was left there tonight, and who comes back from another night. */
    sailing: false,
    behind: [],
    claim: shared ? null : (left.find((id) => !tonight.includes(id)) ?? null),
    /** Answer to the question, then the last quay where somebody confided. */
    answer: null,
    spoke: 0,
    lives: null,
    grip: 0,
    charge: 70,
    kills: 0,
    time: 0,
    flow: 1,
  };
}

/**
 * The four who wait on the quay of the moment.
 * @param {object} run
 */
export const waitingAt = (run) => nightOf(run.seed, run.pool).quays[run.leg - 1];

/**
 * Who confides at this quay: somebody who has been on board for two stretches, as long as nobody has lied.
 * @param {object} run
 */
export const confiding = (run) =>
  run.answer === "lie" || run.spoke >= run.leg ? null : (run.aboard.find((p) => p.rode >= TRUST && !p.told)?.id ?? null);

/**
 * Somebody has confided: their power takes its second form.
 * @param {object} run
 * @param {string} id
 * @param {object | null} [save] remembers what was said, for the register
 */
export function trust(run, id, save = null) {
  if (save && !save.crossing.heard.includes(id)) save.crossing.heard.push(id);
  run.aboard.find((p) => p.id === id).told = true;
  run.spoke = run.leg;
}

/**
 * Who asks whether anybody waits for them: the one who has been there the longest, and who speaks.
 * @param {object} run
 */
export const asking = (run) =>
  run.leg !== ASKED || run.answer
    ? null
    : ([...run.aboard].filter((p) => !PEOPLE[p.id].mute).sort((a, b) => b.rode - a.rode)[0]?.id ?? null);

/**
 * The answer: the truth loses somebody, a lie closes the others.
 * @param {object} run
 * @param {string} id
 * @param {"truth" | "lie"} answer
 */
export function reply(run, id, answer) {
  run.answer = answer;
  if (answer === "truth") run.aboard = run.aboard.filter((p) => p.id !== id);
}

/**
 * The ferry leaves with these people. The others stay on the quay.
 * @param {object} run
 * @param {string[]} ids
 */
export function embark(run, ids) {
  const here = [...run.aboard.map((p) => p.id), ...waitingAt(run)];
  const going = [...new Set(ids)].filter((id) => here.includes(id)).slice(0, seatsAt(run.leg));
  run.behind.push(...here.filter((id) => !going.includes(id)));
  run.aboard = going.map((id) => run.aboard.find((p) => p.id === id) ?? { id, rode: 0, told: false });
  run.sailing = true;
}

/**
 * What comes during a stretch. Two halves, with a breath between them.
 * @param {object} run
 */
export function legOf(run) {
  const { leg } = run;
  const place = nightOf(run.seed, run.pool).places[leg - 1];
  const luck = newChance(run.seed * 7919 + leg * 104729);
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(chance(luck) * list.length))];
  const kinds = KINDS[leg - 1];
  const flood = (act) => {
    const way = pick(["rain", "snake", "cross", "bloom"]);
    const n = 18 + leg * 5;
    return { go: horde(way, n), left: Math.min(6, n >> 2), horde: true, act };
  };
  const crowd = (n, act) => ({
    go: sent(
      Array.from({ length: 3 }, () => pick(kinds)),
      n,
      { clad: leg > 2 ? 1 : 0, sworn: leg > 1 ? 1 : 0 },
    ),
    left: 1,
    act,
  });
  const hold = (last, at, act) => ({
    go: () => {},
    siege: { last, at, kinds: Array.from({ length: 4 }, () => pick(kinds)) },
    left: 1,
    act,
  });
  const chief = { calm: 1.2, go: leader(CHIEFS[leg - 1]), still: true, act: 1 };
  const both = (a, b) => ({ ...a, go: (w) => (a.go(w), b.go(w)) });
  const claim = run.claim && {
    go: (w) => {
      const { family } = GIFTS[PEOPLE[run.claim].gift];
      spawn(w, "stayed", 0, 11, { tx: 0, ty: 5.4, stray: true, family, who: { id: run.claim, rode: 0, told: false } });
      say(w, "claims", { who: run.claim });
    },
  };
  const beats = {
    1: [crowd(4, 0), flood(0), hold(22, 4, 0), flood(1), hold(18, 5, 1)],
    2: [crowd(5, 0), hold(24, 5, 0), flood(1), chief],
    3: [flood(0), hold(26, 6, 0), crowd(6, 1), flood(1)],
    4: [flood(0), claim ? both(hold(30, 6, 0), claim) : hold(26, 6, 0), flood(1), chief],
    5: [both(flood(0), crowd(5, 0)), hold(26, 7, 0), both(flood(1), crowd(5, 1)), chief],
  }[leg];
  beats[0].calm = 0.9;
  const id = place.split(".")[1];
  return { place, script: { score: FIGHTS[id].score, turn: leg > 1 ? id : null, beats, chased: true } };
}

/**
 * The fight of a stretch, with the ferry in it.
 * @param {object} run
 * @param {object} save
 */
export function seaOf(run, save) {
  const { place, script } = legOf(run);
  const [night, id] = place.split(".");
  const w = newWorld({
    seed: run.seed + run.leg * 31,
    fight: id,
    night: Number(night),
    hero: { ...HULL, worn: run.worn, set: run.set, rites: Object.fromEntries(run.worn.filter(Boolean).map((k) => [k, 1])), owned: run.set },
    lives: run.lives ?? undefined,
    grip: run.grip,
    level: run.level,
    fine: save.settings.fine,
    script,
    hard: HARD[run.leg - 1] * LEVELS[run.level].hard,
    pilot: run.pilot,
    depth: 3,
  });
  w.crossing = { leg: run.leg, place };
  w.boat = newBoat(run.aboard, { late: run.leg === LEGS, seats: seatsAt(run.leg) });
  muster(w);
  w.pace *= 1 + RUSH * run.leg;
  w.charge = run.charge;
  if (w.boat.gifts.nurse > 1) w.me.veil = Math.max(w.me.veil, 1);
  return w;
}

/**
 * The ferry has reached the next quay. Whoever fell in the water is found there, soaked, except on the last one.
 * @param {object} run
 * @param {object} w
 */
export function berth(run, w) {
  const b = w.boat;
  const soaked = run.leg < LEGS ? b.lost : [];
  const here = [...b.aboard, ...b.swimmers.map((s) => s.who), ...soaked];
  if (run.leg === LEGS) run.behind.push(...b.lost.map((p) => p.id));
  run.aboard = here.map((p) => ({ id: p.id, rode: p.rode + (soaked.includes(p) ? 0 : 1), told: p.told }));
  run.soaked = soaked.map((p) => p.id);
  Object.assign(run, {
    lives: Math.min(w.me.max, w.me.lives),
    grip: Math.round(w.grip),
    charge: Math.max(60, Math.round(w.charge)),
    kills: run.kills + w.tally.kills,
    time: run.time + Math.round(w.t),
    flow: Math.min(run.flow, w.slowest),
    sailing: false,
    leg: run.leg + 1,
  });
}

/**
 * The player steps away in the middle of a stretch: it will start over, but its wounds stay.
 * @param {object} run
 * @param {object} w
 */
export function wait(run, w) {
  run.lives = Math.max(1, Math.min(run.lives ?? Infinity, w.me.lives));
  run.flow = Math.min(run.flow, w.slowest);
}

/**
 * The end of a night. Those who arrive have a name again. When the ship falls, only those who have confided keep theirs.
 * @param {object} save
 * @param {object} run
 * @param {object | null} [w] the stretch where the ship fell
 */
export function endNight(save, run, w = null) {
  const log = save.crossing;
  const won = !w;
  log.pilot = run.pilot;
  const last = w ? [...w.boat.aboard, ...w.boat.swimmers.map((s) => s.who), ...w.boat.lost] : run.aboard;
  if (w) [run.kills, run.time] = [run.kills + w.tally.kills, run.time + Math.round(w.t)];
  const kept = last.filter((p) => won || p.told).map((p) => p.id);
  const names = kept.filter((id) => !log.names.includes(id));
  log.names.push(...names);
  const gone = [...new Set([...log.left, ...run.behind, ...last.map((p) => p.id)])];
  log.left = gone.filter((id) => !log.names.includes(id)).slice(-LEFT);
  const mine = (log.duos[run.pilot] ??= []);
  const duos = won ? [...strengths(run.aboard).duos].filter((k) => !mine.includes(k)) : [];
  mine.push(...duos);
  log.nights++;
  if (won) log.saved += kept.length;
  log.run = null;
  return { won, kept, names, duos };
}

/** Pairs already brought to the other side, all pilots together. @param {object} save */
export const pairsOf = (save) => Object.values(save.crossing.duos).reduce((n, list) => n + list.length, 0);

/**
 * A night written in a link: the same sky, the same people, the same hull.
 * @param {object} run
 */
export const linkOf = (run) =>
  `bac=${[run.seed.toString(36), run.pool, run.pilot, run.worn.filter(Boolean).join("."), run.set.join(".")].join("_")}`;

/**
 * Reads a link. Anything wrong gives nothing.
 * @param {string} hash
 */
export function readLink(hash) {
  const [seed, pool, pilot, worn = "", set = ""] = (/^#?bac=([\w.]+)$/.exec(hash)?.[1] ?? "").split("_");
  const n = Number.parseInt(seed, 36);
  if (!(n > 0 && n < 2e8) || ![30, 35, 40].includes(Number(pool)) || !Object.hasOwn(PILOTS, pilot ?? "")) return null;
  const rites = worn.split(".").filter((k) => Object.hasOwn(RITES, k));
  const shards = [...new Set(set.split(".").filter((k) => Object.hasOwn(SHARDS, k)))].slice(0, 3);
  return { seed: n, pool: Number(pool), pilot, worn: [rites[0] ?? null, rites[1] === rites[0] ? null : (rites[1] ?? null)], set: shards };
}

/** Names that exist, each once. @param {any} from */
const people = (from) => [...new Set(Array.isArray(from) ? from : [])].filter((id) => Object.hasOwn(PEOPLE, id));

/**
 * What a file says about the crossings, checked field by field. A night that cannot be read is over.
 * @param {any} from
 * @param {object} save
 */
export function mendCrossing(from, save) {
  const log = newLog();
  if (!from || typeof from !== "object") return log;
  const whole = (v, high) => (Number.isFinite(v) ? Math.round(clamp(v, 0, high)) : 0);
  log.names = people(from.names);
  log.heard = people(from.heard);
  log.left = people(from.left)
    .filter((id) => !log.names.includes(id))
    .slice(-LEFT);
  for (const k of Object.keys(PILOTS))
    if (Array.isArray(from.duos?.[k])) log.duos[k] = [...new Set(from.duos[k])].filter((d) => Object.hasOwn(DUOS, d));
  [log.nights, log.saved] = [whole(from.nights, 1e6), whole(from.saved, 1e7)];
  if (pilotsOf(save).includes(from.pilot)) log.pilot = from.pilot;
  log.invite = typeof from.invite === "string" && readLink(from.invite) ? from.invite : null;
  log.run = mendNight(from.run);
  return log;
}

/**
 * A night in progress that comes from a file.
 * @param {any} from
 */
function mendNight(from) {
  if (!from || typeof from !== "object" || !Object.hasOwn(LEVELS, from.level ?? "") || !(from.leg >= 1 && from.leg <= LEGS)) return null;
  const how = readLink(typeof from.seed === "number" && Array.isArray(from.worn) && Array.isArray(from.set) ? linkOf(from) : "");
  if (!how) return null;
  const n = (k, low, high) => (Number.isFinite(from[k]) ? Math.round(clamp(from[k], low, high)) : low);
  return {
    ...how,
    level: from.level,
    shared: from.shared === true,
    leg: n("leg", 1, LEGS),
    aboard: people((Array.isArray(from.aboard) ? from.aboard : []).map((p) => p?.id))
      .slice(0, 9)
      .map((id) => {
        const p = from.aboard.find((o) => o?.id === id);
        return { id, rode: Number.isFinite(p.rode) ? Math.round(clamp(p.rode, 0, LEGS)) : 0, told: p.told === true };
      }),
    sailing: from.sailing === true,
    behind: people(from.behind),
    soaked: people(from.soaked),
    claim: people([from.claim])[0] ?? null,
    answer: ["truth", "lie"].includes(from.answer) ? from.answer : null,
    spoke: n("spoke", 0, LEGS),
    lives: Number.isFinite(from.lives) ? Math.round(clamp(from.lives, 1, 99)) : null,
    ...{ grip: n("grip", 0, 95), charge: n("charge", 0, 100), kills: n("kills", 0, 1e6), time: n("time", 0, 1e6) },
    flow: Number.isFinite(from.flow) ? clamp(from.flow, 0.5, 1) : 1,
  };
}
