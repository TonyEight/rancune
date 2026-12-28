/** Everything that is said outside the places of a night: prologue, stars, endings, voices of the fight. */

/** Names shown above the lines. */
export const NAMES = {
  ilan: "Ilan Vesper",
  algol: "Algol",
  dorn: "Capella Dorn",
  suri: "Suri Kanté",
  nova: "Nova Vesper",
  josue: "Josué",
  awa: "Awa Kanté",
  child: "Une enfant",
  lou: "Lou Vesper",
};

/**
 * The beginning, told in pieces between the moments when the player flies. recap: what is shown to whoever skips it.
 *
 * In order: before the first flight, after it, on the quay once its fight is won, then on the way to the next place.
 */
export const PROLOGUE = [
  {
    lines: [
      [null, "Port-Sel était une ville au bord de l'eau. Il y a deux ans, une étoile est tombée vers elle, et on l'a vidée en une nuit."],
      [null, "Là où une étoile touche le sol, il ne reste rien. Celle-là s'est arrêtée juste avant. Personne ne sait pourquoi."],
      [null, "La ville est restée vide. Ce soir, un homme descend sur le quai, seul."],
      [
        "ilan tired",
        "Je m'appelle Ilan Vesper. J'étais secouriste, dans ce port. Cette nuit-là, je faisais monter les gens dans le dernier bac.",
      ],
      ["ilan sad", "Ma soeur Nova est restée ici. Je viens la chercher."],
      [
        "dorn hard",
        "Commandante Dorn. La ville est fermée, Vesper. Seuls les Veilleurs y entrent : ils arrêtent les étoiles en plein ciel.",
      ],
      ["ilan hard", "Alors je deviens Veilleur."],
      ["dorn doubt", "Ça se signe avec une étoile encore en vie. Elle vous prête sa force. Vous lui cédez un morceau de vous."],
      [
        null,
        "Sur le toit de la tour, on éteint les lampes et on attend. Une petite étoile finit par descendre. Au milieu, il y a un oeil.",
      ],
      ["algol", "Bonsoir, Ilan. Je m'appelle Algol. De là-haut, je ne fais que regarder. Et c'est toi que je regarde, depuis longtemps."],
      ["ilan doubt", "Qu'est-ce que tu veux ?"],
      ["algol", "Un oeil, pour commencer. En échange, je serai ton vaisseau, ton arme, et la voix dans ta tête."],
      ["ilan", "Prends-le."],
    ],
    recap:
      "Il y a deux ans, une étoile a fait vider Port-Sel en une nuit, et Nova, la soeur d'Ilan, n'en est jamais partie. Pour entrer dans la ville fermée et la chercher, Ilan cède un oeil à une petite étoile, Algol, qui devient son vaisseau.",
  },
  {
    lines: [
      ["algol", "Voilà, tu voles. Et ton oeil est à moi. Tu n'as rien senti ?"],
      ["ilan doubt", "Non. Pourquoi m'avoir choisi, moi ?"],
      ["algol", "Tu dors mal, depuis deux ans. Je voulais voir ça de près."],
      ["algol", "Tu me diras, plus tard, s'il te manque autre chose."],
    ],
    recap:
      "Algol a choisi Ilan parce qu'il dort mal depuis deux ans. Elle le prévient : en plus de son oeil, il lui manquera peut-être autre chose.",
  },
  {
    lines: [
      [
        "dorn hard",
        "Dorn, à la radio. Ce quai, vous le connaissez, Vesper. C'est ici que vous chargiez le bac. Rappelez-moi les chiffres.",
      ],
      ["ilan tired", "Cent une personnes. Un seul bac. Soixante places."],
      ["dorn hard", "Et aux quarante et une autres, vous avez dit quoi ?"],
      ["ilan tired", "Que le suivant arrivait."],
      ["dorn hard", "Il n'y avait pas de suivant. Je vous l'avais dit moi-même, sur cette fréquence."],
      ["ilan sad", "Je sais."],
    ],
    recap:
      "La nuit où l'on a vidé la ville, Ilan avait soixante places pour cent une personnes. Aux quarante et une autres, il a dit que le suivant arrivait, alors que Dorn lui avait assuré le contraire.",
  },
  {
    lines: [
      ["dorn", "Vos quarante et un du quai, on ne les a jamais retrouvés. Aucun."],
      ["dorn tired", "Votre soeur avait une place sur ce bac. Elle n'est pas montée."],
      ["dorn hard", "Elle a signé chez nous, la même nuit. Et elle ne répond plus."],
      ["ilan sad", "C'est pour elle que je suis là."],
    ],
    recap:
      "Les quarante et un du quai n'ont jamais été retrouvés. Nova avait une place et n'est pas montée : elle a signé la même nuit, et elle ne répond plus.",
  },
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
  mercier: ["Louis Mercier, 58 ans", "Guichetier. Il s'était vendu un billet à lui-même, puis il l'avait donné."],
  petit: ["Samuel Petit, 12 ans", "Il avait des jumelles. Il a vu le bac revenir avant tout le monde."],
  benali: ["Yasmine Benali, 39 ans", "Elle avait étiqueté les sacs de tout le monde, pour que rien ne se perde."],
  ruiz: ["Tomas Ruiz, 47 ans", "Il ne savait pas nager. Il n'a rien dit, pour ne pas gêner."],
  odru: ["Claire Odru, 66 ans", "Elle avait gardé une bougie dans sa poche, pour les petits."],
  caron: ["Victor Caron, 34 ans", "Il racontait des histoires drôles. La dernière n'a pas de fin."],
};

