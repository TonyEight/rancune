/** Everything that is said outside the places of a night: prologue, stars, endings, voices of the fight. */

/** Names shown above the lines. */
export const NAMES = {
  ilan: "Ilan Vesper",
  algol: "Algol",
  dorn: "Capella Dorn",
  suri: "Suri Kanté",
  nova: "Nova Vesper",
  josue: "Josué",
};

/** Before the very first flight. */
export const PROLOGUE = [
  [null, "Une étoile met des millions d'années à mourir. Elle a le temps d'en vouloir à quelqu'un."],
  [null, "Sa haine arrive avant la nuit. C'est ce que disent les Veilleurs, et ils sont les seuls à voler."],
  [null, "Il y a deux ans, la ville de Port-Sel a été évacuée. Cent une personnes sur le quai. Un bac, soixante places."],
  ["dorn", "Ilan Vesper. Secouriste. C'est vous qui chargiez le bac."],
  ["ilan", "Oui."],
  ["dorn", "Qu'avez-vous dit aux quarante et un autres ?"],
  ["ilan", "Que le suivant arrivait."],
  ["dorn", "Et il arrivait ?"],
  ["ilan", "Donnez-moi la page."],
  ["dorn", "Votre soeur a signé la même, ce soir-là. Elle avait une place. Elle n'est pas montée."],
  ["algol", "Un oeil. Pour commencer."],
  ["ilan", "Prends-le."],
  ["algol", "Tu n'as pas répondu à la dame."],
];

/**
 * The dead of the quay, found one by one. Their names are what the whole story is about: with enough of
 * them, the last night can end otherwise.
 */
export const VOICES = {
  arnoux: ["Paul Arnoux, 44 ans", "Ticket soixante et un. Il avait dit à sa femme de monter sans lui."],
  serac: ["Martin Sérac, 31 ans", "Interne. Il avait gardé sa blouse pour qu'on le trouve facilement."],
  pinel: ["Georges Pinel, 63 ans", "Gardien du phare. Il avait laissé la lampe allumée."],
  ferrer: ["Nadia Ferrer, 36 ans", "Elle avait poussé quelqu'un. Elle avait demandé pardon."],
  marchal: ["Hugo et Théo Marchal, 16 ans", "Chacun voulait que l'autre prenne la place. Personne ne l'a prise."],
  talbot: ["Irène Talbot, 70 ans", "Elle comptait à voix haute pour calmer les petits."],
  awa: ["Awa Kanté, 57 ans", "Couturière. Elle disait que sa fille était à la clinique, et qu'elle l'attendait."],
  delmas: ["Rose Delmas, 28 ans", "Institutrice. Elle avait fait l'appel deux fois."],
  roch: ["Lina Roch, 9 ans", "Elle voulait voir la ville depuis la mer."],
  bel: ["Sofiane Bel, 52 ans", "Pilote du bac. Il avait fait demi-tour."],
  castan: ["Émile Castan, 81 ans", "Il trouvait que le quai était beau, la nuit."],
  oriol: ["Jeanne Oriol, 23 ans", "Elle avait chanté jusqu'à deux heures du matin."],
};

/** Voices needed to call the roll at the end. */
export const VOICES_NEEDED = 9;

