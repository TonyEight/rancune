/**
 * The calls of a night: who asks for the player, what becomes of whoever is left, and what the helped one gives.
 *
 * Two calls come at the same time, and only one can be answered: the other place changes without the player. The places
 * that carry the thread of the story call alone. Nothing here draws or speaks.
 */
import { chance, newChance } from "./math.js";
import { nightAt } from "./nights.js";

/** What a place without a fight asks for, with the ship: see passage.js. */
export const TASKS = ["light", "signal", "carry", "flee"];

/** What a quarter of the city looks like. */
export const FATES = ["asleep", "lit", "dark", "burnt", "drowned"];

/** The last night has already happened: whoever was not answered calls again. */
const PATIENT = 7;

/**
 * One line for each place. who: the voice, as in the dialogues. text: the call. gone and look: what it becomes when the
 * other one was answered. aid: reinforcement of survival.js until the morning. from: the one it comes from.
 * task: what the ship does there when there is no fight. at: for the places of the thread, how many visits come before.
 */
export const CALLS = {
  "1.quay": { who: "suri", text: "Ça sort de l'eau, sur ton quai.", aid: "shell", from: "Suri" },
  "1.market": { who: "suri", text: "Des lumières bougent sous la halle.", gone: "La halle s'est éteinte.", look: "dark", aid: "brazier", from: "Josué" }, // prettier-ignore
  "1.clinic": { who: "suri", text: "Il y a du bruit à la clinique.", gone: "La clinique brûle.", look: "burnt", aid: "life", from: "Martin Sérac" }, // prettier-ignore
  "1.lighthouse": { who: "algol", text: "Le phare tourne encore.", gone: "Le phare a cessé de tourner.", look: "dark", aid: "atlas", from: "Georges Pinel", task: "signal" }, // prettier-ignore
  "1.pier": { who: "dorn", text: "Votre soeur est passée par la jetée.", gone: "La Main a emporté la jetée.", look: "drowned", aid: "prow", from: "Paul Arnoux" }, // prettier-ignore
  "1.tickets": { who: "suri", text: "Le guichet du port est ouvert.", gone: "La billetterie est sous l'eau.", look: "drowned", aid: "rate", from: "Louis Mercier", task: "light" }, // prettier-ignore
  "1.car": { who: "suri", text: "C'est ta voiture, là ? Elle est ouverte.", gone: "Ta voiture a coulé.", look: "drowned", aid: "tide", from: "Suri", task: "carry" }, // prettier-ignore
  "1.tank": { who: "suri", text: "Du château d'eau, on verrait l'autre rive.", gone: "Le château d'eau est tombé.", look: "burnt", aid: "twins", from: "Samuel Petit" }, // prettier-ignore

  "2.tunnel": { who: "suri", text: "Des moteurs tournent dans le tunnel.", gone: "Le tunnel s'est rempli d'eau.", look: "drowned", aid: "prow", from: "Nadia Ferrer" }, // prettier-ignore
  "2.cranes": { who: "suri", text: "Quelqu'un tend des fils entre les grues.", gone: "Les grues sont tombées.", look: "burnt", aid: "echo", from: "Celle qui recoud" }, // prettier-ignore
  "2.register": { who: "suri", text: "Le livre de Dorn est là-haut, sans personne.", gone: "Dorn a refermé son livre.", look: "dark", aid: "voice", from: "Irène Talbot" }, // prettier-ignore
  "2.tower": { who: "dorn", text: "Montez, Vesper. Seul.", aid: "leash", from: "Dorn", task: "flee", at: 1 },
  "2.dinner": { who: "suri", text: "J'ai encore fait trop à manger. Viens.", gone: "Suri a mangé seule.", look: "dark", aid: "life", from: "Suri", task: "carry" }, // prettier-ignore
  "2.dam": { who: "algol", text: "J'ai quelque chose à te montrer, dans l'eau.", gone: "L'eau a débordé des bassins.", look: "drowned", aid: "tide", from: "Algol" }, // prettier-ignore
  "2.dormitory": { who: "suri", text: "Les pilotes écrivaient sur les murs.", gone: "On a repeint les murs du dortoir.", look: "dark", aid: "rate", from: "Tomas Ruiz", task: "light" }, // prettier-ignore
  "2.broker": { who: "algol", text: "Un marchand vend des noms, près du quai.", gone: "Le revendeur a plié sa balance.", look: "dark", aid: "brazier", from: "Le revendeur", task: "flee" }, // prettier-ignore

  "3.school": { who: "suri", text: "L'école sonne. Il n'y a plus de courant.", gone: "La cloche s'est tue.", look: "dark", aid: "echo", from: "Rose Delmas" }, // prettier-ignore
  "3.archives": { who: "suri", text: "Entre, toi. Je n'ose pas.", aid: "lead", from: "Suri", task: "light", at: 1 },
  "3.josue": { who: "josue", text: "Monsieur Vesper ? C'est Josué. Venez seul.", gone: "Josué a fermé ses volets.", look: "dark", aid: "shell", from: "Josué", task: "light" }, // prettier-ignore
  "3.ferry": { who: "dorn", text: "Le vaisseau rouge vous attend, au bac.", aid: "twins", from: "Nova", at: 3 },
  "3.hush": { who: "suri", text: "Ils tombent encore, au stade.", gone: "Au stade, plus personne ne tombe.", look: "dark", aid: "life", from: "Émile Castan" }, // prettier-ignore
  "3.playground": { who: "suri", text: "Une balançoire bouge. Il n'y a pas de vent.", gone: "La balançoire s'est arrêtée.", look: "dark", aid: "haste", from: "Trois lettres effacées", task: "carry" }, // prettier-ignore
  "3.chapel": { who: "suri", text: "Quelqu'un rallume les bougies de la chapelle.", gone: "Le vent a soufflé les bougies.", look: "dark", aid: "thirst", from: "Claire Odru" }, // prettier-ignore
  "3.islet": { who: "dorn", text: "Une bouée sonne au large. Laissez-la, Vesper.", gone: "La bouée a cessé de sonner.", look: "drowned", aid: "tide", from: "Le pilote du bac" }, // prettier-ignore

  "4.office": { who: "dorn", text: "Montez. J'ai quelque chose à vous proposer.", gone: "Dorn a rangé le deuxième verre.", look: "dark", aid: "leash", from: "Dorn", task: "flee" }, // prettier-ignore
  "4.guard": { who: "suri", text: "Les pilotes de Dorn gardent le hangar.", gone: "Le hangar brûle.", look: "burnt", aid: "rate", from: "Le plus jeune pilote" }, // prettier-ignore
  "4.names": { who: "nova", text: "Il y a un escalier, sous la tour.", gone: "On a muré l'escalier.", look: "dark", aid: "voice", from: "Les noms de la boîte" }, // prettier-ignore
  "4.valises": { who: "suri", text: "Je suis au quai. Ne viens pas parler.", gone: "Suri a tout compté seule.", look: "dark", aid: "life", from: "Suri", task: "carry" }, // prettier-ignore
  "4.radio": { who: "nova", text: "Ilan. Sur notre vieille fréquence.", gone: "La fréquence s'est tue.", look: "dark", aid: "burst", from: "Nova", task: "signal" }, // prettier-ignore
  "4.tapes": { who: "nova", text: "J'ai trouvé la bande du port.", aid: "atlas", from: "Victor Caron", task: "signal", at: 2 },
  "4.camp": { who: "nova", text: "Ceux du premier bac veulent te voir.", gone: "Le gymnase s'est éteint, en face.", look: "dark", aid: "shell", from: "Les soixante", task: "carry" }, // prettier-ignore
  "4.viaduct": { who: "nova", text: "Un train quitte la tour, tous feux éteints.", gone: "Le train a passé le viaduc.", look: "burnt", aid: "scythe", from: "Les gens du convoi" }, // prettier-ignore

  "5.house": { who: "algol", text: "La réponse est dans ta maison.", gone: "Le couloir s'est éteint.", look: "dark", aid: "lead", from: "Jeanne Oriol" }, // prettier-ignore
  "5.water": { who: "suri", text: "La mer est plate. Ils sont dessous.", gone: "L'eau s'est refermée sur eux.", look: "drowned", aid: "tide", from: "Les gens des valises" }, // prettier-ignore
  "5.microphone": { who: "suri", text: "Le micro du port marche encore.", gone: "Le micro s'est tu.", look: "dark", aid: "voice", from: "Suri", task: "signal" }, // prettier-ignore
  "5.bedroom": { who: "ilan", text: "Chez moi, un mur sonne creux.", aid: "burst", from: "Derrière la porte", task: "light", at: 2 },
  "5.roof": { who: "suri", text: "Je suis sur le toit. Il faut qu'on parle.", gone: "Suri est redescendue du toit.", look: "dark", aid: "life", from: "Suri" }, // prettier-ignore
  "5.abyss": { who: "nova", text: "Il y a une fosse, sous le quai.", gone: "La fosse s'est refermée.", look: "drowned", aid: "prow", from: "Nova" }, // prettier-ignore

  "6.table": { who: "nova", text: "À table, Ilan ! C'est servi.", aid: "life", from: "Toute la tablée", task: "carry" },
  "6.noon": { who: "suri", text: "On descend tous au port.", gone: "Le bac est parti sans toi.", look: "dark", aid: "tide", from: "Le guichetier", task: "signal" }, // prettier-ignore
  "6.beach": { who: "algol", text: "Il fait beau. Va donc jusqu'à la mer.", gone: "Ton ombre est rentrée sans toi.", look: "dark", aid: "shell", from: "Ton ombre" }, // prettier-ignore
  "6.checkup": { who: "suri", text: "Passe à la clinique. Je veux voir ton oeil.", gone: "Suri a fermé la clinique.", look: "dark", aid: "haste", from: "Suri", task: "light" }, // prettier-ignore
  "6.outing": { who: null, text: "Des enfants passent. La dernière se retourne.", gone: "Les enfants sont passés.", look: "dark", aid: "twins", from: "La dernière du rang" }, // prettier-ignore
  "6.edge": { who: null, text: "Une route sort de la ville.", gone: "La route n'est plus là.", look: "dark", aid: "point", from: "La route" }, // prettier-ignore
  "6.chair": {
    who: "awa",
    text: "Votre chaise est toujours là, monsieur Vesper.",
    aid: "leash",
    from: "La septième chaise",
    task: "flee",
    at: 9,
  },

  "7.queue": { who: null, text: "Ils sont tous là, vivants.", aid: "life", from: "Toute la file" },
  "7.gangway": { who: null, text: "Un homme en orange tient une petite main.", aid: "haste", from: "Une petite main", task: "carry" },
  "7.second": { who: null, text: "Quatre heures dix. Un moteur approche.", aid: "twins", from: "Sofiane Bel" },
  "7.ledger": { who: null, text: "Une fenêtre est allumée, dans la tour.", aid: "voice", from: "Dorn", at: 3 },
};

