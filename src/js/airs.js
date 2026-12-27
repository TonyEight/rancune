/**
 * Air of each place: the colours of its sky, its walls, its lamps and the light that falls on bodies.
 *
 * The colour of a star only says who is watching. The air says where and when you are, so that a single
 * night crosses several colours. Shots stay red everywhere: no air is allowed to be bright red.
 */

/**
 * top, low: the sky, from its height to the horizon, which is also the colour of the mist. cloud: lit side of
 * the clouds. wall: painted concrete. lamp, neon: windows and signs. key: light that falls on bodies. fill:
 * light sent back by the city. rim: edge drawn from behind. Values are light, from 0 to about 1.5.
 */
export const AIRS = {
  /** Nine in the evening over the port: the last orange under a violet sky. */
  dusk: {
    top: [0.045, 0.04, 0.13],
    low: [0.66, 0.29, 0.13],
    cloud: [0.5, 0.22, 0.36],
    wall: [0.2, 0.15, 0.24],
    lamp: [1.5, 0.75, 0.25],
    neon: [0.25, 1, 0.95],
    key: [1.35, 1, 0.78],
    fill: [0.32, 0.24, 0.54],
    rim: [1.3, 0.55, 0.22],
  },
  /** Street lamps left on for nobody. */
  sodium: {
    top: [0.015, 0.035, 0.08],
    low: [0.34, 0.2, 0.09],
    cloud: [0.2, 0.17, 0.16],
    wall: [0.12, 0.135, 0.18],
    lamp: [1.6, 0.8, 0.2],
    neon: [1.1, 0.35, 0.6],
    key: [1.4, 1.02, 0.6],
    fill: [0.1, 0.26, 0.52],
    rim: [0.35, 0.7, 1.15],
  },
  /** Under the water, or as good as. */
  tide: {
    top: [0.01, 0.05, 0.075],
    low: [0.09, 0.4, 0.38],
    cloud: [0.13, 0.36, 0.38],
    wall: [0.07, 0.165, 0.185],
    lamp: [1.4, 1.05, 0.5],
    neon: [0.4, 1.2, 0.9],
    key: [0.95, 1.15, 1.05],
    fill: [0.06, 0.42, 0.45],
    rim: [0.45, 1.2, 1.05],
  },
  /** Signs that still blink in the market and in the tunnels. */
  neon: {
    top: [0.03, 0.015, 0.075],
    low: [0.33, 0.1, 0.36],
    cloud: [0.34, 0.12, 0.42],
    wall: [0.13, 0.11, 0.23],
    lamp: [0.3, 1.2, 1.25],
    neon: [1.5, 0.35, 0.85],
    key: [1.05, 1, 1.2],
    fill: [0.55, 0.12, 0.5],
    rim: [0.25, 1.15, 1.25],
  },
  /** A storm that does not burst. */
  storm: {
    top: [0.04, 0.065, 0.095],
    low: [0.3, 0.39, 0.4],
    cloud: [0.34, 0.42, 0.46],
    wall: [0.13, 0.165, 0.19],
    lamp: [1.5, 1.05, 0.5],
    neon: [1.2, 0.6, 0.2],
    key: [1.05, 1.12, 1.15],
    fill: [0.2, 0.3, 0.42],
    rim: [0.8, 1, 1.15],
  },
  /** Four in the morning, the hour of the clinic. */
  mint: {
    top: [0.015, 0.05, 0.06],
    low: [0.28, 0.44, 0.33],
    cloud: [0.3, 0.42, 0.33],
    wall: [0.14, 0.19, 0.175],
    lamp: [0.9, 1.35, 1.1],
    neon: [1.4, 0.45, 0.35],
    key: [1.08, 1.2, 1.02],
    fill: [0.14, 0.38, 0.34],
    rim: [1.1, 0.75, 0.4],
  },
  /** Something burns beyond the hills. */
  ember: {
    top: [0.045, 0.02, 0.045],
    low: [0.62, 0.26, 0.07],
    cloud: [0.6, 0.23, 0.12],
    wall: [0.18, 0.115, 0.115],
    lamp: [1.6, 0.85, 0.25],
    neon: [0.4, 0.75, 1.3],
    key: [1.45, 0.98, 0.62],
    fill: [0.18, 0.18, 0.46],
    rim: [1.5, 0.6, 0.15],
  },
  /** The sky just before it decides. */
  dawn: {
    top: [0.1, 0.16, 0.32],
    low: [0.86, 0.5, 0.4],
    cloud: [0.95, 0.56, 0.52],
    wall: [0.26, 0.22, 0.31],
    lamp: [1.5, 1, 0.5],
    neon: [0.5, 0.9, 1.1],
    key: [1.42, 1.1, 0.9],
    fill: [0.3, 0.32, 0.62],
    rim: [1.3, 0.75, 0.55],
  },
  /** Dust of gold, dry heat. */
  brass: {
    top: [0.06, 0.05, 0.04],
    low: [0.62, 0.43, 0.13],
    cloud: [0.6, 0.42, 0.2],
    wall: [0.21, 0.165, 0.1],
    lamp: [1.6, 1.1, 0.35],
    neon: [0.3, 0.95, 0.85],
    key: [1.42, 1.15, 0.72],
    fill: [0.14, 0.34, 0.4],
    rim: [1.4, 0.95, 0.3],
  },
  /** The heart of a violet star. */
  iris: {
    top: [0.035, 0.02, 0.1],
    low: [0.36, 0.22, 0.6],
    cloud: [0.42, 0.26, 0.66],
    wall: [0.145, 0.12, 0.26],
    lamp: [1.45, 0.95, 0.45],
    neon: [0.45, 1.1, 0.8],
    key: [1.15, 1.02, 1.22],
    fill: [0.34, 0.14, 0.62],
    rim: [0.95, 0.6, 1.4],
  },
  /** Copper left in the rain. */
  verdigris: {
    top: [0.015, 0.045, 0.055],
    low: [0.17, 0.44, 0.33],
    cloud: [0.2, 0.44, 0.37],
    wall: [0.11, 0.175, 0.16],
    lamp: [1.5, 0.75, 0.3],
    neon: [0.55, 1.3, 0.95],
    key: [1.18, 1.14, 0.9],
    fill: [0.07, 0.42, 0.32],
    rim: [1.25, 0.6, 0.3],
  },
  /** Cold and clear: the sky of Algol. */
  frost: {
    top: [0.03, 0.055, 0.13],
    low: [0.33, 0.46, 0.62],
    cloud: [0.4, 0.5, 0.65],
    wall: [0.14, 0.17, 0.25],
    lamp: [1.4, 1, 0.6],
    neon: [0.9, 0.5, 1.2],
    key: [1.1, 1.15, 1.25],
    fill: [0.2, 0.3, 0.55],
    rim: [0.7, 1, 1.35],
  },
  /** Paper and ink: the night that has no colour left. */
  ash: {
    top: [0.03, 0.03, 0.034],
    low: [0.36, 0.34, 0.31],
    cloud: [0.42, 0.4, 0.36],
    wall: [0.15, 0.145, 0.14],
    lamp: [1.1, 1, 0.85],
    neon: [0.9, 0.85, 0.75],
    key: [1.2, 1.14, 1.02],
    fill: [0.25, 0.25, 0.27],
    rim: [1.1, 1.03, 0.9],
  },
  /** Full daylight, blue and cream, as in the holidays. */
  noon: {
    top: [0.09, 0.42, 0.95],
    low: [0.62, 0.86, 1],
    cloud: [1.35, 1.28, 1.15],
    wall: [0.8, 0.6, 0.42],
    lamp: [0.32, 0.5, 0.62],
    neon: [0.95, 0.55, 0.35],
    key: [1.6, 1.42, 1.1],
    fill: [0.3, 0.46, 0.66],
    rim: [1.4, 1.25, 0.95],
  },
};

