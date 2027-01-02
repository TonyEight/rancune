/** Everything the fight explains to the player: the first flight, the trial of a rite, and the advice of the first times. */
import { $, h } from "./dom.js";
import { cardOf } from "./cards.js";
import { gesture, HELP, LESSONS } from "./practice.js";

/** What each new enemy asks for, whatever the way to play. */
export const HINTS = {
  counter: "Une fente dorée s'ouvre sur l'ennemi qui va attaquer. Fonce dedans à cet instant : son attaque est annulée.",
  lantern: "Tant qu'une lanterne brille, elle protège les autres. Frappe quand elle s'éteint.",
  sworn: "Une auréole d'os : ennemi juré, plus dur. Il laisse toujours sa dépouille, renforcée.",
  soul: "Ceux-là ne se combattent pas. Va les chercher.",
  weaver: "Les fils coupent. Passe avant qu'ils se tendent, ou abats la fileuse.",
  bell: "La cloche sonne trois fois. Reste entre les ondes.",
  watcher: "Des pilotes, comme toi. Ils changent de place : fige-les.",
  buoy: "Une bouée touchée par un tir éclate. Coupe-la avec une frappe, ou passe au large.",
  wagon: "Le train ne s'arrête pas. Casse un wagon et passe par le trou.",
  mistress: "Quand elle se retourne, ne bouge plus. Elle tire sur ce qui bouge.",
  quill: "La plume dessine des traits qui coupent. Abats-la : ils s'effacent.",
  bearer: "Sa porte arrête tes tirs. Fonce dedans pour la briser, puis tire.",
  fry: "Un banc d'alevins : relie-les. Une seule constellation les atteint tous.",
  eel: "Une ombre rouge, puis la murène. Écarte-toi, et frappe-la quand elle reprend son souffle.",
  ferrier: "Le passeur relève ceux que tu abats. Fonce dedans pendant qu'il appelle.",
  thief: "Les naufrageurs emportent tes braises. Abats-les avant qu'ils s'enfuient : ils rendent tout.",
  moored: "Les amarrés partagent une corde. Abats-les ensemble : seul, le survivant enrage.",
  limb: "Trois membres, trois attaques. Vise celui qui se lève et tranche-le : l'étoile perd son attaque.",
  graft: "Le membre tranché tombe. Traverse-le : il se greffe à ta coque et se bat pour toi.",
  ally: "Tu n'es plus seul. Dès trois marques, ta constellation passe aussi par l'autre vaisseau.",
  spoil: "Ta frappe arrache une dépouille : vole dessus. Elles s'ajoutent, et une riposte les fait durer.",
  graze: "Réserve pleine : chaque tir frôlé élargit ton prochain instant juste.",
  reins: "Elle pilote. Tiens-la dans le cercle : elle ne te prendra pas de vie.",
  ways: "Le passage étroit cache trois nerfs à relier. Le large est sûr, et vide.",
  horde: "Une horde : ils éclatent en chaîne. Marques-en trois et lance ta constellation dans le tas.",
  double: "×2 : points doublés. Fais un autre geste pour ×3.",
  triple: "Un geste s'éteint en huit secondes. Refais-le pour le garder.",
  siege: "Ils arrivent sans arrêt. Tiens la place et enchaîne : ta suite recharge tout.",
  clad: "Des plaques tournent autour de lui. Riposte pour les briser.",
  breath: "Un souffle. Va chercher la lumière avant la suite.",
  accord: "Lance deux rites de même couleur à la suite : ils se répondent, et le second frappe plus fort.",
  raid: "Trait rouge : on vise le bac. Riposte, ou frappe à côté de lui : tes traits arrêtent les tirs.",
  swim: "À l'eau ! Va sur sa lumière et restes-y un instant.",
  rite: "Un rite t'attend en bas de l'écran. Touché pendant le temps figé, il frappe deux fois plus fort.",
};