/** What is said in front of each star: before the fight, once it is beaten, then after each choice. */
export const STARS_SAY = {
  betelgeuse: {
    of: "Ceux qui ont attendu",
    before: [
      ["algol", "Bételgeuse. Elle a craché un morceau d'elle-même, il y a quelques années. Tout le monde a cru qu'elle mourait."],
      [null, "Dans le feu, on entend des gens. Ils ne crient pas. Ils regardent l'heure."],
      ["ilan", "Ce sont eux ?"],
      ["algol", "Ceux qui ont attendu. Tu leur avais dit d'attendre."],
    ],
    beaten: [
      ["algol", "Elle est ouverte. Mange-la. Ils ne regarderont plus l'heure."],
      ["suri", "Ou laisse-les finir leur phrase. Je ne sais pas ce que ça te coûte."],
    ],
    devour: [
      ["algol", "Quatorze. Ils avaient un goût de café froid."],
      ["ilan", "Quatorze quoi ?"],
      ["algol", "Tu sais compter."],
    ],
    soothe: [
      [null, "Une voix d'homme, très calme : 'C'est bon, ils arrivent. J'entends le moteur.'"],
      [null, "Puis plus rien."],
      ["ilan", "Il n'y avait pas de moteur."],
    ],
  },
  antares: {
    of: "Ceux qui ont poussé",
    before: [
      ["algol", "Antarès. Son nom veut dire rivale de Mars. Elle n'a jamais demandé à être la rivale de personne."],
      ["algol", "À côté d'elle, il y en a une petite, verte. On l'oublie toujours. Regarde mieux."],
      [null, "On entend des gens qui se poussent. Une femme qui tombe. Quelqu'un qui passe par-dessus."],
    ],
    beaten: [
      ["algol", "Des égoïstes. Ça se mange sans remords."],
      ["suri", "Ils avaient peur. C'est tout ce que j'entends."],
    ],
    devour: [
      ["algol", "L'un d'eux avait frappé une femme pour sa place. Tu ne sauras jamais qu'il le regrettait."],
      ["ilan", "Tu viens de me le dire."],
      ["algol", "Oui. Je voulais que tu le gardes."],
    ],
    soothe: [
      [null, "'Pardon. Pardon, madame. Passez. Passez devant.'"],
      [null, "Il le répète depuis deux ans."],
      ["ilan", "Elle n'est pas passée non plus."],
    ],
  },
  mira: {
    of: "Ceux qu'on a oubliés",
    before: [
      ["algol", "Mira. L'étonnante. Ils ont mis longtemps à comprendre qu'elle ne mourait pas. Elle s'éteint, puis elle revient."],
      [null, "Pour une fois, on n'entend rien."],
      ["suri", "C'est pire. Elle attend qu'on dise un nom.", "awa"],
      ["suri", "C'est pire. On dirait quelqu'un qui cherche un mot.", "!awa"],
    ],
    beaten: [
      ["algol", "Rien à entendre, rien à regretter. Mange."],
      ["nova", "Ilan. Ceux-là, si tu les avales, plus personne ne les retrouvera."],
    ],
    devour: [
      ["algol", "Treize. Ils n'ont fait aucun bruit."],
      ["suri", "J'ai rangé la deuxième assiette. Je ne sais plus pourquoi je la sortais.", "!awa"],
      ["suri", "Je l'ai encore. Awa. Je l'avais écrit sur mon bras, au cas où.", "awa"],
    ],
    soothe: [
      [null, "'Tu rentres tard ? Je te laisse une assiette.'"],
      ["suri", "C'est elle.", "awa"],
      ["suri", "Qui a parlé ? Je connais cette voix. Ilan, je connais cette voix.", "!awa"],
    ],
  },
  capella: {
    of: "Ceux qui ont décidé",
    before: [
      ["dorn", "Quatre soleils qui se font passer pour un seul. Je l'ai choisie pour ça. On ne sait jamais lequel a décidé."],
      ["algol", "Elle pèse. Un côté, puis l'autre. Le milieu n'existe pas."],
      [null, "'J'ai fait au mieux', disent les voix. Toutes ensemble, comme une prière."],
    ],
    beaten: [
      ["algol", "C'est elle qui tient les comptes. Mange, et il n'y a plus de comptes."],
      ["dorn", "Elle est la seule à savoir comment je m'appelais. Faites ce que vous voulez de cette information."],
    ],
    devour: [
      ["algol", "Plus de livre. Plus de dette. Tu devrais te sentir léger."],
      ["dorn", "Excusez-moi. Qu'est-ce que je faisais dans cette pièce ?"],
    ],
    soothe: [
      ["dorn", "Elle vient de dire mon prénom."],
      ["dorn", "Hélène. Je m'appelais Hélène."],
      ["ilan", "Et les autres ? Vous vous souvenez des autres ?"],
      ["dorn", "Oui. C'est bien ce que je craignais."],
    ],
  },
  algol: {
    of: "Celle qui a regardé",
    before: [
      ["algol", "J'avais une soeur. Elle était bien plus grande que moi."],
      ["algol", "Je lui ai pris ce qu'elle avait, un peu chaque jour. Elle n'a rien dit. C'est moi qu'on voit, maintenant."],
      ["algol", "Quand on croit que je cligne, c'est elle qui passe devant. Toi, tu ferais quoi, à ma place ?"],
      ["ilan", "Je le dirais.", "confessed"],
      ["ilan", "Je dirais que tout va bien.", "!confessed"],
      ["nova", "Je suis là. Vole.", "novaAlly"],
    ],
    beaten: [
      ["algol", "Voilà. Je suis ouverte. Tu vois tout ce que j'ai vu."],
      ["algol", "Le jour peut se lever. Il faut seulement que quelqu'un paie. C'est toujours comme ça que ça marche, non ?"],
    ],
  },
};

/** The two ways to finish a star. Each one is final. */
export const VERDICTS = {
  devour: {
    name: "Dévorer",
    text: "Tu prends sa force. L'emprise d'Algol part de plus haut pour toujours, et un nom s'efface de ton carnet.",
  },
  soothe: { name: "Apaiser", text: "Tu l'écoutes jusqu'au bout. L'emprise d'Algol recule un peu, pour toujours." },
};

