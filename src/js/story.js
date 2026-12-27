/** Everything that is said. One line per breath: who speaks, then the words. */

/** Names shown above the lines. */
export const NAMES = { ilan: "Ilan Vesper", algol: "Algol", dorn: "Capella Dorn", suri: "Suri Kanté", nova: "Nova Vesper" };

/** Before the very first flight. */
export const PROLOGUE = [
  [null, "Une étoile met des millions d'années à mourir. Elle a le temps d'en vouloir à quelqu'un."],
  [null, "Sa rancune voyage plus vite que sa lumière. Elle arrive avant la nuit, et elle prend des formes."],
  ["dorn", "Ilan Vesper. Trente-quatre ans. Secouriste. Vous avez arrêté le soir où votre soeur a disparu."],
  ["ilan", "Elle n'a pas disparu. Elle a signé ici."],
  ["dorn", "Oui. Et vous avez lu ce que ça lui a coûté."],
  ["ilan", "Donnez-moi la page."],
  ["algol", "Ton oeil droit. Pour commencer."],
  ["ilan", "Prends-le."],
  ["algol", "Tu n'as pas demandé si ça ferait mal."],
  ["ilan", "Ça changerait quoi ?"],
];

/** What is said at the camp before each wave of the first night. */
const FIRST = [
  [["algol", "Je suis ta coque, tes lames et ta vue. Ne me lâche pas trop longtemps."]],
  [
    ["suri", "Tu voles comme quelqu'un qui n'a pas prévu de rentrer."],
    ["ilan", "On entre, on sort les gens, on compte après. C'est mon métier."],
    ["suri", "Moi, j'entends ceux que je n'ai pas sortis. Véga me les rend chaque nuit. Elle appelle ça un paiement."],
    ["algol", "Elle a peur de toi. Elle a raison."],
  ],
  [
    ["dorn", "Cette main, nous l'avions déjà vue. Il y a deux ans, une pilote lui a tenu tête seule."],
    ["ilan", "Nova."],
    ["dorn", "Elle n'est pas rentrée. Son étoile, si."],
    ["algol", "Elle arrive. Elle a ta façon de tourner à gauche."],
  ],
  [
    ["nova", "Il reste un peu de moi. Derrière l'oeil gauche."],
    ["ilan", "Je te ramène."],
    ["nova", "Non. Tu finis le travail. Celle qui m'a signée est juste derrière."],
    ["dorn", "Bételgeuse. À plus de cinq cents années-lumière d'ici. Sa rancune, elle, est au-dessus de la ville."],
  ],
];

/** What is said on the following nights, one block per wave, in turn. */
const LATER = [
  [
    [
      ["dorn", "Une autre s'est réveillée. Elles se parlent, maintenant."],
      ["ilan", "Qu'est-ce qu'elles disent ?"],
      ["dorn", "Votre nom."],
    ],
    [
      ["suri", "J'ai compté les fenêtres allumées. Plus qu'hier."],
      ["ilan", "Alors on y retourne."],
    ],
    [["algol", "Tu dors mal. Je le sais, je suis éveillée dans ton oeil."]],
    [
      ["suri", "Si tu ne reviens pas, je ne veux pas t'entendre."],
      ["ilan", "Je reviens."],
    ],
    [
      ["nova", "Tu me vois encore ?"],
      ["ilan", "D'un oeil."],
      ["nova", "Garde celui-là."],
    ],
  ],
  [
    [
      ["dorn", "J'ai recruté quarante et une personnes. Je connais tous les prix."],
      ["ilan", "Et le vôtre ?"],
      ["dorn", "Je n'oublie personne."],
    ],
    [["algol", "Ta main gauche a bougé cette nuit. Ce n'était pas toi."]],
    [
      ["suri", "Véga chante faux quand elle a peur."],
      ["ilan", "Et là ?"],
      ["suri", "Elle se tait."],
    ],
    [
      ["nova", "Papa laissait la lumière du couloir. Tu te rappelles ?"],
      ["ilan", "Je la laisse encore."],
    ],
  ],
];

/**
 * Lines of the camp before a wave.
 * @param {number} night
 * @param {number} wave
 */
export const linesBefore = (night, wave) => {
  if (night === 1) return FIRST[wave];
  const book = LATER[night % LATER.length];
  return book[(wave + night) % book.length];
};

/** Before the choice, once Betelgeuse is beaten. */
export const VERDICT = [
  ["algol", "Elle est ouverte. Mange-la. Tu auras sa couronne, et moi un peu plus de place."],
  ["nova", "Ou ferme-lui l'oeil. Elle a eu peur très longtemps."],
];

/** The two ways to finish a star. Each one is final for the night. again: when its shard is already owned. */
export const VERDICTS = {
  devour: {
    name: "Dévorer",
    text: "Tu gagnes la Couronne de Bételgeuse : un feu frappe seul toutes les deux secondes. L'emprise d'Algol part plus haut, pour toujours.",
    again: "Tu gagnes un niveau tout de suite. L'emprise d'Algol part plus haut, pour toujours.",
    after: [
      ["algol", "Merci. J'avais faim depuis plus longtemps que ton espèce."],
      ["ilan", "Je sens le goût."],
      ["algol", "Moi aussi."],
    ],
  },
  soothe: {
    name: "Apaiser",
    text: "Tu gagnes le Voile de Bételgeuse : chaque constellation de quatre marques ou plus absorbe un tir. Si tu as déjà dévoré, l'emprise recule un peu.",
    again: "L'emprise d'Algol recule d'un cran, pour toujours. Tu ne gagnes rien d'autre.",
    after: [
      ["nova", "Tu as entendu ? Elle a dit merci."],
      ["ilan", "Elle a dit ton nom."],
      ["algol", "Tu viens de laisser refroidir un festin."],
    ],
  },
};

/** Words of Algol during a fight, chosen when something happens. */
export const WHISPERS = {
  hurt: ["C'est ma peau aussi.", "Encore un os. J'en ai d'autres. Toi non.", "Tu saignes. Je goûte."],
  last: ["Il ne reste qu'un battement.", "Laisse-moi faire. Juste une minute."],
  grip: ["Je me sens à l'étroit.", "Ta main tremble. Ce n'est plus toi.", "Bientôt."],
  seized: ["À moi."],
  freed: ["Tu me dois une vie."],
  syzygy: ["Là. Exactement là.", "Oui.", "Alignés."],
  medusa: ["Regardez-moi."],
  eclipse: ["Il n'y a plus de ciel. Il n'y a que moi."],
};

/** After a defeat. */
export const DEFEAT = [
  "Algol t'a ramené. Elle ne fait rien gratuitement.",
  "Ton coeur s'est arrêté onze secondes. Elle l'a remis en marche.",
  "Tu te réveilles dans la coque. Elle a gardé le meilleur morceau.",
];

/** Names of the nights: real stars, in the order they fall. */
export const NIGHTS = ["Bételgeuse", "Antarès", "Mira", "Êta de la Carène", "VY du Grand Chien"];
