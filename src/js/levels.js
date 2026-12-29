/** Difficulty: four levels to choose from, then three fine settings that apply on top of any level. */

/**
 * hard: life and pace of the enemies. speed: of their shots. lives: added to those of the hero.
 * window: width of the right moment. grip: how fast the hold rises. reward: ashes brought back.
 */
export const LEVELS = {
  tale: {
    name: "Récit",
    text: "Pour suivre l'histoire. Trois vies de plus, tirs plus lents, instant juste plus large.",
    hard: 0.78,
    speed: 0.84,
    lives: 3,
    window: 1.6,
    grip: 0.7,
    reward: 1,
  },
  fair: { name: "Veille", text: "L'équilibre prévu.", hard: 1, speed: 1, lives: 0, window: 1, grip: 1, reward: 1 },
  cruel: {
    name: "Cruel",
    text: "Une vie de moins, ennemis plus solides et plus pressés. Un quart de cendres en plus.",
    hard: 1.3,
    speed: 1.1,
    lives: -1,
    window: 0.9,
    grip: 1.2,
    reward: 1.25,
  },
  dawnless: {
    name: "Sans aube",
    text: "Deux vies de moins. Chaque erreur se paie. Moitié de cendres en plus.",
    hard: 1.65,
    speed: 1.2,
    lives: -2,
    window: 0.8,
    grip: 1.4,
    reward: 1.5,
  },
};

/** Fine settings: default value, bounds and step. */
export const FINE = {
  speed: { name: "Vitesse des tirs ennemis", usual: 1, low: 0.6, high: 1.3, step: 0.05 },
  shots: { name: "Nombre de tirs ennemis", usual: 1, low: 0.5, high: 1, step: 0.05 },
  lives: { name: "Vies en plus", usual: 0, low: 0, high: 5, step: 1 },
};

/** Fine settings that change nothing. */
export const plainFine = () => Object.fromEntries(Object.entries(FINE).map(([k, f]) => [k, f.usual]));

/**
 * Level just below, or null for the lowest one.
 * @param {string} level
 */
export const easier = (level) => Object.keys(LEVELS)[Object.keys(LEVELS).indexOf(level) - 1] ?? null;

/**
 * Speed of the whole fight, chosen by the player. The hand keeps its own: slower means more time to answer.
 * The challenge of the day ignores it, because everybody must have the same sky.
 */
export const FLOW = { low: 0.7, high: 1, step: 0.05 };

/** Least and most of each sensitivity: how far the ship goes for the same gesture. 1 is the ordinary one. */
export const TOUCHY = { low: 0.5, high: 1.8, step: 0.1 };
