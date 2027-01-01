/** The story: thousands of games played at random without a fight, to prove that nothing is out of reach. */
import test from "node:test";
import assert from "node:assert/strict";
import { SHARDS } from "../src/js/build.js";
import {
  apply,
  asks,
  decide,
  dusk,
  encounter,
  finish,
  heard,
  HEIRLOOMS,
  holds,
  LAST_NIGHT,
  leavePlace,
  openNight,
  placesOf,
  raise,
  rest,
  thread,
  waysOut,
} from "../src/js/fate.js";
import { FIGHTS } from "../src/js/fights.js";
import { chance, newChance } from "../src/js/math.js";
import { asked, canLeave, letGo, redeemable, sell, tempts } from "../src/js/losses.js";
import { NIGHTS, nightAt } from "../src/js/nights.js";
import { RITES } from "../src/js/rites.js";
import { newSave, repair } from "../src/js/save.js";
import { cast } from "../src/js/shots.js";
import * as story from "../src/js/story.js";

/** Every line of the story, with its condition. */
const LINES = [
  ...story.PROLOGUE.flatMap((p) => p.lines),
  ...Object.values(story.STARS_SAY).flatMap((s) => [...s.before, ...s.beaten, ...(s.devour || []), ...(s.soothe || [])]),
  ...Object.values(story.ENDINGS).flatMap((e) => e.lines),
  ...NIGHTS.flatMap((n) => [
    ...n.opening,
    ...(n.events || []).flatMap((e) => e.lines),
    ...Object.values(n.places).flatMap((p) => [...(p.intro || []), ...p.after, ...(p.answers || []).flatMap((a) => a.after)]),
  ]),
];

/**
 * Plays one story from the first evening to an ending, choosing at random.
 * @param {number} seed
 * @param {Set<unknown>} seen everything met on the way
 */
function wander(seed, seen) {
  const luck = newChance(seed);
  const pick = (list) => list[Math.floor(chance(luck) * list.length)];
  // Some players hurry, others see everything they can.
  const haste = chance(luck) < 0.2 ? 0.4 : 0.03;
  const save = newSave();
  openNight(save);
  // Some devour everything, others hesitate.
  const tooth = chance(luck) < 0.5 ? "devour" : "soothe";
  const say = (lines) => {
    for (const l of lines || []) if (holds(save, l[2])) seen.add(l);
  };
  const over = (id) => {
    seen.add(`end ${id}`);
    say(story.ENDINGS[id].lines);
    const { cycle } = save;
    finish(save, id);
    assert.deepEqual([save.cycle, save.night, save.step, save.flags.length], [cycle + 1, 1, "opening", 0]);
    assert.equal(save.shelf.at(-1).end, id);
    return save;
  };
  for (let turn = 0; turn < 90; turn++) {
    // The end of the beginning is told on the quay.
    save.told = Object.keys(save.done).length || save.cycle > 1 || save.night > 1 ? story.PROLOGUE.length : 2;
    const night = nightAt(save.night);
    if (save.step === "opening") {
      const { event } = dusk(save);
      say(night.opening);
      const met = night.events?.find((e) => holds(save, e.when));
      if (met) (seen.add(met), say(met.lines));
      apply(save, event);
      save.step = "map";
    }
    const open = placesOf(save).filter((p) => p.state === "open");
    if (open.length && chance(luck) > haste) {
      const { id } = pick(open);
      const place = night.places[id];
      // Some fall, and let the night end without them: the place is closed, and nothing of it has been learnt.
      if (place.fight && canLeave(save, id) && chance(luck) < 0.08) {
        const facts = thread(save).facts.length;
        seen.add(letGo(save, id));
        assert.equal(placesOf(save).find((p) => p.id === id).state, "lost");
        assert.equal(thread(save).facts.length, facts);
        continue;
      }
      seen.add(place);
      say(place.intro);
      say(place.after);
      save.place = id;
      assert.deepEqual(repair(JSON.parse(JSON.stringify(save))), save, "the save keeps everything the story writes");
      const { gives, ask, answers } = encounter(save, id);
      apply(save, gives);
      assert.equal(Boolean(ask), answers.length > 0, `${id} asks and lets answer`);
      const answer = answers.length ? pick(answers) : null;
      if (answer) {
        const full = place.answers[answer.i];
        seen.add(full);
        apply(save, answer.do);
        say(full.after);
        if (answer.do?.end) return over(answer.do.end);
      }
      leavePlace(save, id, answer?.i);
      continue;
    }
    rest(save);
    if (tempts(save) && chance(luck) < 0.4) {
      save.tempted = save.night;
      sell(save, pick(asked(save)));
      assert.deepEqual(repair(JSON.parse(JSON.stringify(save))), save, "the save keeps the price");
    }
    const words = story.STARS_SAY[night.star];
    say(words.before);
    say(words.beaten);
    for (const f of [...thread(save).facts, ...thread(save).questions]) seen.add(f);
    if (save.night === LAST_NIGHT) {
      for (const e of waysOut(save)) if (e.open) (seen.add(`end ${e.id}`), say(story.ENDINGS[e.id].lines));
      return over(pick(waysOut(save).filter((e) => e.open)).id);
    }
    const choice = asks(night.star) ? pick([tooth, tooth, tooth, "soothe"]) : null;
    if (choice) say(words[choice]);
    const back = choice && redeemable(save).length && chance(luck) < 0.3 ? pick(redeemable(save)) : null;
    for (const g of decide(save, choice, back)) seen.add(`got ${g.kind}`);
    for (const id of Object.keys(save.hero.rites)) seen.add(`rite ${id}`);
  }
  assert.fail(`story ${seed} never ends`);
}

