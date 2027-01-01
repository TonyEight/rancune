/**
 * What the player can lose without the story stopping: the price asked by Algol, and the nights that end without him.
 *
 * A memory sold never closes an ending and never hides a sign: what the fight or the plot needs stays. A place lost is
 * told once, by a scene that the winners never see. It brings no fact: see docs/SCENARIO.md.
 */
import { nightAt } from "./nights.js";

/** What Algol can take, in the order she thinks of it. once: she only asks for it one time in a story, for one night. */
export const MEMORIES = {
  suri: {
    name: "Le visage de Suri",
    text: "Tu sauras toujours que c'est elle. Tu ne verras plus ses traits.",
    back: "Tu la reconnaîtras.",
  },
  melody: {
    name: "L'air de Port-Sel",
    text: "La mélodie que tu entends entre deux lieux. Il n'en restera que le rythme.",
    back: "Tu l'entendras de nouveau, entre deux lieux.",
  },
  colour: { name: "Les couleurs de la ville", text: "Pour cette nuit seulement. Elle te les rend au matin.", once: true },
};

/** What she says when she comes by herself, before a star. */
export const TEMPTING = ["Tu n'es pas tombé, ce soir. Tu pourrais encore.", "Donne-moi un souvenir. Je te prête un ciel."];

/** Nights when she buys: never the first one, and no longer once she is the one to fight. */
const MARKET = { from: 2, to: 4 };

/** The night of the false day: everything that was sold is there again. */
const DREAM = 6;

/** What she lends until the morning: how deep the powers go, and the hold that is ready at the start of each fight. */
export const LOAN = { depth: 3, grip: 68 };

/**
 * Two memories that she would take tonight, or none when she does not buy.
 * @param {object} save
 * @returns {string[]}
 */
export function asked(save) {
  if (save.night < MARKET.from || save.night > MARKET.to || save.lent === save.night) return [];
  const left = Object.keys(MEMORIES).filter((k) => !(k in save.sold));
  const start = save.night % Math.max(1, left.length);
  return [...left.slice(start), ...left.slice(0, start)].slice(0, 2);
}

/**
 * Whether she comes with her offer before the star: only to whoever has not fallen tonight, and only once.
 * @param {object} save
 */
export const tempts = (save) => save.fell !== save.night && save.tempted !== save.night && asked(save).length > 0;

/**
 * Gives a memory, for a closed sky until the morning.
 * @param {object} save
 * @param {string} id
 */
export function sell(save, id) {
  save.sold[id] = save.night;
  save.lent = save.night;
}

/**
 * Memories that are really missing now. In the false day, nothing is.
 * @param {object} save
 * @returns {string[]}
 */
export const missing = (save) =>
  save.night === DREAM ? [] : Object.keys(save.sold).filter((k) => !MEMORIES[k].once || save.sold[k] === save.night);

/**
 * Memories that can be taken back in front of a beaten star: not the ones that come back by themselves.
 * @param {object} save
 * @returns {string[]}
 */
export const redeemable = (save) => missing(save).filter((k) => !MEMORIES[k].once);

/**
 * What a place becomes when the night ends without the player. The places where the thread of the story goes through
 * are not in this list: the quay, the ferry of Nova, the queue.
 */
