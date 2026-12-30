/**
 * What ties the scenes together: how the stars are introduced, what happened the night before, and why one goes
 * from a place to the next.
 *
 * None of it carries a new fact of the plot: it says again in plain words what every player has already heard, or
 * the reason of a move. A sentence here is true whatever the places seen and the answers given.
 */

/**
 * The first images, before anybody speaks. star, air and size: what the sky shows meanwhile; text: what is told.
 */
export const LEGEND = {
  shots: [
    { star: "betelgeuse", air: "ember", size: 0.3, at: 0.62, text: "Une étoile brûle très longtemps. Puis elle s'épuise, et elle tombe." },
    {
      star: "antares",
      air: "brass",
      size: 0.44,
      at: 0.5,
      text: "Quand elle touche la mer, une vague se lève. Il ne reste rien de la côte.",
    },
    {
      star: "mira",
      air: "tide",
      size: 0.16,
      at: 0.72,
      text: "On peut l'arrêter avant. Il faut monter jusqu'à elle, et se battre. Ceux qui le font s'appellent les Veilleurs.",
    },
    {
      star: "algol",
      air: "iris",
      size: 0.2,
      at: 0.6,
      text: "Un Veilleur ne vole pas seul. Il signe avec une petite étoile encore en vie : elle le porte, et il la paie.",
    },
    {
      star: "betelgeuse",
      air: "sodium",
      size: 0.12,
      at: 0.8,
      text: "Cette semaine, cinq étoiles vont tomber sur la même ville. Elle s'appelle Port-Sel.",
    },
  ],
  recap:
    "Une étoile qui meurt tombe, et sa vague emporte la côte. Les Veilleurs l'arrêtent en plein ciel, chacun avec une petite étoile qui le porte et qu'il paie.",
};

/** Who each announced star is, before she is fought. The last ones are introduced by their own scene. */
export const PORTRAITS = {
  betelgeuse: {
    rank: "La première étoile",
    text: "Une géante rouge, si gonflée qu'elle a touché ses propres planètes. Elle bat lentement, comme un coeur trop gros.",
  },
  antares: {
    rank: "La deuxième étoile",
    text: "Le coeur du Scorpion. Elle a mordu tout ce qui l'entourait, et il ne lui reste que ses dards.",
  },
  mira: {
    rank: "La troisième étoile",
    text: "Elle s'éteint, on l'oublie, puis elle se rallume ailleurs. Aucun marin n'a jamais su où la chercher.",
  },
  capella: {
    rank: "La quatrième étoile",
    text: "C'est l'étoile de Dorn. Elles ont signé il y a trente ans, et la commandante porte son nom. Elle pèse tout le monde, et elle condamne.",
  },
  algol: {
    rank: "La cinquième étoile",
    text: "Deux étoiles en une : la petite a vidé la grande. Les marins l'appellent l'oeil, parce qu'elle cligne. C'est ton vaisseau.",
  },
};

/** What the sky shows at the beginning of the night when its star must not be named yet. */
export const VEILED = {
  algol: { rank: "La cinquième étoile", text: "Personne ne l'a vue se lever. Le ciel est vide, et elle doit tomber cette nuit." },
};

/** What happened the night before, in the order of the nights. The sixth one remembers nothing. */
export const YESTERDAY = [
  "Tu as donné un oeil à Algol, et tu voles. Quelque part dans cette ville vide, il y a ta soeur Nova.",
  "Sur le quai, Suri et toi avez trouvé quarante et une valises. Leurs propriétaires parlaient dans le feu de Bételgeuse. Ils ne sont jamais partis, et toute la ville les a oubliés.",
  "Dorn a avoué. Quand elle n'a plus de pilote, elle donne un nom à l'étoile : l'étoile s'arrête, et tout le monde oublie la personne. Elle l'a fait aux quarante et un du quai. Suri se demande qui on lui a pris, à elle.",
  "Tu as retrouvé Nova. Elle t'a appris que le second bac était venu pour de vrai, devant un quai vide. Et elle t'a demandé pourquoi toi, tu te souviens des quarante et un.",
  "Le second bac arrivait quand Dorn a donné les noms, et elle ne le savait pas. Son dernier pilote venait de tomber dans la rade : c'était toi. Tu avais déjà signé avec Algol, et tu l'avais oublié.",
  null,
  "Cette journée n'existait pas. Algol te gardait endormi dans son oeil. Tu en es sorti par la seule porte qu'elle avait : la nuit du bac, il y a deux ans.",
];