/** Answers that leave somebody in the dark: the quarter shows it, and nobody lends anything. By place, the answers. */
export const COLD = {
  "1.market": { 1: "dark" },
  "1.lighthouse": { 2: "burnt" },
  "1.tickets": { 1: "burnt" },
  "1.car": { 2: "dark" },
  "1.tank": { 1: "dark" },
  "2.tunnel": { 1: "dark" },
  "2.dormitory": { 2: "dark" },
  "2.broker": { 1: "dark" },
  "3.school": { 1: "dark" },
  "3.archives": { 2: "dark" },
  "3.chapel": { 1: "dark" },
  "4.guard": { 1: "dark" },
  "4.names": { 1: "burnt" },
  "4.valises": { 2: "dark" },
  "4.tapes": { 2: "dark" },
  "4.viaduct": { 1: "dark" },
  "5.house": { 1: "dark" },
  "5.microphone": { 2: "dark" },
  "6.checkup": { 1: "dark" },
  "7.second": { 2: "dark" },
};

/**
 * What a place of the present night looks like now.
 * @param {object} save
 * @param {string} id
 * @returns {string} one of FATES
 */
export function lookOf(save, id) {
  const where = `${save.night}.${id}`;
  if (save.missed.includes(where)) return CALLS[where].look ?? "dark";
  if (save.lost.includes(where)) return "burnt";
  if (!(where in save.done)) return "asleep";
  return COLD[where]?.[save.done[where]] ?? "lit";
}