export const LOST = {
  "2.tunnel": [
    [null, "Tu es couché sur le capot d'une voiture. Les Cornus sont passés au-dessus de toi, vers le port."],
    [null, "Suri a coupé son moteur. Elle a fait les derniers mètres à pied, dans le noir, en parlant tout haut."],
    ["suri tender", "Je leur disais d'avancer doucement. Comme à mes malades."],
    ["ilan ask", "Et qu'est-ce qu'ils ont fait ?"],
    ["suri", "Ils se sont écartés."],
  ],
  "2.cranes": [
    [null, "Quand tu ouvres l'oeil, ta coque est recousue. De petits points serrés, tous pareils."],
    ["ilan doubt", "C'est toi qui as fait ça ?"],
    ["suri fear", "Non. Je t'ai trouvé comme ça, pendu au-dessus de l'eau. Un fil te tenait."],
    ["suri tender", "Celle qui a cousu a pris son temps. On ne fait pas ça pour quelqu'un qu'on veut tuer."],
  ],
  "2.register": [
    [null, "Des talons dans l'escalier. Suri te tire sous la table, une main sur ta bouche."],
    [null, "Dorn ouvre le livre. Elle ne tourne pas les pages. Elle pose la main dessus, à plat, longtemps."],
    ["dorn tired", "Bonne nuit."],
    [null, "Elle éteint la lampe. Vous n'avez rien lu."],
  ],
  "2.dam": [
    [null, "Tu flottes sur le dos, au milieu d'un bassin. L'eau est noire. Elle ne te rend rien, pas même ta tête."],
    ["algol", "Tu es tombé avant l'image. Je l'ai regardée toute seule."],
    ["ilan ask", "Qu'est-ce qu'on y voyait ?"],
    ["algol", "Quelqu'un qui attendait que tu te retournes."],
  ],
  "3.school": [
    [null, "Tu te réveilles au fond de la classe, sous un porte-manteau trop bas pour toi."],
    [null, "Les petites rancunes sont assises à leur place. Elles ont baissé la voix parce que tu dormais."],
    ["suri", "La cloche a sonné, elles sont sorties en rang. La dernière s'est retournée pour fermer la porte."],
    ["ilan sad", "Pour ne pas faire de bruit."],
  ],
  "3.hush": [
    [null, "On t'a allongé sur un lit de camp, à la place de quelqu'un."],
    [null, "Ils tombent encore, tout autour, sans un bruit. Suri court d'un lit à l'autre, les bras vides."],
    ["suri tired", "J'en ai manqué un parce que je te regardais, toi."],
    ["ilan sad", "Pardon."],
    ["suri", "Reste couché. Et compte avec moi."],
  ],
  "3.chapel": [
    [null, "Ta chute a soufflé toutes les bougies."],
    [null, "Quelqu'un est revenu les rallumer, une par une. Tu entendais les allumettes. Tu ne pouvais pas tourner la tête."],
    [null, "Il y a une couverture sur toi. Elle sent le moteur et la mer."],
    ["ilan doubt", "Qui est là ?"],
    [null, "Personne ne répond. Mais quelqu'un attend un peu, avant de partir."],
  ],
  "3.islet": [
    [null, "La Main t'a ramassé. Elle te tient au-dessus de l'eau, dans sa paume, sans serrer."],
    ["dorn", "Ne bougez pas, Vesper. Ce qu'elles gardent, elles ne le lâchent plus."],
    [null, "Une heure plus tard, elle te pose sur un rocher, la tête hors de l'eau. Puis elle reprend sa bouée."],
    ["ilan doubt", "Elle m'a gardé au sec."],
  ],
  "4.guard": [
    [null, "Ton vaisseau fume au milieu du hangar. Un pilote descend du sien et te vise. Il a dix-neuf ans, peut-être."],
    [null, "Il baisse son arme, et il remet ton casque droit."],
    [null, "'Partez avant que les autres se posent. Je dirai que je n'ai vu personne.'"],
    ["suri sad", "Il t'a laissé sa gourde. Il n'en avait qu'une."],
  ],
  "4.names": [
    [null, "Tu es passé à travers le plafond, au milieu des casiers. Des milliers de fiches sont descendues sur toi, comme de la neige."],
    ["dorn tired", "Ne les lisez pas à voix haute, Vesper."],
    [null, "Elle s'est mise à genoux pour les ramasser. Elle sait où va chacune, sans regarder."],
  ],
  "4.viaduct": [
    [null, "Le convoi est passé. Tu l'as regardé d'en bas, couché dans les herbes."],
    ["nova", "Quarante wagons. J'ai compté tout haut, pour que tu entendes."],
    ["ilan tired", "Je n'ai pas pu."],
    ["nova tender", "Je sais. Moi, je n'ai même pas essayé toute seule."],
  ],
  "5.house": [
    [null, "Tu es tombé dans le jardin. D'ici, on voit la lumière du couloir, et une ombre qui passe devant."],
    [null, "Elle s'arrête à la fenêtre et regarde dehors, comme votre père quand vous rentriez tard."],
    ["ilan tender", "Je suis là."],
    [null, "La lumière reste allumée. Tu n'es pas entré."],
  ],
  "5.water": [
    [null, "Tu coules. Doucement, les yeux ouverts, au milieu d'eux."],
    [null, "Des mains te prennent par les bras et te passent à d'autres mains. Elles te font remonter toute la file, jusqu'à l'air."],
    ["suri shock", "Qui est-ce qui t'a remonté ?"],
    ["ilan grief", "Des gens bien rangés."],
  ],
  "5.roof": [
    [null, "Suri a fini sans toi. Elle est assise au bord du toit, les jambes dans le vide, à côté de ta tête."],
    ["suri", "Tu as dormi. J'ai dit ce que j'avais à dire."],
    ["ilan ask", "Et c'était quoi ?"],
    ["suri smile", "Je te le redirai quand tu seras debout. C'était plus facile comme ça."],
  ],
  "5.abyss": [
    [null, "La Main a refermé ses doigts. Tu n'as vu qu'un coin de papier, tout blanc, avec un chiffre."],
    ["nova", "Laisse. J'ai vécu deux ans sans savoir ce que c'était."],
    ["ilan", "Tu voulais l'ouvrir."],
    ["nova tired", "Je voulais que quelqu'un d'autre l'ait vu. Maintenant, on est deux."],
  ],
  "6.beach": [
    [null, "Tu te réveilles sur une serviette. Quelqu'un t'a mis un chapeau sur les yeux."],
    [null, "Ton ombre est assise au bord de l'eau. Elle ne te regarde pas. Elle fait des ricochets."],
    ["ilan tired", "Reviens."],
    [null, "Elle lève la main, sans se retourner : attends."],
  ],
  "6.outing": [
    [null, "Tu t'es endormi contre un mur. La classe est repassée en rang, sur la pointe des pieds."],
    [null, "Vingt-trois enfants. Puis une autre, un peu en retrait, qui pose quelque chose dans ta main."],
    [null, "C'est un galet, avec deux yeux dessinés au crayon de couleur."],
  ],
  "6.edge": [
    [null, "La route t'a ramené au port pendant que tu dormais. Il n'y a pas une égratignure sur la coque."],
    ["ilan doubt", "Je suis tombé. Je m'en souviens."],
    [null, "Un voisin te sourit en passant. Personne, ici, n'est jamais tombé."],
  ],
  "7.second": [
    [null, "Tu es tombé dans la rade, à côté de celui que tu étais."],
    [null, "De l'eau, on entend très bien le moteur. Il approche, il ralentit, il repart."],
    ["ilan grief", "Il était à deux cents mètres."],
    ["algol", "Tu le savais. Maintenant, tu l'as entendu."],
  ],
  "7.ledger": [
    [null, "Tu es tombé au pied de la tour. Là-haut, la fenêtre est allumée."],
    [null, "Tu vois son ombre poser le stylo. Puis le reprendre. Puis le poser."],
    [null, "Quatre heures onze. La lampe s'éteint."],
    ["ilan sad", "Elle a hésité. Ça, personne ne me l'avait dit."],
  ],
};

