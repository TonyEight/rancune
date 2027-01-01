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
    [null, "Au loin, sur l'eau, une lumière vient vers le quai."],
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
      [null, "Port-Sel, un soir de pluie. La ville est vide depuis deux ans. Une barque accoste, et tu es seul à bord."],
      [null, "En haut du quai, une femme en uniforme t'attend, une lampe à la main. Derrière elle, une grille fermée."],
      ["dorn hard", "On n'entre plus, monsieur. Cinq étoiles vont tomber ici, une par nuit. Après, il n'y aura plus de ville."],
      ["ilan hard", "Justement. Ma soeur est restée là-dedans. Nova Vesper."],
      ["dorn doubt", "Vesper. Vous êtes Ilan, le secouriste. C'est vous qui remplissiez le dernier bac."],
      ["ilan tired", "J'ai mis deux ans à revenir. Ouvrez-moi."],
      [
        "dorn hard",
        "Seuls les Veilleurs passent. Ils arrêtent les étoiles en plein ciel. Pour voler, ils signent un pacte avec l'une d'elles.",
      ],
      ["ilan", "Alors je signe."],
      ["dorn doubt", "Vous n'avez jamais signé chez nous ? Vous en êtes sûr ?"],
      ["ilan doubt", "Je m'en souviendrais."],
      [null, "Sur le toit de la tour, elle éteint sa lampe. Une petite étoile descend vers toi. Au milieu, il y a un oeil."],
      ["algol", "Bonsoir, Ilan. Moi, c'est Algol. Je serai ton vaisseau et ton arme. Toi seul peux m'entendre."],
      ["ilan doubt", "Et en échange, tu veux quoi ?"],
      ["algol", "Ce soir ? Un oeil."],
    ],
    recap:
      "Ilan revient dans Port-Sel, vidée depuis deux ans, pour y chercher sa soeur Nova. Pour passer la grille, il devient Veilleur : il cède un oeil à une petite étoile, Algol, qui devient son vaisseau.",
  },
  {
    lines: [
      ["algol", "Voilà, tu voles. Ton oeil est à moi. Tu n'as rien senti ?"],
      ["ilan doubt", "Non. C'est comme si mes mains savaient déjà."],
      ["algol", "Oui. J'ai remarqué."],
      ["ilan ask", "Pourquoi m'avoir choisi, moi ?"],
      ["algol", "Tu dors mal, depuis deux ans. Je te regarde, la nuit. J'ai envie de savoir pourquoi."],
    ],
    recap:
      "Voler lui vient tout seul, comme si ses mains savaient déjà. Algol l'a choisi parce qu'il dort mal depuis deux ans, et qu'elle veut savoir pourquoi.",
  },
  {
    lines: [
      ["dorn hard", "Vesper, je vous parle seul à seul. Vous êtes sur votre quai. Dites-moi ce que vous y avez fait, cette nuit-là."],
      ["ilan tired", "J'avais un bac, soixante places, et cent une personnes. J'en ai fait monter soixante."],
      ["dorn hard", "Et les quarante et une autres ?"],
      ["ilan away", "Je leur ai dit que le suivant arrivait."],
      ["dorn hard", "Je vous avais prévenu par radio, à 23 h 40. Il n'y avait pas de suivant."],
      ["ilan sad", "Je sais. Je le savais en le disant."],
    ],
    recap:
      "La nuit où l'on a vidé la ville, Ilan avait soixante places pour cent une personnes. Aux quarante et une autres, il a dit que le suivant arrivait, et il savait que c'était faux.",
  },
  {
    lines: [
      ["dorn tired", "Vos quarante et un, personne ne les a vus arriver en face. Et personne ne les réclame. Pas même leurs familles."],
      [
        "dorn",
        "Cherchez votre soeur. Elle avait une place, elle n'est pas montée. Elle a signé chez nous la même nuit, et elle ne répond plus.",
      ],
      ["dorn away", "Cette nuit-là, mon dernier vaisseau est tombé dans la rade. Je ne vous dirai pas qui pilotait."],
      ["dorn doubt", "Et vous, Vesper ? Comment êtes-vous passé de l'autre côté ?"],
      ["ilan doubt", "À la nage, je crois. Je me suis réveillé sur la plage d'en face."],
      ["dorn away", "Vous croyez. Bien."],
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
export const VOICES_NEEDED = 12;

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
      ["dorn hard", "Bételgeuse est dans l'axe. Une étoile qui tombe avale les rancunes sur son passage. C'est ce qui la fait grossir."],
      [null, "Dans le feu, des gens parlent. Ils ne crient pas. Ils se demandent l'heure."],
      ["suri fear", "Il y a du monde, là-dedans ! 'Il a dit qu'il arrivait.' Qui a dit ça ?", "!early"],
      ["suri fear", "Il y a du monde, là-dedans ! 'Il a dit qu'il arrivait.' C'est de toi qu'ils parlent, Ilan.", "early"],
      ["ilan grief", "Ce sont ceux des valises. Une partie des quarante et un du quai."],
      ["suri shock", "Alors ils ne sont jamais partis."],
      ["ilan sad", "Non. Ils ont attendu."],
      ["suri angry", "Quarante et une personnes meurent dans ma ville, et personne ne s'en souvient ? Même pas moi ?"],
      ["dorn hard", "Gardez votre place, Kanté."],
      ["suri hard", "Vous le saviez, commandante ?"],
      ["dorn away", "Abattez cette étoile. Le reste attendra demain."],
      ["algol", "Tu as remarqué ? Elle n'a pas dit non."],
    ],
    recap:
      "Dans le feu de Bételgeuse, Suri entend des voix : ce sont les quarante et un du quai. Ils ne sont jamais partis, ils sont morts, et toute la ville les a oubliés. Dorn le savait.",
    beaten: [
      ["algol", "Elle est ouverte. Laisse-moi la manger : tu seras plus fort. Eux se tairont, et un nom partira de ton carnet."],
      ["ilan doubt", "Et si je refuse ?"],
      ["algol", "Tu restes là, et tu les écoutes finir. Moi, ça ne me nourrit pas."],
      ["suri tender", "Je ne sais pas ce que ton étoile te raconte. Mais eux, ils n'ont pas terminé leur phrase."],
    ],
    devour: [
      ["algol", "Quatorze. Ils avaient un goût de café froid."],
      ["ilan fear", "Quatorze quoi ?"],
      ["algol", "Quatorze de tes gens du quai. Il en reste vingt-six, dans les étoiles suivantes."],
    ],
    soothe: [
      [null, "Une voix d'homme, très calme : 'C'est bon, il arrive. J'entends le moteur.'"],
      ["suri tender", "Ils se sont endormis. Tu as entendu ? Un moteur."],
      ["ilan doubt", "Il n'y avait pas de moteur. Il n'y avait pas de second bac."],
      ["suri doubt", "Lui, il l'a entendu."],
    ],
  },
  antares: {
    of: "Ceux qui ont poussé",
    before: [
      [null, "Dans le feu d'Antarès, on entend des pas et des coups d'épaule. Une femme tombe. Quelqu'un passe par-dessus."],
      ["suri fear", "Ceux-là se sont battus pour monter. Ils étaient au quai, eux aussi."],
      ["dorn hard", "Vesper, Kanté. J'ai le livre ouvert devant moi. Si vous tombez ce soir, j'ai un nom prêt.", "!2.tower"],
      ["suri ask", "Un nom pour quoi faire ?", "!2.tower"],
      ["dorn", "On le donne à l'étoile. Elle le mange, elle s'arrête. Tout le monde oublie la personne, et elle disparaît.", "!2.tower"],
      ["ilan grief", "Les quarante et un. C'est vous.", "!2.tower"],
      ["dorn tired", "Neuf mille dormaient en face, et mon dernier pilote venait de tomber. Oui. C'est moi.", "!2.tower"],
      ["suri ask", "Tu es allé voir Dorn, seul. Qu'est-ce qu'elle t'a dit ?", "2.tower"],
      ["ilan sad", "Que c'est elle. Elle donne un nom à l'étoile, l'étoile s'arrête, et tout le monde oublie la personne.", "2.tower"],
      ["suri shock", "Elle a donné quarante et une personnes ?", "2.tower"],
      ["dorn hard", "Contre neuf mille, Kanté. Je suis sur votre fréquence, et je n'avais plus un seul pilote.", "2.tower"],
      ["suri fear", "Attendez. Si on m'avait pris quelqu'un, à moi, est-ce que je le saurais ?"],
      ["dorn away", "Non."],
      ["ilan hard", "Suri. L'étoile."],
      ["suri hard", "J'arrive. Mais demain, commandante, je fouille vos archives."],
    ],
    recap:
      "C'est Dorn qui a effacé les quarante et un. Une étoile s'arrête quand on lui donne un nom : tout le monde oublie la personne, et elle disparaît. Suri comprend qu'on a pu lui prendre quelqu'un sans qu'elle le sache.",
    beaten: [
      ["algol", "Ils ont poussé des femmes pour passer devant. Tu ne vas quand même pas les pleurer, ceux-là."],
      ["ilan doubt", "Mon étoile dit qu'ils ne valent pas la peine."],
      ["suri tender", "Ils avaient peur. C'est tout ce que j'entends. Et toi ?"],
    ],
    devour: [
      ["algol", "L'un d'eux avait frappé une femme pour prendre sa place. Il le regrettait. Plus personne ne le saura."],
      ["ilan doubt", "Tu viens de me le dire."],
      ["algol", "Oui. Je voulais que tu le gardes."],
    ],
    soothe: [
      [null, "'Pardon, madame. Passez. Passez devant.' Il le répète depuis deux ans."],
      [null, "Une voix de femme lui répond : 'Ce n'est rien, monsieur.'"],
      ["ilan sad", "Ni l'un ni l'autre n'est monté."],
      ["suri tender", "Ils ont fini par se parler, au moins."],
    ],
  },
  mira: {
    of: "Ceux qu'on a oubliés",
    before: [
      ["nova", "Je me mets à ta droite. Ne t'y habitue pas.", "3.ferry"],
      ["suri smile", "C'est elle, ta soeur ? Elle vole comme une folle.", "3.ferry !awa"],
      ["ilan smile", "Oui. C'est elle.", "3.ferry !awa"],
      ["suri hard", "Tu as encore quelqu'un, toi. Garde-la.", "3.ferry awa"],
      [null, "Un vaisseau rouge te coupe la route, puis se range à ta droite.", "!3.ferry"],
      ["ilan shock", "Nova ! Pourquoi tu n'es jamais rentrée ?", "!3.ferry"],
      [
        "nova hard",
        "Parce que tu avais dit vrai. Le pilote du bac t'a cru, et il est revenu les chercher, cette nuit-là.",
        "!3.ferry !3.islet",
      ],
      ["nova hard", "Tu as lu le journal du bac ? Sofiane t'avait cru, il est revenu pour eux.", "!3.ferry 3.islet"],
      ["nova grief", "Et le quai était vide. Je ne rentrerai pas sans savoir où ils sont passés.", "!3.ferry"],
      ["ilan sad", "Dorn a donné leurs noms à une étoile. C'est pour ça que tout le monde les a oubliés."],
      ["nova doubt", "Pas tout le monde. Ceux qui avaient déjà signé, cette nuit-là, savent encore combien ils étaient. Dorn. Moi."],
      ["nova ask", "Alors explique-moi pourquoi toi, tu t'en souviens."],
      ["ilan doubt", "J'ai signé avant-hier. Je ne sais pas."],
      ["suri fear", "Mira se lève. On n'entend rien. On dirait qu'elle attend un nom, et je sais lequel.", "awa"],
      ["suri fear", "Mira se lève. On n'entend rien. On dirait quelqu'un qui cherche un mot.", "!awa"],
      ["algol", "Elle s'éteint, on l'oublie, puis elle revient. Attends-la là où elle n'est pas."],
    ],
    recap:
      "Nova est vivante. Elle n'est jamais rentrée parce que le second bac est revenu, cette nuit-là, devant un quai vide. Seuls ceux qui avaient déjà signé se souviennent des quarante et un, et elle ne comprend pas pourquoi Ilan s'en souvient.",
    beaten: [
      ["algol", "Ceux-là n'ont même plus de voix. Personne ne t'en voudra. Pas même eux."],
      ["nova fear", "Ilan, si tu les avales, plus personne ne les retrouvera. Jamais."],
      ["ilan doubt", "Et si je les écoute, et que je n'entends rien ?"],
      ["nova", "Alors on aura attendu avec eux. Pour une fois."],
    ],
    devour: [
      ["algol", "Treize. Ils n'ont fait aucun bruit."],
      ["suri sad", "J'ai rangé la deuxième assiette. Je ne sais plus pourquoi je la sortais.", "!awa"],
      ["suri", "J'ai encore son nom. Awa. Je l'avais écrit sur mon bras, au cas où.", "awa"],
    ],
    soothe: [
      [null, "'Tu rentres tard, ma fille ? Je te laisse une assiette.'"],
      ["suri grief", "C'est elle. C'est maman.", "awa"],
      ["ilan tender", "Elle ne t'en veut pas.", "awa"],
      ["suri fear", "Je connais cette voix. Ilan, dis-moi qui c'est.", "!awa"],
      ["ilan away", "Je ne sais pas.", "!awa"],
    ],
  },
  capella: {
    of: "Ceux qui ont décidé",
    before: [
      ["dorn tired", "Voilà Capella. Elle tient mes comptes : un trait de lumière pour chaque nom que j'ai donné."],
      ["ilan hard", "Quatre heures onze, commandante. Vous m'avez promis une réponse.", "!4.tapes"],
      [
        "dorn",
        "Le bac revenait. Il était à deux cents mètres. Les quarante et un étaient vivants quand j'ai écrit leurs noms.",
        "!4.tapes",
      ],
      ["ilan hard", "J'ai entendu la bande. Le bac était à deux cents mètres.", "4.tapes !shown"],
      ["ilan hard", "Vous avez entendu la bande avec moi. Dites-le à Nova.", "shown"],
      ["dorn grief", "J'avais coupé la radio du port, pour ne pas les entendre. Quand j'ai su qu'il arrivait, c'était écrit.", "!shown"],
      ["dorn grief", "Quand j'ai su qu'il arrivait, c'était écrit.", "shown"],
      ["nova angry", "Vous ne pouviez pas attendre une minute ?"],
      ["dorn", "Vous étiez coincée sur la jetée. Et à quatre heures cinq, mon dernier pilote est tombé dans la rade."],
      ["ilan ask", "Quel pilote ?"],
      [
        "dorn hard",
        "Un secouriste. Il avait cherché un bateau dans toute la ville, puis il avait signé, avec Algol. C'était vous, Vesper.",
      ],
      [null, "Le vaisseau qui tombe. La lumière, sur l'eau. C'était toi."],
      ["ilan shock", "J'ai signé il y a trois jours."],
      ["dorn tired", "Vous avez signé deux fois. La première, vous l'avez oubliée, et je vous ai laissé recommencer."],
      ["algol", "Elle dit vrai."],
    ],
    recap:
      "À quatre heures onze, le second bac était à deux cents mètres. Dorn avait coupé la radio et n'en a rien su. Son dernier pilote venait de tomber : c'était Ilan, qui avait déjà signé avec Algol cette nuit-là, et qui l'a oublié.",
    beaten: [
      ["algol", "Si je la mange, il n'y a plus de comptes. Ni les siens, ni les tiens."],
      ["dorn away", "Mon prénom, je l'ai donné il y a trente ans. Il n'y a plus qu'elle qui le sache. Décidez sans moi."],
      ["ilan hard", "Algol. Qu'est-ce que je t'ai donné, la première fois ?"],
      ["algol", "Demain. Demain, il ne restera que toi et moi."],
    ],
    devour: [
      ["algol", "Plus de livre. Plus de dettes. Tu devrais te sentir léger."],
      ["dorn doubt", "Excusez-moi. Je ne sais plus ce que je fais dans cette pièce. Est-ce que nous nous connaissons ?"],
      ["ilan sad", "Non, madame."],
    ],
    soothe: [
      ["dorn shock", "Elle vient de dire mon prénom. Hélène. Je m'appelais Hélène."],
      ["ilan ask", "Et les autres ? Ceux que vous avez donnés ?"],
      ["dorn grief", "Tous. Je me souviens de tous. C'est bien ce que je craignais."],
    ],
  },
  algol: {
    of: "Celle qui a regardé",
    before: [
      ["algol", "On y est. Tu vas te battre contre moi, dans un vaisseau qui est aussi moi. Je ne tricherai pas."],
      ["ilan grief", "Ma fille s'appelle Lou. Tu me l'as prise pendant deux ans.", "lou"],
      ["algol", "Tu m'as dit de prendre ce qui pesait le plus. Je t'ai obéi.", "lou"],
      ["ilan sad", "J'ai une fille, et je ne sais toujours pas son prénom.", "5.bedroom !lou"],
      ["algol", "Tu étais devant sa porte. Tu ne me l'as pas demandé.", "5.bedroom !lou"],
      ["ilan angry", "Qu'est-ce que je t'ai donné, la nuit du bac ?", "!5.bedroom"],
      ["algol", "Tu n'es pas allé voir chez toi. Le prénom de ta fille. Elle avait sept ans, elle est partie avec le bac.", "!5.bedroom"],
      ["ilan shock", "Je n'ai pas de fille.", "!5.bedroom"],
      [
        "algol",
        "Si. Tu m'as dit de prendre ce qui pesait le plus. Un prénom seul : elle vit, mais on l'oublie tous les soirs.",
        "!5.bedroom",
      ],
      ["ilan angry", "Deux ans que tu me regardes. Pourquoi moi ?"],
      ["algol", "J'avais une soeur, une étoile plus grosse que moi. Je l'ai mangée, un peu chaque jour. Elle n'a rien dit."],
      ["algol", "Je cherchais quelqu'un qui ait sacrifié les siens, lui aussi. Pour lui demander comment il dort."],
      ["ilan away", "Mal. Un peu mieux, depuis que je l'ai dit à quelqu'un.", "confessed"],
      ["ilan sad", "Il ne dort pas.", "!confessed"],
      ["nova tender", "Je suis là, Ilan. Vole.", "novaAlly"],
      ["algol", "Alors viens. Je suis la dernière qu'on t'ait annoncée."],
    ],
    recap:
      "La nuit du bac, pour pouvoir voler et sauver les quarante et un, Ilan a donné à Algol le prénom de sa fille. Elle est en vie, et tout le monde l'oublie chaque soir. Algol cherchait quelqu'un qui ait sacrifié les siens, comme elle a vidé sa soeur.",
    beaten: [
      [null, "L'oeil d'Algol tremble. Au bord de la mer, une ligne claire apparaît."],
      ["algol", "Voilà. Je ne tombe plus."],
      ["ilan doubt", "C'est fini ?"],
      ["algol", "Tu as tellement sommeil. Ferme les yeux, Ilan. Il va faire jour."],
    ],
  },
  sol: {
    of: "Le soleil d'Algol",
    before: [
      ["algol", "Tu cherches la sortie. J'espérais que tu te plairais ici."],
      ["ilan doubt", "Ce soleil n'a pas bougé de la journée."],
      ["algol", "Il est peint. C'est ma paupière. Tu es dans mon oeil depuis hier soir."],
      ["ilan angry", "Je t'avais arrêtée."],
      ["algol", "Oui. Alors je t'ai mis à l'abri. Dehors, il fait nuit, et ton histoire n'est pas finie."],
      ["child smile", "Vas-y. J'attends de l'autre côté.", "met"],
      ["ilan tender", "J'arrive.", "met"],
      ["nova grief", "Ne le casse pas. S'il te plaît. On est bien, là.", "!met"],
      ["ilan sad", "Tu n'es pas là, Nova. Aucun de vous n'est là.", "!met"],
      ["ilan hard", "Ma fille est dehors. Ouvre l'oeil, Algol."],
      ["algol", "Il faudra que tu l'ouvres toi-même."],
    ],
    recap:
      "Cette journée n'existe pas : Algol tient Ilan endormi dans son oeil, et le soleil est sa paupière. Sa fille est dehors. Pour sortir, il doit ouvrir l'oeil de force.",
    beaten: [
      [null, "Le soleil se fend. Derrière, il pleut. Awa pose sa cuillère et te regarde partir."],
      ["awa sad", "Allez-y, monsieur Vesper. On sait bien qu'on n'est pas vrais. Dites seulement nos noms à quelqu'un."],
      ["algol", "Je n'ai qu'une porte : ce que j'ai vu de toi en premier. Le quai."],
      ["ilan fear", "La nuit du bac."],
    ],
  },
  vesper: {
    of: "Celle qui arrive avant la nuit",
    before: [
      [null, "Une lumière se lève sur la mer, avant toutes les autres. Très blanche, très calme."],
      ["ilan doubt", "Il devait y en avoir cinq."],
      ["algol", "Celle-ci n'était pas annoncée. On l'appelle l'étoile du soir. Son vrai nom, c'est Vesper."],
      ["ilan shock", "C'est le mien."],
      ["algol", "Les autres avaient avalé des tas de rancunes. Celle-ci n'en a mangé qu'une. La tienne."],
      ["ilan ask", "Contre qui ?"],
      ["algol", "Contre l'homme en gilet orange. Elle connaît tes rites, tes ruses, et tout ce que tu te dis la nuit."],
      ["lou tender", "Papa ? Elle te ressemble pas tant que ça.", "lou"],
      ["child tender", "Elle te ressemble pas tant que ça, tu sais.", "!lou"],
      ["ilan hard", "Alors je vais lui parler. Même si elle tire."],
    ],
    recap:
      "La dernière étoile n'était pas annoncée. Elle s'appelle Vesper, comme lui : c'est toute la haine qu'Ilan garde contre l'homme en gilet orange, contre lui-même.",
    beaten: [
      [null, "Vesper ne tombe pas. Elle descend jusqu'à la hauteur du quai, et elle attend."],
      ["algol", "Tu as cessé de lui en vouloir. La nuit s'ouvre. Je peux y changer une chose. Une seule."],
      ["ilan ask", "À quel prix ?"],
      ["algol", "Ça dépend de ce que tu changes. Mais quelqu'un paiera."],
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
    lack: "Il te faut douze noms dans ton carnet, et avoir déjà dit la vérité à quelqu'un.",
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