/**
 * Mixes a list, always the same way for the same chance.
 * @param {any[]} list
 * @param {object} luck
 */
const shuffled = (list, luck) =>
  list
    .map((v) => [chance(luck), v])
    .sort(([a], [b]) => a - b)
    .map(([, v]) => v);

/**
 * Who calls now: one place of the thread, or two places of which only one will be answered. A fight is set against a
 * place without one as often as possible. Once everybody has called, the hours that are left go to those who were not
 * answered.
 * @param {object} save
 * @param {Array<{ id: string, first?: boolean, main?: boolean, fight?: string, state: string }>} places see placesOf() in fate.js
 * @returns {string[]} none when only the star is left
 */
export function agenda(save, places) {
  const n = save.night;
  const open = places.filter((p) => p.state === "open" || p.state === "locked");
  const first = open.find((p) => p.first);
  if (first) return [first.id];
  if (!save.hours) return [];
  const before = Object.keys(save.done).filter((k) => k.startsWith(`${n}.`) && !nightAt(n).places[k.slice(2)]?.first).length;
  const waits = (p) => CALLS[`${n}.${p.id}`].at;
  const thread = open.filter((p) => waits(p) !== undefined).sort((a, b) => waits(a) - waits(b));
  const rest = open.filter((p) => waits(p) === undefined);
  // The thread comes in its time, and never later than the last hour that is left.
  if (thread.length && (before >= waits(thread[0]) || !rest.length || save.hours <= thread.length)) return [thread[0].id];
  if (rest.length) {
    // The order is drawn for the whole night: what has been done must not change who calls next.
    const all = Object.entries(nightAt(n).places).map(([id, p]) => ({ id, ...p }));
    const order = shuffled(all, newChance(((save.tale ?? 0) % 99991) + n * 31 + save.cycle * 7)).map((p) => p.id);
    const line = [...rest].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const [one] = line;
    const two = line.find((p) => p !== one && !p.fight !== !one.fight) ?? line[1];
    return two ? [one.id, two.id] : [one.id];
  }
  return places
    .filter((p) => p.state === "missed")
    .slice(0, 2)
    .map((p) => p.id);
}

/**
 * Answers one call: the other one goes on without the player.
 * @param {object} save
 * @param {string} chosen
 * @param {string[]} called everybody who was calling
 * @returns {string | null} the place left
 */
export function answer(save, chosen, called) {
  save.missed = save.missed.filter((k) => k !== `${save.night}.${chosen}`);
  const left = called.find((id) => id !== chosen);
  if (!left || save.night === PATIENT) return null;
  const where = `${save.night}.${left}`;
  if (!save.missed.includes(where)) save.missed.push(where);
  return left;
}

/**
 * What a place lends until the morning, or null when nobody there was helped.
 * @param {object} save
 * @param {string} id
 * @returns {{ id: string, from: string } | null}
 */
export function aidOf(save, id) {
  const { aid, from } = CALLS[`${save.night}.${id}`];
  return lookOf(save, id) === "lit" ? { id: aid, from } : null;
}

/**
 * Calls left that a save may hold.
 * @param {any} list
 */
export const mendMissed = (list) =>
  Array.isArray(list) ? [...new Set(list)].filter((k) => typeof k === "string" && Object.hasOwn(CALLS, k)) : [];