/** Why one goes to each place, said on the way. Keys are those of nights.js. */
export const WAYS = {
  "1.quay": "Tu commences par l'endroit où tout s'est arrêté, il y a deux ans : le quai du dernier bac.",
  "1.market": "Si quelqu'un vit encore ici, il vient se servir sous la halle. Nova, peut-être.",
  "1.clinic": "Si Nova a été blessée, c'est ici qu'on l'a amenée. Suri connaît les couloirs.",
  "1.lighthouse": "Du phare, on voyait tout le port. Le gardien a peut-être noté où Nova est partie.",
  "1.pier": "C'est sur cette jetée qu'on a vu ta soeur pour la dernière fois.",
  "1.tickets": "Combien étaient-ils vraiment, ce soir-là ? Le guichetier gardait un talon par personne.",
  "1.car": "Tu as laissé ta voiture au port, il y a deux ans. Elle y est encore, et la portière est ouverte.",
  "1.tank": "D'en haut, on voit toute la ville. Si Nova a allumé une lampe, vous la verrez.",
  "1.star": "Les heures sont passées. Le ciel rougit au-dessus de la rade, et vous montez à sa rencontre.",
  "2.tunnel": "Les gens du quai venaient bien de quelque part. Une seule route mène au port, et la voici.",
  "2.cranes": "Des fils barrent le port. Quelqu'un les tend toutes les nuits, et Suri veut savoir qui.",
  "2.register": "Dorn note tout ce qu'elle décide dans un livre. Vous allez le lire sans lui demander.",
  "2.tower": "Dorn t'a dit de venir seul. Tu montes avec une question : qui a effacé ces gens ?",
  "2.dinner": "Suri t'invite à manger. Elle dit que c'est pour toi. Elle n'aime pas être seule à table.",
  "2.dam": "Algol insiste pour passer par ici. Elle a quelque chose à te montrer.",
  "2.dormitory": "Les autres pilotes savent peut-être qui efface les gens. C'est ici qu'ils dormaient.",
  "2.broker": "Quelqu'un, en ville, vend des noms. Il sait forcément d'où ils viennent.",
  "2.star": "Les heures sont passées. Antarès descend sur la ville, et Dorn vous parle depuis la tour.",
  "3.school": "Une classe entière devait prendre le bac. Vous venez voir qui manquait à l'appel.",
  "3.archives": "Suri a pris la clé, mais elle n'ose pas entrer. C'est toi qui cherches. Elle attend à la radio.",
  "3.josue": "Josué était sur le quai, et il a nagé. Il a demandé à te voir, sans Suri.",
  "3.ferry": "Le vaisseau rouge est là, au-dessus du bac échoué. C'est celui de ta soeur.",
  "3.hush": "La nuit du bac, les blessés étaient ici. Suri ne veut pas passer devant sans s'arrêter.",
  "3.playground": "Vous cherchez de rue en rue. Dans le parc, quelque chose bouge encore.",
  "3.chapel": "Il y a de la lumière dans la chapelle. Quelqu'un d'autre se souvient donc des quarante et un.",
  "3.islet": "Au large, une bouée sonne depuis la nuit du bac. Personne n'est jamais allé voir pourquoi.",
  "3.star": "Une lueur s'allume au large, s'éteint, se rallume. C'est Mira, et quelqu'un d'autre l'attendait.",
  "4.office": "Dorn t'invite dans son bureau. Avant de répondre, elle a quelque chose à te proposer.",
  "4.guard": "La vérité sur cette nuit-là est dans la tour. Ses derniers pilotes en gardent l'entrée.",
  "4.names": "Les noms que Dorn a donnés sont rangés sous la tour. Ceux du quai y sont peut-être.",
  "4.valises": "Suri ne répond plus à la radio. Tu la retrouves là où tout a commencé.",
  "4.radio": "Une voix t'appelle sur votre vieille fréquence, à Nova et à toi. Elle parle bas.",
  "4.tapes": "Nova t'a donné rendez-vous dans la tour. S'il reste une trace de cette minute, elle est là.",
  "4.camp": "Les passagers du premier bac vivent en face. Ils étaient là, cette nuit-là. Tu veux les entendre.",
  "4.viaduct": "Nova a suivi un train qui part de la tour. Elle veut savoir ce que Dorn fait sortir de la ville.",
  "4.star": "Dorn avait promis de répondre ici, devant son étoile. Elle est venue.",
  "5.house": "Algol a dit que la réponse était restée dans ta maison. Vous y avez grandi, Nova et toi.",
  "5.water": "Avant le dernier combat, Suri veut voir où sont ceux du quai. Pas leurs voix. Eux.",
  "5.microphone": "Si tu tombes ce soir, plus personne ne parlera des quarante et un. Le micro du port marche encore.",
  "5.bedroom": "Dans ta maison, un pan de mur sonne creux. Algol, pour une fois, ne dit rien.",
  "5.roof": "Suri veut te parler avant le dernier combat. Elle a choisi le toit de la clinique.",
  "5.abyss": "Nova veut descendre sous le quai. Quelque chose y garde un souvenir qu'elle n'a plus.",
  "5.star": "Tu coupes les moteurs au milieu de la rade. Il n'y a plus rien à attendre du ciel : elle est là, autour de toi.",
  "6.table": "On t'attend pour manger. Tout le monde a l'air de trouver ça normal.",
  "6.noon": "Tout le monde descend au port. Il paraît que c'est jour de sortie.",
  "6.beach": "Il fait trop beau pour rester enfermé. Tu marches jusqu'à la mer.",
  "6.checkup": "Suri veut regarder ton oeil. Elle dit que c'est juste pour être tranquille.",
  "6.outing": "Des enfants passent en rang, avec des seaux. La dernière se retourne vers toi.",
  "6.edge": "Tu veux voir ce qu'il y a après la ville. Personne ne comprend pourquoi.",
  "6.chair": "Le soir devrait tomber. Il ne tombe pas, et la table est toujours mise.",
  "6.star": "La journée ne finit pas. Tu marches droit vers le soleil.",
  "7.queue": "Tu es revenu deux ans en arrière. Ils sont tous là, vivants, et ils font la queue.",
  "7.gangway": "Le premier bac va partir. Sur la passerelle, un homme en gilet orange tient une petite main.",
  "7.second": "Quatre heures dix. Cette fois, tu sais que le second bac arrive. Il faut qu'il voie le quai.",
  "7.ledger": "Quatre heures onze. Dorn est seule devant son livre, et tu sais ce qu'elle va écrire.",
  "7.star": "Tu as fait tout ce que tu pouvais sur ce quai. Il ne reste qu'à lever les yeux.",
};

/**
 * Presentation of the star of a night, as the chapter may show it.
 * @param {string} star
 */
export const rising = (star) => VEILED[star] ?? PORTRAITS[star];