/** Voices needed to call the roll at the end. */
export const VOICES_NEEDED = 12;

/**
 * What the player knows, in plain words, in the order it is learned. when: condition of the fact. The notebook
 * shows the whole list, and each new night begins with the last ones.
 */
export const FACTS = [
  { when: "night<6", text: "Cinq étoiles vont tomber sur Port-Sel, une par nuit. Tu as signé avec Algol pour les arrêter." },
  { when: "told>=3", text: "Il y a deux ans, tu chargeais le bac de Port-Sel : soixante places pour cent une personnes." },
  { when: "told>=3", text: "Aux quarante et une autres, tu as dit qu'un second bac arrivait. Tu croyais que c'était faux." },
  { when: "told>=4", text: "Ta soeur Nova avait une place. Elle n'est pas montée. Depuis, elle a disparu." },
  { when: "1.lighthouse", text: "Dorn t'avait prévenu par radio à 23 h 40. Le gardien du phare l'a écrit." },
  { when: "1.pier", text: "Les plus grosses rancunes s'appellent des Mains. Elles gardent des objets de cette nuit-là." },
  { when: "stub", text: "On a donné cent deux billets, pour cent une personnes dans ton souvenir." },
  { when: "seat", text: "Il y a un siège d'enfant dans ta voiture. Tu ne sais pas à qui il est." },
  { when: "josue", text: "Un seul homme du quai est en vie : Josué. Il a nagé." },
  { when: "2.tower", text: "Une étoile s'arrête aussi si on lui donne un nom. Tout le monde oublie alors la personne, et elle disparaît." },
  { when: "2.tower|2.register", text: "Dorn a donné à une étoile les noms des quarante et un du quai, pour sauver neuf mille personnes." },
  { when: "2.dinner|1.clinic|2.cranes", text: "Suri a oublié quelqu'un. Une femme qui a ses mains." },
  { when: "hand|3.playground", text: "Il y avait une enfant avec toi, cette nuit-là. Son nom a été effacé." },
  { when: "3.archives", text: "La femme que Suri a oubliée est sa mère, Awa. Elle était sur le quai. Tu lui as parlé." },
  { when: "3.ferry", text: "Nova est vivante. Elle est restée sur le quai parce que tu mentais." },
  { when: "3.ferry|3.islet|4.tapes", text: "Le second bac est venu. Son pilote t'avait cru, il a fait demi-tour." },
  { when: "3.islet|4.tapes", text: "À quatre heures dix, il voyait les gens du quai. À quatre heures douze, il n'y avait plus personne." },
  { when: "4.tapes", text: "Dorn a effacé leurs noms à quatre heures onze. Il manquait une minute pour que ton mensonge soit vrai." },
  { when: "4.radio", text: "Algol a vidé sa propre soeur. Elle cherche quelqu'un qui ait sacrifié les siens, comme elle." },
  { when: "4.camp", text: "De l'autre côté de l'eau, une enfant attend chaque matin. Le lendemain, tout le monde l'a oubliée." },
  { when: "5.bedroom", text: "En signant, tu as donné à Algol un prénom, et tu as oublié l'avoir fait." },
  { when: "lou", text: "Lou est ta fille. Elle est montée avec le billet de Nova. Elle est en vie, et personne ne la retient." },
  { when: "night>=6", text: "Algol n'est pas tombée. Elle a refermé l'oeil sur toi." },
  { when: "night>=7", text: "Tu es sur le quai, la nuit du bac. Vesper est la dernière étoile. Elle porte ton nom." },
];

