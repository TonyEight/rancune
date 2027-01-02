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
    {
      star: "betelgeuse",
      air: "ember",
      size: 0.3,
      at: 0.62,
      text: "Une étoile qui meurt tombe. Si elle touche la mer, une vague emporte la côte.",
    },
    {
      star: "mira",
      air: "tide",
      size: 0.16,
      at: 0.72,
      text: "Ceux qui l'arrêtent en plein ciel s'appellent les Veilleurs.",
    },
    {
      star: "algol",
      air: "iris",
      size: 0.2,
      at: 0.6,
      text: "Ils signent avec une petite étoile encore en vie : elle les porte, et ils la paient.",
    },
    {
      star: "betelgeuse",
      air: "sodium",
      size: 0.12,
      at: 0.8,
      text: "Cinq étoiles visent la même ville : Port-Sel.",
    },
  ],
  recap:
    "Une étoile qui meurt tombe, et sa vague emporte la côte. Les Veilleurs l'arrêtent en plein ciel, chacun avec une petite étoile qui le porte et qu'il paie.",
};

/** Who each announced star is, before she is fought. The last ones are introduced by their own scene. */
export const PORTRAITS = {
  betelgeuse: {
    rank: "La première étoile",
    text: "Une géante rouge. Elle bat lentement, comme un coeur trop gros.",
  },
  antares: {
    rank: "La deuxième étoile",
    text: "Le coeur du Scorpion. Elle a mordu tout ce qui l'entourait.",
  },
  mira: {
    rank: "La troisième étoile",
    text: "Elle s'éteint, on l'oublie, puis elle se rallume ailleurs.",
  },
  capella: {
    rank: "La quatrième étoile",
    text: "L'étoile de Dorn. Elle pèse tout le monde, et elle condamne.",
  },
  algol: {
    rank: "La cinquième étoile",
    text: "Deux étoiles en une : la petite a vidé la grande. C'est ton vaisseau.",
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

/**
 * Presentation of the star of a night, as the chapter may show it.
 * @param {string} star
 */
export const rising = (star) => VEILED[star] ?? PORTRAITS[star];
