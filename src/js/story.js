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

/** What is told after the fall that opens the game. Who was flying is never said. */
export const AFTER_FALL = {
  lines: [
    [null, "Cette nuit-là, le dernier vaisseau de Port-Sel tombe dans la rade."],

    [null, "Personne ne dira qui pilotait."],
  ],
  recap: "Deux ans plus tôt, le dernier vaisseau de Port-Sel est tombé dans la rade. Personne ne dira qui pilotait.",
};

/**
 * The beginning, told in pieces between the moments when the player flies. recap: what is shown to whoever skips it.
 *
 * In order: before the first flight, after it, on the quay once its fight is won, then on the way to the next place.
 */
export const PROLOGUE = [
  {
    lines: [
      [null, "Port-Sel, un soir de pluie. Tu accostes, seul."],
      [null, "Une femme en uniforme garde la grille."],
      ["dorn hard", "Cinq étoiles vont tomber ici, une par nuit. On n'entre plus."],

      ["ilan hard", "Ma soeur est là-dedans. Nova Vesper."],
      ["dorn doubt", "Vesper. C'est vous qui remplissiez le dernier bac."],

      ["dorn hard", "Seuls les Veilleurs passent. Ils signent avec une étoile."],

      ["dorn doubt", "Vous n'avez jamais signé chez nous ?"],
      ["ilan doubt", "Je m'en souviendrais."],
      [null, "Sur le toit de la tour, une petite étoile descend vers toi. Au milieu, il y a un oeil."],
      ["algol", "Bonsoir, Ilan. Moi, c'est Algol. Je serai ton vaisseau."],
      ["ilan doubt", "Et en échange ?"],

      ["algol", "Ce soir ? Un oeil."],
    ],
    recap:
      "Ilan revient dans Port-Sel, vidée depuis deux ans, pour y chercher sa soeur Nova. Pour passer la grille, il devient Veilleur : il cède un oeil à une petite étoile, Algol, qui devient son vaisseau.",
  },
  {
    lines: [
      ["algol", "Voilà, tu voles. Tu n'as rien senti ?"],
      ["ilan doubt", "Non. C'est comme si mes mains savaient déjà."],

      ["algol", "Tu dors mal, depuis deux ans. J'ai envie de savoir pourquoi."],
    ],
    recap:
      "Voler lui vient tout seul, comme si ses mains savaient déjà. Algol l'a choisi parce qu'il dort mal depuis deux ans, et qu'elle veut savoir pourquoi.",
  },
  {
    lines: [
      ["dorn hard", "C'est votre quai, Vesper. Qu'est-ce que vous y avez fait, cette nuit-là ?"],
      ["ilan tired", "J'avais soixante places, et cent une personnes."],

      ["ilan away", "Aux quarante et une autres, j'ai dit que le suivant arrivait."],
      ["dorn hard", "Je vous avais prévenu. Il n'y avait pas de suivant."],
      ["ilan sad", "Je sais. Je le savais en le disant."],
    ],
    recap:
      "La nuit où l'on a vidé la ville, Ilan avait soixante places pour cent une personnes. Aux quarante et une autres, il a dit que le suivant arrivait, et il savait que c'était faux.",
  },
  {
    lines: [
      ["dorn tired", "Vos quarante et un ne sont jamais arrivés en face. Et personne ne les réclame."],
      ["dorn", "Votre soeur avait une place. Elle a signé chez nous la même nuit, et elle ne répond plus."],
      ["dorn away", "Mon dernier vaisseau est tombé dans la rade, cette nuit-là. Je ne vous dirai pas qui pilotait."],
    ],
    recap:
      "Personne n'a revu les quarante et un du quai, et personne ne les réclame. Nova avait une place et n'est pas montée : elle a signé la même nuit, et elle ne répond plus.",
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
export const VOICES_NEEDED = 9;

/**
 * What the player knows, in plain words, in the order it is learned. when: condition of the fact. The notebook
 * shows the whole list, and each new night begins with the last ones.
 */
export const FACTS = [
  { when: "night<6", text: "Cinq étoiles doivent tomber sur Port-Sel, une par nuit. Tu as signé avec Algol pour les arrêter." },
  { when: "told>=3", text: "Il y a deux ans, tu remplissais le dernier bac : soixante places pour cent une personnes." },
  { when: "told>=3", text: "Aux quarante et une autres, tu as dit que le suivant arrivait. Tu savais que Dorn n'en avait pas prévu." },
  {
    when: "told>=4 night<4",
    text: "Ta soeur Nova avait une place. Elle n'est pas montée, elle a signé la même nuit, et elle ne répond plus.",
  },
  { when: "told>=4", text: "Tu ne sais pas bien comment tu as quitté le quai. Tu t'es réveillé sur l'autre rive." },
  { when: "1.lighthouse", text: "Le gardien du phare avait tout noté : l'appel de Dorn à 23 h 40, et ta promesse à 23 h 55." },
  { when: "1.pier", text: "Les plus grosses rancunes s'appellent des Mains. Elles gardent des objets de cette nuit-là." },
  { when: "stub", text: "Il y a cent deux talons à la billetterie, pour cent une personnes dans ton souvenir." },
  { when: "seat", text: "Il y a un siège d'enfant dans ta voiture. Tu ne sais pas à qui il est." },
  { when: "josue", text: "Un seul homme du quai est en vie : Josué. Il a nagé." },
  {
    when: "night>=2",
    text: "Les quarante et un ne sont jamais partis. Toute la ville les a oubliés, et leurs voix sont dans les étoiles.",
  },
  { when: "2.register", text: "Dans le livre de Dorn, à la date de la nuit du bac, il y a ta signature." },
  { when: "2.dormitory", text: "Au dortoir, un mot de ta main : 'Demande à Algol ce que tu lui as vraiment donné.'" },
  { when: "priced", text: "La nuit du bac, un secouriste a voulu échanger un prénom contre un bateau." },
  {
    when: "2.tower|night>=3",
    text: "Une étoile s'arrête aussi si on lui donne un nom entier. Tout le monde oublie la personne, et elle disparaît.",
  },
  { when: "2.tower|night>=3", text: "Dorn a donné les noms des quarante et un, pour sauver neuf mille personnes." },
  { when: "2.dinner|night>=3", text: "Suri sort tous les soirs une assiette de trop. Quelqu'un lui a été pris." },
  { when: "hand|3.playground", text: "Il y avait une enfant avec toi, cette nuit-là. Son nom a été effacé." },
  { when: "3.archives", text: "La femme que Suri a oubliée est sa mère, Awa. Elle était sur le quai, et tu lui as parlé." },
  { when: "3.ferry|night>=4", text: "Nova est vivante. Elle cherche ce que sont devenus les quarante et un." },
  { when: "3.ferry|3.islet|night>=4", text: "Le second bac est revenu, devant un quai vide. Son pilote, Sofiane, t'avait cru." },
  {
    when: "night>=4",
    text: "Seuls ceux qui avaient déjà signé, cette nuit-là, se souviennent des quarante et un. Et toi, tu t'en souviens.",
  },
  {
    when: "4.tapes|night>=5",
    text: "À 4 h 11, le bac était à deux cents mètres. Dorn avait coupé la radio, elle a donné les noms une minute trop tôt.",
  },
  { when: "night>=5", text: "Tu avais déjà signé avec Algol, la nuit du bac. Tu es tombé dans la rade à 4 h 05, et tu l'as oublié." },
  { when: "4.radio", text: "Algol a vidé sa propre soeur, un peu chaque jour." },
  { when: "4.camp", text: "De l'autre côté de l'eau, une enfant attend tous les matins. Le soir, tout le monde l'a oubliée." },
  {
    when: "5.bedroom|night>=6",
    text: "Pour sauver les quarante et un, tu as donné à Algol le prénom de ta fille. Depuis, on l'oublie tous les soirs.",
  },
  { when: "lou", text: "Ta fille s'appelle Lou. Elle est montée avec le billet de Nova, le numéro soixante. Elle est en vie." },
  { when: "6.beach|called|night>=7", text: "Algol t'a endormi dans son oeil. La journée où tout le monde est sauvé n'existe pas." },
  { when: "night>=7", text: "La seule sortie, c'est la nuit du bac. Tu y es." },
];

/** What remains to be understood. until: condition that answers the question. */
export const QUESTIONS = [
  { when: "1.quay", until: "night>=2", text: "À qui sont les quarante et une valises du quai ?" },
  { when: "night>=2", until: "2.tower|night>=3", text: "Qui a effacé les quarante et un, et pourquoi ?" },
  { until: "3.ferry|night>=4", text: "Où est Nova, et pourquoi n'est-elle jamais rentrée ?" },
  { when: "1.clinic|2.dinner|2.cranes|night>=3", until: "3.archives", text: "Qui est la personne que Suri a oubliée ?" },
  { when: "3.islet|night>=4", until: "4.tapes|night>=5", text: "Que s'est-il passé à quatre heures onze ?" },
  { when: "night>=4", until: "night>=5", text: "Pourquoi te souviens-tu des quarante et un ?" },
  { when: "stub|seat|hand|asked|3.playground|3.chapel|4.camp|1.tank", until: "lou", text: "Qui est la cent deuxième personne ?" },
  { when: "2.dormitory|2.register|night>=5", until: "5.bedroom|night>=6", text: "Qu'as-tu donné à Algol, la première fois ?" },
  { when: "6.beach|called", until: "night>=7", text: "Comment sort-on de l'oeil d'Algol ?" },
  { when: "margin|child", until: "night>=99", text: "Qui raconte cette histoire ?" },
];

/** What is said in front of each star: before the fight, once it is beaten, then after each choice. */
export const STARS_SAY = {
  betelgeuse: {
    of: "Ceux qui ont attendu",
    before: [
      ["dorn hard", "Bételgeuse avale les rancunes, et grossit."],

      ["suri fear", "Il y a du monde, là-dedans ! 'Il a dit qu'il arrivait.' Qui a dit ça ?", "!early"],
      ["suri fear", "Il y a du monde, là-dedans ! 'Il a dit qu'il arrivait.' C'est de toi qu'ils parlent, Ilan.", "early"],
      ["ilan grief", "Ce sont ceux des valises. Les gens du quai."],
      ["suri shock", "Alors ils ne sont jamais partis."],
      ["ilan sad", "Non. Ils ont attendu."],
      ["suri angry", "Quarante et une personnes meurent, et personne ne s'en souvient ?"],

      ["suri hard", "Commandante, vous le saviez ?"],
    ],
    recap:
      "Dans le feu de Bételgeuse, Suri entend des voix : ce sont les quarante et un du quai. Ils ne sont jamais partis, ils sont morts, et toute la ville les a oubliés. Dorn le savait.",
    beaten: [
      ["algol", "Laisse-moi la manger : tu seras plus fort. Eux se tairont, et un nom partira de ton carnet."],

      ["algol", "Ou écoute-les finir leur phrase. Moi, ça ne me nourrit pas."],
    ],
    devour: [
      ["algol", "Quatorze. Ils avaient un goût de café froid."],

      ["algol", "De tes gens du quai. Il en reste vingt-six, dans les étoiles suivantes."],
    ],
    soothe: [
      [null, "Une voix d'homme : 'C'est bon, il arrive. J'entends le moteur.'"],
      ["suri tender", "Tu as entendu ? Un moteur."],
    ],
  },
  antares: {
    of: "Ceux qui ont poussé",
    before: [
      [null, "Dans le feu d'Antarès, des coups d'épaule. Une femme tombe."],

      ["dorn hard", "Si vous tombez ce soir, Vesper, j'ai un nom prêt.", "!2.tower"],

      ["dorn", "On le donne à l'étoile, et elle s'arrête. Tout le monde oublie la personne, et elle disparaît.", "!2.tower"],
      ["ilan grief", "Les quarante et un. C'est vous.", "!2.tower"],
      ["dorn tired", "Mon dernier pilote venait de tomber. Oui.", "!2.tower"],
      ["suri ask", "Qu'est-ce que Dorn t'a dit ?", "2.tower"],
      ["ilan sad", "Que c'est elle. Elle donne un nom à l'étoile, et tout le monde oublie la personne.", "2.tower"],

      ["dorn hard", "Quarante et un contre neuf mille, Kanté.", "2.tower"],
      ["suri fear", "Si on m'avait pris quelqu'un, à moi, est-ce que je le saurais ?"],
      ["dorn away", "Non."],

      ["suri hard", "Demain, commandante, je fouille vos archives."],
    ],
    recap:
      "C'est Dorn qui a effacé les quarante et un. Une étoile s'arrête quand on lui donne un nom : tout le monde oublie la personne, et elle disparaît. Suri comprend qu'on a pu lui prendre quelqu'un sans qu'elle le sache.",
    beaten: [["algol", "Ils ont poussé des femmes. Ne les pleure pas."]],
    devour: [["algol", "L'un d'eux avait frappé une femme. Il le regrettait. Plus personne ne le saura."]],
    soothe: [
      [null, "'Pardon, madame. Passez. Passez devant.' Il le répète depuis deux ans."],

      ["suri tender", "Ils ont fini par se parler, au moins."],
    ],
  },
  mira: {
    of: "Ceux qu'on a oubliés",
    before: [
      ["nova", "Je me mets à ta droite. Ne t'y habitue pas.", "3.ferry"],

      [null, "Un vaisseau rouge te coupe la route, puis se range à ta droite.", "!3.ferry"],
      ["ilan shock", "Nova ! Pourquoi tu n'es jamais rentrée ?", "!3.ferry"],
      ["nova hard", "Le pilote du bac t'a cru, et il est revenu les chercher, cette nuit-là. Le quai était vide.", "!3.ferry !3.islet"],
      ["nova hard", "Tu as lu le journal du bac ? Le quai était vide.", "!3.ferry 3.islet"],
      ["nova grief", "Je ne rentrerai pas sans savoir où ils sont passés.", "!3.ferry"],
      ["ilan sad", "Dorn a donné leurs noms à une étoile. Tout le monde les a oubliés."],
      ["nova doubt", "Pas ceux qui avaient déjà signé, cette nuit-là. Dorn. Moi."],
      ["nova ask", "Alors pourquoi toi, tu t'en souviens ? Tu as signé avant-hier."],

      ["suri fear", "Mira se lève. On dirait qu'elle attend un nom, et je sais lequel.", "awa"],
      ["suri fear", "Mira se lève. On dirait quelqu'un qui cherche un mot.", "!awa"],
    ],
    recap:
      "Nova est vivante. Elle n'est jamais rentrée parce que le second bac est revenu, cette nuit-là, devant un quai vide. Seuls ceux qui avaient déjà signé se souviennent des quarante et un, et elle ne comprend pas pourquoi Ilan s'en souvient.",
    beaten: [
      ["nova fear", "Si tu les avales, plus personne ne les retrouvera. Jamais."],
      ["ilan doubt", "Et si je les écoute, et que je n'entends rien ?"],
      ["nova", "Alors on aura attendu avec eux."],
    ],
    devour: [
      ["algol", "Treize. Ils n'ont fait aucun bruit."],
      ["suri sad", "J'ai rangé la deuxième assiette. Je ne sais plus pourquoi je la sortais.", "!awa"],
      ["suri", "J'ai encore son nom. Awa. Je l'avais écrit sur mon bras.", "awa"],
    ],
    soothe: [
      [null, "'Tu rentres tard, ma fille ? Je te laisse une assiette.'"],
      ["suri grief", "C'est elle. C'est maman.", "awa"],

      ["suri fear", "Je connais cette voix. Ilan, dis-moi qui c'est.", "!awa"],
    ],
  },
  capella: {
    of: "Ceux qui ont décidé",
    before: [
      ["dorn tired", "Voilà Capella. Un trait de lumière pour chaque nom que j'ai donné."],
      ["ilan hard", "Quatre heures onze, commandante.", "!4.tapes"],
      ["dorn", "Le bac revenait. Ils étaient vivants quand j'ai écrit leurs noms.", "!4.tapes"],
      ["ilan hard", "J'ai entendu la bande. Le bac était à deux cents mètres.", "4.tapes !shown"],
      ["ilan hard", "Vous avez entendu la bande. Dites-le à Nova.", "shown"],
      ["dorn grief", "J'avais coupé la radio du port. Quand j'ai su qu'il arrivait, c'était écrit.", "!shown"],
      ["dorn grief", "Quand j'ai su qu'il arrivait, c'était écrit.", "shown"],
      ["nova angry", "Vous ne pouviez pas attendre une minute ?"],
      ["dorn", "À quatre heures cinq, mon dernier pilote est tombé dans la rade. Un secouriste."],

      ["dorn hard", "Il avait signé avec Algol. C'était vous, Vesper."],
      [null, "La lumière, sur l'eau. Le vaisseau qui tombe. C'était toi."],

      ["dorn tired", "Vous avez signé deux fois. La première, vous l'avez oubliée."],
    ],
    recap:
      "À quatre heures onze, le second bac était à deux cents mètres. Dorn avait coupé la radio et n'en a rien su. Son dernier pilote venait de tomber : c'était Ilan, qui avait déjà signé avec Algol cette nuit-là, et qui l'a oublié.",
    beaten: [
      ["algol", "Si je la mange, il n'y a plus de comptes. Ni les siens, ni les tiens."],
      ["dorn away", "Elle seule sait encore mon prénom. Décidez sans moi."],
      ["ilan hard", "Qu'est-ce que je t'ai donné, la première fois ?"],
    ],
    devour: [["dorn doubt", "Excusez-moi. Est-ce que nous nous connaissons ?"]],
    soothe: [
      ["dorn shock", "Elle vient de dire mon prénom. Hélène. Je m'appelais Hélène."],

      ["dorn grief", "Je me souviens de tous. C'est bien ce que je craignais."],
    ],
  },
  algol: {
    of: "Celle qui a regardé",
    before: [
      ["algol", "Tu vas te battre contre moi, dans un vaisseau qui est aussi moi."],
      ["ilan grief", "Ma fille s'appelle Lou. Tu me l'as prise pendant deux ans.", "lou"],
      ["algol", "Tu m'as dit de prendre ce qui pesait le plus.", "lou"],
      ["ilan sad", "J'ai une fille, et je ne sais toujours pas son prénom.", "5.bedroom !lou"],

      ["ilan angry", "Qu'est-ce que je t'ai donné, la nuit du bac ?", "!5.bedroom"],
      ["algol", "Le prénom de ta fille. Elle avait sept ans, elle est partie avec le bac.", "!5.bedroom"],
      ["ilan shock", "Je n'ai pas de fille.", "!5.bedroom"],
      ["algol", "Si. Un prénom seul : elle vit, mais on l'oublie tous les soirs.", "!5.bedroom"],

      ["algol", "J'avais une soeur, une étoile plus grosse que moi. Je l'ai mangée, un peu chaque jour. Et toi, comment tu dors ?"],

      ["ilan away", "Mal. Un peu mieux, depuis que je l'ai dit à quelqu'un.", "confessed"],

      ["nova tender", "Je suis là, Ilan. Vole.", "novaAlly"],
    ],
    recap:
      "La nuit du bac, pour pouvoir voler et sauver les quarante et un, Ilan a donné à Algol le prénom de sa fille. Elle est en vie, et tout le monde l'oublie chaque soir. Algol cherchait quelqu'un qui ait sacrifié les siens, comme elle a vidé sa soeur.",
    beaten: [
      ["algol", "Voilà. Je ne tombe plus."],
      ["ilan doubt", "C'est fini ?"],
      ["algol", "Oui. Ferme les yeux, Ilan. Il va faire jour."],
    ],
  },
  sol: {
    of: "Le soleil d'Algol",
    before: [
      ["algol", "J'espérais que tu te plairais ici."],

      ["algol", "Ce soleil est peint. C'est ma paupière. Tu es dans mon oeil depuis hier soir."],

      ["algol", "Dehors, il fait nuit."],
      ["child smile", "Vas-y. J'attends de l'autre côté.", "met"],

      ["nova grief", "Ne le casse pas. On est bien, là.", "!met"],

      ["ilan hard", "Ma fille est dehors. Ouvre l'oeil, Algol."],
      ["algol", "Il faudra que tu l'ouvres toi-même."],
    ],
    recap:
      "Cette journée n'existe pas : Algol tient Ilan endormi dans son oeil, et le soleil est sa paupière. Sa fille est dehors. Pour sortir, il doit ouvrir l'oeil de force.",
    beaten: [
      [null, "Le soleil se fend. Derrière, il pleut."],
      ["awa sad", "On sait bien qu'on n'est pas vrais, monsieur. Dites nos noms à quelqu'un."],
      ["algol", "Je n'ai qu'une porte : la nuit du bac. Le quai."],
    ],
  },
  vesper: {
    of: "Celle qui arrive avant la nuit",
    before: [
      [null, "Une lumière se lève sur la mer, avant toutes les autres."],

      ["algol", "Celle-ci n'était pas annoncée. Son vrai nom, c'est Vesper."],

      ["algol", "Elle n'a mangé qu'une seule rancune. La tienne."],

      ["algol", "Contre l'homme en gilet orange."],
      ["lou tender", "Papa ? Elle te ressemble pas tant que ça.", "lou"],
      ["child tender", "Elle te ressemble pas tant que ça, tu sais.", "!lou"],
      ["ilan hard", "Alors je vais lui parler. Même si elle tire."],
    ],
    recap:
      "La dernière étoile n'était pas annoncée. Elle s'appelle Vesper, comme lui : c'est toute la haine qu'Ilan garde contre l'homme en gilet orange, contre lui-même.",
    beaten: [
      [null, "Vesper ne tombe pas. Elle descend jusqu'au quai, et attend."],
      ["algol", "Tu as cessé de lui en vouloir. La nuit s'ouvre. Je peux y changer une chose. Une seule."],
      ["ilan ask", "À quel prix ?"],
      ["algol", "Ça dépend de ce que tu changes. Mais quelqu'un paiera."],

      ["algol", "Il est quatre heures onze."],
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
    text: "Tu laisses l'oeil d'Algol ouvert au-dessus de la ville. Chacun entend ce que ses morts avaient à lui dire. Tant qu'il est ouvert, le jour ne se lève pas.",
    lines: [
      ["algol", "Ils vont te détester."],
      ["ilan angry", "Ils auront raison. Au moins, ils sauront pourquoi."],
      [null, "La nuit reste. On s'habitue. On met des lampes."],
      [null, "Dans chaque maison, quelqu'un parle tout bas à quelqu'un qui n'est plus là. Et quelqu'un répond."],
      ["suri tender", "Elle me demande si je mange. Tous les soirs. Je ne sais pas si je dois te remercier.", "awa"],
      ["suri sad", "Ma mère me parle, tous les soirs. J'avais oublié jusqu'à son visage, et toi, tu l'avais croisée.", "!awa"],
      ["josue sad", "Moi, je n'ai rien entendu de nouveau. Je les entendais déjà.", "josue"],
      [
        "ilan tender",
        "De l'autre côté de l'eau, il y a ma fille. On l'oubliait tous les soirs. Avec cet oeil ouvert, plus personne ne l'oublie.",
      ],
    ],
    last: "La nuit, tout le monde se souvient de moi. Ça m'arrange. Mais j'aimais bien le matin.",
  },
  pay: {
    name: "Prendre sa place",
    text: "Algol s'en va, libre, et rend ce qu'elle a pris. Il faut quelqu'un pour retenir les étoiles. Tu restes là-haut, pour toujours.",
    lines: [
      ["algol", "Tu fais encore monter quelqu'un avant toi."],
      ["ilan sad", "Cette fois, je sais qu'il n'y a pas de suivant."],
      [null, "Plus aucune étoile ne touche la rade, et Dorn n'écrit plus un seul nom. Les gens se souviennent des quarante et un."],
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
    lack: "Il te faut neuf noms dans ton carnet, et avoir déjà dit la vérité à quelqu'un.",
    lines: [
      ["ilan tender", "Irène Talbot. Émile Castan. Rose Delmas."],
      [
        "ilan sad",
        "Je vous ai dit que le suivant arrivait. Je pensais que c'était faux. Je l'ai dit parce que c'était plus facile pour moi.",
      ],
      ["ilan sad", "Il est venu. Vous aviez raison de l'attendre. C'est moi qui avais tort de ne pas y croire."],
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
    text: "Tu ne changes rien pour le quai. Tu montes dans le bac qui repart à vide, et il te dépose deux ans plus tard, le matin, chez Lou.",
    need: "lou met",
    lack: "Il faut savoir qui a pris le soixantième billet, et l'avoir rencontrée.",
    lines: [
      ["algol", "Je peux te rendre l'oeil, et le sommeil. Elle, on l'oublierait encore, le soir."],
      ["ilan tender", "Garde l'oeil. Garde le sommeil. Elle, qu'on s'en souvienne."],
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
    text: "Tu retiens quatre heures onze d'une minute. Dorn n'écrit rien, et le bac accoste. Pendant qu'ils montent, il te faudra tenir seul l'étoile de cette nuit-là.",
    need: "seen|novaAlly",
    lack: "Il faut une lumière que le pilote du bac puisse voir, ou Nova pour lui faire signe.",
    lines: [
      ["nova ask", "Je fais les signaux. Toi, tu tiens l'étoile. Une minute, Ilan. Juste une."],
      [null, "Soixante secondes. Tu les comptes toutes. Le bac touche le quai."],
      [null, "'Monsieur Vesper !' crie le garçon aux jumelles. 'Je vous l'avais dit ! C'est le suivant !'"],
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
    text: "Un seul nom qui pèse autant que quarante et un. Dorn y avait pensé, sans le faire. Toi, tu le fais.",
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
  murmur: ["Enfin. Tu demandes.", "Je n'ai fait que cligner.", "C'est tout ce que tu veux ?"],
  reverse: ["Retourne-moi. Voilà.", "Qu'ils mordent. Je mords aussi."],
  closed: ["C'est ta nuit. Je l'ai gardée intacte.", "Fais-les attendre."],
  bare: ["Il n'y a plus de bord. Ne lâche pas ma main."],
};

/** After a defeat. */
export const DEFEAT = [
  "Algol t'a ramené. Elle ne fait rien gratuitement.",
  "Ton coeur s'est arrêté onze secondes. Elle l'a remis en marche.",
  "Tu te réveilles dans la coque. Elle a gardé le meilleur morceau.",
];