/** Advice for each way to play. */
export const ADVICE = {
  touch: {
    fury: "Lève et repose le pouce, encore et encore : chaque frappe touche tout le monde.",
    fall: "Touche l'oeil : ton ciel tombe sur eux. Plus le compte est haut, plus il frappe.",
    dark: "L'oeil s'ouvre : touche-le. Plus l'emprise est haute, plus le pouvoir est profond.",
    fly: "Garde le pouce posé : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Lève le pouce.",
    strike: "Repose-le quand les deux cercles se touchent.",
    rite: "Touche un rite et garde le pouce dessus : il part, et tu voles depuis là.",
    rest: "Un rite ou l'oeil ? Touche-le de l'autre pouce, ou lève le tien et touche-le vite : tu tires toujours.",
    pierce: "Lève et repose le pouce : tu traverses les tirs, dans la direction de ton geste.",
    start: "Pose le pouce",
  },
  mouse: {
    fury: "Maintiens et relâche le clic, encore et encore : chaque frappe touche tout le monde.",
    fall: "Molette : ton ciel tombe sur eux. Plus le compte est haut, plus il frappe.",
    dark: "L'oeil s'ouvre : molette. Plus l'emprise est haute, plus le pouvoir est profond.",
    fly: "Déplace la souris : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Maintiens le clic.",
    strike: "Relâche quand les deux cercles se touchent.",
    pierce: "Clic droit : tu traverses les tirs, dans la direction de ton geste.",
    start: "",
  },
  keys: {
    fury: "Maintiens et relâche espace, encore et encore : chaque frappe touche tout le monde.",
    fall: "Touche F : ton ciel tombe sur eux. Plus le compte est haut, plus il frappe.",
    dark: "L'oeil s'ouvre : touche F. Plus l'emprise est haute, plus le pouvoir est profond.",
    fly: "Flèches pour voler : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Maintiens espace.",
    strike: "Relâche quand les deux cercles se touchent.",
    pierce: "Majuscule : tu traverses les tirs, dans la direction de la flèche.",
    start: "",
  },
};

/** The five gestures: name, what to do with each hand, and what is added after two failures. */
export const TAUGHT = {
  fly: {
    name: "Vole",
    touch: [
      "Pose le pouce n'importe où et fais-le glisser. Passe par les trois cercles.",
      "Garde le pouce posé : le vaisseau refait ton geste, même loin de ton doigt.",
    ],
    mouse: ["Déplace la souris. Passe par les trois cercles.", "Le vaisseau suit le pointeur : place-le au centre du cercle."],
    keys: ["Utilise les flèches. Passe par les trois cercles.", "Un appui court ajuste, un appui long accélère."],
  },
  mark: {
    name: "Marque",
    touch: [
      "Le vaisseau tire seul. Passe sous les trois masques : chacun reçoit une marque.",
      "Une marque s'efface après quelques secondes. Glisse d'un bord à l'autre sans t'arrêter.",
    ],
    mouse: [
      "Le vaisseau tire seul. Passe sous les trois masques : chacun reçoit une marque.",
      "Une marque s'efface après quelques secondes. Va d'un bord à l'autre sans t'arrêter.",
    ],
    keys: [
      "Le vaisseau tire seul. Passe sous les trois masques : chacun reçoit une marque.",
      "Une marque s'efface après quelques secondes. Va d'un bord à l'autre sans t'arrêter.",
    ],
  },
  strike: {
    name: "Fige et frappe",
    touch: [
      "Lève le pouce : le temps s'arrête. Repose-le quand le cercle rouge touche le cercle clair.",
      "Lève le pouce et regarde : le cercle rouge se referme. Repose le pouce avant que le temps reparte.",
    ],
    mouse: [
      "Maintiens le clic : le temps s'arrête. Relâche quand le cercle rouge touche le cercle clair.",
      "Garde le clic enfoncé et regarde le cercle rouge se refermer. Relâche avant que le temps reparte.",
    ],
    keys: [
      "Maintiens espace : le temps s'arrête. Relâche quand le cercle rouge touche le cercle clair.",
      "Garde espace enfoncé et regarde le cercle rouge se refermer. Relâche avant que le temps reparte.",
    ],
  },
  pierce: {
    name: "Perce",
    touch: [
      "Ce mur te blesserait. Glisse vers lui, lève le pouce et repose-le : tu passes au travers.",
      "Approche-toi du mur sans le toucher. La percée part dans la direction de ton dernier geste.",
    ],
    mouse: [
      "Ce mur te blesserait. Approche-toi de lui et fais un clic droit : tu passes au travers.",
      "Arrête-toi juste sous le mur, puis clic droit. La percée part dans la direction de ton dernier geste.",
    ],
    keys: [
      "Ce mur te blesserait. Va vers lui avec la flèche et appuie sur majuscule : tu passes au travers.",
      "Garde la flèche du haut enfoncée et appuie sur majuscule juste avant de toucher le mur.",
    ],
  },
  counter: {
    name: "Riposte",
    touch: [
      "Il se ramasse avant de foncer, et une fente dorée s'ouvre sur lui. Pouce posé, fonce dedans.",
      "Garde le pouce posé, reste sous lui. Dès que la fente s'ouvre, glisse vers lui : quand les crochets se ferment, le vaisseau s'élance seul.",
    ],
    mouse: [
      "Il se ramasse avant de foncer, et une fente dorée s'ouvre sur lui. À cet instant, fonce dedans avec la souris.",
      "Reste sous lui, sans cliquer. Dès que la fente s'ouvre, va vers lui : quand les crochets se ferment, le vaisseau s'élance seul.",
    ],
    keys: [
      "Il se ramasse avant de foncer, et une fente dorée s'ouvre sur lui. À cet instant, fonce dedans avec les flèches.",
      "Reste sous lui. Dès que la fente s'ouvre, garde la flèche du haut enfoncée : quand les crochets se ferment, le vaisseau s'élance seul.",
    ],
  },
};

