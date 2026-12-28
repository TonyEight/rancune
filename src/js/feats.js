/** Eight feats. Each one opens a paint for the hull in survival: in the story, the hull only carries decisions. */
import { fullAt } from "./survival.js";

/**
 * The feats, in the order of the page. coat: paint it opens, see COATS in ships.js. done: whether what has just
 * happened is enough. It receives the save, then what is known of the moment: w the fight, run the attempt, rank, daily.
 */
export const FEATS = {
  whole: {
    name: "Intact",
    text: "Gagne un combat de l'histoire sans une blessure.",
    coat: "chalk",
    done: (s, { w, rank }) => !!rank && w.tally.hurt === 0,
  },
  rank: { name: "Rang S", text: "Obtiens un rang S dans un lieu.", coat: "gilt", done: (s) => Object.values(s.ranks).includes("S") },
  chain: {
    name: "Cinq fois juste",
    text: "Réussis cinq syzygies à la file.",
    coat: "verdigris",
    done: (s, { w }) => s.best.chain >= 5 || w?.tally.best >= 5,
  },
  counter: {
    name: "Contretemps",
    text: "Riposte quinze fois dans un même combat.",
    coat: "plum",
    done: (s, { w }) => w?.tally.counters >= 15,
  },
  ten: {
    name: "Dixième vague",
    text: "Atteins la vague 10 en survie.",
    coat: "ash",
    done: (s, { run }) => (run && !run.day && run.wave >= 10) || bestWave(s) >= 10,
  },
  far: {
    name: "Là où rien ne soigne",
    text: "Atteins la vague 26 en survie.",
    coat: "night",
    done: (s, { run }) => (run && !run.day && run.wave >= 26) || bestWave(s) >= 26,
  },
  full: {
    name: "Déraisonnable",
    text: "Porte trois renforts complets dans une même tentative.",
    coat: "copper",
    done: (s, { run }) => !!run && Object.entries(run.perks).filter(([k, n]) => n >= fullAt(k)).length >= 3,
  },
  day: {
    name: "Dix sur dix",
    text: "Tiens les dix vagues d'un défi du jour, au premier essai.",
    coat: "bone",
    done: (s) => s.daily.score !== null && s.daily.held >= 10,
  },
};

/**
 * Furthest wave of all levels.
 * @param {object} save
 */
const bestWave = (save) => Math.max(0, ...Object.values(save.survival.best).map((b) => b.wave));

/**
 * Writes the feats that have just been done. Returns the new ones.
 * @param {object} save
 * @param {{ w?: object, run?: object, rank?: string }} [now]
 */
export function earn(save, now = {}) {
  const fresh = Object.keys(FEATS).filter((k) => !save.feats.includes(k) && FEATS[k].done(save, now));
  save.feats.push(...fresh);
  return fresh;
}

/**
 * Paints that the player can wear.
 * @param {object} save
 */
export const coatsOf = (save) => save.feats.map((k) => FEATS[k].coat);
