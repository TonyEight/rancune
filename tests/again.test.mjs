/** What makes one come back: ranks, fights played again, the challenge of the day and the feats. */
import test from "node:test";
import assert from "node:assert/strict";
import * as D from "../src/js/daily.js";
import { coatsOf, earn, FEATS } from "../src/js/feats.js";
import { NIGHTS } from "../src/js/nights.js";
import { keepRank, rankOf, RANKS, replays } from "../src/js/ranks.js";
import { newSave, repair } from "../src/js/save.js";
import { COATS } from "../src/js/ships.js";
import * as S from "../src/js/survival.js";
import { step } from "../src/js/world.js";
import { brain } from "./robot.mjs";

const best = { hurt: 0, counters: 40, perfect: 20, strikes: 20 };

test("the rank reads ripostes, right strikes and wounds, never the time", () => {
  assert.deepEqual(rankOf(best), { rank: "S", lack: "" });
  assert.equal(rankOf({ ...best, time: 900, t: 900 }).rank, "S");
  assert.equal(rankOf({ hurt: 9, counters: 0, perfect: 0, strikes: 9 }).rank, "C");
  for (const worse of [{ hurt: 9 }, { counters: 0 }, { perfect: 0 }]) {
    const { rank, lack } = rankOf({ ...best, ...worse });
    assert.equal(rank, "A");
    assert.match(lack, /^Pour viser le rang S : /);
  }
  assert.match(rankOf({ ...best, hurt: 9 }).lack, /blessure/);
  assert.match(rankOf({ ...best, counters: 0 }).lack, /riposte/);
  assert.match(rankOf({ ...best, perfect: 0 }).lack, /frappes justes/);
  // One lucky strike is not a way to play.
  assert.notEqual(rankOf({ ...best, strikes: 1, perfect: 1 }).rank, "S");
});

test("only a better rank is written", () => {
  const s = newSave();
  assert.equal(keepRank(s, "1.quay", "B"), true);
  assert.equal(keepRank(s, "1.quay", "C"), false);
  assert.equal(keepRank(s, "1.quay", "S"), true);
  assert.deepEqual(s.ranks, { "1.quay": "S" });
});

test("only what was won can be played again, and nothing hints at the rest", () => {
  const s = newSave();
  assert.deepEqual(replays(s), []);
  Object.assign(s, { started: true, night: 2 });
  s.best.night = 2;
  s.done["1.quay"] = 0;
  const all = replays(s);
  assert.deepEqual(
    all.map((f) => f.where),
    ["1.quay", "1.betelgeuse"],
  );
  for (const f of all) assert.ok(f.name && f.night === 1 && RANKS.includes(f.rank) === false);
});

test("the challenge of a day is the same for everybody, whatever the story has given", () => {
  const day = "2027-03-09";
  const play = (kit) => {
    const run = D.newDaily(day);
    const save = kit;
    const w = S.worldOf(run, D.GUEST);
    const act = brain(w, 5, "usual");
    for (let i = 0; i < 1200; i++) (step(w, act()), (w.events.length = 0));
    return JSON.stringify([w.me.x, w.me.y, w.foes.length, w.tally, save && 1]);
  };
  const rich = newSave();
  rich.hero.level = 30;
  assert.equal(play(newSave()), play(rich));
  assert.notEqual(D.seedOf("2027-03-09"), D.seedOf("2027-03-10"));
  const [a, b] = [D.newDaily(day), D.newDaily(day)];
  assert.deepEqual(a, b);
  assert.deepEqual([a.level, a.pilot, a.set], ["fair", "ilan", []]);
});

test("ten waves, and nothing in them that somebody may not have met", () => {
  const seen = S.met(D.GUEST);
  for (const d of ["2027-01-01", "2027-06-15", "2028-02-29"]) {
    const run = D.newDaily(d);
    for (run.wave = 1; run.wave <= D.LENGTH; run.wave++) {
      const { place, star } = S.waveOf(run, seen);
      assert.ok(place.startsWith("1."));
      assert.equal(star ?? "betelgeuse", "betelgeuse");
    }
  }
  assert.ok(seen.kinds.every((k) => ["mask", "horned", "lantern", "pilgrim", "fry"].includes(k)));
  const first = newSave();
  first.started = true;
  first.best.night = 2;
  for (const k of D.GUEST.hero.worn) assert.ok(["crown", "palm"].includes(k));
});

test("only the first attempt of a day counts, and the next day starts from nothing", () => {
  const s = newSave();
  D.today(s, "2027-03-09");
  const run = { ...D.newDaily("2027-03-09"), held: 4, kills: 100, perfect: 3, counters: 2, hurt: 1 };
  s.daily.run = run;
  const first = D.closeDaily(s, run);
  assert.deepEqual([first.counts, first.record], [true, true]);
  const again = D.closeDaily(s, { ...run, held: 10 });
  assert.equal(again.counts, false);
  assert.equal(s.daily.score, first.score);
  assert.equal(s.daily.days, 1);
  D.today(s, "2027-03-10");
  assert.deepEqual([s.daily.score, s.daily.run, s.daily.best], [null, null, first.score]);
});

