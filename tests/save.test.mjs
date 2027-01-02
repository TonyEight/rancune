/** The save: progress, damaged files, older versions, transfer code. */
import test from "node:test";
import assert from "node:assert/strict";
import { SHARDS, toNext } from "../src/js/build.js";
import { fall, fromCode, gain, harvest, newSave, repair, toCode, win } from "../src/js/save.js";

/** End of a fight, as the rules leave it. */
const ended = (more = {}) => ({
  grip: 31.6,
  me: { lives: 2 },
  stand: 2,
  oaths: new Set(),
  reward: 1,
  tally: { xp: 200, best: 3, longest: 12, kills: 20, saved: 2, embers: 50 },
  ...more,
});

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
    { settings: null, trust: null, done: null, best: null, learned: null, hero: null },
    {
      night: "abc",
      hours: 900,
      step: "__proto__",
      place: "constructor",
      done: { "1.quay": 0, "1.nowhere": 1, "9.quay": 1, constructor: 2 },
      flags: ["good", "<b>", 4, null],
      voices: ["awa", "awa", "ghost"],
      endings: "dawn",
      trust: { suri: 1e9 },
      settings: { level: "toString", fine: { speed: -4, lives: 99 } },
      hero: {
        level: -4,
        xp: 1e99,
        qualities: { power: 900 },
        owned: ["ash", "ghost", "ash"],
        set: ["ash", "tooth"],
        rites: { swarm: 99, ghost: 2 },
        worn: ["swarm", "swarm", "crown"],
        pacts: { mira: "devour", x: "devour", capella: "steal" },
      },
    },
  ]) {
    const s = repair(bad);
    assert.ok(s.night >= 1 && s.night <= 7 && s.hours <= 12);
    assert.ok(["opening", "map", "verdict"].includes(s.step));
    assert.equal(s.place, null);
    assert.ok(Object.keys(s.done).every((k) => k === "1.quay"));
    assert.ok(s.flags.every((f) => f === "good"));
    assert.ok(s.trust.suri <= 5);
    assert.equal(s.settings.level, "fair");
    assert.ok(s.settings.fine.speed >= 0.6 && s.settings.fine.lives <= 5);
    assert.ok(s.hero.qualities.power <= 10);
    assert.ok(s.hero.set.every((k) => s.hero.owned.includes(k) && SHARDS[k]));
    assert.ok(Object.entries(s.hero.rites).every(([k, v]) => k === "swarm" && v === 1));
    assert.ok(s.hero.slots.every((v) => v >= 1 && v <= 3));
    assert.equal(s.hero.worn[1], null);
    assert.ok(Object.keys(s.hero.pacts).every((k) => k === "mira"));
  }
});

test("a game started with version 1 keeps its hero, its shards and its choices", () => {
  const s = repair({
    shape: 1,
    started: true,
    night: 3,
    wave: 2,
    step: "camp",
    lives: 2,
    grip: 40,
    learned: { strike: 9, dodge: 4 },
    hero: {
      level: 8,
      xp: 10,
      points: 1,
      qualities: { power: 3, rate: 1, reflex: 1, will: 1 },
      owned: ["tooth", "crown", "veil"],
      set: ["tooth", "crown"],
      pacts: { 1: "devour", 2: "soothe" },
    },
    best: { night: 3, chain: 4, combo: 40, kills: 300, falls: 5 },
    settings: { calm: true, shake: 0.3, music: 0.4, sound: 0.5, warned: true, gentle: true },
  });
  assert.deepEqual([s.night, s.step, s.hours], [3, "opening", 4]);
  assert.deepEqual([s.hero.level, s.hero.points, s.hero.qualities.power], [8, 1, 3]);
  assert.deepEqual([s.hero.owned, s.hero.set], [["tooth"], ["tooth"]]);
  assert.deepEqual([s.hero.rites, s.hero.worn], [{ crown: 1, palm: 1 }, ["crown", "palm"]]);
  assert.deepEqual(s.hero.pacts, { betelgeuse: "devour", antares: "soothe" });
  assert.deepEqual(
    s.learned,
    {
      strike: 9,
      pierce: 0,
      counter: 0,
      charge: 0,
      rite: 0,
      set: 0,
      spoil: 0,
      graft: 0,
      ally: 0,
      accord: 0,
      breath: 0,
      arena: 0,
      times: 0,
      rest: 0,
      graze: 0,
      reins: 0,
      ways: 0,
      raid: 0,
      swim: 0,
      ferry: 0,
      calls: 0,
      light: 0,
      signal: 0,
      carry: 0,
      flee: 0,
      dark: 0,
      fury: 0,
    },
    "the new gestures will be told",
  );
  assert.equal(s.settings.buzz, true);
  assert.equal(s.settings.side, "left");
  assert.deepEqual([s.settings.level, s.settings.calm, s.ashes, s.best.kills], ["tale", true, 120, 300]);
});

test("experience opens levels, one point each", () => {
  const { hero } = newSave();
  assert.equal(gain(hero, toNext(1) - 1), 0);
  assert.equal(gain(hero, 1), 1);
  assert.deepEqual([hero.level, hero.points, hero.xp], [2, 1, 0]);
  assert.equal(gain(hero, toNext(2) + toNext(3) + 5), 2);
  assert.deepEqual([hero.level, hero.points, hero.xp], [4, 3, 5]);
});

test("a won fight waits for its choice and gives one life back", () => {
  const s = newSave();
  s.step = "map";
  const { levels, ashes } = win(s, ended(), "quay");
  assert.deepEqual([s.place, s.lives, s.grip, s.step], ["quay", 3, 32, "map"]);
  assert.ok(levels > 0);
  assert.deepEqual([ashes, s.ashes], [32, 32]);
  win(s, ended(), null);
  assert.equal(s.step, "verdict");
});

test("oaths and hard levels bring more ashes", () => {
  assert.ok(harvest(ended({ reward: 2 })) === 2 * harvest(ended()));
});

test("a lost fight keeps half of the experience and no hour", () => {
  const s = newSave();
  const hours = s.hours;
  fall(s, ended());
  assert.deepEqual([s.hours, s.lives, s.best.falls, s.place, s.ashes, s.fell], [hours, 3, 1, null, 0, 1]);
  assert.ok(s.hero.level > 1 && s.grip === 10);
});

test("the ranks of the rites become those of the two places, the highest ones first", () => {
  const s = repair({ shape: 6, started: true, night: 3, hero: { rites: { swarm: 1, crown: 3, web: 2 }, worn: ["swarm", null] } });
  assert.deepEqual([s.hero.slots, s.hero.rites], [[3, 2], { swarm: 1, web: 1, crown: 1 }]);
});

test("a code carries the whole game, and a mistake is seen", () => {
  const s = newSave();
  Object.assign(s, { started: true, night: 4, hours: 1, step: "map", flags: ["confessed", "awa"], voices: ["awa"] });
  s.hero.rites.swarm = 1;
  s.hero.slots = [3, 2];
  const code = toCode(s);
  assert.deepEqual(fromCode(`  ${code.slice(0, 40)}\n${code.slice(40)} `), s);
  assert.equal(fromCode(code.slice(0, -1)), null);
  assert.equal(fromCode(code.replace(/.$/, (c) => (c === "A" ? "B" : "A"))), null);
  assert.equal(fromCode("hello"), null);
});
