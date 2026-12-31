/** A small sky must stay readable, and a slower fight must stay the same fight. */
import assert from "node:assert/strict";
import test from "node:test";
import { BOSSES } from "../src/js/bosses.js";
import { createControls } from "../src/js/controls.js";
import { KINDS } from "../src/js/foes.js";
import { FLOW } from "../src/js/levels.js";
import { newSave, repair } from "../src/js/save.js";
import { STARS } from "../src/js/stars.js";
import { count, finishRun, flowed, newRun, suspend } from "../src/js/survival.js";

/** Units across a phone held upright. */
const ACROSS = 9.8;

const kit = { worn: [null, null], set: [] };
const wave = (slowest, more = {}) => ({
  t: 30,
  slowest,
  grip: 0,
  me: { lives: 3 },
  tally: { kills: 5, strikes: 0, perfect: 0, counters: 0, hurt: 0, longest: 2 },
  due: { points: 90, peak: 2, alive: {} },
  ...more,
});

test("no ordinary enemy takes a fifth of a phone, and none is too small to be aimed at", () => {
  for (const [kind, k] of Object.entries(KINDS)) {
    assert.ok((2 * k.size) / ACROSS < 0.2, `${kind} is too wide`);
    assert.ok(k.size >= 0.6, `${kind} is too small`);
  }
  for (const [kind, k] of Object.entries(STARS)) assert.ok((2 * k.size) / ACROSS < 0.42, `${kind} is too wide`);
});

test("what can be hit has the size of what is drawn", () => {
  for (const [kind, k] of Object.entries({ ...KINDS, ...BOSSES, ...STARS }))
    assert.ok(k.r / k.size > 0.6 && k.r / k.size < 1, `${kind}: ${(k.r / k.size).toFixed(2)}`);
});

test("the speed of the game is kept, within its bounds, and full for a game of before", () => {
  const save = newSave();
  assert.equal(save.settings.flow, 1);
  for (const [given, kept] of [
    [0.8, 0.8],
    [0.1, FLOW.low],
    [3, FLOW.high],
    ["fast", 1],
    [undefined, 1],
  ])
    assert.equal(repair({ ...save, settings: { ...save.settings, flow: given } }).settings.flow, kept);
});

test("the mouse and the keys go as far in one second, whatever the speed of the fight", () => {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.addEventListener ??= () => 0;
  const world = () => ({ me: { x: 0, y: 0 }, mode: "fight", held: { t: 0 } });
  const far = (flow, start) => {
    const c = createControls({ addEventListener: () => 0 }, () => ({ half: 10, aspect: 0.5 }), { touch: 1, mouse: 1, keys: 1 });
    start(c);
    c.flow = flow;
    const w = world();
    // Half a second of the player: fewer steps of the rules when the fight is slower.
    for (let i = 0; i < Math.round(30 * flow); i++) w.me.x += c.read(w).dx;
    return w.me.x;
  };
  const ways = {
    mouse: (c) => Object.assign(c, { mode: "mouse", aim: [4, 0] }),
    keys: (c) => (Object.assign(c, { mode: "keys" }), c.keys.add("ArrowRight")),
  };
  for (const [name, start] of Object.entries(ways)) {
    const [full, slow] = [far(1, start), far(FLOW.low, start)];
    assert.ok(full > 0.5, `${name} moves`);
    assert.ok(Math.abs(slow / full - 1) < 0.08, `${name}: ${full.toFixed(2)} then ${slow.toFixed(2)}`);
  }
});

test("a record says the slowest speed of its attempt, and only when it was slowed down", () => {
  const save = newSave();
  const run = newRun(1, "fair", kit);
  run.wave = 6;
  count(run, wave(1));
  suspend(run, wave(0.8));
  assert.deepEqual([run.flow, finishRun(save, run, wave(1)).includes("wave")], [0.8, true]);
  assert.equal(save.survival.best.fair.flow, 0.8);
  // Shorter: the record and its speed stay.
  finishRun(save, { ...newRun(2, "fair", kit), wave: 2 }, wave(1));
  assert.deepEqual([save.survival.best.fair.wave, save.survival.best.fair.flow], [6, 0.8]);
  assert.deepEqual([repair(save).survival.best.fair.flow, flowed(0.8), flowed(1), flowed()], [0.8, " (jeu à 80 %)", "", ""]);
});
