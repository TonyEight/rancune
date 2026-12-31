/** The points of the survival: what multiplies them, what takes them away, and the proof that they change no fight. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { newDaily } from "../src/js/daily.js";
import * as I from "../src/js/interest.js";
import { newSave } from "../src/js/save.js";
import * as S from "../src/js/survival.js";
import { hurt, newWorld, spawn, step, wound } from "../src/js/world.js";
import { saveOf } from "./endless.mjs";
import { brain } from "./robot.mjs";

/** A quiet field that counts points. */
const field = () => {
  const w = newWorld({ seed: 3, fight: "quay", night: 1, hero: newSave().hero });
  w.due = I.newDue();
  return w;
};

test("each different gesture adds one, the same one again adds nothing", () => {
  const w = field();
  assert.equal(I.times(w), 1);
  for (const [i, k] of Object.keys(I.GESTURES).entries()) {
    (I.vary(w, k), I.vary(w, k));
    assert.equal(I.times(w), i + 2);
  }
  assert.equal(w.due.peak, 6);
  assert.equal(w.events.filter((e) => e.type === "raise").length, 5);
});

test("a fallen enemy pays at the present multiplier, and what comes back for ever pays nothing", () => {
  const w = field();
  const fall = (more) => wound(w, spawn(w, "mask", 0, 3, more), 1e6, { how: "shot" });
  fall();
  assert.equal(w.due.points, I.WORTH.foe);
  I.vary(w, "rite");
  fall();
  assert.equal(w.due.points, I.WORTH.foe * 3);
  (fall({ xp: 0 }), fall({ stray: true }));
  assert.equal(w.due.points, I.WORTH.foe * 3);
});

test("a gesture stops counting after its time, and waits during a breath", () => {
  const w = field();
  I.vary(w, "rite");
  I.lapse(w, I.LASTS / 2);
  I.vary(w, "dark");
  w.breath = 1;
  I.lapse(w, I.LASTS);
  assert.equal(I.times(w), 3);
  w.breath = 0;
  I.lapse(w, I.LASTS / 2);
  assert.deepEqual(Object.keys(w.due.alive), ["dark"]);
});

test("a wound keeps half of the gestures, the freshest ones, and takes no point back", () => {
  const w = field();
  for (const k of ["rite", "dark", "strike", "counter"]) (I.vary(w, k), I.lapse(w, 1));
  const { points } = w.due;
  w.me.safe = 0;
  hurt(w, 0, 0);
  assert.deepEqual(Object.keys(w.due.alive).sort(), ["counter", "strike"]);
  assert.equal(w.due.points, points);
});

test("counting the points changes nothing in the fight", () => {
  const play = (counted) => {
    const save = saveOf(3);
    const run = { ...S.newRun(17, "fair", S.kitOf(save)), wave: 5 };
    const w = S.worldOf(run, save);
    if (!counted) w.due = null;
    const act = brain(w, 5, "usual");
    for (let i = 0; i < 4000; i++) (step(w, act()), (w.events.length = 0));
    return [JSON.stringify([w.me.x, w.me.y, w.me.lives, w.foes.length, w.luck, w.tally]), w.due?.points];
  };
  const [[a, points], [b]] = [play(true), play(false)];
  assert.equal(a, b);
  assert.ok(points > 0);
});

test("an attempt adds its waves up, and one begun before the multiplier keeps what it had earned", () => {
  const save = saveOf(3);
  const run = S.newRun(5, "fair", S.kitOf(save));
  const w = S.worldOf(run, save);
  (I.vary(w, "counter"), S.pass(run, w));
  assert.equal(run.points, I.WORTH.counter * 2 + I.WORTH.wave);
  assert.deepEqual([run.alive, run.peak], [{ counter: I.LASTS }, 2]);
  assert.equal(I.times(S.worldOf(run, save)), 2);
  const mend = (from) => S.mendRun(from, { rites: ["crown", "palm"], shards: [] });
  const back = mend(JSON.parse(JSON.stringify(run)));
  assert.deepEqual([back.points, back.alive, back.peak], [run.points, run.alive, 2]);
  const { points, alive, peak, ...old } = { ...newDaily("2027-03-09"), held: 3, kills: 50, perfect: 2, counters: 4, hurt: 1 };
  const kept = mend(old);
  assert.deepEqual([kept.points, kept.alive, kept.peak], [3 * 400 + 500 + 160 + 200, {}, 1]);
  assert.deepEqual(mend({ ...old, alive: { rite: 99, other: 3, dark: 2 } }).alive, { dark: 2 });
});

test("a number of points is read in groups of three", () => {
  assert.deepEqual([0, 950, 12480, 1234567].map(I.spaced), ["0", "950", "12\u00a0480", "1\u00a0234\u00a0567"]);
});
