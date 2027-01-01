/**
 * Turns the choices of a story into a book: chapters, scenes, dialogues told as in a novel.
 *
 * Nothing is stored but the choices. The story is lived again from them, in the same order and with the same
 * conditions, so the book always says what this player heard. Whoever writes it calls the player "tu".
 */
import { apply, asks, decide, dusk, encounter, heard, LAST_NIGHT, leavePlace, openNight } from "./fate.js";
import { nightAt } from "./nights.js";
import { PAGES, STAR_PAGES } from "./pages.js";
import { newSave } from "./save.js";
import { cast } from "./shots.js";
import { PORTRAITS, WAYS } from "./links.js";
import { ENDINGS, PROLOGUE, SIGNATURE, STARS_SAY, VOICES } from "./story.js";

/** How each voice is introduced once a line has been said: asked, called out, or simply said. */
const SAID = {
  ilan: ["demandes-tu", "lances-tu", "dis-tu"],
  child: ["dis-je", "dis-je", "dis-je"],
  lou: ["dis-je", "dis-je", "dis-je"],
};

/** First names, as the one who writes says them. */
const CALLED = { algol: "Algol", nova: "Nova", suri: "Suri", dorn: "Dorn", josue: "Josué", awa: "Awa" };

/** What a night costs when the ship falls. */
const FALLS = [
  "",
  "Tu tombes une fois. Tu te relèves, et tu recommences sans en parler à personne.",
  "Tu tombes deux fois. La troisième, tu ne fais plus les mêmes erreurs.",
  "Tu tombes, encore et encore. Je ne vais pas dire combien de fois. Tu y es retourné.",
];

/**
 * A line of dialogue as a novel writes it. The speaker is named when the order of the voices does not say it.
 * @param {string} who
 * @param {string} text
 * @param {boolean} plain whether the reader already knows who speaks
 */
function spoken(who, text, plain) {
  const [asked, called, said] = SAID[who] ?? [`demande ${CALLED[who]}`, `lance ${CALLED[who]}`, `dit ${CALLED[who]}`];
  // The voice is named after the first sentence, as one would read it aloud.
  const [, first, mark, rest] = text.match(/^(.*?)\s*([.?!]+)(?=\s|$)(.*)$/s) || [null, text, ".", ""];
  // Someone who gives their own name does not need to be named again.
  if (plain || first.includes(CALLED[who] ?? "\n")) return `- ${text}`;
  const voice = mark.startsWith("?") ? ` ? ${asked}` : mark.startsWith("!") ? ` ! ${called}` : `, ${said}`;
  return `- ${first}${voice}.${rest}`;
}

/**
 * Lines of the game as paragraphs. Several lines in a row of the same voice are one speech.
 * @param {Array<[string | null, string]>} lines
 */
function novel(lines) {
  const speeches = [];
  for (const [head, text] of lines) {
    const who = cast(head).name;
    const last = speeches.at(-1);
    if (who && last?.who === who) last.text += ` ${text}`;
    else speeches.push({ who, text });
  }
  return speeches.map(({ who, text }, i) => {
    if (!who) return { text };
    // Two people answering each other do not need to be named at each line.
    const plain = speeches[i - 1]?.who && speeches[i - 2]?.who === who;
    return { said: true, text: spoken(who, text, Boolean(plain)) };
  });
}

/**
 * The book of a story, finished or not.
 * @param {{ end?: string, cycle: number, night: number, done: object, trips: object, pacts: object, known: string[] }} from
 *   a finished story of the shelf, or the save itself for the story in progress
 */
