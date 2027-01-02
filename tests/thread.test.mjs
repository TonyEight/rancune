/** The thread of the story: 3 000 games at random, listened to line by line, as each player heard them. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { agenda, aidOf, answer, CALLS } from "../src/js/calls.js";
import {
  apply,
  asks,
  decide,
  dusk,
  encounter,
  heard,
  LAST_NIGHT,
  leavePlace,
  lend,
  openNight,
  placesOf,
  rest,
  thread,
} from "../src/js/fate.js";
import { chance, newChance } from "../src/js/math.js";
import { LEGEND, PORTRAITS, YESTERDAY } from "../src/js/links.js";
import { NIGHTS, nightAt } from "../src/js/nights.js";
import { newSave } from "../src/js/save.js";
import { ENDINGS, PROLOGUE, STARS_SAY } from "../src/js/story.js";
import { callMoments, news, REVEALED } from "../src/js/voyage.js";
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
  /** Tells the beginning up to one of its pieces, as the game does. */
  const tell = (n) => {
    if (n === 4 && save.told !== 3) return;
    for (; save.told < n; save.told++) say(`prologue ${save.told}`, "piece", PROLOGUE[save.told].lines);
  };
  save.tale = seed;
  openNight(save);
  say("legend", "way", LEGEND.shots.map(({ text }) => [null, text])); // prettier-ignore
  tell(2);
  for (;;) {
    const night = nightAt(save.night);
    const n = save.night;
    const { lines, event } = dusk(save);
    say(`${n} opening`, "opening", lines);
    let fresh = news(save, { got: apply(save, event) });
    save.step = "map";
    for (;;) {
      const calling = agenda(save, placesOf(save));
      const forced = calling.length === 1 && night.places[calling[0]].first;
      const last = !calling.length || (!forced && chance(luck) < haste);
      say(`${n} calls`, "call", callMoments(save, fresh)[0].lines);
      if (last) break;
      const id = pick(calling);
      tell(4);
      const place = night.places[id];
      const intro = heard(save, place.intro);
      const { lines: after, gives, answers } = encounter(save, id);
      if (id === "quay") tell(3);
      say(`${n}.${id}`, "place", [...intro, ...after], { main: place.main });
      const got = apply(save, gives);
      const given = answers.length ? pick(answers.filter((a) => !a.do?.end)) : null;
      if (given) {
        got.push(...apply(save, given.do));
        say(`${n}.${id} > ${given.i}`, "answer", heard(save, given.after));
      }
      leavePlace(save, id, given?.i);
      const left = answer(save, id, calling);
      const aid = aidOf(save, id);
      if (aid) lend(save, aid.id);
      fresh = news(save, { got, aid, left });
    }
    tell(4);
    rest(save);
    const words = STARS_SAY[night.star];
    if (PORTRAITS[night.star]) say(`${n} portrait`, "way", [[null, PORTRAITS[night.star].text]]);
    say(`${n} star`, "star", heard(save, words.before), { main: true });
    say(`${n} beaten`, "beaten", heard(save, words.beaten));
    if (n === LAST_NIGHT) return scenes;
    const choice = asks(night.star) ? pick(["devour", "soothe"]) : null;
    if (choice) say(`${n} ${choice}`, "answer", heard(save, words[choice]));
    decide(save, choice);
  }
}

const GAMES = Array.from({ length: 3000 }, (_, i) => listen(i + 1));

/**
 * Words of a line, as they are read.
 * @param {string} text
 */
const count = (text) => text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;

/** The answer of each night: said to every player before the next night, in one way or another. */
const ANSWERS = [
  ["1. whose suitcases they are", /Ce sont ceux des valises\. Les gens du quai/],
  ["1. they never left, and nobody remembers", /personne ne s'en souvient/],
  ["2. who erased them", /Mon dernier pilote venait de tomber\. Oui|Que c'est elle\. Elle donne un nom/],
  ["2. what a name does", /Tout le monde oublie la personne|tout le monde oublie la personne/],
  ["3. Nova is alive, and why she stayed", /^Nova ! /],
  [
    "3. the second ferry came back",
    /il est revenu les chercher, cette nuit-là|Tu as lu le journal du bac|Il a fait demi-tour pour que ce soit vrai/,
  ],
  ["4. what happened at eleven past four", /Quand j'ai su qu'il arrivait, c'était écrit/],
  ["4. who the last pilot was", /C'était vous, Vesper/],
  ["5. what he gave to Algol", /Alors j'ai pris son prénom|Le prénom de ta fille/],
  ["6. where he is", /C'est ma paupière\. Tu es dans mon oeil/],
  ["7. who the last star is", /n'a mangé qu'une seule rancune\. La tienne\.$/],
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
  ["there are suitcases", /valises/, /Des valises, bien alignées/],
  ["Suri has been introduced", /^Suri\.|Suri,/, /^Suri Kanté\. C'est toi/],
  [
    "Dorn gives names",
    /donné leurs noms|même ce qu'elle efface|Dorn vous a tous effacés|c'est le faux qu'elle|données aux étoiles|fouille vos archives/i,
    /Le nom entier de quelqu'un|On le donne à l'étoile|Elle donne un nom/,
  ],
  [
    "the ferry came back",
    /journal du bac|Pendant que le bac arrivait|le bac est venu|avait dit vrai/i,
    /il est revenu|journal du bac, tenu par|Je reviens à vide/i,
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
  ["names wait in the stars", /dans les étoiles suivantes/, /Il y a du monde, là-dedans/],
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
  assert.deepEqual(
    NEEDS.map(([n]) => n).filter((n) => !used.has(n)),
    [],
    "every rule is still about something",
  );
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

test("a scene with faces has four to fourteen lines and two voices, and what is said in flight is short", () => {
  const bad = new Set();
  for (const g of GAMES)
    for (const { at, kind, lines } of g) {
      if (kind === "way" || kind === "call") continue;
      const faces = kind === "star" || at in REVEALED;
      const [least, most] = faces ? [3, 14] : kind === "answer" ? [0, 6] : ["opening", "piece"].includes(kind) ? [3, 14] : [1, 7];
      if (lines.length < least || lines.length > most) bad.add(`${at}: ${lines.length} lines`);
      if (faces && new Set(lines.map(([who]) => who?.split(" ")[0] ?? "tale")).size < 2) bad.add(`${at}: one voice`);
    }
  assert.deepEqual([...bad], []);
});

test("half an hour of reading has become a quarter: 3 100 words at most, from the first evening to the last star", () => {
  const words = GAMES.slice(0, 400).map((g) => g.reduce((n, s) => n + s.lines.reduce((m, [, t]) => m + count(t), 0), 0));
  const mean = words.reduce((a, b) => a + b, 0) / words.length;
  // Version 5.0.2, counted the same way: 6 196 words.
  assert.ok(mean <= 3100, `${mean.toFixed(0)} words`);
});

test("whoever speaks in flight is brief: nobody reads a long sentence while flying", () => {
  for (const g of GAMES.slice(0, 600))
    for (const { at, kind, lines } of g)
      if (kind === "call" || (kind === "place" && !(at in REVEALED))) for (const [, t] of lines) assert.ok(count(t) <= 22, `${at}: ${t}`);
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
