/** Cards of the powers: the same three answers everywhere, and numbers that tell the truth. */
import test from "node:test";
import assert from "node:assert/strict";
import { OATHS } from "../src/js/boosts.js";
import { SHARDS } from "../src/js/build.js";
import { BRIEF, cardOf } from "../src/js/cards.js";
import { newTrial, TRIAL } from "../src/js/practice.js";
import { RITES } from "../src/js/rites.js";
import { repair } from "../src/js/save.js";
import { GRAFTS } from "../src/js/limbs.js";
import { SPOILS } from "../src/js/spoils.js";
import { step, STEP } from "../src/js/world.js";

const ALL = Object.entries({ rite: RITES, spoil: SPOILS, shard: SHARDS, oath: OATHS, graft: GRAFTS }).flatMap(([kind, list]) =>
  Object.keys(list).map((id) => [kind, id, cardOf(kind, id)]),
);

test("every rite, spoil, shard, oath and graft says what it does, how much and when", () => {
  assert.equal(ALL.length, 15 + 17 + 14 + 6 + 7);
  for (const [kind, id, card] of ALL)
    for (const key of ["name", "does", "much", "when"]) {
      assert.ok(card[key]?.length > 1, `${kind} ${id}: ${key}`);
      assert.ok(card[key].length < 110, `${kind} ${id}: ${key} is too long`);
      if (key !== "name") assert.match(card[key], /^\S.*\.$/, `${kind} ${id}: ${key}`);
    }
  for (const [kind, id, card] of ALL) if (kind !== "oath") assert.match(card.much, /\d|Tou/, `${id}: a number`);
  for (const id of Object.keys(RITES)) assert.ok(BRIEF[id]?.length <= 40, id);
});

/** Plays one rite of rank one in a trial, and tells what the rules did with it. */
function cast(id) {
  const w = newTrial({ rites: { [id]: 1 } }, id);
  const met = { hits: 0, seconds: 0, needles: 0, marked: 0 };
  let [called, flown] = [false, 0];
  while (w.mode !== "won" && flown < TRIAL * 60 * 3) {
    const press = !called && w.foes.length > 2 && w.foes.every((f) => f.t > 2);
    const before = w.spells.length;
    step(w, { dx: 0, dy: 0, hold: true, press: false, rite: press ? 0 : null });
    flown++;
    if (w.events.some((e) => e.type === "rite")) called = true;
    for (const s of w.spells) met.seconds = Math.max(met.seconds, s.last ?? 0);
    if (w.spells.length > before) met.needles = Math.max(met.needles, w.spells.length - before);
    w.events.length = 0;
  }
  return { ...met, called, flown: flown * STEP, lives: w.me.lives, max: w.me.max };
}

test("a trial lasts ten seconds, costs nothing, and lets every rite be called", () => {
  for (const id of Object.keys(RITES)) {
    const t = cast(id);
    assert.ok(t.called, id);
    assert.equal(t.lives, t.max, id);
    assert.ok(t.flown >= TRIAL - 0.1 && t.flown < TRIAL * 2, `${id}: ${t.flown}`);
  }
});

test("the seconds written on the cards are the ones of the rules", () => {
  for (const [id, seconds] of Object.entries({ suture: 6, web: 5, palm: 2.6, slough: 4.5, trail: 5, absence: 3, suns: 7 })) {
    assert.ok(cardOf("rite", id).much.includes(String(seconds).replace(".", ",")), id);
    assert.ok(Math.abs(cast(id).seconds - seconds) < 0.51, `${id}: ${cast(id).seconds}`);
  }
  for (const [id, s] of Object.entries(SPOILS)) if (s.last) assert.match(cardOf("spoil", id).much, new RegExp(`^${s.last} secondes`), id);
});

test("the notebook of an older game starts without spoils, and keeps only the ones that exist", () => {
  assert.deepEqual(repair({ started: true }).found, []);
  assert.deepEqual(repair({ started: true, found: ["bone", "nothing", "bone"] }).found, ["bone"]);
});
