/** The survival: what comes, what is chosen, what is kept, and what never leaks into the story. */
import test from "node:test";
import assert from "node:assert/strict";
import { buildOf } from "../src/js/build.js";
import { foeOf } from "../src/js/foes.js";
import { NIGHTS } from "../src/js/nights.js";
import { newSave, repair } from "../src/js/save.js";
import * as S from "../src/js/survival.js";
import { step } from "../src/js/world.js";
import { brain } from "./robot.mjs";

/** A game where the first stars have fallen. */
function lived(night = 4) {
  const s = newSave();
  Object.assign(s, { started: true, night });
  s.best.night = night;
  for (let n = 1; n < night; n++) for (const [id, p] of Object.entries(NIGHTS[n - 1].places)) if (p.fight) s.done[`${n}.${id}`] = 0;
  s.hero.rites = { swarm: 1, suture: 2 };
  s.hero.owned = ["tooth", "ash"];
  Object.assign(s.hero, { worn: ["swarm", null], set: ["tooth"] });
  return s;
}

test("the survival opens with the first star that falls", () => {
  const s = newSave();
  assert.equal(S.open(s), false);
  s.done["1.quay"] = 0;
  assert.equal(S.open(s), false);
  s.best.night = 2;
  assert.equal(S.open(s), true);
});

test("nothing there shows what the player has not lived", () => {
  const s = lived(3);
  const seen = S.met(s);
  assert.deepEqual(seen.stars, ["betelgeuse", "antares"]);
  assert.ok(seen.places.every((k) => Number(k[0]) < 3));
  for (const k of ["watcher", "bell", "ferrier", "thief", "moored", "quill"]) assert.ok(!seen.kinds.includes(k), k);
  const run = S.newRun(5, "fair", S.kitOf(s));
  for (run.wave = 1; run.wave <= 60; run.wave++) {
    const w = S.waveOf(run, seen);
    assert.ok(seen.places.includes(w.place));
    assert.ok(!w.star || seen.stars.includes(w.star));
  }
});

test("a star comes every five waves, places follow one another, and no wave is like the one before", () => {
  const s = lived();
  const seen = S.met(s);
  const run = S.newRun(9, "fair", S.kitOf(s));
  let last = null;
  for (run.wave = 1; run.wave <= 40; run.wave++) {
    const w = S.waveOf(run, seen);
    assert.equal(Boolean(w.star), run.wave % S.EVERY === 0, `wave ${run.wave}`);
    assert.notEqual(w.place, last);
    last = w.place;
    assert.ok(S.hardOf(run.wave + 1, "fair") > S.hardOf(run.wave, "fair"));
  }
  assert.ok(S.hardOf(10, "cruel") > S.hardOf(10, "fair"));
});

test("three reinforcements, never twice the same, never one that is full", () => {
  const s = lived();
  const run = S.newRun(3, "fair", S.kitOf(s));
  for (run.wave = 1; run.wave < 80; run.wave++) {
    const list = S.offers(run);
    assert.equal(new Set(list).size, 3);
    for (const k of list) assert.ok((run.perks[k] ?? 0) < (S.PERKS[k].most ?? 99), k);
    const [k] = list;
    run.perks[k] = (run.perks[k] ?? 0) + 1;
  }
  const bare = S.newRun(3, "fair", { worn: [null, null], set: [] });
  for (bare.wave = 1; bare.wave < 60; bare.wave++) for (const k of S.offers(bare)) assert.ok(!["voice", "haste"].includes(k));
});

test("each reinforcement changes the ship, and a second one changes it more", () => {
  const of = (perks) => {
    const b = buildOf(lived().hero, "fair");
    S.boost(b, perks);
    return JSON.stringify(b, (k, v) => (v instanceof Set ? [...v] : v));
  };
  for (const k of Object.keys(S.PERKS)) {
    assert.notEqual(of({ [k]: 1 }), of({}), k);
    assert.notEqual(of({ [k]: 2 }), of({ [k]: 1 }), k);
    assert.ok(S.PERKS[k].text.endsWith("."), k);
  }
});

test("an attempt stops, waits and goes on; the story does not move", () => {
  const s = lived();
  const before = JSON.stringify({ ...s, survival: null });
  s.survival.run = S.newRun(11, "tale", S.kitOf(s));
  const play = () => {
    const { run } = s.survival;
    const w = S.worldOf(run, s);
    w.me.lives = w.me.max = 90;
    const act = brain(w, 4, "expert");
    while (w.mode !== "won" && w.mode !== "over" && w.t < 200) {
      step(w, act());
      w.events.length = 0;
    }
    assert.equal(w.mode, "won");
    return w;
  };
  S.pass(s.survival.run, play());
  assert.equal(S.choose(s.survival.run, "nothing"), false);
  assert.equal(s.survival.run.wave, 1);
  const kept = repair(JSON.parse(JSON.stringify(s))).survival.run;
  assert.deepEqual(kept.offer, s.survival.run.offer, "the same three wait");
  assert.ok(S.choose(s.survival.run, kept.offer[0]));
  assert.equal(s.survival.run.wave, 2);
  // Stepping away in the middle of a wave does not heal.
  const w = S.worldOf(s.survival.run, s);
  w.me.lives = 1;
  S.suspend(s.survival.run, w);
  assert.equal(S.worldOf(s.survival.run, s).me.lives, 1);
  assert.equal(JSON.stringify({ ...s, survival: null }), before);
});

