/**
 * What brings the ship down: a name and an answer for every attack of the game.
 *
 * The rules write on each shot and each dangerous zone who sent it and how: "kind:gesture:shape". nameOf() looks for the
 * most precise line that exists. A new attack without a line of its own is caught by tests/causes.test.mjs.
 */

/** Name, then what to do next time, in one line. Kinds first, then hands and duels, stars, chiefs, places. */
export const ATTACKS = {
  mask: ["L'éventail d'un Masque", "Glisse d'un pas de côté : il tire toujours vers l'endroit où tu étais."],
  "horned::line": ["La charge d'un Cornu", "Sors de la bande rouge, ou fonce dans sa fente dorée pendant qu'il vise."],
  "horned:rush": ["Le sillage d'un Cornu", "Laisse-le passer, puis attends que sa trace s'écarte."],
  pilgrim: ["La spirale d'un Pèlerin", "Tourne dans le même sens qu'elle, sans revenir en arrière."],
  lantern: ["Les braises d'une Lanterne", "Passe entre deux, elles sont lentes. Frappe-la quand elle s'éteint."],
  bell: ["Le cercle d'une Cloche", "Cherche l'ouverture du cercle, elle est toujours près de toi."],
  "weaver::line": ["Le fil d'une Fileuse", "Écarte-toi du trait avant qu'il se tende. Abats-la, et ses fils tombent."],
  weaver: ["Les tirs d'une Fileuse", "Ils partent un fil sur deux : reste loin des fils tendus pour garder la place d'esquiver."],
  buoy: ["L'éclat d'une Bouée", "Un tir la fait éclater. Coupe-la avec une frappe, ou passe au large."],
  wagon: ["Les tirs d'un Wagon", "Ils tombent droit sous lui. Casse un wagon, et passe par le trou."],
  mistress: ["Les cercles de la Maîtresse", "Garde tes distances et suis l'espace entre deux tirs."],
  "mistress::line": ["Le regard de la Maîtresse", "Quand elle se retourne, ne bouge plus jusqu'à ce qu'elle reparte."],
  "quill::line": ["Le trait d'une Plume", "Quitte le trait dès qu'il apparaît. Abats-la, et ses traits s'effacent."],
  quill: ["L'encre d'une Plume", "Elle tire après un trait sur deux : garde une sortie de chaque côté."],
  watcher: ["La rafale d'un Veilleur", "Il tire trois fois au même endroit : pars au premier tir."],
  echo: ["Les tirs d'un reflet", "Deux tirs s'ouvrent autour de toi : reste juste au milieu."],
  bearer: ["Le mur d'un Battant", "Fonce dans sa porte pour la briser. Sinon, glisse par le trou de son mur."],
  thief: ["Les tirs d'un Naufrageur", "Deux tirs s'ouvrent autour de toi : reste au milieu, ou prends-le de vitesse."],
  ferrier: ["Le coup de rame d'un Passeur", "Ses tirs se courbent en s'ouvrant : pars sur le côté tout de suite."],
  "fry::line": ["La plongée des Alevins", "Sors de la bande rouge. Relie-les : à moins de quatre, ils abandonnent."],
  eel: ["Les tirs d'une Murène", "Elle crache en se posant : ne reste pas devant sa sortie."],
  "eel::line": ["L'attaque d'une Murène", "La bande rouge montre d'où elle sort. Quitte-la, puis frappe pendant qu'elle se repose."],
  moored: ["La colère d'un Amarré", "Resté seul, il enrage. Abats les deux ensemble avec une constellation."],
  stayed: ["La colère d'un passager laissé", "Rien ne l'abat. Une figure entre le bac et lui le ramène à bord."],
  "moored::line": ["La corde des Amarrés", "Monte ou descends avant qu'elle se tende, ou perce à travers."],
  husk: ["Un Visage vide", "Il ne tire pas, il te heurte. Une percée ou une frappe les fait éclater en chaîne."],
  spite: ["La rancune d'un juré", "Il éclate en mourant. Finis-le de loin, ou avec une constellation."],

  finger: ["Un doigt de la Main", "Reste sous la paume : les doigts descendent sur les côtés."],
  "hand:rain": ["La pluie des doigts", "Chaque doigt coupé fait tomber moins de tirs. Commence par eux."],
  "hand:slam": ["Le poing de la Main", "Quitte la colonne rouge, puis traverse le cercle qui suit en perçant."],
  "hand:grab": ["La Main qui se referme", "Elle vise l'endroit où tu es : ne t'arrête pas avant le dernier coup."],
  nova: ["Les tirs de Nova", "Ils partent droit vers toi, en éventail serré : décale-toi un peu, sans courir."],
  "nova:cuts": ["Les entailles de Nova", "Les traits tombent dans l'ordre où ils apparaissent. Va là où le premier vient de passer."],
  "nova:cage": ["La figure de Nova", "Sors par le côté le plus proche, ou perce avant qu'elle se referme."],
  "nova:bloom": ["La toupie de Nova", "Recule en bas de l'écran : les tirs s'y espacent."],
  shade: ["Les tirs de ton ombre", "Elle s'arrête pour respirer. Attends ce moment pour t'approcher."],
  "shade::poly": ["Ta constellation, rendue", "L'ombre répond à chaque frappe : bouge aussitôt après avoir frappé."],
  "shade::line": ["L'entaille de ton ombre", "Elle répond à chaque percée : perce, puis quitte la ligne."],

  rings: ["L'anneau de l'étoile", "Il a une ouverture. Repère-la dès qu'il part, et place-toi devant."],
  spiral: ["La spirale de l'étoile", "Tourne avec elle, toujours dans le même sens."],
  tears: ["Les larmes de l'étoile", "Elles tombent de plus en plus vite. Regarde le haut, pas ton vaisseau."],
  closed: ["Les corps autour de l'étoile", "Son oeil est fermé : coupe ceux qui tournent autour, ils tirent à tour de rôle."],
  gaze: ["Le regard de l'étoile", "Il te suit, puis se fige. Change de côté au moment où il se fige."],
  collapse: ["L'effondrement de l'étoile", "Lutte contre l'attraction, puis suis l'ouverture d'un cercle à l'autre."],
  lash: ["Le fouet d'Antarès", "Il frappe où tu te tiens. Bouge à chaque coup, jamais avant."],
  coil: ["L'anneau de venin", "Il se referme avec une seule sortie : prends-la tout de suite."],
  comet: ["La traîne de Mira", "Une porte reste ouverte dans le rideau. Va dessous avant qu'il descende."],
  gone: ["Mira éteinte", "Sa pluie continue sans elle, et un cercle part quand elle se rallume."],
  scale: ["La balance de Capella", "La moitié du ciel qui rougit va brûler. Passe dans l'autre."],
  bridge: ["Les ponts de lumière", "Ils tournent autour d'elle : tourne devant eux, à la même vitesse."],
  regard: ["L'oeil grand ouvert", "Tout brûle, sauf dans les cercles d'ombre. Rejoins le plus proche."],
  cage: ["La figure d'Algol", "Sors par le côté le plus proche avant qu'elle se referme."],
  noon: ["Les rayons de midi", "Tiens-toi entre deux rayons, puis décale-toi d'un demi-pas au second coup."],
  blot: ["La tache", "Elle tombe là où tu restes. Avance sans t'arrêter ni revenir."],
  figure: ["La figure de Vesper", "Trois côtés, cinq, puis sept : sors à chaque fois dès qu'elle apparaît."],
  mirror: ["Ton rite, renvoyé", "Elle lance ce que tu portes. Garde ta percée pour ce moment."],
  call: ["La horde de l'étoile", "Elle est derrière ses visages vides. Fais-les éclater en chaîne."],
  crust: ["La croûte qui se referme", "Le passage étroit se referme après une alerte : prends ce que tu peux, puis sors vers le large."],
  raid: ["Un tir qui visait le bac", "Coupe celui qui vise par une riposte, ou frappe à côté du bac : ses traits arrêtent les tirs."],
  limb: ["Le membre d'une étoile", "Tranche-le : l'étoile perd l'attaque qu'il porte."],
  moon: ["Un corps lié à l'étoile", "Coupe-le d'une constellation, elle en souffrira aussi."],

  "bare:betelgeuse": ["Le coeur de Bételgeuse", "Il descend à chaque battement. Une constellation le repousse."],
  "bare:antares": ["Le bond d'Antarès", "Quitte la bande rouge, puis frappe pendant qu'elle est à terre."],
  "bare:mira": ["Mira qui clignote", "Une riposte la garde allumée. Vise-la dès qu'elle revient."],
  "bare:capella": ["La balance renversée", "Elle brûle son côté : croise-la en perçant."],
  "bare:algol": ["L'oeil qui ne se ferme plus", "Son regard balaie le ciel : passe dessous en perçant."],
  "bare:sol": ["La lumière rase", "Elle vient de côté. Change d'étage à chaque rayon."],
  "bare:vesper": ["L'écriture de Vesper", "Le milieu de chaque figure reste libre un instant : sors aussitôt après."],

  "sky:betelgeuse": ["Le ciel de Bételgeuse", "Un battement brûle près d'elle, le suivant au loin : descends, puis remonte."],
  "sky:antares": ["Le ciel d'Antarès", "Le sable pique ce qui s'arrête : continue à bouger, même un peu."],
  "sky:mira": ["Le ciel de Mira", "Chaque rideau a une porte, et la suivante s'ouvre de l'autre côté."],
  "sky:capella": ["Le ciel de Capella", "Elle condamne le quart où tu te tiens : passe dans le voisin à chaque coup."],
  "sky:algol": ["Le ciel d'Algol", "Dès que son oeil s'ouvre, ne bouge plus jusqu'à ce qu'il se ferme."],
  "sky:sol": ["Le ciel du soleil peint", "Une seule ombre te protège, et elle marche : reste dedans."],
  "sky:vesper": ["Le ciel de Vesper", "Elle récite trois ciels que tu connais : réponds à chacun comme avant."],
  "sky:nova": ["Le ciel de Nova", "Ses coupes tombent dans l'ordre : va là où la première est tombée."],

  "chief:rake": ["Les trois entailles d'un chef", "Elles tombent l'une après l'autre : reviens là où la première a frappé."],
  "chief:cage": ["Le piège d'un chef", "La figure est large et lente : sors tout de suite, par le bas."],
  "chief:steps": ["Les pas d'un chef", "Ils marchent vers toi en ligne droite : écarte-toi de cette ligne."],
  "chief:tolls": ["Les cercles d'un chef", "Trois cercles, et leur ouverture se décale : glisse avec elle."],
  "chief:scissors": ["Les ciseaux d'un chef", "Les rayons se referment vers le milieu : pars loin sur un côté."],

  "turn:market": ["Une poutre de la halle", "Elles tombent là où tu te tiens : ne reste pas en place."],
  "turn:tank": ["Une colonne d'eau", "Deux passages restent secs à chaque fois : rejoins le plus proche."],
  "turn:cranes": ["La grue en feu", "Elle barre le ciel : perce pour la traverser."],
  "turn:register": ["L'encre sur tes pas", "Ne reviens jamais où tu viens de passer."],
  "turn:school": ["Une case de la marelle", "Celle qui rougit va s'ouvrir : saute dans la voisine."],
  "turn:islet": ["Le fond du tourbillon", "Tourne avec le courant, loin du milieu."],
  "turn:guard": ["Le tir des projecteurs", "Rester dans la lumière les guide : sors-en en moins d'une demi-seconde."],
  "turn:names": ["Le tampon", "Il écrase une rangée entière : monte ou descends d'un étage."],
  "turn:viaduct": ["Le train sur ta voie", "Deux voies rougissent, la troisième est libre."],
  "turn:water": ["Le fond qui mord", "Le courant te tire vers le bas : remonte sans arrêt."],
  "turn:roof": ["La foudre", "Elle tombe où tu étais une seconde plus tôt : bouge, puis reviens."],
  "turn:beach": ["La lumière de midi", "Rejoins l'un des deux cercles d'ombre avant qu'elle tombe."],
  "turn:outing": ["La vague", "Il y a un trou dans la vague. Sinon, perce à travers."],
  "turn:edge": ["Le ciel effacé", "Le morceau qui rougit va disparaître : passe dans le voisin."],
  "turn:ledger": ["Une ligne du registre", "Perce pour passer d'une ligne à l'autre."],
};

