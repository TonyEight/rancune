/** The thread of the story: 3 000 games at random, listened to line by line, as each player heard them. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apply, asks, decide, dusk, encounter, heard, LAST_NIGHT, leavePlace, openNight, placesOf, rest, thread } from "../src/js/fate.js";
import { chance, newChance } from "../src/js/math.js";
import { LEGEND, PORTRAITS, WAYS, YESTERDAY } from "../src/js/links.js";
import { NIGHTS, nightAt } from "../src/js/nights.js";
import { newSave } from "../src/js/save.js";
import { ENDINGS, PROLOGUE, STARS_SAY } from "../src/js/story.js";
import { script } from "../tools/script.mjs";

/**
 * Plays one story, from the gate to the last star.
 * @param {number} seed
 * @returns {Array<{ at: string, kind: string, main?: boolean, lines: Array<[string | null, string]> }>} scenes in the order they were heard
 */
function listen(seed) {
  const luck = newChance(seed);
  const pick = (list) => list[Math.floor(chance(luck) * list.length)];
  // One player out of five hurries to the star, the others use their hours.
  const haste = chance(luck) < 0.2 ? 0.5 : 0;
  const save = newSave();
  const scenes = [];
  const say = (at, kind, lines, more) => scenes.push({ at, kind, lines, facts: thread(save).facts, ...more });
  const tell = (n) => {
    if (save.told > n) return;
    say(`prologue ${n}`, "piece", PROLOGUE[n].lines);
    save.told = n + 1;
  };
  openNight(save);
  say(
    "legend",
    "way",
    LEGEND.shots.map(({ text }) => [null, text]),
  );
  tell(0);
  tell(1);
  for (;;) {
    const night = nightAt(save.night);
    const n = save.night;
    const { lines, event } = dusk(save);
    if (YESTERDAY[n - 1]) say(`${n} before`, "way", [[null, YESTERDAY[n - 1]]]);
    say(`${n} opening`, "opening", lines);
    apply(save, event);
    save.step = "map";
    for (;;) {
      const open = placesOf(save).filter((p) => p.state === "open");
      const forced = open.some((p) => p.first);
      if (!open.length || (!forced && chance(luck) < haste)) break;
      const { id } = pick(open);
      if (id !== "quay") tell(3);
      const place = night.places[id];
      const intro = heard(save, place.intro);
      const { lines: after, gives, answers } = encounter(save, id);
      if (id === "quay") tell(2);
      say(`${n}.${id} way`, "way", [[null, WAYS[`${n}.${id}`]]]);
      say(`${n}.${id}`, "place", [...intro, ...after], { main: place.main });
      apply(save, gives);
      const answer = answers.length ? pick(answers.filter((a) => !a.do?.end)) : null;
      if (answer) {
        apply(save, answer.do);
        say(`${n}.${id} > ${answer.i}`, "answer", heard(save, answer.after));
      }
      leavePlace(save, id, answer?.i);
    }
    tell(3);
    rest(save);
    const words = STARS_SAY[night.star];
    say(`${n} way`, "way", [[null, WAYS[`${n}.star`]], ...(PORTRAITS[night.star] ? [[null, PORTRAITS[night.star].text]] : [])]);
    say(`${n} star`, "star", heard(save, words.before), { main: true });
    say(`${n} beaten`, "beaten", heard(save, words.beaten));
    if (n === LAST_NIGHT) return scenes;
    const choice = asks(night.star) ? pick(["devour", "soothe"]) : null;
    if (choice) say(`${n} ${choice}`, "answer", heard(save, words[choice]));
    decide(save, choice);
  }
}

const GAMES = Array.from({ length: 3000 }, (_, i) => listen(i + 1));