/** What remains to be understood. until: condition that answers the question. */
export const QUESTIONS = [
  { until: "told>=3", text: "Qui sont les quarante et une personnes restées sur le quai ?" },
  { when: "told>=3", until: "2.tower|2.register", text: "Pourquoi personne ne se souvient-il des quarante et un ?" },
  { until: "3.ferry", text: "Où est Nova ?" },
  { when: "1.clinic|2.dinner|2.cranes", until: "3.archives", text: "Qui est la femme que Suri a oubliée ?" },
  { when: "3.ferry|3.islet", until: "4.tapes", text: "Pourquoi le quai était-il vide quand le bac est revenu ?" },
  { when: "stub|seat|hand|asked|3.playground|3.chapel|4.camp|1.tank", until: "lou", text: "Qui est la cent deuxième personne ?" },
  { when: "night>=4", until: "night>=6", text: "Que veut vraiment Algol ?" },
  { when: "night>=6", until: "night>=7", text: "Comment sort-on de cet endroit ?" },
  { when: "margin|child", until: "night>=99", text: "Qui raconte cette histoire ?" },
];

/** What is said in front of each star: before the fight, once it is beaten, then after each choice. */
export const STARS_SAY = {
  betelgeuse: {
    of: "Ceux qui ont attendu",
    before: [
      ["algol", "La voilà. Bételgeuse. Elle se nourrit de rancunes, comme toutes les étoiles qui tombent."],
      [null, "Dans le feu, on entend des gens. Ils ne crient pas. Ils se demandent l'heure."],
      ["ilan doubt", "Ce sont eux ? Ceux du quai ?"],
      ["algol", "Une partie. Ceux qui ont attendu bien sagement. Tu leur avais dit d'attendre."],
    ],
    beaten: [
      [null, "L'étoile est ouverte. Les voix sont toujours là, tout près."],
      ["algol", "Si je la mange, tu seras plus fort, et eux se tairont pour toujours. Tu perdras aussi un nom de ton carnet."],
      ["suri tender", "Ou alors tu les laisses finir leur phrase. Je ne sais pas ce que ça te coûte."],
    ],
    devour: [
      ["algol", "Quatorze. Ils avaient un goût de café froid."],
      ["ilan fear", "Quatorze quoi ?"],
      ["algol", "Quatorze personnes, Ilan. Tu sais compter. Il en reste vingt-sept."],
    ],
    soothe: [
      [null, "Une voix d'homme, très calme : 'C'est bon, il arrive. J'entends le moteur.'"],
      [null, "Puis plus rien. Ils se sont endormis."],
      ["ilan shock", "Il n'y avait pas de moteur. Il n'y avait pas de second bac."],
      ["suri doubt", "Lui, il l'a entendu."],
    ],
  },
  antares: {
    of: "Ceux qui ont poussé",
    before: [
      ["algol", "Antarès. Celle-ci s'est nourrie de la peur : les gens qui se sont battus pour monter."],
      [null, "On entend des pas, des coups d'épaule. Une femme qui tombe. Quelqu'un qui passe par-dessus."],
      ["ilan sad", "J'aurais dû les arrêter."],
      ["algol", "Tu regardais ailleurs. Je sais, j'ai vu."],
    ],
    beaten: [
      ["algol", "Des égoïstes. Ça se mange sans remords."],
      ["suri tender", "Ils avaient peur. C'est tout ce que j'entends."],
    ],
    devour: [
      ["algol", "L'un d'eux avait frappé une femme pour prendre sa place. Il le regrettait. Plus personne ne le saura."],
      ["ilan doubt", "Tu viens de me le dire."],
      ["algol", "Oui. Je voulais que tu le gardes."],
    ],
    soothe: [
      [null, "'Pardon. Pardon, madame. Passez. Passez devant.'"],
      [null, "Il le répète depuis deux ans. Ce soir, quelqu'un lui répond : 'Ce n'est rien, monsieur.'"],
      ["ilan sad", "Aucun des deux n'est monté."],
    ],
  },
  mira: {
    of: "Ceux qu'on a oubliés",
    before: [
      ["algol", "Mira. Elle s'éteint, on l'oublie, puis elle revient. Elle s'est nourrie des noms que Dorn a donnés."],
      [null, "Pour une fois, on n'entend rien du tout."],
      ["suri fear", "C'est pire. Elle attend qu'on dise un nom.", "awa"],
      ["suri fear", "C'est pire. On dirait quelqu'un qui cherche un mot.", "!awa"],
    ],
    beaten: [
      ["algol", "Rien à entendre, rien à regretter. Laisse-moi manger."],
      ["nova fear", "Ilan. Ceux-là, si tu les avales, plus personne ne les retrouvera. Jamais."],
    ],
    devour: [
      ["algol", "Treize. Ils n'ont fait aucun bruit."],
      ["suri sad", "J'ai rangé la deuxième assiette. Je ne sais plus pourquoi je la sortais.", "!awa"],
      ["suri", "J'ai encore son nom. Awa. Je l'avais écrit sur mon bras, au cas où.", "awa"],
    ],
    soothe: [
      [null, "'Tu rentres tard, ma fille ? Je te laisse une assiette.'"],
      ["suri grief", "C'est elle. C'est maman.", "awa"],
      ["suri fear", "Qui a parlé ? Je connais cette voix. Ilan, dis-moi qui c'est.", "!awa"],
    ],
  },
  capella: {
    of: "Ceux qui ont décidé",
    before: [
      ["dorn wry", "Capella. Mon étoile. Quatre soleils qui se font passer pour un seul : on ne sait jamais lequel a décidé."],
      ["dorn tired", "Elle tient mes comptes. Tous les noms que j'ai donnés en trente ans sont dans ce feu."],
      ["algol", "Attention, elle pèse. Un côté du ciel, puis l'autre. Le milieu ne dure jamais longtemps."],
      [null, "'J'ai fait au mieux', disent les voix. Toutes ensemble, comme une prière."],
    ],
    beaten: [
      ["algol", "Mange, et il n'y a plus de comptes. Ni les siens, ni les tiens."],
      ["dorn wry", "Elle est la seule à savoir encore comment je m'appelais. Faites ce que vous voulez de cette information."],
    ],
    devour: [
      ["algol", "Plus de livre. Plus de dette. Tu devrais te sentir léger."],
      ["dorn tired", "Excusez-moi. Je ne sais plus ce que je faisais dans cette pièce. Est-ce que nous nous connaissons ?"],
    ],
    soothe: [
      ["dorn shock", "Elle vient de dire mon prénom. Hélène. Je m'appelais Hélène."],
      ["ilan doubt", "Et les autres ? Ceux que vous avez donnés ?"],
      ["dorn grief", "Tous. Je me souviens de tous. C'est bien ce que je craignais."],
    ],
  },
  algol: {
    of: "Celle qui a regardé",
    before: [
      ["algol", "On y est. Tu vas te battre contre moi, dans un vaisseau qui est aussi moi. J'essaierai de ne pas tricher."],
      ["ilan sad", "Pourquoi m'avoir aidé, pendant quatre nuits ?"],
      ["algol", "J'avais une soeur. Bien plus grande que moi. Je lui ai pris ce qu'elle avait, un peu chaque jour. Elle n'a rien dit."],
      ["algol", "Je cherchais quelqu'un qui ait fait pareil. Pour lui demander comment il dort."],
      ["ilan away", "Il le dit. À voix haute. C'est tout ce que j'ai trouvé.", "confessed"],
      ["ilan shock", "Il ne dort pas.", "!confessed"],
      ["nova tender", "Je suis là, Ilan. Vole.", "novaAlly"],
    ],
    beaten: [
      [null, "L'oeil d'Algol tremble. Au bord de la mer, une ligne claire apparaît."],
      ["algol", "Voilà. Tu as gagné. Tu les as toutes arrêtées."],
      ["ilan doubt", "C'est fini ?"],
      ["algol", "Tu es fatigué. Ça se voit d'ici. Ferme les yeux, Ilan. Le jour se lève."],
    ],
  },
  sol: {
    of: "Le soleil d'Algol",
    before: [
      ["algol", "Tu as trouvé la sortie de la ville, alors. J'espérais que tu te plairais ici."],
      ["ilan doubt", "Ce soleil n'a pas bougé de la journée."],
      ["algol", "Il est peint. C'est ma paupière. Derrière, il fait nuit, et l'histoire n'est pas finie."],
      ["nova grief", "Ne le casse pas. S'il te plaît. On est bien, là.", "!met"],
      ["child smile", "Vas-y. J'attends de l'autre côté.", "met"],
    ],
    beaten: [
      [null, "Le soleil se fend. Derrière, il pleut. Awa pose sa cuillère et te regarde partir."],
      ["awa sad", "Allez-y, monsieur Vesper. On sait bien qu'on n'est pas vrais. Dites seulement nos noms à quelqu'un."],
      ["algol", "Je ne peux pas te rendre dehors comme ça. La seule porte, c'est ce que j'ai vu en premier. Le quai."],
    ],
  },
  vesper: {
    of: "Celle qui arrive avant la nuit",
    before: [
      [null, "Une lumière se lève sur la mer, avant toutes les autres. Très blanche. Très calme."],
      ["ilan doubt", "Ce n'est pas une des cinq."],
      ["algol", "Non. Celle-là, on l'appelle l'étoile du soir. Son vrai nom, c'est Vesper."],
      ["ilan sad", "C'est le mien."],
      ["algol", "Les étoiles meurent, et leur haine arrive avant la nuit. Tu croyais que ça parlait de nous ?"],
      [
        "algol",
        "C'est la tienne, Ilan. Toute la haine que tu as pour l'homme au gilet orange. Elle connaît tes rites. Elle connaît tout de toi.",
      ],
      ["lou tender", "Papa ? C'est pas toi le monstre. C'est elle.", "lou"],
    ],
    beaten: [
      [null, "Vesper ne tombe pas. Elle descend doucement, jusqu'à la hauteur du quai, et elle attend."],
      ["algol", "Tu es le premier à venir jusqu'ici. D'habitude, ils restent à table."],
      ["algol", "Je peux encore changer une chose à cette nuit. Une seule. Il faut que quelqu'un paie, c'est la règle, et tu la connais."],
      ["ilan away", "Laisse-moi réfléchir."],
      ["algol", "Prends ton temps. Il est quatre heures onze."],
    ],
  },
};