const seen = new Set();
for (let seed = 1; seed <= 6000; seed++) wander(seed, seen);

test("every place, every answer, every event and every line can be met", () => {
  const missing = [];
  for (const [i, night] of NIGHTS.entries())
    for (const [id, place] of Object.entries(night.places)) {
      if (!seen.has(place)) missing.push(`place ${i + 1}.${id}`);
      for (const a of place.answers || []) if (!seen.has(a)) missing.push(`answer ${i + 1}.${id}: ${a.name}`);
    }
  for (const e of NIGHTS.flatMap((n) => n.events || [])) if (!seen.has(e)) missing.push(`event ${e.when}`);
  for (const f of [...story.FACTS, ...story.QUESTIONS]) if (!seen.has(f.text)) missing.push(`fact ${f.text}`);
  for (const l of LINES) if (!seen.has(l) && !story.PROLOGUE.some((p) => p.lines.includes(l))) missing.push(`line ${l[1]}`);
  assert.deepEqual(missing, []);
});

test("the ten endings and the fifteen rites are within reach of one story or another", () => {
  for (const id of Object.keys(story.ENDINGS)) assert.ok(seen.has(`end ${id}`), id);
  assert.deepEqual(
    Object.keys(RITES).filter((id) => !seen.has(`rite ${id}`)),
    [],
  );
});

test("nobody can see a whole night", () => {
  for (const night of NIGHTS.slice(0, 4)) {
    const hours = Object.values(night.places).reduce((s, p) => s + (p.hours ?? 1), 0);
    assert.ok(hours > night.hours, night.name);
  }
});

test("conditions only name what an answer can write", () => {
  const written = new Set(["roll", "early", "devoured", "knows", "faceless", "tuneless", ...Object.keys(HEIRLOOMS)]);
  const uses = [];
  const read = (o) => {
    if (Array.isArray(o) && typeof o[2] === "string") uses.push(o[2]);
    if (!o || typeof o !== "object") return;
    for (const f of o.flags || []) written.add(f);
    for (const k of ["when", "need", "until"]) if (typeof o[k] === "string") uses.push(o[k]);
    Object.values(o).forEach(read);
  };
  read(NIGHTS);
  for (const o of [story.ENDINGS, story.FACTS, story.QUESTIONS]) read(o);
  read(story.STARS_SAY);
  for (const word of uses.flatMap((u) => u.split(/[ |]/)))
    if (word.includes(".")) assert.ok(NIGHTS[word.replace("!", "")[0] - 1].places[word.replace("!", "").slice(2)], word);
    else if (!/^\w+(>=|<)-?\d+$/.test(word)) assert.ok(written.has(word.replace("!", "")), word);
});

test("what the story gives exists", () => {
  const gifts = NIGHTS.flatMap((n) => Object.values(n.places).flatMap((p) => [p.gives, ...(p.answers || []).map((a) => a.do)])).filter(
    Boolean,
  );
  const known = ["flags", "trust", "voices", "voice", "more", "rite", "ashes", "shard", "heal", "hours", "grip", "lose", "end"];
  for (const g of gifts) {
    for (const k of Object.keys(g)) assert.ok(known.includes(k), k);
    if (g.end) assert.ok(story.ENDINGS[g.end], g.end);
    if (g.rite) assert.ok(RITES[g.rite], g.rite);
    for (const v of [g.voice, ...(g.voices || [])].filter(Boolean)) assert.ok(story.VOICES[v], v);
  }
  for (const n of NIGHTS) {
    assert.ok(FIGHTS[n.star] && story.STARS_SAY[n.star], n.star);
    for (const p of Object.values(n.places)) if (p.fight) assert.ok(FIGHTS[p.fight], p.fight);
  }
  for (const pair of Object.values(HEIRLOOMS)) for (const id of Object.values(pair)) assert.ok(RITES[id].star, id);
});