/** Names of the bodies that hurt by themselves when the ship touches them. */
export const BODIES = {
  mask: "un Masque",
  horned: "un Cornu",
  pilgrim: "un Pèlerin",
  lantern: "une Lanterne",
  bell: "une Cloche",
  weaver: "une Fileuse",
  buoy: "une Bouée",
  wagon: "un Wagon",
  mistress: "la Maîtresse",
  quill: "une Plume",
  watcher: "un Veilleur",
  echo: "un reflet",
  bearer: "un Battant",
  thief: "un Naufrageur",
  ferrier: "un Passeur",
  fry: "un Alevin",
  eel: "une Murène",
  moored: "un Amarré",
  stayed: "un passager laissé",
  hand: "la Main",
  finger: "la Main",
  nova: "Nova",
  shade: "ton ombre",
  limb: "un membre de l'étoile",
  nerve: "un nerf de l'étoile",
  knot: "le noeud d'un ciel",
  moon: "un corps de l'étoile",
};

/** Kinds that strike with their whole body: the shock is their attack. */
const RAMS = { horned: "horned::line", fry: "fry::line", eel: "eel::line", husk: "husk" };

/**
 * Who is acting right now, as it is written on what it sends.
 * @param {object | null} f an enemy, or null for the place itself
 * @param {object} w
 */
