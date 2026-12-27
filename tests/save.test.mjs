/** The save: progress, damaged files, transfer code. */
import test from "node:test";
import assert from "node:assert/strict";
import { SHARDS, toNext } from "../src/js/build.js";
import { decide, fall, fromCode, gain, newSave, offer, repair, toCode, win } from "../src/js/save.js";

/** End of a wave, as the rules leave it. */
const ended = (more = {}) => ({ grip: 31.6, me: { lives: 2 }, tally: { xp: 200, best: 3, longest: 12, kills: 20 }, ...more });

test("a new save survives being written and read again", () => {
  assert.deepEqual(repair(JSON.parse(JSON.stringify(newSave()))), newSave());
});

test("a damaged or forged save becomes a valid one", () => {
  for (const bad of [
    null,
    3,
    "x",
    [],
    { hero: 4 },
    {
      night: "abc",
      wave: 99,
      hero: {
        level: -4,
        xp: 1e99,
        qualities: { power: 900 },
        owned: ["crown", "ghost", "crown"],
        set: ["ash", "crown"],
        pacts: { 1: "devour", x: "devour", 2: "steal" },
      },
    },
  ]) {
    const s = repair(bad);
    assert.ok(s.wave >= 0 && s.wave <= 3 && s.night >= 1);
    assert.ok(s.hero.qualities.power <= 10);
    assert.ok(s.hero.set.every((k) => s.hero.owned.includes(k) && SHARDS[k]));
    assert.ok(Object.values(s.hero.pacts).every((p) => ["devour", "soothe"].includes(p)));
  }
});

test("experience opens levels, one point each", () => {
  const { hero } = newSave();
  assert.equal(gain(hero, toNext(1) - 1), 0);
  assert.equal(gain(hero, 1), 1);
  assert.deepEqual([hero.level, hero.points, hero.xp], [2, 1, 0]);
  assert.equal(gain(hero, toNext(2) + toNext(3) + 5), 2);
  assert.deepEqual([hero.level, hero.points, hero.xp], [4, 3, 5]);
});

test("a won wave moves forward and gives one life back", () => {
  const s = newSave();
  win(s, ended());
  assert.deepEqual([s.wave, s.lives, s.grip, s.step], [1, 3, 32, "camp"]);
  assert.ok(s.hero.level > 1);
  s.wave = 3;
  win(s, ended());
  assert.deepEqual([s.wave, s.step], [3, "verdict"]);
});

test("a lost wave keeps half of the experience and starts again with all lives", () => {
  const s = Object.assign(newSave(), { wave: 2, lives: 1 });
  fall(s, ended({ tally: { xp: 100, kills: 9 } }));
  assert.deepEqual([s.wave, s.lives, s.grip, s.hero.xp, s.best.falls], [2, null, 10, 50, 1]);
});

test("the choice gives its shard, opens the next night and stays written", () => {
  for (const [choice, shard] of [
    ["devour", "crown"],
    ["soothe", "veil"],
  ]) {
    const s = Object.assign(newSave(), { wave: 3, step: "verdict" });
    decide(s, choice);
    assert.deepEqual([s.night, s.wave, s.step, s.hero.pacts[1]], [2, 0, "camp", choice]);
    assert.ok(s.hero.set.includes(shard));
    const level = s.hero.level;
    decide(Object.assign(s, { wave: 3 }), choice);
    assert.equal(s.hero.owned.filter((k) => k === shard).length, 1);
    assert.equal(s.hero.level, choice === "devour" ? level + 1 : level);
  }
});

test("shards offered are new, three at most, and the same after a reload", () => {
  const s = newSave();
  const first = offer(s, 1, 0);
  assert.equal(first.length, 3);
  assert.deepEqual(offer(s, 1, 0), first);
  assert.ok(first.every((k) => !SHARDS[k].pact));
  s.hero.owned = Object.keys(SHARDS).filter((k) => !SHARDS[k].pact && k !== "ash");
  assert.deepEqual(offer(s, 2, 1), ["ash"]);
  s.hero.owned.push("ash");
  assert.deepEqual(offer(s, 2, 2), []);
});

test("the code carries the whole save and refuses a copy with a mistake", () => {
  const s = newSave();
  s.started = true;
  gain(s.hero, 900);
  const code = toCode(s);
  assert.deepEqual(fromCode(code), s);
  assert.deepEqual(fromCode(` ${code.slice(0, 40)}\n${code.slice(40)} `), s, "line breaks of a message do not matter");
  assert.equal(fromCode(code.slice(0, -1)), null);
  assert.equal(fromCode(code.replace(/.$/, (c) => (c === "A" ? "B" : "A"))), null);
  assert.equal(fromCode("bonjour"), null);
});
