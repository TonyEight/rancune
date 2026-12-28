/**
 * The rank of a fight that was won, from C to S. It reads three things: the attacks cut short, the strikes that fell
 * right and the wounds. Time never counts: nobody is asked to hurry.
 */
import { NIGHTS } from "./nights.js";
import { met } from "./survival.js";

/** Ranks, the lowest first. */
export const RANKS = ["C", "B", "A", "S"];

/** What is needed for one point, then for two. */
const STEPS = {
  hurt: [2, 0],
  counters: [4, 8],
  perfect: [0.4, 0.7],
};

/** Places where few attacks can be cut: the highest rank stays within reach. */
const QUIET = { quay: [1, 3], tank: [3, 6], tunnel: [3, 6], beach: [2, 5] };

/** Strikes under which their share means nothing. */
const FEW = 3;

/** Points needed for each rank. */
const NEEDED = { S: 6, A: 4, B: 2 };

/**
 * Points of each of the three, from 0 to 2.
 * @param {{ hurt: number, counters: number, perfect: number, strikes: number }} tally
 * @param {number[]} cuts ripostes needed for one point, then for two
 */
const pointsOf = ({ hurt, counters, perfect, strikes }, cuts) => {
  const share = strikes < FEW ? 0 : perfect / strikes;
  return {
    hurt: hurt <= STEPS.hurt[1] ? 2 : hurt <= STEPS.hurt[0] ? 1 : 0,
    counters: cuts.filter((n) => counters >= n).length,
    perfect: STEPS.perfect.filter((n) => share >= n).length,
  };
};

/**
 * Rank of a fight, and what was missing for the next one.
 * @param {{ hurt: number, counters: number, perfect: number, strikes: number }} tally
 * @param {string} [fight] name of the fight
 * @returns {{ rank: string, lack: string }} lack: one sentence, empty at the highest rank
 */
export function rankOf(tally, fight) {
  const cuts = QUIET[fight] ?? STEPS.counters;
  const points = pointsOf(tally, cuts);
  const sum = points.hurt + points.counters + points.perfect;
  const rank = Object.keys(NEEDED).find((r) => sum >= NEEDED[r]) ?? "C";
  if (rank === "S") return { rank, lack: "" };
  const next = RANKS[RANKS.indexOf(rank) + 1];
  // The weakest of the three is the one that is worth working on. A tie goes to the one that is learnt first.
  const [weak] = ["counters", "perfect", "hurt"].sort((a, b) => points[a] - points[b]);
  const words = {
    counters: () => {
      const n = cuts[points.counters] - tally.counters;
      return `encore ${n} ${n > 1 ? "ripostes" : "riposte"}, au moment où l'ennemi se ramasse`;
    },
    perfect: () =>
      tally.strikes < FEW
        ? "plus de constellations, frappées quand le cercle rouge touche le clair"
        : `${Math.round(STEPS.perfect[points.perfect] * 100)} % de frappes justes, contre ${Math.round((tally.perfect / tally.strikes) * 100)} %`,
    hurt: () => {
      const n = tally.hurt - STEPS.hurt[points.hurt];
      return `${n} ${n > 1 ? "blessures" : "blessure"} de moins`;
    },
  };
  return { rank, lack: `Pour viser le rang ${next} : ${words[weak]()}.` };
}

/**
 * Keeps the rank of a fight when it is better than the one already written. Returns true when it is.
 * @param {object} save
 * @param {string} where "1.quay"
 * @param {string} rank
 */
export function keepRank(save, where, rank) {
  if (RANKS.indexOf(rank) <= RANKS.indexOf(save.ranks[where])) return false;
  save.ranks[where] = rank;
  return true;
}

/**
 * Fights that the player has already won and can play again, with the best rank of each.
 * @param {object} save
 * @returns {{ where: string, night: number, id: string, fight: string, star: boolean, name: string, rank: string | null }[]}
 */
export function replays(save) {
  const { places, stars } = met(save);
  const out = places.map((where) => {
    const [n, id] = where.split(".");
    const place = NIGHTS[n - 1].places[id];
    return { where, night: Number(n), id, fight: place.fight, star: false, name: place.name, rank: save.ranks[where] ?? null };
  });
  for (const [i, { star, name }] of NIGHTS.entries())
    if (stars.includes(star))
      out.push({
        where: `${i + 1}.${star}`,
        night: i + 1,
        id: star,
        fight: star,
        star: true,
        name: name[0].toUpperCase() + name.slice(1),
        rank: save.ranks[`${i + 1}.${star}`] ?? null,
      });
  return out.sort((a, b) => a.night - b.night || Number(a.star) - Number(b.star));
}