export function actorOf(w, f) {
  if (!f) return w.turn ? `turn:${w.turn.id}` : "";
  if (w.leading) return `chief:${w.leading}`;
  if (f.state === "sky") return `sky:${f.kind}`;
  if (f.star) return f.bare ? `bare:${f.kind}` : (f.state ?? "rest");
  return `${f.kind}:${f.state ?? ""}`;
}

/**
 * The line of an attack, the most precise one first, or null.
 * @param {string} key
 */
export function lineOf(key) {
  const [kind, state, shape] = key.split(":");
  return ATTACKS[key] ?? ATTACKS[`${kind}:${state}`] ?? ATTACKS[`${kind}::${shape}`] ?? ATTACKS[kind] ?? null;
}

/**
 * Name and answer of what has just hurt the ship.
 * @param {{ key: string, how: "shot" | "zone" | "shock", kind?: string, rush?: boolean, star?: boolean }} cause
 */
export function nameOf({ key, how, kind, rush, star }) {
  if (how === "shock") {
    if (rush || kind === "husk") return lineOf(RAMS[kind] ?? kind);
    const body = star ? "l'étoile" : BODIES[kind];
    if (body) return [`Un choc contre ${body}`, "Garde un peu de distance, sauf s'il porte une fente dorée : là, fonce."];
  }
  return lineOf(key) ?? ["Un coup venu de l'ombre", "Garde ta percée pour le prochain."];
}

/**
 * Answer to an attack known by its name, or null.
 * @param {string | null} name
 */
export const answerTo = (name) => Object.values(ATTACKS).find(([n]) => n === name)?.[1] ?? null;
