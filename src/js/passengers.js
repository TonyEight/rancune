/**
 * The people of the crossing: forty strangers that the stars have swallowed, and the twelve powers they lend.
 *
 * Nobody here belongs to the story. Each one brings a power, and a second form of it once they have told what they never
 * told, or when somebody of the same trade sits beside them. Eight pairs of powers change the way to play. The functions at
 * the end of the file are called by the rules of a fight at the moment each one names.
 */
import { burn } from "./arms.js";
import { counter } from "./counter.js";
import { callFree } from "./dark.js";
import { between, mark, orbless, relive, say, wound } from "./world.js";

/** family: what the power touches, which is also its colour and its sign. one, two: what it does, then its second form. */
export const GIFTS = {
  weld: {
    name: "Trait de feu",
    family: "strike",
    one: "Tes percées laissent une ligne qui brûle.",
    two: "La ligne brûle deux fois plus longtemps.",
  },
  relay: {
    name: "Ligne directe",
    family: "strike",
    one: "Une riposte marque les deux ennemis les plus proches.",
    two: "Elle coupe aussi leur attaque.",
  },
  piano: {
    name: "Pédale",
    family: "strike",
    one: "Une frappe juste résonne dans tout le ciel.",
    two: "Elle résonne deux fois plus fort.",
  },
  flare: {
    name: "Fusées",
    family: "strike",
    one: "Tous les douze abattus, trois fusées partent.",
    two: "Tous les sept abattus.",
  },
  swim: {
    name: "Bras tendu",
    family: "guard",
    one: "Qui tombe à l'eau tient deux fois plus longtemps.",
    two: "Et revient seul à bord.",
  },
  net: {
    name: "Filet",
    family: "guard",
    one: "Chaque tir arrêté par tes traits devient une braise.",
    two: "Le bac arrête aussi deux tirs à chaque attaque.",
  },
  seam: {
    name: "Surjet",
    family: "guard",
    one: "Toutes tes figures arrêtent les tirs, même loin du bac.",
    two: "Leurs traits tiennent deux fois plus longtemps.",
  },
  nurse: {
    name: "Garrot",
    family: "guard",
    one: "Une vie te revient au milieu de chaque rade.",
    two: "Et un voile te protège au départ.",
  },
  clock: {
    name: "Contretemps",
    family: "gesture",
    one: "Ton instant juste est un tiers plus large.",
    two: "Et le temps figé dure deux fois plus.",
  },
  twins: {
    name: "Deux coques",
    family: "gesture",
    one: "Un double vole en face de toi et compte comme un point de ta figure.",
    two: "Et il tire avec toi.",
  },
  lamp: {
    name: "Faisceau",
    family: "gesture",
    one: "Qui vise le bac est marqué.",
    two: "Et l'attaque s'annonce une seconde plus tôt.",
  },
  watch: {
    name: "Garde de nuit",
    family: "gesture",
    one: "Le bac porte ton emprise : Algol ne prend plus les commandes.",
    two: "Et tes pouvoirs obscurs coûtent un tiers de moins.",
  },
};

/** What each family is called, and the colour it wears. */
export const FAMILIES = {
  strike: { name: "Frappe", hue: "gold" },
  guard: { name: "Protège", hue: "pale" },
  gesture: { name: "Change un geste", hue: "violet" },
};

/** Two powers that answer each other. */
export const DUOS = {
  web: { pair: ["relay", "weld"], name: "Filet de feu", text: "Chaque riposte tend une ligne de feu vers les ennemis qu'elle marque." },
  beat: { pair: ["clock", "piano"], name: "La mesure", text: "Une frappe juste tombe deux fois." },
  hem: { pair: ["twins", "seam"], name: "Ourlet", text: "Le bac entre dans tes figures, où qu'il soit." },
  pincer: { pair: ["weld", "twins"], name: "Tenaille", text: "Ton double perce aussi, de l'autre côté du ciel." },
  bass: { pair: ["piano", "net"], name: "Basse continue", text: "Chaque tir arrêté te rend du temps figé." },
  open: { pair: ["relay", "lamp"], name: "Ligne ouverte", text: "Tes marques ne s'effacent plus." },
  board: {
    pair: ["swim", "weld"],
    name: "À l'abordage",
    text: "Les tombés reviennent seuls, et ta percée se recharge deux fois plus vite.",
  },
  midnight: { pair: ["watch", "clock"], name: "Minuit pile", text: "Une frappe juste lance ton premier pouvoir obscur, sans rien coûter." },
};