/** What Suri says the first time he looks at her without finding her. */
export const STARE = [
  ["suri doubt", "Pourquoi tu me regardes comme ça ?"],
  ["ilan away", "Comme quoi ?"],
  ["suri", "Comme si tu cherchais quelqu'un derrière moi."],
];

/**
 * Whether the night can end without the player in a place: the thread of the story does not go through it.
 * @param {object} save
 * @param {string | null} place null in front of a star
 */
export const canLeave = (save, place) => Boolean(place) && `${save.night}.${place}` in LOST;

/**
 * Lets the night end: the place closes with its hours, and the scene of whoever has lost it is given back.
 * @param {object} save
 * @param {string} place
 */
export function letGo(save, place) {
  const where = `${save.night}.${place}`;
  if (!save.lost.includes(where)) save.lost.push(where);
  save.hours = Math.max(0, save.hours - (nightAt(save.night).places[place].hours ?? 1));
  save.again = null;
  return LOST[where];
}

/**
 * Places lost that a save may hold.
 * @param {unknown} list
 */
export const mendLost = (list) =>
  Array.isArray(list) ? [...new Set(list)].filter((k) => typeof k === "string" && Object.hasOwn(LOST, k)) : [];

/**
 * Memories that a save may hold: { suri: 3 }.
 * @param {unknown} sold
 */
export const mendSold = (sold) =>
  sold && typeof sold === "object"
    ? Object.fromEntries(Object.entries(sold).filter(([k, n]) => Object.hasOwn(MEMORIES, k) && Number.isInteger(n) && n > 1 && n < 5))
    : {};
