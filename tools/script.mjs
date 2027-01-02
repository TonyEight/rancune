/**
 * Writes docs/SCRIPT.md: the whole script, in the order of the game, taken from the code.
 *
 * It is meant to be read and annotated. Nothing is written by hand in it: correct the lines in
 * src/js/nights.js and src/js/story.js, then run "npm run script".
 */
import { writeFileSync } from "node:fs";
import { CALLS } from "../src/js/calls.js";
import { LEGEND, PORTRAITS, YESTERDAY } from "../src/js/links.js";
import { LOST, MEMORIES, STARE, TEMPTING } from "../src/js/losses.js";
import { NIGHTS } from "../src/js/nights.js";
import { AFTER_FALL, ENDINGS, NAMES, PROLOGUE, STARS_SAY } from "../src/js/story.js";

/** What each word of a condition means, for a reader. */
const MEANS = {
  early: "avoué à Suri le premier soir",
  knows: "Suri sait qu'il a menti",
  photo: "la photo a été donnée",
  photoKept: "la photo a été gardée",
  josue: "la halle a été rallumée",
  josueFree: "Josué a été encouragé à parler",
  stub: "le talon soixante a été gardé",
  awa: "Suri sait qui était sa mère",
  novaHeard: "la page du phare a été lue à Nova",
  confessed: "le mensonge a été avoué à quelqu'un",
  lou: "le prénom de Lou est retrouvé",
  met: "l'enfant a été rencontrée",
  shown: "Dorn a entendu la bande",
  novaAlly: "Nova est restée en ligne",
  capella: "Capella a été dévorée",
  devoured: "les quatre premières étoiles ont été dévorées",
  roll: "neuf noms et la vérité dite",
  page: "la page de Dorn a été arrachée",
  accused: "Dorn a été accusée",
  understood: "il a dit à Dorn qu'il comprenait",
  signal: "il a répondu aux trois coups de lumière",
  light: "la lumière du couloir est restée allumée",
  candle: "la quarante-deuxième bougie a été allumée",
  plate: "il a demandé pour qui est la septième assiette",
  ate: "il a mangé",
  count: "il a recompté",
  seat: "le siège d'enfant a été vu",
  hand: "la petite main a été vue dans l'eau",
  asked: "il a demandé à Algol ce qu'il lui a donné",
  child: "l'enfant a laissé un mot",
  drawing: "le dessin a été gardé",
  priced: "il a demandé au revendeur ce qu'il a de plus cher",
  called: "il a appelé Algol",
  freed: "Suri a rendu ses ailes",
  heir: "la clé de la tour a été acceptée",
  offered: "il a proposé son nom",
  dornName: "le nom de Dorn a été demandé",
  seen: "les phares ont été allumés",
  faceless: "le visage de Suri a été vendu",
  tuneless: "l'air de Port-Sel a été vendu",
};
/** The moods, as an actor would be told. */
const PLAYED = {
  calm: "calme",
  sad: "triste",
  grief: "bouleversé",
  angry: "en colère",
  hard: "dur",
  fear: "inquiet",
  shock: "stupéfait",
  smile: "souriant",
  tender: "doux",
  wry: "ironique",
  doubt: "dubitatif",
  tired: "fatigué",
  ask: "curieux",
  away: "regard ailleurs",
};
const TRUST = {
  suri: "confiance de Suri",
  nova: "confiance de Nova",
  dorn: "confiance de Dorn",
  ashes: "cendres",
  voices: "noms retrouvés",
};

/**
 * A condition in plain French.
 * @param {string} when
 */
export const means = (when) =>
  when
    .split(" ")
    .map((all) =>
      all
        .split("|")
        .map((word) => {
          const [, who, sign, n] = word.match(/^(\w+)(>=|<)(-?\d+)$/) || [];
          if (who) return `${TRUST[who] ?? who} : ${sign === "<" ? `moins de ${n}` : `${n} ou plus`}`;
          const bare = word.replace("!", "");
          const place = bare.includes(".") && `${NIGHTS[bare[0] - 1].places[bare.slice(2)].name} (nuit ${bare[0]}) : vu`;
          const text = place || MEANS[bare] || `"${bare}"`;
          return word.startsWith("!") ? `pas "${text}"` : text;
        })
        .join(" ou "),
    )
    .join(", et ");