/**
 * Somebody: their name, their trade, their power, what they say on the quay, and what they tell after two stretches.
 * @param {string} gift
 * @param {string} name
 * @param {string} trade
 * @param {string} says
 * @param {string[]} tells
 * @param {boolean} [mute] says nothing on the quay. What they tell then is read nowhere else.
 */
const who = (gift, name, trade, says, tells, mute = false) => ({ gift, name, trade, says, tells, mute });

/** The forty, in the order in which they are met: thirty at first, then five more for each star. */
export const PEOPLE = {
  mireille: who("weld", "Mireille", "soudeuse", "J'ai fermé des coques toute ma vie. La mienne fuit encore.", [
    "J'ai signé le contrôle d'une cale où je n'étais pas descendue. Trois hommes y travaillaient. Je connais leurs prénoms. Je ne les ai jamais dits.",
  ]),
  anselme: who("relay", "Anselme", "opérateur radio", "Parle, je transmets.", [
    "Un bateau appelait. Je l'ai fait attendre, pour finir mon café. Deux minutes. J'ai écrit dans le registre qu'il n'avait pas appelé.",
  ]),
  solange: who("piano", "Solange", "pianiste d'hôtel", "On me demandait toujours la même chanson. Je la déteste.", [
    "Mon élève jouait mieux que moi. Je lui ai dit d'arrêter, que ça ne menait à rien. Elle m'a crue. Elle vend des billets au port.",
  ]),
  rene: who("flare", "René", "artificier", "Compte jusqu'à douze et baisse la tête.", [
    "L'année où mon fils est mort, j'ai quand même tiré le feu du quatorze. Tout le monde a applaudi. J'ai salué.",
  ]),
  talia: who("swim", "Talia", "nageuse", "L'eau, je connais. C'est le bord qui me manque.", [
    "J'en ai sorti un, et j'ai laissé l'autre. Ils se tenaient par la main. J'ai dû ouvrir les doigts.",
  ]),
  firmin: who("net", "Firmin", "pêcheur", "Rien ne se perd. On trie après.", [
    "J'ai remonté une alliance dans un filet, avec un prénom dedans. Je l'ai vendue. Le prix d'un moteur d'occasion.",
  ]),
  odette: who("seam", "Odette", "couturière", "Montre-moi ce trou dans ta manche.", [
    "J'ai cousu la robe de mariée de la femme que mon mari aimait. Chaque point, bien droit. Elle m'a remerciée.",
  ]),
  ines: who("nurse", "Inès", "infirmière de nuit", "Assieds-toi. Tu trembles, et tu ne le sais pas.", [
    "Une vieille dame m'a demandé de rester. J'avais onze chambres. Je lui ai dit que je revenais. Je suis revenue, oui.",
  ]),
  leopold: who("clock", "Léopold", "horloger", "Tu as quatre minutes de retard. Ce n'est pas grave, moi aussi.", [
    "J'ai avancé la pendule de ma mère pour qu'elle croie que j'étais resté longtemps. Elle le savait. Elle la remettait à l'heure quand je partais.",
  ]),
  jumeaux: who("twins", "Sacha et Noé", "frères, mécaniciens", "On parle à deux. Ça va plus vite.", [
    "Un seul de nous deux avait signé. On n'a jamais dit lequel. Même entre nous, on ne le dit pas.",
  ]),
  gaspard: who("lamp", "Gaspard", "gardien de phare", "Je vois venir. C'est tout ce que je sais faire.", [
    "J'ai éteint, une nuit, une seule, pour voir les étoiles. Il n'y a pas eu d'accident. Je n'en ai jamais reparlé, et je n'ai plus jamais bien dormi.",
  ]),
  berthe: who("watch", "Berthe", "veilleuse", "Donne, je garde. Dors un peu.", [
    "On me payait pour rester éveillée près des mourants. Je leur disais des choses que je n'ai jamais dites à mes enfants.",
  ]),
  coline: who("weld", "Coline", "chaudronnière", "Si ça tient, c'est moi. Si ça lâche, c'est moi aussi.", [
    "Mon père ne voulait pas d'une fille à l'atelier. J'ai attendu qu'il ne puisse plus parler pour lui montrer mes mains.",
  ]),
  youssef: who("swim", "Youssef", "scaphandrier", "En bas, on n'entend que soi. On s'habitue.", [
    "J'ai trouvé un bateau que tout le monde cherchait. Il y avait des familles sur le quai. J'ai dit qu'on ne voyait rien, au fond.",
  ]),
  marguerite: who("relay", "Marguerite", "standardiste", "Ne quittez pas.", [
    "J'écoutais. On n'avait pas le droit, mais j'écoutais. Un homme a dit qu'il allait le faire. J'ai raccroché tout doucement.",
  ]),
  muet1: who(
    "lamp",
    "L'homme au ciré",
    "ne dit rien",
    "Il regarde le bac, puis la place qu'il prendrait.",
    [
      "Il sort de son ciré une liste de quarante noms. Le sien est barré.",
      "Il te montre le dernier de la liste. Il n'y a rien d'écrit, seulement un trait, pour que quelqu'un signe.",
      "Il te tend le crayon. Il ne se rappelle plus son prénom. Tu en écris un, le premier qui te vient.",
      "Il le lit. Il le répète sans bruit. Puis il range la liste, et il a l'air de quelqu'un qu'on vient d'appeler.",
    ],
    true,
  ),
  fanny: who("seam", "Fanny", "voilière", "Une voile, c'est une promesse avec des coutures.", [
    "J'ai vu que le tissu était brûlé par le sel. J'ai livré quand même : il pleuvait, ils étaient pressés, moi aussi.",
  ]),
  aristide: who("piano", "Aristide", "accordeur", "Une corde trop tendue, on l'entend avant qu'elle casse.", [
    "Je suis sourd depuis six ans. Personne ne s'en est aperçu. J'accorde de mémoire.",
  ]),
  paule: who("net", "Paule", "mareyeuse", "Combien il en reste, et à quel prix ?", [
    "Ma soeur m'avait prêté de l'argent. Elle ne l'a jamais réclamé. C'est pour ça que je ne lui parlais plus.",
  ]),
  victor: who("flare", "Victor", "soldat", "On m'a appris à viser. Pas à m'arrêter.", [
    "J'ai tiré en l'air toute la guerre. Mon voisin de tranchée l'a vu. Il n'a rien dit, et c'est lui qu'on a envoyé à ma place.",
  ]),
  denise: who("clock", "Denise", "cheffe de gare", "Le dernier train, c'est moi qui le siffle.", [
    "Un garçon courait sur le quai. J'ai sifflé à l'heure. Il avait un bouquet.",
  ]),
  ali: who("nurse", "Ali", "brancardier", "Tu prends les pieds, je prends la tête.", [
    "On avait une seule place. Le plus jeune, ou celui qui criait. J'ai pris celui qui criait, parce que je ne supportais plus de l'entendre.",
  ]),
  muet2: who(
    "twins",
    "Les deux soeurs",
    "ne disent rien",
    "Elles se tiennent par la manche. Une seule te regarde.",
    [
      "Celle qui ne regardait pas tourne enfin la tête. C'est le même visage, avec dix ans de plus.",
      "L'une est tombée, l'autre l'a cherchée. Dix ans. Elle a fini par se laisser tomber au même endroit.",
      "Elles n'avaient plus rien à se dire, alors elles se tiennent la manche.",
      "Quand le bac penche, la plus vieille met la main devant la plus jeune. Comme avant, comme si de rien n'était.",
    ],
    true,
  ),
  hector: who("watch", "Hector", "gardien d'usine", "Rien à signaler. Ça fait trente ans que je l'écris.", [
    "J'ai vu la fumée à trois heures dix. J'ai écrit trois heures quarante. On m'avait dit que le retard serait pour moi.",
  ]),
  rosalie: who("weld", "Rosalie", "verrière", "Le feu, il faut lui parler bas.", [
    "J'ai soufflé un vase pour chacun de mes enfants. J'en ai cassé un exprès, le jour où il est parti sans dire au revoir.",
  ]),
  simon: who("relay", "Simon", "facteur", "J'ai encore une lettre pour quelqu'un. Je ne sais plus qui.", [
    "Je l'ai ouverte. C'était une lettre de rupture. Je l'ai gardée, et pendant un an il m'a offert un verre en me demandant s'il y avait du courrier.",
  ]),
  blanche: who("nurse", "Blanche", "sage-femme", "J'ai vu arriver du monde, dans cette ville. Pas toi, pourtant.", [
    "J'ai dit à une mère qu'il n'avait pas souffert. Je n'en savais rien. Je l'ai dit à toutes, ensuite.",
  ]),
  octave: who("lamp", "Octave", "projectionniste", "Je n'ai jamais vu une fin. Je changeais la bobine.", [
    "Ma femme venait chaque soir, au dernier rang. Je croyais que c'était pour les films. Elle attendait que je descende.",
  ]),
  nadege: who("swim", "Nadège", "sauveteuse", "Je compte les têtes. Il en manque toujours une.", [
    "Le petit m'avait fait signe. J'ai cru qu'il jouait. Je lui ai rendu son signe.",
  ]),
  eugene: who("net", "Eugène", "brocanteur", "Tout a servi à quelqu'un. Même toi.", [
    "J'achetais aux veuves. Je disais toujours que ça ne valait rien. Une m'a donné la montre, pour me consoler.",
  ]),
  adele: who("clock", "Adèle", "danseuse", "Cinq, six, sept, et tu respires.", [
    "Je suis tombée le soir de la première. Ma doublure est entrée. J'ai prié pour qu'elle tombe aussi. Elle est tombée.",
  ]),
  muet3: who(
    "watch",
    "La femme au manteau",
    "ne dit rien",
    "Elle porte un manteau d'homme, boutonné de travers.",
    [
      "Elle déboutonne le manteau. Dessous, il y en a un autre, plus petit. Puis un autre encore.",
      "Elle les a tous mis, le soir où l'on a dit d'évacuer. Un par personne. Elle devait les rendre de l'autre côté.",
      "Il n'y avait personne de l'autre côté.",
      "Elle te pose le plus petit sur les épaules. Il ne te va pas. Elle le lisse quand même, avec le plat de la main.",
    ],
    true,
  ),
  baptiste: who("flare", "Baptiste", "mineur", "Douze pas, puis on ferme les yeux.", [
    "J'avais mal compté les charges. Je l'ai su en remontant. J'ai dit : tout est bon, vous pouvez y aller.",
  ]),
  esther: who("piano", "Esther", "chanteuse", "Ne me demande pas de chanter. Demande-moi autre chose.", [
    "La chanson était de ma soeur. Elle est passée partout, avec mon nom. Elle l'écoutait à la radio, et elle montait le son.",
  ]),
  jumelles: who("twins", "Ida et Max", "trapézistes", "L'un lâche, l'autre tient. On change chaque soir.", [
    "On s'était disputés avant d'entrer. Une bêtise. J'ai tenu une demi-seconde de moins. Il ne m'en a jamais parlé.",
  ]),
  lucien: who("seam", "Lucien", "chirurgien", "Ça va tirer un peu.", [
    "Ma main tremblait depuis le printemps. J'ai opéré jusqu'à l'automne. Je connais le nombre.",
  ]),
  celeste: who("lamp", "Céleste", "astronome", "J'en ai nommé une. Elle est tombée la première.", [
    "J'avais calculé l'heure. On m'a demandé de me taire, pour éviter la panique. J'ai bien dormi, cette nuit-là.",
  ]),
  abel: who("net", "Abel", "éclusier", "Ça passe ou ça attend. Moi, j'ouvre.", [
    "Il y avait un enfant dans la barque. J'ai ouvert trop vite, pour l'impressionner. Il riait.",
  ]),
  georgette: who("relay", "Georgette", "institutrice", "Levez la main, et parlez chacun votre tour.", [
    "J'en ai puni un pour un mot que je n'avais pas compris. C'était sa langue. Ça voulait dire maman.",
  ]),
  muet4: who(
    "swim",
    "Le garçon aux pieds nus",
    "ne dit rien",
    "Il est trempé. Il a dû essayer de traverser seul.",
    [
      "Il te montre l'eau, puis lui, puis l'eau. Sept fois. Il a essayé sept fois.",
      "Tu lui demandes qui l'attend. Il hausse les épaules. Il ne nage pas vers quelqu'un.",
      "Il dessine une maison sur la buée de la vitre. Il y a de la lumière aux fenêtres, et personne dedans.",
      "Avant de descendre, il retire ses mains de ses poches. Il t'a gardé un galet de chaque essai.",
    ],
    true,
  ),
};