/** The answer of each night: said to every player before the next night, in one way or another. */
const ANSWERS = [
  ["1. whose suitcases they are", /Ce sont ceux des valises\. Une partie des quarante et un/],
  ["1. they never left, and nobody remembers", /personne ne s'en souvient/],
  ["2. who erased them", /mon dernier pilote venait de tomber\. Oui\. C'est moi|Que c'est elle\. Elle donne un nom/],
  ["2. what a name does", /Tout le monde oublie la personne|tout le monde oublie la personne/],
  ["3. Nova is alive, and why she stayed", /^Nova ! /],
  [
    "3. the second ferry came back",
    /il est revenu les chercher, cette nuit-là|il est revenu pour eux|Il a fait demi-tour pour que ce soit vrai/,
  ],
  ["4. what happened at eleven past four", /Quand j'ai su qu'il arrivait, c'était écrit/],
  ["4. who the last pilot was", /C'était vous, Vesper/],
  ["5. what he gave to Algol", /Alors j'ai pris son prénom|Le prénom de ta fille/],
  ["6. where he is", /C'est ma paupière\. Tu es dans mon oeil/],
  ["7. who the last star is", /n'en a mangé qu'une\. La tienne\.$/],
];

test("every player learns the answer of every night, whatever the places and their order", () => {
  for (const [name, answer] of ANSWERS) {
    const n = name[0];
    const missed = GAMES.filter((g) => {
      const last = g.findIndex((s) => s.at === `${n} beaten`);
      return !g.slice(0, last + 1).some((s) => s.lines.some(([, t]) => answer.test(t)));
    });
    assert.equal(missed.length, 0, `${name}: missed by ${missed.length} players of ${GAMES.length}`);
  }
});

/** What a line takes for granted, and the lines that teach it. A line may do both. */
const NEEDS = [
  [
    "he promised the next one",
    /de quoi ils parlent|Le suivant arrivait|promis le suivant|le suivant, c'était toi|du second bac/,
    /J'ai? .*le suivant|dit que le suivant arrivait/,
  ],
  ["there are suitcases", /valises/, /il y a des valises/],
  ["Suri has been introduced", /^Suri\.|Suri,/, /Suri Kanté volera/],
  [
    "Dorn gives names",
    /donné leurs noms|même ce qu'elle efface|Dorn vous a tous effacés|c'est le faux qu'elle|données aux étoiles|fouille vos archives/i,
    /Le nom entier de quelqu'un|On le donne à l'étoile|Elle donne un nom/,
  ],
  ["Dorn explained the plate", /Dorn vient de t'expliquer/, /tout le monde l'oublie\. Ses amis/],
  [
    "the ferry came back",
    /journal du bac|Pendant que le bac arrivait|le bac est venu|avait dit vrai/i,
    /il est revenu|Sofiane t'avait cru|Il est revenu|Je reviens à vide/i,
  ],
  ["the minute is missing", /4 h 11|[Qq]uatre heures onze/, /il n'y a plus personne|Le quai est vide/],
  ["he signed twice", /la première fois \?$|la nuit du bac, qu'est-ce que je t'ai donné/i, /Vous avez signé deux fois/],
  ["she cut the radio", /Vous ne pouviez pas attendre/, /Quand j'ai su qu'il arrivait/],
  ["he has a daughter", /[Mm]a fille/, /J'ai une fille|Le prénom de ta fille|J'attends ma fille|ma fille \?/],
  ["the name of Lou", /\bLou\b/, /^Lou\.$|Lou Vesper, présente/],
  [
    "Awa is the mother of Suri",
    /Celle-ci est à ma mère|j'ai remis deux assiettes|Awa\. Je l'avais écrit|C'est maman|Ma mère est là/i,
    /C'était ta mère/,
  ],
  ["he is in the eye", /Où est-ce qu'on est|sortie, J'espérais|dans mon oeil/, /Ferme les yeux/],
  ["Algol is the fifth", /Cette nuit, je tombe/, /La cinquième, c'est toi/],
  ["names wait in the stars", /dans les étoiles suivantes|Mon étoile dit/, /des gens parlent/],
];

test("no line takes for granted what the player has not learned", () => {
  const faults = new Map();
  const used = new Set();
  for (const g of GAMES) {
    const known = new Set();
    for (const s of g)
      for (const [, text] of s.lines)
        for (const [name, use, teach] of NEEDS) {
          if (teach.test(text)) known.add(name);
          if (!use.test(text)) continue;
          used.add(name);
          if (!known.has(name)) faults.set(`${name} | ${s.at} | ${text}`, (faults.get(`${name} | ${s.at} | ${text}`) ?? 0) + 1);
        }
  }
  assert.deepEqual([...faults], []);
  assert.equal(used.size, NEEDS.length, "every rule is still about something");
});

/** Lines where Suri knows that he lied, and lines where she does not. */
const SURI_LEARNS = [
  /^Et tu savais que c'était faux/,
  /L'homme qui leur a dit d'attendre, c'était toi/,
  /Je me demandais quand tu le dirais/,
  /C'est moi qui leur ai dit d'attendre\. Je croyais mentir/,
  /^J'ai demandé à Nova/,
];
const SURI_KNOWS = [/C'est de toi qu'ils parlent/, /pas digéré/, /Je ne te promets rien de plus/, /Tu me l'avais avoué/];
const SURI_IGNORES = [
  /Qui a dit ça \?/,
  /Tu n'as jamais répondu/,
  /L'homme qui leur a dit d'attendre, c'était toi/,
  /Je me demandais quand/,
];

test("Suri never forgets that she knows, and never knows before she is told", () => {
  for (const g of GAMES) {
    let knows = false;
    for (const s of g)
      for (const [who, text] of s.lines) {
        const suri = who?.startsWith("suri");
        if (suri && SURI_KNOWS.some((r) => r.test(text))) assert.ok(knows, `${s.at}: ${text}`);
        if (suri && SURI_IGNORES.some((r) => r.test(text))) assert.ok(!knows, `${s.at}: ${text}`);
        if (SURI_LEARNS.some((r) => r.test(text))) knows = true;
      }
  }
});

test("a main scene has eight to fourteen lines, another one four to eight, and people answer each other", () => {
  const bad = new Set();
  for (const g of GAMES)
    for (const { at, kind, main, lines } of g) {
      const [least, most] = main ? [8, 14] : kind === "place" ? [4, 8] : ["opening", "piece"].includes(kind) ? [4, 14] : [1, 8];
      if (kind === "way") continue;
      if (lines.length < least || lines.length > most) bad.add(`${at}: ${lines.length} lines`);
      if (kind !== "place" && kind !== "star") continue;
      const voices = lines.map(([who]) => who?.split(" ")[0] ?? "tale");
      const turns = voices.filter((v, i) => i && v !== voices[i - 1]).length;
      if (turns < 3) bad.add(`${at}: ${turns} turns`);
      if (!voices.includes("ilan")) bad.add(`${at}: Ilan is silent`);
    }
  assert.deepEqual([...bad], []);
});

test("the one who tells says a fifth of the lines at most", () => {
  const all = [
    ...PROLOGUE.flatMap((p) => p.lines),
    ...Object.values(STARS_SAY).flatMap((s) => [...s.before, ...s.beaten, ...(s.devour || []), ...(s.soothe || [])]),
    ...Object.values(ENDINGS).flatMap((e) => e.lines),
    ...NIGHTS.flatMap((n) => [
      ...n.opening,
      ...(n.events || []).flatMap((e) => e.lines),
      ...Object.values(n.places).flatMap((p) => [...(p.intro || []), ...p.after, ...(p.answers || []).flatMap((a) => a.after)]),
    ]),
  ];
  const share = all.filter(([who]) => !who).length / all.length;
  assert.ok(share <= 0.2, `${(share * 100).toFixed(1)} %`);
  // Nobody hears more of it either, whatever the places. What leads from one scene to the next is counted apart.
  for (const g of GAMES) {
    const lines = g.filter((s) => s.kind !== "way").flatMap((s) => s.lines);
    assert.ok(lines.filter(([who]) => !who).length / lines.length <= 0.2);
  }
});

test("the notebook says nothing before the scenes do", () => {
  for (const g of GAMES)
    for (const s of g) {
      const n = Number(s.at[0]) || 0;
      const told = s.facts.join(" ");
      if (n < 5) assert.doesNotMatch(told, /prénom de ta fille|déjà signé avec Algol/, s.at);
      if (n < 7 && !g.some((x) => x.at === "6.beach" || x.at === "6.checkup > 0")) assert.doesNotMatch(told, /endormi/, s.at);
    }
});

test("what ties the scenes says nothing new: the night before only repeats what every player heard", () => {
  // The words that carry a fact, and the last night when a link must not use them.
  const kept = [
    [/ta fille/, 7],
    [/déjà signé avec Algol/, 4],
    [/second bac/, 3],
    [/donne un nom à l'étoile/, 2],
    [/dans son oeil/, 6],
  ];
  for (const g of GAMES.slice(0, 300))
    for (const { at, kind, lines } of g)
      if (kind === "way")
        for (const [word, last] of kept)
          for (const [, text] of lines) if ((Number(at[0]) || 0) <= last) assert.doesNotMatch(text, word, at);
});

test("the script to read is the one of the game", () => {
  assert.equal(readFileSync(new URL("../docs/SCRIPT.md", import.meta.url), "utf8"), script(), "npm run script");
});