/** Air in front of each star, which is also the one of its map and of its menus. */
export const STAR_AIR = {
  betelgeuse: "ember",
  antares: "verdigris",
  mira: "iris",
  capella: "brass",
  algol: "frost",
  sol: "noon",
  vesper: "ash",
};

/** Air of each fight on the way. */
export const FIGHT_AIR = {
  quay: "dusk",
  market: "neon",
  clinic: "mint",
  pier: "storm",
  tunnel: "sodium",
  cranes: "ember",
  register: "sodium",
  school: "dusk",
  ferry: "tide",
  hush: "storm",
  guard: "neon",
  names: "mint",
  house: "sodium",
  water: "tide",
  tank: "dusk",
  dam: "storm",
  chapel: "iris",
  islet: "tide",
  viaduct: "neon",
  roof: "dusk",
  abyss: "tide",
  beach: "noon",
  outing: "noon",
  edge: "noon",
  queue: "ash",
  second: "ash",
  ledger: "ash",
};

/** Airs of a night in the city, from the first hour kept to the last one, before the star takes over. */
const HOURS = {
  betelgeuse: ["dusk", "neon", "sodium"],
  antares: ["storm", "mint", "neon"],
  mira: ["tide", "dusk", "mint"],
  capella: ["dawn", "sodium", "storm"],
  algol: ["iris", "tide", "dusk"],
  sol: ["noon"],
  vesper: ["ash"],
};

/**
 * Air of the map: it changes with the hours, and takes the one of the star when it rises.
 * @param {string} star
 * @param {number} left hours left before the star
 * @param {number} all hours of the whole night
 */
export const airOfHour = (star, left, all) => {
  const list = HOURS[star];
  return left <= 0 ? STAR_AIR[star] : list[Math.min(list.length - 1, Math.floor((1 - left / all) * list.length))];
};

/**
 * Air of a place, for the words that are said there: the one of its fight, or one that suits its name.
 * @param {string} star
 * @param {string} id
 * @param {string} [fight]
 */
export const airOfPlace = (star, id, fight) => {
  if (FIGHT_AIR[fight]) return FIGHT_AIR[fight];
  if (star === "sol" || star === "vesper") return STAR_AIR[star];
  const list = ["sodium", "mint", "dusk", "tide", "neon", "storm", "iris"];
  return list[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % list.length];
};

/**
 * Colour of an air on a map: the one of its horizon, bright enough to be told from the others.
 * @param {string} name
 */
export const swatch = (name) => {
  const { low, cloud, neon } = AIRS[name];
  const c = low.map((v, i) => v * 1.4 + cloud[i] * 0.5 + neon[i] * 0.12);
  const top = Math.max(...c);
  return `rgb(${c.map((v) => Math.round((v / top) ** 1.25 * 225)).join(" ")})`;
};

/** Airs that the first screen walks through. */
export const TOUR = ["dusk", "neon", "tide", "ember", "iris", "verdigris", "brass", "frost"];

/**
 * A copy of an air, to be changed little by little.
 * @param {string} name
 */
export const airCopy = (name) => Object.fromEntries(Object.entries(AIRS[name]).map(([k, v]) => [k, [...v]]));
