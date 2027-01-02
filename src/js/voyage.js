/**
 * What is flown between two fights of the story: the calls above the city, the way to a place, what is lived there
 * without a fight, and the answers, which are lights to fly into.
 *
 * It turns the save into moments of passage.js. Nothing here draws, and nothing is written in the save.
 */
import { agenda, CALLS, lookOf } from "./calls.js";
import { BRIEF } from "./cards.js";
import { SHARDS } from "./build.js";
import { apply, encounter, heard, placesOf } from "./fate.js";
import { MEMORIES } from "./losses.js";
import { nightAt } from "./nights.js";
import { RITES } from "./rites.js";
import { VERDICTS, VOICES } from "./story.js";
import { PERKS } from "./survival.js";

/** Scenes told with faces: the places where the thread of the story is revealed. heard: lines said in flight before. */
export const REVEALED = { "1.quay": 0, "2.tower": 0, "3.archives": 2, "3.ferry": 0, "4.tapes": 1, "5.bedroom": 2, "6.table": 1, "6.chair": 0, "7.queue": 0 }; // prettier-ignore

/** What is done in a place without a fight, in two words. */
export const DONE = { light: "À éclairer", signal: "À suivre", carry: "À porter", flee: "À fuir" };

/** How many lines are heard before a gesture that leaves no time to listen. */
const BEFORE = 2;

/** Where the lights of a choice stand, for one to four of them. */
const SPREAD = [
  [[0, 1.5]],
  [[-2.55, 0.8], [2.55, 0.8]],
  [[-3.1, -2.1], [0, 3.3], [3.1, -2.1]],
  [[-2.8, 2.9], [2.8, 2.9], [-2.8, -2.1], [2.8, -2.1]],
]; // prettier-ignore

/**
 * Place of the chart, in hundredths, on the field seen from above.
 * @param {[number, number]} chart
 * @returns {[number, number]}
 */
export const chartAt = ([x, y]) => [((x - 50) / 31) * 2.75, 0.5 - ((y - 24) / 64) * 5.6];

/** Room that a light and its name need: across, then down. */
const ROOM = [3.7, 3.7];

/** No light lower than this: its name would go under the menus of a small phone. */
const FLOOR = -2.4;

/**
 * Two lights never cover each other: the second one goes to the other side of the sky, or lower.
 * @param {Array<[number, number]>} spots
 */
function apart([a, b]) {
  if (!b || Math.abs(a[0] - b[0]) >= ROOM[0] || Math.abs(a[1] - b[1]) >= ROOM[1]) return;
  a[0] = Math.sign(a[0] || -1) * 2.4;
  b[0] = -a[0];
}

/**
 * Where the star of the night is called from: lower with each hour that goes.
 * @param {object} save
 */
const starAt = (save) => [0, 4.6 - 0.9 * (1 - Math.min(1, save.hours / nightAt(save.night).hours))];

/**
 * The quarters of the night, for the picture of the city: where they are and what they have become.
 * @param {object} save
 */
export const city = (save) =>
  placesOf(save).map(({ id, name, chart }) => {
    const [x, y] = chartAt(chart);
    return { id, name, x, y, look: lookOf(save, id), order: Object.keys(save.done).indexOf(`${save.night}.${id}`) };
  });

/**
 * Lines as moments, one after the other.
 * @param {Array<[string | null, string]>} lines
 */
const said = (lines) => lines.map((say) => ({ say }));

/**
 * The flight above the city: what has just happened elsewhere, then the calls. The star can be called at any time.
 * @param {object} save
 * @param {Array<[string | null, string]>} [news] said first
 */
export function callMoments(save, news = []) {
  const night = nightAt(save.night);
  const places = placesOf(save);
  const calls = agenda(save, places);
  const spots = calls.map((id) => chartAt(night.places[id].chart));
  apart(spots);
  for (const at of spots) at[1] = Math.max(at[1], FLOOR);
  const doors = calls.map((id, i) => {
    const p = night.places[id];
    const call = CALLS[`${save.night}.${id}`];
    const [x, y] = spots[i];
    return { id, name: p.name, text: p.fight ? "Combat" : DONE[call.task], gain: PERKS[call.aid].name, x, y, hue: p.fight ? "fight" : "pale" }; // prettier-ignore
  });
  const locked = calls.length === 1 && night.places[calls[0]].first;
  if (!locked) {
    const [x, y] = starAt(save);
    const text = save.hours ? `Maintenant : ${save.hours > 1 ? `${save.hours} vies rendues` : "une vie rendue"}` : "";
    doors.push({ id: "star", name: `${night.name[0].toUpperCase()}${night.name.slice(1)}`, text, x, y, hue: "gold", star: true });
  }
  const lines = calls.map((id) => {
    const { who, text } = CALLS[`${save.night}.${id}`];
    return [who, text];
  });
  return [{ doors, lines: [...news, ...lines], ask: "" }];
}

/**
 * The way to a place where one fights: its first words.
 * @param {object} save
 * @param {string} id
 */
export const wayMoments = (save, id) => said(heard(save, nightAt(save.night).places[id].intro));

/**
 * The lights of a question.
 * @param {object} save
 * @param {string} ask
 * @param {object[]} answers
 * @param {object} [gives] what the place gives first
 */
