/** What ties the scenes together: every move has its reason, every star is introduced, and no sentence is long. */
import test from "node:test";
import assert from "node:assert/strict";
import { LEGEND, PORTRAITS, rising, VEILED, WAYS, YESTERDAY } from "../src/js/links.js";
import { NIGHTS } from "../src/js/nights.js";

test("every place and every star has one reason to be reached, and no reason leads nowhere", () => {
  const all = NIGHTS.flatMap((n, i) => [...Object.keys(n.places), "star"].map((id) => `${i + 1}.${id}`));
  assert.deepEqual(Object.keys(WAYS).sort(), all.sort());
  assert.equal(new Set(Object.values(WAYS)).size, all.length);
  for (const [at, text] of Object.entries(WAYS)) assert.ok(text.length < 130, `${at}: ${text.length}`);
});

test("the stars are introduced before anybody speaks, in less than a hundred words", () => {
  const words = LEGEND.shots.flatMap((s) => s.text.split(/\s+/)).length;
  assert.ok(LEGEND.shots.length <= 5 && words <= 100, `${words} words`);
  const said = LEGEND.shots.map((s) => s.text).join(" ");
  for (const thing of [/étoile/, /vague/, /Veilleurs/, /petite étoile/, /Port-Sel/]) assert.match(said, thing);
  assert.equal(LEGEND.recap.match(/[.!?](\s|$)/g).length, 2);
});

test("a star is known before she is fought, and the one that must stay hidden is not named", () => {
  for (const { star, name } of NIGHTS.slice(0, 5)) {
    assert.ok(PORTRAITS[star].text.length < 170, star);
    if (VEILED[star]) assert.ok(!rising(star).text.includes(name), star);
  }
  for (const { star } of NIGHTS.slice(5)) assert.equal(rising(star), undefined, `${star} is a surprise`);
});

test("each night reminds of the one before, except the day that remembers nothing", () => {
  assert.equal(YESTERDAY.length, NIGHTS.length);
  assert.deepEqual(
    YESTERDAY.map((y) => y === null),
    NIGHTS.map((n) => Boolean(n.day)),
  );
  for (const y of YESTERDAY.filter(Boolean)) assert.ok(y.length <= 260, y);
});