const said = ([who, text, when]) => {
  const [name, mood] = (who || "").split(" ");
  const head = name ? `**${NAMES[name]}**${mood ? ` (${PLAYED[mood]})` : ""} : ` : "*Récit* : ";
  return `- ${head}${text}${when ? ` *[si ${means(when)}]*` : ""}`;
};
const talk = (lines = []) => lines.map(said).join("\n");

/** The whole script, as a page. */
export function script() {
  const out = [
    "# Script",
    "> [!WARNING]\n> **Ce document dévoile toute l'histoire, les fins comprises.** Joue d'abord : [ouvrir le jeu](https://tonyeight.github.io/rancune/).",
    "Ce document est écrit par `npm run script` depuis le code : on l'annote ici, on corrige dans `src/js/nights.js` et `src/js/story.js`. La structure et les personnages sont dans [SCENARIO.md](SCENARIO.md).",
    'Entre crochets, la condition d\'une réplique. Entre parenthèses, l\'humeur jouée. "Récit" est la voix qui dit "tu".',
    "## Deux ans plus tôt",
    "Vol d'ouverture, sans danger : un Veilleur sans visage vole, brise une horde, plonge après quelqu'un, et tombe.",
    talk(AFTER_FALL.lines),
    "## Avant que quelqu'un parle",
    LEGEND.shots.map((s, i) => `${i + 1}. ${s.text}`).join("\n"),
    "## Prologue",
  ];
  const when = ["Avant le premier vol", "Après le premier vol", "Sur le quai, une fois le combat gagné", "En route vers le lieu suivant"];
  PROLOGUE.forEach((p, i) => out.push(`### ${when[i]}`, talk(p.lines), `Pour qui passe : ${p.recap}`));
  out.push(
    "## Le prix",
    "Après une chute, de la deuxième à la quatrième nuit, ou devant l'étoile quand il n'est pas tombé :",
    TEMPTING.map((text) => `- **Algol** : ${text}`).join("\n"),
    Object.values(MEMORIES)
      .map((m) => `- *${m.name}* : ${m.text}`)
      .join("\n"),
    "La première fois que Suri parle, une fois son visage vendu :",
    talk(STARE),
  );
  NIGHTS.forEach((n, i) => {
    out.push(
      `## Nuit ${i + 1}. ${n.title}`,
      `But affiché : ${n.aim}`,
      YESTERDAY[i] && `Rappel : ${YESTERDAY[i]}`,
      "### Début de la nuit",
      talk(n.opening),
    );
    for (const e of n.events || []) out.push(`#### En plus, si ${means(e.when)}`, talk(e.lines));
    for (const [id, p] of Object.entries(n.places)) {
      const marks = [p.main && "scène principale", p.first && "obligatoire", p.when && `si ${means(p.when)}`].filter(Boolean);
      out.push(`### ${p.name}${marks.length ? ` (${marks.join(", ")})` : ""}`);
      const call = CALLS[`${i + 1}.${id}`];
      out.push("Appel", talk([[call.who, call.text]]));
      if (call.gone) out.push(`Si personne ne répond : ${call.gone}`);
      if (p.fight) out.push("Avant le combat", talk(p.intro), "Après le combat");
      out.push(talk(p.after));
      if (p.ask) out.push(`> ${p.ask}`);
      for (const a of p.answers || []) {
        out.push(`**Réponse : ${a.name}.** ${a.text}${a.need ? ` *[si ${means(a.need)}]*` : ""}`);
        if (a.after.length) out.push(talk(a.after));
      }
      const lost = LOST[`${i + 1}.${id}`];
      if (lost) out.push("**Si la nuit finit sans lui**, après une défaite", talk(lost));
    }
    const s = STARS_SAY[n.star];
    out.push(
      `### Devant ${n.name} (scène principale, obligatoire)`,
      PORTRAITS[n.star] && `Portrait : ${PORTRAITS[n.star].text}`,
      talk(s.before),
      "### L'étoile est vaincue",
      talk(s.beaten),
    );
    if (s.devour) out.push("**Réponse : Dévorer.**", talk(s.devour), "**Réponse : Apaiser.**", talk(s.soothe));
  });
  out.push("## Les fins");
  for (const e of Object.values(ENDINGS))
    out.push(
      `### ${e.name}`,
      `${e.need ? `*[si ${means(e.need)}]* ` : ""}${e.text}`,
      talk(e.lines),
      `Dernière phrase du livre : ${e.last}`,
    );
  return `${out.filter(Boolean).join("\n\n")}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL("../docs/SCRIPT.md", import.meta.url), script());
  console.log("docs/SCRIPT.md");
}