/** Everybody, in order. */
export const NAMES = Object.keys(PEOPLE);

/** The question asked at the fourth quay, and what each answer gives. */
export const QUESTION = {
  ask: "On m'attend, là-bas ?",
  truth: {
    name: "Non. Personne ne sait que tu es là.",
    gives: "Tu perds ce passager, et son pouvoir.",
    told: "Merci. Je préfère descendre ici, alors.",
  },
  lie: {
    name: "Oui. Ils ont laissé une lumière.",
    gives: "Tu le gardes. Mais plus personne ne se confiera cette nuit.",
    told: "D'accord. Les autres ont entendu ta voix. Plus personne ne te parle.",
  },
};

/** Numbers of the powers. */
const GIFT = {
  fire: { last: 2, force: 150, half: 0.55 },
  ring: 46,
  rockets: { n: 3, force: 130 },
  time: { swim: 2, alone: 2.4, soon: 1 },
  net: { shots: 2, back: 5 },
  fence: 2,
  wide: 1.35,
  drain: 0.5,
  dark: 0.67,
  double: 0.6,
};

/**
 * Degree of a power on board: 0 when nobody brings it, 1, or 2 for its second form.
 * @param {object} w
 * @param {string} gift
 */
export const gift = (w, gift) => w.boat?.gifts[gift] ?? 0;