/** The four ends. need: what the save must hold. lack: what is said when it does not. */
export const ENDINGS = {
  dawn: {
    name: "Rendre le jour",
    text: "Tu donnes à Algol tous les noms que tu connais. Le matin se lève, et plus personne ne sait ce qu'il a coûté. Toi non plus.",
    lines: [
      ["algol", "Tous ?"],
      ["ilan", "Tous."],
      [null, "Le soleil se lève sur Port-Sel. Les gens rentrent. Ils trouvent des valises sur le quai et se demandent à qui elles sont."],
      [null, "Tu tiens le livre, maintenant. Tu l'ouvres chaque soir, et chaque matin tu ne sais plus pourquoi tu as pleuré.", "heir"],
      [null, "Le soir, tu mets deux assiettes. Tu en ranges une."],
      ["suri", "On se connaît ?"],
      [null, "Tu réponds que non. Tu le crois."],
    ],
  },
  night: {
    name: "Laisser parler",
    text: "Tu laisses l'oeil d'Algol ouvert. Chacun entend ce que ses morts avaient à lui dire. Le jour ne reviendra pas.",
    lines: [
      ["algol", "Ils vont te détester."],
      ["ilan", "Ils auront raison. Ils sauront pourquoi."],
      [null, "La nuit reste. On s'habitue. On met des lampes."],
      [null, "Dans chaque maison, quelqu'un parle tout bas à quelqu'un qui n'est plus là, et quelqu'un répond."],
      ["suri", "Elle me demande si je mange. Tous les soirs. Je ne sais pas si je dois te remercier.", "awa"],
      ["suri", "Il y a une femme qui me parle. Elle dit qu'elle est ma mère. Tu le savais ?", "!awa"],
      ["josue", "Moi, je n'ai rien entendu. C'est normal. Moi, j'ai été entendu."],
    ],
  },
  pay: {
    name: "Prendre sa place",
    text: "Algol s'éteint, libre. Il faut quelqu'un pour tenir la nuit. Tu restes là-haut.",
    lines: [
      ["algol", "Tu fais encore monter quelqu'un avant toi."],
      ["ilan", "Cette fois, je sais qu'il n'y a pas de suivant."],
      [null, "Une étoile de plus, que personne n'avait notée. Elle cligne à intervalles réguliers."],
      ["nova", "Imbécile. Tu n'as jamais su rester sur un quai.", "nova>=2"],
      ["nova", "Je ne lui avais pas demandé ça. Personne ne lui avait demandé ça.", "nova<2"],
      [null, "Certains soirs, elle la regarde. Certains soirs, elle ferme les volets."],
    ],
  },
  roll: {
    name: "Faire l'appel",
    text: "Tu lis les noms, à voix haute, sans en sauter un. Tu dis ce que tu leur as fait.",
    need: "roll",
    lack: "Il te manque des noms, ou d'avoir déjà dit la vérité à quelqu'un.",
    lines: [
      ["ilan", "Irène Talbot. Émile Castan. Rose Delmas."],
      ["ilan", "Il n'y avait pas de second bac. Je le savais. Je vous ai menti parce que c'était plus facile pour moi."],
      [null, "Personne ne crie. Au bout d'un moment, quelqu'un répond : 'Présente.'"],
      [null, "Puis un autre. Quarante et une fois."],
      ["algol", "C'était donc ça. Il suffisait de le dire."],
      [null, "Elle ferme l'oeil toute seule. Le matin qui vient est un matin ordinaire."],
      ["suri", "Je ne te pardonne pas."],
      [null, "Elle est restée jusqu'à la fin de la liste."],
      ["nova", "Viens. La lumière du couloir est allumée.", "nova>=1"],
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
  credit: ["Je t'avance le reste.", "Tu signes sans lire, maintenant."],
  lost: ["Celui-là, tu ne l'as pas attrapé.", "Quarante-deux."],
  saved: ["Il est lourd, pour un mort.", "Tu ne peux pas tous les porter. Mais continue."],
  trance: ["Plus vite.", "Voilà. Ne pense plus."],
  regard: ["Regarde-moi. Tout le monde finit par me regarder."],
};

/** After a defeat. */
export const DEFEAT = [
  "Algol t'a ramené. Elle ne fait rien gratuitement.",
  "Ton coeur s'est arrêté onze secondes. Elle l'a remis en marche.",
  "Tu te réveilles dans la coque. Elle a gardé le meilleur morceau.",
];
