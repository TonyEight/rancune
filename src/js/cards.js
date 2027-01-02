/**
 * Cards of the powers: the same three answers for a rite, a spoil, a shard or an oath.
 *
 * What it does is written with the power itself. How much, or how long, and when to use it are written here. Strength
 * is told in lives of a mask, the enemy everybody knows, so that two powers can be compared.
 */
import { OATHS } from "./boosts.js";
import { SHARDS } from "./build.js";
import { DEGREES, POWERS } from "./dark.js";
import { h } from "./dom.js";
import { GLYPHS } from "./glyphs.js";
import { GRAFTS, SEVERED } from "./limbs.js";
import { RITES } from "./rites.js";
import { FEATS } from "./feats.js";
import { COATS } from "./ships.js";
import { PILOTS } from "./arms.js";
import { FAMILIES as SHAPES, SPOILS } from "./spoils.js";
import { nameOf } from "./causes.js";

/** What each family of powers is called, and where it is described. */
const FAMILIES = {
  rite: { name: "Rite", from: RITES },
  spoil: { name: "Dépouille", from: SPOILS },
  shard: { name: "Éclat", from: SHARDS },
  oath: { name: "Serment", from: OATHS },
  graft: { name: "Greffe", from: GRAFTS },
  // Sixteen of them: "ilan1" is the first degree of Ilan.
  dark: {
    name: "Pouvoir obscur",
    from: Object.fromEntries(
      Object.entries(POWERS).flatMap(([who, all]) =>
        all.map((p, i) => [`${who}${i + 1}`, { ...p, hue: PILOTS[who].hue, ...DEGREES[i], name: p.name }]),
      ),
    ),
  },
};

/** What each rite does, short enough to be read in the middle of a fight. */
export const BRIEF = {
  swarm: "Des aiguilles cherchent leur cible",
  suture: "Six ennemis cousus ensemble",
  grasp: "Écrase ce qui te fait face",
  call: "Traverse le ciel quatre fois",
  web: "Tirs et ennemis englués",
  toll: "Tirs effacés, ennemis figés",
  witness: "Tous les ennemis sont marqués",
  crown: "Un cercle de feu autour de toi",
  palm: "Renvoie les tirs, qui marquent",
  sting: "Un trait qui traverse tout",
  slough: "Un leurre qui éclate, une coque neuve",
  trail: "Brûle au-dessus de toi",
  absence: "Intouchable, tu marques en traversant",
  suns: "Quatre astres te protègent",
  scales: "L'emprise frappe, puis tombe de moitié",
};