/** The false ending: what the screen says once Algol seems beaten, then on the title the next time. */
export const FALSE_END = {
  name: "Le jour se lève",
  text: [
    "Les cinq étoiles sont arrêtées. Les neuf mille sont sauves. Port-Sel rouvrira au printemps.",
    "Ilan Vesper est rentré chez lui. Il a dormi onze heures.",
    "Merci d'avoir joué.",
  ],
  title: "Il fait jour. Tout va bien.",
};

/** The two ways to finish a star. Each one is final. */
export const VERDICTS = {
  devour: {
    name: "Dévorer",
    text: "Tu prends sa force. L'emprise d'Algol part de plus haut pour toujours, et un nom s'efface de ton carnet.",
  },
  soothe: { name: "Apaiser", text: "Tu l'écoutes jusqu'au bout. L'emprise d'Algol recule un peu, pour toujours." },
};

/**
 * The ten ends. need: what the save must hold. lack: what is said when it does not. lines: what happens.
 * last: closing words of the book, by the one who has been telling the story.
 */
export const ENDINGS = {
  dawn: {
    name: "Rendre le jour",
    text: "Tu donnes à Algol tous les noms de ton carnet. Le matin se lève, et plus personne ne sait ce qu'il a coûté. Toi non plus.",
    lines: [
      ["algol", "Tous ?"],
      ["ilan hard", "Tous. Qu'on n'en parle plus."],
      [null, "Le soleil se lève sur Port-Sel, un vrai. Les gens rentrent. Ils trouvent des valises sur le quai. À qui sont-elles ?"],
      ["suri away", "Excusez-moi. On se connaît ?"],
      ["ilan", "Non. Je ne crois pas."],
      [null, "Le soir, tu mets deux assiettes. Tu en ranges une. Tu ne sais pas pourquoi."],
    ],
    last: "Je suis passée devant ta porte. Tu m'as dit bonjour, poliment. J'ai tout écrit, pour que quelqu'un le sache.",
  },
  night: {
    name: "Laisser parler",
    text: "Tu laisses l'oeil d'Algol ouvert. Chacun entend ce que ses morts avaient à lui dire. Le jour ne reviendra pas.",
    lines: [
      ["algol", "Ils vont te détester."],
      ["ilan angry", "Ils auront raison. Au moins, ils sauront pourquoi."],
      [null, "La nuit reste. On s'habitue. On met des lampes."],
      [null, "Dans chaque maison, quelqu'un parle tout bas à quelqu'un qui n'est plus là. Et quelqu'un répond."],
      ["suri tender", "Elle me demande si je mange. Tous les soirs. Je ne sais pas si je dois te remercier.", "awa"],
      ["suri doubt", "Il y a une femme qui me parle. Elle dit qu'elle est ma mère. Tu le savais ?", "!awa"],
      ["josue sad", "Moi, je n'ai rien entendu de nouveau. Je les entendais déjà.", "josue"],
    ],
    last: "La nuit, tout le monde se souvient de moi. Ça m'arrange. Mais j'aimais bien le matin.",
  },
  pay: {
    name: "Prendre sa place",
    text: "Algol s'en va, libre. Il faut quelqu'un pour retenir les étoiles. Tu restes là-haut, pour toujours.",
    lines: [
      ["algol", "Tu fais encore monter quelqu'un avant toi."],
      ["ilan sad", "Cette fois, je sais qu'il n'y a pas de suivant."],
      [null, "Une étoile de plus, que personne n'avait notée. Elle cligne à intervalles réguliers. Trois coups, une pause."],
      ["nova angry", "Imbécile. Tu n'as jamais su rester sur un quai.", "nova>=2"],
      ["nova angry", "Je ne lui avais pas demandé ça. Personne ne lui avait demandé ça.", "nova<2"],
    ],
    last: "Trois coups, une pause. Je suis là. C'est moi qui te l'avais appris. Je réponds avec la lampe de la cuisine.",
  },
  roll: {
    name: "Faire l'appel",
    text: "Tu lis les noms à voix haute, sans en sauter un. Tu dis ce que tu leur as fait, et tu écoutes ce qu'ils répondent.",
    need: "roll",
    lack: "Il te faut douze noms dans ton carnet, et avoir déjà dit la vérité à quelqu'un.",
    lines: [
      ["ilan tender", "Irène Talbot. Émile Castan. Rose Delmas."],
      [
        "ilan sad",
        "Je vous ai dit que le suivant arrivait. Je pensais que c'était faux. Je l'ai dit parce que c'était plus facile pour moi.",
      ],
      ["ilan sad", "Il est venu. Vous aviez raison de l'attendre. C'est moi qui avais tort de ne pas y croire.", "3.ferry|tape|3.islet"],
      [null, "Personne ne crie. Au bout d'un moment, quelqu'un répond : 'Présente.' Puis un autre. Quarante et une fois."],
      ["algol", "C'était donc ça. Il suffisait de le dire."],
      [null, "Elle ferme l'oeil toute seule. Le matin qui vient est un matin ordinaire."],
      ["suri tired", "Je ne te pardonne pas."],
      [null, "Elle est restée jusqu'à la fin de la liste."],
    ],
    last: "À la fin de la liste, tu as attendu un peu. J'ai cru que tu allais dire mon nom. J'ai répondu quand même.",
  },
  stay: {
    name: "Rester à table",
    text: "Tu t'assieds sur la septième chaise. Il fera toujours jour.",
    lines: [
      ["awa smile", "Eh bien voilà. Je vous sers ?"],
      [null, "Tu dis oui. La soupe est chaude. Dehors, le soleil ne bouge pas."],
      ["nova smile", "Tu souris. Ça faisait longtemps."],
      ["algol", "Dors, Ilan. Je tiens."],
      [null, "Sur Port-Sel, la vraie, il pleut. Un vaisseau d'os dérive au large, la paupière fermée."],
    ],
    last: "Je t'ai cherché dans la rue, puis sur la plage. Tu étais à la fenêtre, avec les autres. Tu avais l'air heureux. Je n'ai pas frappé.",
  },
  heir: {
    name: "Tenir le livre",
    text: "Tu ouvres le livre de Dorn. Chaque nuit, tu choisiras un nom. Un seul, contre neuf mille.",
    need: "heir",
    lack: "Il faut avoir accepté la clé de la tour.",
    lines: [
      ["ilan wry", "Un nom par étoile. Pas un de plus. Et je les choisirai mieux qu'elle."],
      ["dorn hard", "J'ai dit la même chose, le premier soir."],
      [null, "Le jour se lève. Les gens sortent. On te salue dans la rue : c'est grâce à vous, monsieur, qu'on dort."],
      [null, "Le premier mois, tu comptes. Ensuite, tu ne comptes plus. Tu écris 'réglé' d'une très belle écriture."],
      ["nova tired", "J'aurais préféré que tu restes un menteur."],
    ],
    last: "Hier, tu as ouvert le livre à la lettre V. Je t'ai vu hésiter. J'écris vite, au cas où.",
  },
  sixty: {
    name: "La place soixante",
    text: "Tu ne changes rien à cette nuit, sauf ton départ. Tu montes dans le second bac, et tu vas retrouver Lou.",
    need: "lou met",
    lack: "Il faut savoir qui a pris le soixantième billet, et l'avoir rencontrée.",
    lines: [
      ["algol", "Rends-moi son prénom, et je te rends tout le reste."],
      ["ilan tender", "Non. Garde l'oeil, garde les ailes. Le prénom, je le reprends."],
      [null, "Le matin, de l'autre côté de l'eau. Un réfectoire, une file d'enfants. L'une d'elles attend, un cahier sur les genoux."],
      ["lou", "Bonjour. Je m'appelle Lou, j'ai neuf ans. Vous n'allez pas vous en souvenir, c'est pas grave."],
      ["ilan shock", "Lou. C'est moi."],
      ["lou tender", "Tu as mis longtemps."],
      ["ilan tender", "J'ai pris le suivant."],
      [null, "Le lendemain, il se souvient. Le surlendemain aussi."],
    ],
    last: "Tu ronfles. Je l'avais oublié aussi. J'arrête d'écrire, maintenant : ce soir, il y a quelqu'un pour s'en souvenir avec moi.",
  },
  second: {
    name: "Le second bac",
    text: "Tu retiens quatre heures onze d'une minute. Le bac accoste. Il te faudra tenir l'étoile seul pendant qu'ils montent.",
    need: "seen|novaAlly 3.ferry|4.tapes|3.islet",
    lack: "Il faut savoir que le bac est revenu, et quelqu'un pour lui faire signe.",
    lines: [
      ["nova ask", "Je fais les signaux. Toi, tu tiens l'étoile. Une minute, Ilan. Juste une."],
      [null, "Soixante secondes. Tu les comptes toutes. Le bac touche le quai."],
      [null, "'Monsieur Vesper !' crie Samuel. 'Je vous l'avais dit ! C'est le suivant !'"],
      ["awa smile", "Vous voyez bien, monsieur. Il ne fallait pas vous en faire."],
      [null, "Quarante et une personnes montent, sans se pousser. Tu es toujours en l'air quand l'étoile te passe à travers."],
      ["suri grief", "Maman. Tu as mangé ?"],
    ],
    last: "Sur le quai, il y a une plaque. Un seul nom. Quarante et une personnes viennent la nettoyer à tour de rôle. Moi, je viens tous les jours.",
  },
  eat: {
    name: "Manger Algol",
    text: "Tu as dévoré les quatre autres. Il ne reste qu'elle, et tu as encore faim.",
    need: "devoured",
    lack: "Il faut avoir dévoré les quatre premières étoiles.",
    lines: [
      ["algol", "Ilan ? Qu'est-ce que tu fais ?"],
      ["ilan tender", "Ce que tu m'as appris."],
      ["algol", "Attends. J'avais une soeur, je ne t'ai pas dit son..."],
      [null, "Elle avait un goût de rien du tout."],
      [null, "Il n'y a plus d'étoiles qui tombent. Il n'y a plus d'étoiles. Seulement toi, au milieu, qui regardes."],
      ["suri angry", "Ne le laissez pas approcher. Je ne sais plus qui c'est, mais ne le laissez pas approcher."],
    ],
    last: "On ferme les volets avant la nuit, maintenant. Il y a un oeil dans le ciel, et il me cherche. Je crois qu'il a oublié pourquoi.",
  },
  name: {
    name: "Donner ton propre nom",
    text: "Un seul nom qui pèse autant que quarante et un. Dorn n'y avait pas pensé pour elle. Toi, si.",
    need: "offered|dornName confessed",
    lack: "Il faut avoir parlé à Dorn de son nom ou du tien, et avoir dit la vérité.",
    lines: [
      ["ilan", "Vesper. Ilan. Ça s'écrit comme l'étoile."],
      ["dorn hard", "Vous savez ce que ça veut dire. Personne ne saura que vous l'avez fait."],
      ["ilan wry", "C'est un peu l'idée."],
      [null, "Dorn écrit une ligne au lieu de quarante et une. Quatre heures onze passe. Le bac accoste."],
      [null, "Awa rentre chez elle. Suri met deux assiettes, et les deux servent."],
      ["nova sad", "Je crois que j'avais un frère. C'est drôle. Je garde sa chambre, et je ne sais pas à qui elle est."],
    ],
    last: "Je me rappelle quelqu'un, avec un gilet orange. Tout le monde me dit que non. Alors j'ai tout écrit, et j'ai laissé un blanc à la place de ton nom.",
  },
};

/** Signature of the book. */
export const SIGNATURE = {
  known: "Lou Vesper",
  unknown: "Quelqu'un qui te dit 'tu' depuis le début",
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
  lost: ["Celui-là, tu ne l'as pas attrapé.", "Il en manque toujours un."],
  saved: ["Il est lourd, pour un mort.", "Tu ne peux pas tous les porter. Mais continue."],
  trance: ["Plus vite.", "Voilà. Ne pense plus."],
  vesper: ["Elle fait exactement comme toi.", "Vise ce que tu détestes chez toi."],
  regard: ["Regarde-moi. Tout le monde finit par me regarder."],
};

/** After a defeat. */
export const DEFEAT = [
  "Algol t'a ramené. Elle ne fait rien gratuitement.",
  "Ton coeur s'est arrêté onze secondes. Elle l'a remis en marche.",
  "Tu te réveilles dans la coque. Elle a gardé le meilleur morceau.",
];