/** Why a breakthrough met nobody, written beside the ship. */
export const MISSED = { far: "Trop loin", aside: "À côté", early: "Trop tôt" };

/** What is shouted once a gesture is made. The blow and the riposte already shout their own name. */
const RIGHT = { fly: "Tu voles", mark: "Trois marques", pierce: "À travers" };

/**
 * What the flight asks for right now: number, title, what to do, and help.
 * @param {object} w
 * @param {string} mode "touch", "mouse" or "keys"
 */
export function wordsOf(w, mode) {
  const d = w.drill;
  if (d.kind === "fall") {
    const [name, how] = {
      sky: [
        "Vole",
        { touch: "Pose le pouce n'importe où et fais-le glisser.", mouse: "Déplace la souris.", keys: "Utilise les flèches." }[mode],
      ],
      horde: [
        "Ils sont des dizaines",
        {
          touch: "Lève le pouce, puis repose-le : tout éclate.",
          mouse: "Maintiens le clic, puis relâche : tout éclate.",
          keys: "Maintiens espace, puis relâche : tout éclate.",
        }[mode],
      ],
      dive: ["Quelqu'un tombe", "Plonge."],
      sink: ["Quelqu'un tombe", ""],
    }[d.stage];
    return { count: "Deux ans plus tôt", name, how, help: "" };
  }
  if (d.kind === "trial") {
    const card = cardOf("rite", d.id);
    return {
      count: `${Math.max(0, Math.ceil(d.left))} s`,
      name: card.name,
      how: d.casts
        ? card.when
        : mode === "touch"
          ? "Touche le rite, en bas de l'écran."
          : "Appuie sur 1, ou touche le rite en bas de l'écran.",
      help: d.casts ? card.much : "Rien ne peut te blesser ici.",
    };
  }
  const name = gesture(w);
  if (!name) return { count: "", name: "Tu sais voler", how: "Algol te rend la main.", help: "" };
  const [how, help] = TAUGHT[name][mode];
  return { count: `${d.i + 1} sur ${LESSONS.length}`, name: TAUGHT[name].name, how, help: d.fails >= HELP ? help : "" };
}

/**
 * Creates the panel of the flights without danger.
 * @param {{ mode: string }} controls
 */
export function createCoach(controls) {
  const box = $("#coach");
  let shown = "";
  return {
    /**
     * Shows or hides the panel.
     * @param {object | null} w
     * @param {() => void} [leave]
     */
    open(w, leave) {
      // Between two fights, the voices have their own place: see voice.js.
      box.hidden = !w?.drill || w.drill.kind === "passage";
      $("#hud").classList.toggle("drill", !!w?.drill);
      shown = "";
      if (box.hidden) return void box.replaceChildren();
      const words = h("div", { role: "status" });
      box.replaceChildren(
        words,
        h("button", { type: "button", onclick: leave }, "Passer", h("kbd", { "aria-hidden": "true", text: "Entrée" })),
      );
      box.words = words;
    },
    /**
     * Writes what is asked, only when it changes.
     * @param {object} w
     */
    draw(w) {
      const said = wordsOf(w, controls.mode);
      const key = JSON.stringify(said);
      if (key === shown) return;
      shown = key;
      box.words.replaceChildren(
        h(
          "p.step",
          {},
          h("span", { text: said.count, "aria-hidden": w.drill.kind === "trial" ? "true" : null }),
          h("strong", { text: said.name }),
        ),
        h("p.how", { text: said.how }),
        said.help ? h("p.help", { text: said.help }) : "",
      );
    },
    /** Word shouted once a gesture is made, or nothing. */
    right: (name) => RIGHT[name],
  };
}