/** How much or how long, then when, for each power. A spoil says what each of its steps gives. */
const CARDS = {
  rite: {
    swarm: ["11 aiguilles, plus à chaque rang.", "Quand les ennemis sont dispersés, ou de côté."],
    suture: ["6 ennemis reliés pendant 6 secondes.", "Juste avant de frapper un groupe."],
    grasp: ["5 fois la vie d'un masque, en un coup.", "Contre un ennemi lent ou un boss, bien en face."],
    call: ["4 passages, chacun plus fort que la vie d'un masque.", "Quand il y a trop de monde pour viser."],
    web: ["5 secondes, tirs et ennemis presque à l'arrêt.", "Quand une salve arrive droit devant toi."],
    toll: ["Ennemis figés 1,3 seconde.", "Quand les tirs t'encerclent."],
    witness: ["Tous les ennemis d'un coup, contre 9 d'emprise.", "Juste avant de figer le temps, pour viser sept marques."],
    crown: ["Presque 3 fois la vie d'un masque, tout autour de toi.", "Quand les ennemis sont près de toi."],
    palm: ["2,6 secondes. Chaque tir arrêté repart et marque un ennemi.", "Face à une salve serrée, puis lève le pouce."],
    sting: ["Une demi-seconde, 9 fois la vie d'un masque.", "Contre un boss, bien aligné."],
    slough: ["Un leurre de 4,5 secondes, puis une explosion. 1 tir absorbé.", "Quand tout le monde te vise."],
    trail: ["5 secondes de feu, à garder sur l'ennemi.", "Contre ce qui reste longtemps au-dessus de toi."],
    absence: [
      "3 secondes sans pouvoir être touché. Chaque ennemi traversé est marqué.",
      "Au milieu d'eux, pour préparer une grande figure.",
    ],
    suns: ["7 secondes, plus fort au contact.", "Quand tu peux te coller aux ennemis."],
    scales: ["L'emprise divisée par 2. Plus elle était haute, plus le coup est fort.", "Quand l'emprise dépasse la moitié."],
  },
  spoil: {
    bone: ["1, 2 ou 3 tirs arrêtés.", "Avant de traverser une salve."],
    blood: ["Dégâts multipliés par 1,6, 2,1 puis 2,7.", "Frappe aussitôt, le plus solide d'abord."],
    breath: ["Elle baisse 2 fois, 4 fois moins vite, puis plus du tout.", "Fige le temps et lance tes rites."],
    hush: ["35, 50, puis 65 % de vitesse en moins.", "Profite du calme pour t'approcher."],
    face: ["4, 5 ou 6 secondes, et de nouveau à chaque riposte.", "Écarte-toi du masque : ils tirent dessus."],
    wick: ["Jusqu'à 2 longueurs du vaisseau au troisième cran.", "Avance dans les tirs. Chacun use un peu l'horloge."],
    thread: ["1, 2 ou 3 ennemis de plus à chaque touche.", "Tire dans les groupes : sept marques viennent vite."],
    wing: ["Attente divisée par 2, 2,5, puis 4.", "Enchaîne les percées et les ripostes."],
    powder: ["Toutes les 4, 3,2 puis 2,4 secondes.", "Reste au milieu des ennemis."],
    rail: ["Ton arme s'élargit de 40, 70, puis 100 %.", "Aligne-toi sur une file d'ennemis."],
    gaze: ["1,4, 1,9 ou 2,4 secondes, puis un peu à chaque riposte.", "Place-toi pour ta prochaine frappe."],
    ink: ["Percée multipliée par 1,8, 2,4 puis 3.", "Perce à travers les tirs : ils brûlent sur ton passage."],
    purse: ["Elles valent 2, 3 puis 4.", "Évite les coups : ta ferveur monte vite."],
    obol: ["25 d'emprise en moins à chaque fois.", "Va la chercher quand l'emprise est haute."],
    scale: ["1 ou 2 forces d'arme en plus, aux crans suivants.", "Occupe-toi d'esquiver, ton arme vise seule."],
    fang: ["Ouvert 1,3, 1,5 ou 1,7 fois plus longtemps.", "Perce le plus solide en premier."],
    knot: ["30, 45 puis 60 % du coup.", "Marque tout le monde, puis vise le plus proche."],
  },
  shard: {
    tooth: ["3 aiguilles au lieu de 2. Les autres armes frappent plus large.", "Tout le temps. Encore mieux avec de la Cadence."],
    string: ["30 % du coup, sur chacun des marqués.", "Contre beaucoup d'ennemis à la fois."],
    ash: ["1 vie par combat.", "Si tu sais frapper au bon moment."],
    lid: ["80 % de temps en plus pour viser juste.", "Si tes frappes tombent souvent à côté."],
    marrow: ["0,8 seconde d'attente au lieu de 1,3.", "Si tu perces souvent."],
    mirror: ["3 marques d'un coup.", "Pour percer, puis figer le temps aussitôt."],
    nail: ["16 secondes au lieu de 8.", "Contre des ennemis éloignés les uns des autres."],
    breath: ["45 % de temps figé en plus.", "Pour attendre le bon moment sans te presser."],
    hunger: ["L'emprise s'arrête à 99.", "Pour garder ton pouvoir le plus profond sans craindre la bête."],
    thorn: ["1,5 fois la vie d'un masque, tout près de toi.", "Si tu te bats au contact."],
    kindling: ["14 % de dégâts en plus dès le départ.", "Pour les combats courts."],
    moth: ["2 fois plus loin.", "Pour faire monter la ferveur sans prendre de risque."],
    scab: ["1 fois sur 2.", "Si tu perds souvent ta ferveur."],
    setting: ["50 % de réserve en moins.", "Si tu mêles tes rites à tes frappes."],
  },
  oath: {
    one: ["50 % de dégâts en plus, 1 seule vie.", "Sur un combat que tu connais bien."],
    bare: ["Constellations 2 fois plus fortes, aucun rite.", "Si tu joues surtout avec le temps figé."],
    still: ["33 % de dégâts en plus pour ton arme.", "Si tu te passes de la percée."],
    short: ["2 fois moins de temps figé, 1 vie par syzygie.", "Si tu frappes presque toujours juste."],
    fast: ["42 % de dégâts en plus, jusqu'au premier coup reçu.", "Si tu te fais rarement toucher."],
    host: ["2 fois plus d'ennemis jurés.", "Si tu veux des dépouilles et que tu es déjà solide."],
  },
  graft: {
    betelgeuse: [null, "Colle-toi aux tirs serrés : la vague t'ouvre la place."],
    antares: [null, "Reste en mouvement, le dard vise seul et marque pour toi."],
    mira: [null, "Passe devant les tirs, puis reviens dans ton sillage."],
    capella: [null, "Frôle l'étoile : les deux soleils la touchent sans arrêt."],
    algol: [null, "Place-toi en face, à distance : la paupière voit large de loin."],
    sol: [null, "Reste aligné sous l'étoile quand la lumière monte."],
    vesper: [null, "Fige le temps souvent : tes marques viennent seules."],
  },
  dark: {
    ilan1: [null, "Face à une attaque qui part, ou à une salve droit devant toi."],
    ilan2: [null, "Au milieu des tirs : dix d'entre eux te rendent une vie."],
    ilan3: [null, "Quand ils sont nombreux, ou sous le ciel d'une étoile."],
    ilan4: [null, "Pour finir une étoile, juste avant que la bête arrive."],
    nova1: [null, "Bien en face, sur ce qui se ramasse pour attaquer."],
    nova2: [null, "Avance dans la salve : chaque tir coupé repart."],
    nova3: [null, "Quand tu ne peux plus approcher, ou sous le ciel d'une étoile."],
    nova4: [null, "Pour finir une étoile, juste avant que la bête arrive."],
    suri1: [null, "Avant de figer le temps : cinq marques d'un coup."],
    suri2: [null, "Quand il te manque une vie."],
    suri3: [null, "Avec une étoile et ses gardes : frappe le plus proche."],
    suri4: [null, "Couds tout le monde, frappe, puis fais lâcher le fil."],
    watcher1: [null, "Pour marquer tout le ciel avant ta prochaine salve."],
    watcher2: [null, "Pose-la là où tu veux tenir, puis tire de l'intérieur."],
    watcher3: [null, "Au milieu de la mêlée : les faisceaux tournent autour de toi."],
    watcher4: [null, "Pour finir une étoile, juste avant que la bête arrive."],
  },
};