export function tell(from) {
  const s = newSave();
  Object.assign(s, { cycle: from.cycle, voices: [...from.known], told: PROLOGUE.length });
  openNight(s);
  const tale = (text) => ({ tale: true, text });
  /** Every line heard, as the game says it. */
  const lines = new Set();
  const told = (said) => (said.forEach(([, text]) => lines.add(text)), novel(said));
  const chapters = [
    {
      number: "Prologue",
      title: "La grille",
      scenes: [
        {
          parts: [
            ...told(PROLOGUE[0].lines),
            tale("Tu signes. La ville s'éloigne sous toi, et tes mains trouvent les commandes toutes seules."),
            ...told(PROLOGUE[1].lines),
          ],
        },
      ],
    },
  ];
  const fallen = (where) => FALLS[Math.min(3, from.trips?.[where] ?? 0)];
  let end = null;

  for (let n = 1; n <= Math.min(from.night, LAST_NIGHT); n++) {
    const night = nightAt(n);
    const { lines: opening, event } = dusk(s);
    apply(s, event);
    const scenes = [{ parts: told(opening) }];
    const seen = Object.keys(from.done).filter((k) => k.startsWith(`${n}.`));
    for (const [i, key] of seen.entries()) {
      const id = key.slice(2);
      const place = night.places[id];
      const [arrival, passages] = PAGES[key];
      // The end of the beginning is told where the player heard it: on the quay, then on the way to the next place.
      const early = n === 1 && i === 1 ? told(PROLOGUE[3].lines) : [];
      const parts = [...early, tale(WAYS[key]), tale(arrival), ...told(heard(s, place.intro))];
      if (fallen(`${n}.${place.fight}`)) parts.push(tale(fallen(`${n}.${place.fight}`)));
      const { lines: after, gives } = encounter(s, id);
      if (key === "1.quay") parts.push(...told(PROLOGUE[2].lines));
      parts.push(...told(after));
      apply(s, gives);
      const chosen = from.done[key];
      const answer = place.answers?.[chosen];
      if (answer) {
        parts.push(tale(passages[chosen]));
        apply(s, answer.do);
        parts.push(...told(heard(s, answer.after)));
        if (answer.do?.end) end = answer.do.end;
      }
      leavePlace(s, id, chosen);
      scenes.push({ title: place.name, parts, key });
    }
    const left = Object.keys(night.places).length - seen.length;
    // The star was met when the story went further than this night, or ended in front of the last one.
    const met = !end && (n < from.night || (from.end && from.end !== "stay"));
    if (met) {
      const words = STARS_SAY[night.star];
      const parts = [
        ...(n === 1 && seen.length === 1 ? told(PROLOGUE[3].lines) : []),
        tale(WAYS[`${n}.star`]),
        ...(PORTRAITS[night.star] ? [tale(PORTRAITS[night.star].text)] : []),
        ...told(heard(s, words.before)),
        tale(STAR_PAGES[night.star]),
      ];
      if (fallen(`${n}.${night.star}`)) parts.push(tale(fallen(`${n}.${night.star}`)));
      parts.push(...told(heard(s, words.beaten)));
      const choice = asks(night.star) ? (from.pacts[night.star] ?? "soothe") : null;
      if (choice) {
        parts.push(tale(choice === "devour" ? "Tu la laisses manger." : "Tu les laisses finir leur phrase."));
        parts.push(...told(heard(s, words[choice])));
      }
      scenes.push({ title: night.day ? "Derrière le soleil" : words.of, parts });
      if (n < LAST_NIGHT) decide(s, choice);
    }
    chapters.push({ n, number: night.day ? "Le lendemain" : `Nuit ${n}`, title: night.title, scenes, left });
    if (!met) break;
  }

  end = from.end ?? end;
  if (end)
    chapters.push({
      number: "Fin",
      title: ENDINGS[end].name,
      scenes: [{ parts: [tale(ENDINGS[end].text), ...told(heard(s, ENDINGS[end].lines)), tale(ENDINGS[end].last)] }],
      sign: s.flags.includes("lou") ? SIGNATURE.known : SIGNATURE.unknown,
    });
  return { chapters, end, lines, names: s.voices.map((id) => VOICES[id][0]) };
}

/**
 * Number of words of a book, to say how long it is.
 * @param {ReturnType<typeof tell>} book
 */
export const words = (book) =>
  book.chapters.flatMap((c) => c.scenes.flatMap((x) => x.parts)).reduce((n, p) => n + p.text.split(/\s+/).length, 0);

/**
 * The book as a plain text, to be kept anywhere.
 * @param {ReturnType<typeof tell>} book
 */
export const plain = (book) =>
  [
    "R4NCūN3",
    ...book.chapters.flatMap((c) => [
      `\n\n${c.number.toUpperCase()}\n${c.title}`,
      ...c.scenes.flatMap((s) => [s.title ? `\n${s.title}\n` : "", ...s.parts.map((p) => p.text)]),
      c.sign ? `\n${c.sign}` : "",
    ]),
  ].join("\n");