test("the score never reads the time and never goes under zero", () => {
  const run = { held: 0, kills: 0, perfect: 0, counters: 0, hurt: 9 };
  assert.equal(D.scoreOf(run), 0);
  const full = { held: 3, kills: 50, perfect: 2, counters: 4, hurt: 1 };
  assert.equal(D.scoreOf(full), D.scoreOf({ ...full, time: 5000 }));
  assert.equal(D.dayOf(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
});

test("eight feats, eight paints, and each one can be done", () => {
  assert.equal(Object.keys(FEATS).length, 8);
  assert.deepEqual(
    Object.values(FEATS)
      .map((f) => f.coat)
      .sort(),
    Object.keys(COATS).sort(),
  );
  const tally = { hurt: 0, counters: 20, best: 6 };
  const ways = {
    whole: [{}, { w: { tally }, rank: "A" }],
    rank: [{ ranks: { "1.quay": "S" } }, {}],
    chain: [{}, { w: { tally } }],
    counter: [{}, { w: { tally } }],
    ten: [{}, { run: { wave: 10, perks: {} } }],
    far: [{}, { run: { wave: 26, perks: {} } }],
    full: [{}, { run: { wave: 2, perks: { point: 3, rate: 3, shell: 2 } } }],
    day: [{ daily: { ...D.newRecord(), score: 100, held: 10 } }, {}],
  };
  for (const [id, [has, now]] of Object.entries(ways)) {
    const s = Object.assign(newSave(), has);
    assert.deepEqual(earn(newSave(), {}), [], "a new game has done nothing");
    assert.ok(earn(s, now).includes(id), id);
    assert.ok(coatsOf(s).includes(FEATS[id].coat));
    assert.ok(!earn(s, now).includes(id), "announced twice");
  }
  // The challenge of the day is another ship: its waves do not count for the survival.
  assert.deepEqual(earn(newSave(), { run: { day: "2027-01-01", wave: 10, perks: {} } }), []);
});

test("a paint never reaches the story", () => {
  const s = newSave();
  s.feats = Object.keys(FEATS);
  s.best.night = 3;
  s.done["1.quay"] = 0;
  s.survival.kit = { worn: [null, null], set: [], pilot: "ilan", coat: "gilt" };
  assert.equal(S.worldOf(S.newRun(1, "fair", S.kitOf(s)), s).coat, "gilt");
  assert.equal(S.worldOf(D.newDaily("2027-01-01"), s).coat, null);
});

test("a game of the former version keeps everything and receives the new pages", () => {
  const old = newSave();
  Object.assign(old, { started: true, night: 4, shape: 4, v: 4 });
  old.hero.level = 9;
  delete old.ranks;
  delete old.feats;
  delete old.daily;
  delete old.hero.forms;
  const s = repair(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([s.night, s.hero.level], [4, 9]);
  assert.deepEqual([s.ranks, s.feats, s.hero.forms, s.daily], [{}, [], [null, null], D.newRecord()]);
});

test("what is written comes back, and what was forged does not", () => {
  const s = newSave();
  Object.assign(s, { started: true, night: 4, ranks: { "1.quay": "A" }, feats: ["rank"] });
  s.hero.forms = ["fan", "bounce"];
  D.today(s, "2027-03-09");
  s.daily.run = { ...D.newDaily("2027-03-09"), wave: 4, held: 3 };
  s.survival.kit = { worn: [null, null], set: [], pilot: "ilan", coat: "gilt" };
  const back = repair(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([back.ranks, back.feats, back.hero.forms], [s.ranks, s.feats, s.hero.forms]);
  assert.deepEqual([back.daily.run.wave, back.daily.run.day, back.survival.kit.coat], [4, "2027-03-09", "gilt"]);
  const forged = JSON.parse(JSON.stringify(s));
  Object.assign(forged, {
    ranks: { "1.quay": "Z", "9.x": "S", "1.nowhere": "S", x: 1 },
    feats: ["rank", "nope"],
    daily: { day: "x", score: 1 },
  });
  forged.hero.forms = ["bounce", "__proto__"];
  forged.survival.kit.coat = "night";
  const clean = repair(forged);
  assert.deepEqual([clean.ranks, clean.feats, clean.hero.forms], [{}, ["rank"], [null, null]]);
  assert.deepEqual([clean.daily, clean.survival.kit.coat], [D.newRecord(), null]);
  assert.ok(NIGHTS.length);
});