/**
 * A number as it is written in French.
 * @param {number} n
 */
const written = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

/**
 * How often a graft strikes, and what it costs.
 * @param {{ every: number }} graft
 */
const graftMuch = ({ every }) =>
  `${every < 0.5 ? "Tout le temps" : `Toutes les ${written(every)} secondes`}, jusqu'à ta prochaine blessure. ${SEVERED.grip} d'emprise à la pose.`;

/**
 * What a dark power asks for and takes, then how long it lasts.
 * @param {{ need: number, cost: number, lasts: number }} degree
 */
const darkMuch = ({ need, cost, lasts }) => `Dès ${need} d'emprise, en reprend ${cost}.${lasts ? ` Dure ${lasts} secondes.` : ""}`;

/**
 * Card of a power.
 * @param {"rite" | "spoil" | "shard" | "oath" | "graft" | "dark"} kind
 * @param {string} id
 */
export function cardOf(kind, id) {
  const power = FAMILIES[kind].from[id];
  const [much, when] = CARDS[kind][id];
  return {
    family: FAMILIES[kind].name,
    name: power.name,
    hue: power.hue ?? "pale",
    does: kind === "spoil" ? `${SHAPES[power.family].name} : ${SHAPES[power.family].text}. ${power.text}.` : power.text,
    much: kind === "graft" ? graftMuch(power) : kind === "dark" ? darkMuch(power) : much,
    when,
  };
}