/**
 * Whether a pair sits on board.
 * @param {object} w
 * @param {string} id
 */
export const duo = (w, id) => !!w.boat?.duos.has(id);

/**
 * Powers and pairs brought by a crew. Two of the same trade give the second form, and so does somebody who has confided.
 * @param {{ id: string, told?: boolean }[]} crew
 */
export function strengths(crew) {
  const gifts = {};
  for (const { id, told } of crew) {
    const power = PEOPLE[id]?.gift;
    if (power) gifts[power] = Math.min(2, (gifts[power] ?? 0) + (told ? 2 : 1));
  }
  const duos = new Set(Object.keys(DUOS).filter((k) => DUOS[k].pair.every((p) => gifts[p])));
  return { gifts, duos };
}

/**
 * Counts again who is there: on board, or in the water and still within reach.
 * @param {object} w
 */
export function muster(w) {
  const b = w.boat;
  Object.assign(b, strengths([...b.aboard, ...b.swimmers.map((s) => s.who)]));
  // The double that fires is the one of the reinforcements of the survival.
  w.build.surge[b.gifts.twins === 2 ? "add" : "delete"]("twins");
}

/**
 * The double of the ship, when somebody brings it: a corner of every figure.
 * @param {object} w
 */
export const doubleOf = (w) => (gift(w, "twins") ? { x: -w.me.x, y: w.me.y } : null);