function question(save, ask, answers, gives) {
  /** What is said after an answer may depend on what this answer has just changed. */
  const after = (a) => {
    const then = structuredClone(save);
    apply(then, gives);
    apply(then, a.do);
    return heard(then, a.after);
  };
  const spots = SPREAD[answers.length - 1];
  return {
    ask,
    doors: answers.map((a, n) => ({ id: a.i, name: a.name, text: a.text, x: spots[n][0], y: spots[n][1], hue: a.need ? "gold" : "pale" })),
    then: Object.fromEntries(answers.map((a) => [a.i, after(a)])),
  };
}

/**
 * What is lived in a place once it is reached or won, cut where the faces come in.
 * @param {object} save
 * @param {string} id
 * @returns {{ before: object[], faces: Array<[string | null, string]>, after: object[] }} flights before and after the scene
 */
export function placeMoments(save, id) {
  const where = `${save.night}.${id}`;
  const { lines, ask, answers, gives } = encounter(save, id);
  const { task } = CALLS[where];
  const told = REVEALED[where];
  const flown = told === undefined ? lines : lines.slice(0, told);
  const before = [];
  if (!nightAt(save.night).places[id].fight && task) {
    // Nobody speaks while something has to be dodged: a part is said before, the rest after.
    if (task === "flee") before.push(...said(flown.slice(0, BEFORE)), { task, lines: [] }, ...said(flown.slice(BEFORE)));
    else before.push({ task, lines: flown });
  } else before.push(...said(flown));
  const after = answers.length ? [question(save, ask, answers, gives)] : [];
  // Without faces in between, it is one and the same flight.
  if (told === undefined) return { before: [...before, ...after], faces: [], after: [] };
  return { before, faces: lines.slice(told), after };
}

/**
 * The choice in front of a beaten star: two lights, and the ship stays longer in them.
 * @returns {object[]}
 */
export const verdictMoments = () => [
  {
    ask: "Ce choix est définitif",
    heavy: true,
    doors: Object.entries(VERDICTS).map(([id, v], n) => ({ id, ...v, x: SPREAD[1][n][0], y: SPREAD[1][n][1], hue: n ? "pale" : "gold" })),
  },
];

/**
 * What can be picked up from the remains after a fight: three shards, one of which is taken.
 * @param {string[]} shards
 */
export const shardMoments = (shards) => ({
  ask: "Un éclat de coque, un seul",
  doors: shards.map((id, n) => ({
    id,
    name: SHARDS[id].name,
    text: SHARDS[id].text,
    x: SPREAD[shards.length - 1][n][0],
    y: SPREAD[shards.length - 1][n][1],
    hue: "gold",
  })),
});

/**
 * A list in words: "a, b et c".
 * @param {string[]} words
 */
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} et ${words.at(-1)}` : (words[0] ?? ""));

/** What has been received or lost, in a few words each. */
const WON = {
  rite: ({ id, slot, rank, known }) => (known ? `ton ${slot ? "second" : "premier"} rite au rang ${rank}` : `le rite ${RITES[id].name} (${BRIEF[id].toLowerCase()})`),
  voice: () => "",
  back: ({ id }) => MEMORIES[id].name.toLowerCase(),
  shard: ({ id }) => `l'éclat ${SHARDS[id].name}`,
  ashes: ({ n }) => `${n} cendres`,
  heal: () => "toutes tes vies",
  hours: ({ n }) => (n > 0 ? "une heure de plus" : ""),
  grip: () => "",
  lost: () => "",
}; // prettier-ignore

/**
 * What the last place has changed, said above the city before the next calls.
 * @param {object} save
 * @param {{ got?: object[], aid?: { id: string, from: string } | null, left?: string | null,
 *   wages?: { rank: string, levels: number, ashes: number, feats: string[] } | null }} what
 * @returns {Array<[string | null, string]>}
 */
export function news(save, { got = [], aid = null, left = null, wages = null }) {
  const out = [];
  const lost = got.find((g) => g.kind === "lost");
  const won = got.map((g) => WON[g.kind](g)).filter(Boolean);
  if (wages) won.unshift(`rang ${wages.rank}`, ...(wages.levels ? [`niveau ${save.hero.level}`] : []), `${wages.ashes} cendres`);
  const names = got.filter((g) => g.kind === "voice").map((g) => VOICES[g.id][0].split(",")[0]);
  if (names.length)
    won.push(names.length > 1 ? `les noms de ${list(names)}` : `le nom ${/^[AEÉIO]/.test(names[0]) ? "d'" : "de "}${names[0]}`);
  if (won.length) out.push(["gain", `${list(won)}.`]);
  if (aid) out.push(["gain", `${PERKS[aid.id].name} (${aid.from}).`]);
  if (lost) out.push(["gain", `un nom s'efface : ${VOICES[lost.id][0].split(",")[0]}.`]);
  if (left) out.push([null, CALLS[`${save.night}.${left}`].gone]);
  return out;
}

/**
 * Goes straight to the next choice: whoever is in a hurry misses the words, never the decision.
 * @param {object} w
 */
export function hurry(w) {
  const d = w.drill;
  d.queue = [];
  d.voice = null;
  if (d.doors) return;
  const next = d.moments.findIndex((m, i) => i > d.i && m.doors);
  d.moments = next < 0 ? [] : d.moments.slice(next);
  d.i = -1;
  w.zones = [];
}