/** The three questions, in the words of the player. */
const ASKED = [
  ["does", "Effet"],
  ["much", "Combien"],
  ["when", "Quand"],
];

/**
 * The three answers of a card, to put under the name of a power.
 * @param {string} kind
 * @param {string} id
 */
export const answers = (kind, id) => {
  const card = cardOf(kind, id);
  return h(
    "span.answers3",
    {},
    ASKED.map(([key, word]) => h("span", {}, h("b", { text: `${word} : ` }), card[key])),
  );
};

/**
 * What brought the ship down: the picture of the moment, the name of the attack, and the answer to it.
 * @param {{ fatal?: object }} w
 */
export function autopsy({ fatal }) {
  if (!fatal) return null;
  const [name, answer] = nameOf(fatal);
  return h(
    "figure.autopsy",
    {},
    fatal.picture && h("img", { src: fatal.picture, alt: `L'instant de la chute : ${name}`, width: 480, height: 360 }),
    h("figcaption", {}, h("strong", { text: name }), h("span", { text: answer })),
  );
}

/**
 * The two forms that a weapon can take, side by side. The choice stays.
 * @param {Record<string, { name: string, text: string }>} two
 * @param {(id: string) => void} pick
 */
export const forms = (two, pick) =>
  h(
    "div.answers.forms",
    {},
    Object.entries(two).map(([id, { name, text }], i) =>
      h(
        "button.answer",
        { type: "button", "data-first": i === 0, "data-hue": "gold", onclick: () => pick(id) },
        h("strong", { text: name }),
        h("small", { text }),
      ),
    ),
  );

/**
 * Feats that have just been done, and the paint each one opens.
 * @param {string[]} ids
 */
export const featLines = (ids) =>
  ids.map((id) =>
    h(
      "p.feat",
      { role: "status" },
      h("strong", { text: `Exploit : ${FEATS[id].name}` }),
      ` Peinture "${COATS[FEATS[id].coat].name}" débloquée pour la survie.`,
    ),
  );

/** Outline of each family, and where its drawing sits inside. */
const OUTLINES = {
  point: ["M12 1.500 22.500 21.500h-21z", 9],
  shield: ["M2.500 2.500h19v10c0 5-5 8-9.500 9.500-4.500-1.500-9.500-4.500-9.500-9.500z", 5],
  drop: ["M12 1c3 5 8 8.500 8 14a8 8 0 0 1-16 0c0-5.500 5-9 8-14z", 9],
};

/**
 * Drawing of a spoil, as it lies on the field.
 * @param {string} id
 */
export function drawing(id) {
  const [svg, path] = ["svg", "path"].map((name) => document.createElementNS("http://www.w3.org/2000/svg", name));
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", GLYPHS[id]);
  path.setAttribute("fill-rule", "evenodd");
  // The same three shapes as in the fight, drawn around it.
  const [line, low] = OUTLINES[SPOILS[id].family];
  const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
  shape.setAttribute("d", line);
  shape.setAttribute("class", "shape");
  path.setAttribute("transform", `translate(6.2 ${low}) scale(.48)`);
  svg.append(shape, path);
  return svg;
}

/**
 * A whole card: name, family, answers, and what can be done with it.
 * @param {"rite" | "spoil" | "shard" | "oath" | "graft" | "dark"} kind
 * @param {string} id
 * @param {...any} more
 */
export function cardView(kind, id, ...more) {
  const { name, hue } = cardOf(kind, id);
  return h(
    "div.power",
    { "data-hue": hue, "data-power": id },
    h("p.what", {}, kind === "spoil" && drawing(id), h("strong", { text: name })),
    answers(kind, id),
    ...more,
  );
}