/**
 * A breakthrough has just ended.
 * @param {object} w
 * @param {number[]} from
 * @param {number[]} to
 */
export function pierced(w, from, to) {
  const n = gift(w, "weld");
  if (!n) return;
  const { last, force, half } = GIFT.fire;
  const line = (a, b) => {
    burn(w, { x: a[0], y: a[1], x2: b[0], y2: b[1], half }, last * n, force * w.build.damage);
    say(w, "lent", { gift: "weld", x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 });
  };
  line(from, to);
  if (duo(w, "board")) w.me.dashWait *= 0.5;
  if (!duo(w, "pincer")) return;
  const [a, b] = [from, to].map(([x, y]) => [-x, y]);
  line(a, b);
  for (const f of w.foes)
    if (!f.dead && !f.away && Math.abs(f.y - b[1]) < 3 && Math.abs(f.x - b[0]) < 0.8 + f.r)
      wound(w, f, 60 * w.build.damage * GIFT.double, { how: "slash", angle: Math.PI / 2 });
}

/**
 * An attack has just been cut: the message goes to the two nearest enemies.
 * @param {object} w
 * @param {object} from
 */
export function passed(w, from) {
  const n = gift(w, "relay");
  if (!n || w.boat.passing) return;
  w.boat.passing = true;
  const near = w.foes
    .filter((f) => f !== from && !f.dead && !f.away && !f.unmarked && f.kind !== "soul" && f.y < 8.4)
    .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y) || a.id - b.id)
    .slice(0, 2);
  for (const f of near) {
    if (n > 1) counter(w, f);
    mark(w, f);
    say(w, "lent", { gift: "relay", x: f.x, y: f.y, from: [from.x, from.y] });
    if (duo(w, "web"))
      burn(w, { x: from.x, y: from.y, x2: f.x, y2: f.y, half: GIFT.fire.half }, GIFT.fire.last, GIFT.fire.force * w.build.damage);
  }
  w.boat.passing = false;
}

