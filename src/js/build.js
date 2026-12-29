/** What the player has become: experience, qualities, star shards and pacts, turned into numbers. */
import { LEVELS } from "./levels.js";

/** The four qualities, raised one point per level. */
export const QUALITIES = {
  power: { name: "Puissance", text: "Chaque tir et chaque frappe font plus de dégâts." },
  rate: { name: "Cadence", text: "Le vaisseau tire plus vite." },
  reflex: { name: "Réflexe", text: "Le temps reste figé plus longtemps et l'instant juste s'élargit." },
  will: {
    name: "Volonté",
    text: "L'emprise monte moins vite, tes pouvoirs obscurs frappent plus fort. Une vie de plus tous les trois points.",
  },
};

/** Highest value of a quality. */
export const QUALITY_MAX = 10;

/** Shards to set on the hull, three at a time. They only change what the ship already does. hue: the powers they deepen. */
export const SHARDS = {
  tooth: { name: "Dent creuse", hue: "bone", text: "Une aiguille de plus à chaque tir. Les autres armes, elles, grandissent." },
  string: { name: "Corde de Véga", hue: "pale", text: "Un tir qui touche un ennemi marqué blesse aussi tous les autres marqués." },
  ash: { name: "Cendre tiède", hue: "gold", text: "Une syzygie rend une vie, une fois par combat." },
  lid: { name: "Paupière d'os", hue: "bone", text: "L'instant juste d'une frappe dure presque deux fois plus longtemps." },
  marrow: { name: "Moelle vive", hue: "red", text: "La percée revient deux fois plus vite." },
  mirror: {
    name: "Miroir noir",
    hue: "violet",
    text: "Percer au dernier moment, ou vers un ennemi qui se ramasse, marque les trois ennemis les plus proches.",
  },
  nail: { name: "Clou froid", hue: "pale", text: "Les marques tiennent deux fois plus longtemps." },
  breath: { name: "Souffle long", hue: "pale", text: "Le temps figé s'épuise plus lentement." },
  hunger: {
    name: "Faim calme",
    hue: "red",
    text: "Algol ne prend plus jamais les commandes. L'emprise reste entière pour tes pouvoirs obscurs.",
  },
  thorn: { name: "Épine", hue: "jade", text: "Être touché libère une onde qui blesse tout ce qui t'entoure." },
  kindling: { name: "Petit bois", hue: "gold", text: "Chaque combat commence avec un cran de ferveur." },
  moth: { name: "Phalène", hue: "gold", text: "Les braises viennent à toi de deux fois plus loin." },
  scab: { name: "Croûte", hue: "jade", text: "Être touché ne fait plus perdre de ferveur, une fois sur deux." },
  setting: { name: "Griffe de sertissage", hue: "violet", text: "Un rite serti dans une constellation coûte moitié moins de réserve." },
};

/**
 * Experience needed to leave a level.
 * @param {number} level
 */
export const toNext = (level) => Math.round(60 * 1.22 ** (level - 1));

/**
 * Numbers used by the rules, from what is written in the save.
 * @param {{ qualities?: Record<string, number>, set?: string[], pacts?: Record<string, string> }} hero
 * @param {string} level
 * @param {{ lives?: number }} fine
 */
export function buildOf(hero = {}, level = "fair", fine = {}) {
  const q = { power: 0, rate: 0, reflex: 0, will: 0, ...hero.qualities };
  const set = new Set(hero.set || []);
  const l = LEVELS[level] || LEVELS.fair;
  // A devoured star leaves its hunger, a soothed one takes a little of it away.
  const debt = Object.values(hero.pacts || {}).reduce((s, p) => s + (p === "devour" ? 10 : -5), 0);
  return {
    has: (shard) => set.has(shard),
    shards: [...set],
    damage: 1 + 0.1 * q.power,
    pace: 0.098 / (1 + 0.065 * q.rate),
    /** Half width of the right moment, in seconds. */
    window: (0.075 + 0.006 * q.reflex) * (set.has("lid") ? 1.8 : 1) * l.window,
    /** Share of the reserve lost per second of frozen time. */
    drain: 34 / (1 + 0.09 * q.reflex) / (set.has("breath") ? 1.45 : 1),
    grip: (1 / (1 + 0.08 * q.will)) * l.grip,
    /** Strength of the dark powers, and time that they ask for between two calls. */
    dark: 1 + 0.07 * q.will,
    darkWait: 1,
    /** Hold of Algol that never goes away. */
    gripStart: Math.min(60, Math.max(0, debt)),
    lives: Math.max(1, 5 + Math.floor(q.will / 3) + l.lives + (fine.lives ?? 0)),
    dashWait: set.has("marrow") ? 0.5 : 1,
    markTime: set.has("nail") ? 16 : 8,
    /** What only the reinforcements of the survival change: see survival.js. */
    lanes: 0,
    links: 9,
    regen: 1,
    reap: 1,
    riteForce: 1,
    riteWait: 1,
    pierce: 1,
    effects: 0,
    lasts: 1,
    shots: 1,
    echo: 0,
    leech: 0,
    burst: 0,
    shell: 0,
    embers: 1,
    /** Reinforcements whose last copy has changed the way to play: see surges.js. */
    surge: new Set(),
  };
}
