/** The book: it says what was lived, for any story, and it is written as one writes. */
import test from "node:test";
import assert from "node:assert/strict";
import { plain, tell, words } from "../src/js/book.js";
import { apply, asks, decide, dusk, encounter, finish, LAST_NIGHT, leavePlace, openNight, placesOf, waysOut } from "../src/js/fate.js";
import { chance, newChance } from "../src/js/math.js";
import { nightAt } from "../src/js/nights.js";
import { PAGES, STAR_PAGES } from "../src/js/pages.js";
import { newSave } from "../src/js/save.js";
import { ENDINGS, NAMES, SIGNATURE } from "../src/js/story.js";

/**
 * Lives a whole story at random, and keeps the sentences heard on the way.
 * @param {object} save
 * @param {() => number} luck
 */
function live(save, luck) {
  const any = (list) => list[Math.floor(luck() * list.length)];
  const told = [];
  for (;;) {
    const { lines, event } = dusk(save);
    apply(save, event);
    told.push(...lines);
    for (;;) {
      const open = placesOf(save).filter((p) => p.state === "open");
      if (!open.length || luck() < 0.08) break;
      const { id } = any(open);
      const { lines: after, gives, answers } = encounter(save, id);
      told.push(...after);
      apply(save, gives);
      const answer = answers.length ? any(answers) : null;
      apply(save, answer?.do);
      leavePlace(save, id, answer?.i);
      if (answer?.do?.end) return (finish(save, answer.do.end), told);
    }
    if (save.night === LAST_NIGHT) return (finish(save, any(waysOut(save).filter((e) => e.open)).id), told);
    const { star } = nightAt(save.night);
    decide(save, asks(star) ? any(["devour", "soothe"]) : null);
  }
}

/** A sentence as the book may cut it: its first words only. */
const start = (text) => text.split(/[.?!,:']/)[0].trim();

test("the book of any story tells what was heard, in the same order", () => {
  const state = newChance(11);
  const luck = () => chance(state);
  for (let i = 0; i < 250; i++) {
    const save = newSave();
    openNight(save);
    // A second story starts with names already known: the book must know it too.
    if (i % 3 === 0) live(save, luck);
    const told = live(save, luck);
    const from = save.shelf.at(-1);
    const book = tell(from);
    const text = plain(book);
    assert.equal(book.end, from.end);
    assert.equal(text.match(/.{0,60}(\bundefined\b|\bnull\b|\bNaN\b|\[object).{0,30}/)?.[0], undefined);
    let at = 0;
    for (const [, line] of told) {
      const found = text.indexOf(start(line), at);
      assert.notEqual(found, -1, `missing or misplaced in story ${i}: ${line}`);
      at = found;
    }
    assert.ok(text.includes(ENDINGS[from.end].last));
    assert.ok(text.trimEnd().endsWith(SIGNATURE.known) || text.trimEnd().endsWith(SIGNATURE.unknown));
  }
});

test("a story in progress can be read, from the first evening on", () => {
  const save = newSave();
  openNight(save);
  const book = tell({ ...save, pacts: {}, time: 0 });
  assert.equal(book.end, null);
  assert.equal(book.chapters.length, 2);
  assert.ok(words(book) > 150);
  assert.match(plain(book), /Nova Vesper[\s\S]*Ce soir \? Un oeil/);
});

test("every place and every star has its page, one sentence per answer", () => {
  for (let n = 1; n <= LAST_NIGHT; n++) {
    const { places, star } = nightAt(n);
    assert.ok(STAR_PAGES[star], star);
    for (const [id, p] of Object.entries(places)) {
      const [arrival, passages = []] = PAGES[`${n}.${id}`] ?? [];
      assert.ok(arrival, `${n}.${id}`);
      assert.equal(passages.length, p.answers?.length ?? 0, `${n}.${id}`);
    }
  }
});

test("dialogues are written as in a novel", () => {
  const save = newSave();
  openNight(save);
  const text = plain(tell({ ...save, done: { "1.quay": 0 }, pacts: {}, time: 0 }));
  assert.match(text, /- Qui leur avait mis ça dans la tête \? demande Suri\./);
  assert.doesNotMatch(text, /\w[?!]/, "a space before the marks");
  assert.doesNotMatch(text, / {2}|\.\./);
  for (const who of Object.keys(NAMES)) assert.ok(!text.includes(`dit ${who}`), who);
});

test("the pieces of the beginning are in the book, where the player heard them", () => {
  const save = newSave();
  openNight(save);
  const text = plain(tell({ ...save, done: { "1.quay": 0, "1.market": 0 }, pacts: {}, time: 0 }));
  let at = 0;
  for (const said of [
    "Ce soir ? Un oeil",
    "Tu n'as rien senti",
    "Cinq étoiles",
    "soixante places",
    "des valises",
    "La halle",
    "ne répond plus",
  ]) {
    const found = text.indexOf(said, at);
    assert.notEqual(found, -1, said);
    at = found;
  }
});