test("every speaker has a name, every line can be read at a glance", () => {
  for (const [who, text] of LINES) {
    assert.ok(who === null || story.NAMES[cast(who).name], who);
    assert.ok(text.length > 1 && text.length < 130, text);
  }
});

test("devouring a star takes a name away, but never the mother of Suri", () => {
  const save = newSave();
  save.voices = ["serac", "awa"];
  assert.ok(decide(save, "devour").some((g) => g.kind === "lost" && g.id === "serac"));
  assert.deepEqual(save.voices, ["awa"]);
  assert.deepEqual([save.night, save.hero.rites.crown], [2, 1]);
});

test("ashes raise a place up to its third rank, and no further", () => {
  const save = newSave();
  assert.equal(raise(save, 0), false);
  save.ashes = 1000;
  assert.deepEqual([raise(save, 0), raise(save, 0), raise(save, 0)], [true, true, false]);
  assert.deepEqual([save.hero.slots, save.ashes], [[3, 1], 870]);
});

test("shards offered are new ones", () => {
  const save = newSave();
  for (let i = 0; i < Object.keys(SHARDS).length; i++) apply(save, { shard: true });
  assert.equal(new Set(save.hero.owned).size, Object.keys(SHARDS).length);
  assert.deepEqual(apply(save, { shard: true }), []);
  assert.deepEqual(heard(save, [["ilan", "x", "never"]]), []);
});

/** Words of a talk, as a reader counts them. */
const count = (lines) =>
  lines
    .map((l) => l[1])
    .join(" ")
    .split(/\s+/)
    .filter((w) => /[\p{L}\d]/u.test(w)).length;

test("the player flies after one short scene, and the rest of the beginning comes in small pieces", () => {
  const [first, ...others] = story.PROLOGUE;
  assert.ok(first.lines.length <= 14 && count(first.lines) <= 210, `${first.lines.length} lines, ${count(first.lines)} words`);
  const said = first.lines.map((l) => l[1]).join(" ");
  // Each thing is explained before it is needed: the place, the man, his reason, the closed door, the pact, the star.
  assert.match(said, /Port-Sel[\s\S]*grille fermée[\s\S]*Nova Vesper[\s\S]*Ilan, le secouriste[\s\S]*signent un pacte[\s\S]*Algol/);
  // Each one is seen coming before a word is said.
  const before = (who) => first.lines[first.lines.findIndex(([w]) => w?.startsWith(who)) - 1][1];
  assert.match(before("dorn"), /une femme en uniforme/);
  assert.match(before("algol"), /étoile descend vers toi/);
  for (const p of [...others, { lines: NIGHTS[0].opening, recap: NIGHTS[0].recap }]) assert.ok(p.lines.length <= 6, p.recap);
  for (const { recap } of [...story.PROLOGUE, NIGHTS[0]]) assert.equal(recap.match(/[.!?](\s|$)/g).length, 2, recap);
});

test("no fact of the former beginning is lost, for those who read and for those who skip", () => {
  const beginning = [...story.PROLOGUE, { lines: NIGHTS[0].opening, recap: NIGHTS[0].recap }];
  const [read, skipped] = [beginning.flatMap((p) => p.lines.map((l) => l[1])).join(" "), beginning.map((p) => p.recap).join(" ")];
  const facts = {
    "a dying star falls": /étoile/i,
    "he gives an eye": /oeil/,
    "he looks for his sister": /soeur/,
    "a boat of sixty places": /soixante places/,
    "a hundred and one people": /cent une personnes/i,
    "forty-one stayed": /quarante et un/i,
    "he said that the next one was coming": /suivant arrivait/,
    "he knew": /Je sais|il savait que c'était faux/,
    "never found": /personne ne les a vus arriver|Personne n'a revu/,
    "Nova had a place": /avait une place/,
    "Nova signed": /a signé/,
    "she does not answer": /ne répond plus/,
    "five stars, one per night": /Cinq étoiles[^.]*une par nuit/,
    "nine thousand people": /neuf mille personnes/i,
    "what a grudge is": /rancune/,
    "one hour per place": /une heure/,
  };
  for (const [name, fact] of Object.entries(facts)) {
    assert.match(read, fact, `read: ${name}`);
    assert.match(skipped, fact, `skipped: ${name}`);
  }
});