test("records are kept for each level, and only when they are beaten", () => {
  const s = lived();
  const end = (level, wave) => {
    s.survival.run = { ...S.newRun(1, level, S.kitOf(s)), wave, kills: wave * 10 };
    return S.finishRun(s, s.survival.run, null);
  };
  assert.deepEqual(end("fair", 7), ["wave", "kills"]);
  assert.deepEqual(end("fair", 3), []);
  assert.deepEqual(end("cruel", 4), ["wave", "kills"]);
  assert.deepEqual([s.survival.best.fair.wave, s.survival.best.cruel.wave, s.survival.runs, s.survival.run], [7, 4, 3, null]);
  assert.deepEqual(repair(JSON.parse(JSON.stringify(s))).survival, s.survival);
});

test("an older game gains an empty survival, and an attempt that was tampered with is mended", () => {
  const old = { ...lived(), shape: 3 };
  delete old.survival;
  delete old.again;
  assert.deepEqual(repair(old).survival, newSave().survival);
  const s = lived();
  s.survival.run = {
    ...S.newRun(1, "fair", S.kitOf(s)),
    wave: "x",
    perks: { twins: 99, magic: 4 },
    worn: ["scales", "swarm"],
    offer: ["magic"],
  };
  const { run } = repair(JSON.parse(JSON.stringify(s))).survival;
  assert.deepEqual([run.wave, run.perks, run.worn, run.offer], [1, { twins: S.PERKS.twins.most }, [null, "swarm"], null]);
});

test("far into the survival, a wave stays short: the danger grows faster than the life of the enemies", () => {
  const life = (wave) => foeOf("mask", S.hardOf(wave, "fair")).life;
  assert.ok(life(50) > life(30) && life(30) > life(10), "they still get stronger");
  assert.ok(life(50) / life(30) < 2.2, "but never endless");
});

test("the night lends one more degree of dark power from the fifteenth wave, never more than four", () => {
  assert.deepEqual([S.deepOf(1, 14), S.deepOf(1, 15), S.deepOf(2, 40), S.deepOf(4, 15)], [2, 3, 4, 4]);
  const s = lived(2);
  const run = S.newRun(3, "fair", S.kitOf(s));
  const depth = (wave) => S.worldOf(Object.assign(run, { wave }), s).depth;
  assert.deepEqual([depth(14), depth(15)], [2, 3]);
});

test("the notebook keeps the last ten attempts, with what ended them, and mends what was tampered with", () => {
  const s = lived();
  for (let wave = 1; wave <= 12; wave++) {
    s.survival.run = Object.assign(S.newRun(wave, "fair", S.kitOf(s)), { wave, perks: { point: 2 } });
    const w = S.worldOf(s.survival.run, s);
    w.fatal = { key: "mask", how: "shot" };
    Object.assign(w.tally, { counters: 4, dark: 3, deepest: 2 });
    S.finishRun(s, s.survival.run, w, "2026-12-29");
  }
  const [last] = s.survival.log;
  assert.equal(s.survival.log.length, S.KEPT);
  assert.deepEqual(
    [last.wave, last.by, last.counters, last.dark, last.deepest, last.perks, last.day],
    [12, "L'éventail d'un Masque", 4, 3, 2, { point: 2 }, "2026-12-29"],
  );
  const again = (log) => repair(JSON.parse(JSON.stringify({ ...s, survival: { ...s.survival, log } }))).survival.log;
  assert.deepEqual(again(s.survival.log), s.survival.log);
  assert.deepEqual(again(undefined), []);
  const [mended] = again([{ ...last, day: "<b>", perks: { magic: 3 }, deepest: 9, by: 4 }, { pilot: "nobody", wave: 3 }, null]);
  assert.deepEqual([mended.day, mended.perks, mended.deepest, mended.by], [null, {}, 4, null]);
});

test("the star of the twenty-fifth wave brings the day, and what comes after is only kept when a star falls", () => {
  const s = lived();
  const run = S.newRun(3, "fair", S.kitOf(s));
  const hold = (wave, points) => {
    run.wave = wave;
    const w = S.worldOf(run, s);
    w.due.points = points;
    S.pass(run, w);
  };
  hold(24, 100);
  assert.ok(!run.rising);
  hold(25, 100);
  assert.ok(run.rising);
  const home = structuredClone(run);
  S.finishRun(s, home, null);
  assert.deepEqual([s.survival.dawns, s.survival.log[0].dawn], [1, true]);
  S.stay(run);
  const kept = run.points;
  hold(26, 100);
  assert.deepEqual([run.points, run.purse], [kept, 2 * 500]);
  const lost = structuredClone(run);
  S.finishRun(s, lost, null);
  assert.equal(s.survival.log[0].points, kept, "what was not banked stays up there");
  hold(30, 0);
  assert.deepEqual([run.points, run.purse], [kept + 2 * 900, 0]);
  assert.deepEqual(S.mendRun({ ...run, purse: 7 }, { rites: [], shards: [] }).purse, 7);
});

test("the map only names the enemies already met", () => {
  const s = lived();
  const { known, fresh } = S.waiting(s, "cranes");
  assert.ok(known.every((k) => S.met(s).kinds.includes(k)));
  assert.equal(known.length + fresh, 3);
});