/**
 * A strike has just fallen.
 * @param {object} w
 * @param {{ perfect: boolean }} s
 */
export function rung(w, s) {
  if (!s.perfect || !w.boat) return;
  const n = gift(w, "piano");
  if (n) {
    for (const f of w.foes) if (!f.dead && !f.away) wound(w, f, GIFT.ring * n * w.build.damage, { how: "wave" });
    say(w, "lent", { gift: "piano", x: w.me.x, y: w.me.y });
  }
  if (duo(w, "beat")) s.echo = Math.max(s.echo ?? 0, 2);
  if (duo(w, "midnight")) callFree(w);
}

/**
 * An enemy has just fallen: the rockets count.
 * @param {object} w
 */
export function counted(w) {
  const n = gift(w, "flare");
  if (!n || ++w.boat.fuse < (n > 1 ? 7 : 12)) return;
  w.boat.fuse = 0;
  const up = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul" && f.y < 8.6).sort((a, b) => b.life - a.life || a.id - b.id);
  for (const f of up.slice(0, GIFT.rockets.n)) {
    say(w, "lent", { gift: "flare", x: f.x, y: f.y, from: [w.boat.x, w.boat.y] });
    wound(w, f, GIFT.rockets.force * w.build.damage, { how: "wave" });
  }
}

/**
 * Seconds before the edge takes somebody, and seconds after which they climb back alone, if they do.
 * @param {object} w
 * @param {number} life
 */
export const afloat = (w, life) => ({
  life: life * (gift(w, "swim") ? GIFT.time.swim : 1),
  alone: duo(w, "board") ? GIFT.time.soon : gift(w, "swim") > 1 ? GIFT.time.alone : Infinity,
});

/**
 * A shot has been stopped by the lines of a figure, or by the net of the ferry.
 * @param {object} w
 * @param {object} o
 */
export function stopped(w, o) {
  if (gift(w, "net")) w.embers.push({ x: o.x, y: o.y, vx: between(w, -0.4, 0.4), vy: 0.6, t: 0 });
  if (duo(w, "bass")) w.charge = Math.min(100, w.charge + GIFT.net.back);
}

/** Shots that the net stops in each attack against the ferry. @param {object} w */
export const netted = (w) => (gift(w, "net") > 1 ? GIFT.net.shots : 0);

/** How much longer the lines of a figure stop the shots. @param {object} w */
export const sewn = (w) => (gift(w, "seam") > 1 ? GIFT.fence : 1);

/** How much wider the right moment is. @param {object} w */
export const wider = (w) => (gift(w, "clock") ? GIFT.wide : 1);

/** How much faster frozen time runs out. @param {object} w */
export const slower = (w) => (gift(w, "clock") > 1 ? GIFT.drain : 1);

/** How much of the hold a dark power takes. @param {object} w */
export const cheaper = (w) => (gift(w, "watch") > 1 ? GIFT.dark : 1);

/**
 * The middle of a stretch: a life comes back.
 * @param {object} w
 */
export function halfway(w) {
  if (!gift(w, "nurse") || !relive(w)) return;
  orbless(w, (o) => Math.hypot(o.x - w.me.x, o.y - w.me.y) < 2);
  say(w, "lent", { gift: "nurse", x: w.me.x, y: w.me.y });
}
