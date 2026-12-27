/** The rules of a fight, played without a screen. */
import test from "node:test";
import assert from "node:assert/strict";
import { buildOf } from "../src/js/build.js";
import { blowOf, constellation, ECLIPSE, inZone, newWorld, orb, reach, RING, SEIZED, spawn, step, wound } from "../src/js/world.js";
import { play } from "./robot.mjs";

/** A quiet world: nobody comes, nothing shoots. */
const quiet = (more = {}) => {
  const w = newWorld({ seed: 1, wave: 0, night: 1, hero: {}, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  w.me.safe = 0;
  return w;
};
const dummy = (w, x, y, more = {}) => Object.assign(spawn(w, "mask", x, y), { mark: 5, clock: -1e9, tx: x, ty: y, ...more });
const run = (w, seconds, input = { dx: 0, dy: 0, hold: true }) => {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    step(w, input);
    seen.push(...w.events.map((e) => ({ ...e })));
    w.events.length = 0;
  }
  return seen;
};
const up = { dx: 0, dy: 0, hold: false };

test("the same seed and the same gestures give the same fight", () => {
  const [a, b] = [1, 2].map(() => play({ seed: 12, wave: 0 }));
  assert.equal(JSON.stringify(a.world), JSON.stringify(b.world));
  assert.notEqual(JSON.stringify(a.tally), JSON.stringify(play({ seed: 13, wave: 0 }).tally));
});

test("three, five and seven marks open three different blows", () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7, 9].map(blowOf), [null, "blade", "blade", "medusa", "medusa", "eclipse", "eclipse"]);
  const w = quiet();
  for (const [x, y] of [
    [-2, 5],
    [2, 5],
    [0, 7],
  ])
    dummy(w, x, y);
  const drawn = constellation(w).map((f) => [f.x, f.y]);
  assert.equal(reach(drawn, 0, 5.6), 0, "the drawing goes around its centre");
  assert.ok(reach(drawn, 0, -3) > 7);
});

test("lifting the thumb stops time, putting it back at the right moment is a syzygy", () => {
  for (const [wait, right] of [
    [0.12 + RING, true],
    [0.5, false],
  ]) {
    const w = quiet();
    for (const x of [-2, 0, 2]) dummy(w, x, 5 + Math.abs(x) / 2, { life: 1e5 });
    orb(w, 3, 3, -Math.PI / 2, 5);
    step(w, up);
    assert.equal(w.mode, "held");
    const before = w.orbs[0].y;
    while (w.held.t < wait - 1 / 120) step(w, up);
    assert.equal(w.orbs[0].y, before, "nothing moves while time is stopped");
    step(w, { ...up, press: true });
    assert.equal(w.mode, "strike");
    assert.equal(w.strike.perfect, right);
    const seen = run(w, 2);
    assert.equal(seen.filter((e) => e.type === "slash").length, 3);
    assert.equal(seen.find((e) => e.type === "blow").blow, "blade");
    assert.equal(w.mode, "fight");
  }
});

test("without three marks, a lifted thumb only slows the world, and the reserve runs out", () => {
  const w = quiet();
  dummy(w, 0, 5);
  run(w, 0.5, up);
  assert.equal(w.mode, "fight");
  assert.ok(w.flow < 0.3);
  run(w, 8, up);
  assert.ok(w.flow > 0.8, "an empty reserve gives time back");
});

test("the medusa turns everything to stone and clears the sky", () => {
  const w = quiet();
  for (let i = 0; i < 5; i++) dummy(w, i - 2, 5 + (i % 2), { life: 1e5 });
  const witness = dummy(w, 4, 7, { mark: 0, life: 1e5 });
  for (let i = 0; i < 20; i++) orb(w, i / 3 - 3, 2, 0, 1);
  step(w, up);
  for (let i = 0; i < 12; i++) step(w, up);
  step(w, { ...up, press: true });
  while (!w.strike.done) step(w, up);
  assert.equal(w.orbs.length, 0);
  assert.ok(witness.stone > 3 && witness.life < 1e5, "also those without a mark");
  const at = witness.x;
  run(w, 2);
  assert.equal(witness.x, at, "stone does not move");
});

test("the eclipse opens a time where nothing can hurt", () => {
  const w = quiet();
  for (let i = 0; i < ECLIPSE; i++) dummy(w, i - 3, 5 + (i % 2), { life: 1e6 });
  step(w, up);
  for (let i = 0; i < 12; i++) step(w, up);
  step(w, { ...up, press: true });
  const seen = run(w, 3.2);
  assert.ok(seen.some((e) => e.type === "domain"));
  assert.ok(w.domain > 0);
  const lives = w.me.lives;
  orb(w, w.me.x, w.me.y, 0, 0.1);
  assert.equal(w.orbs.length, 0, "enemies cannot shoot under the eclipse");
  assert.equal(w.me.lives, lives);
});

test("a shot takes one life, then leaves a moment to recover", () => {
  const w = quiet();
  const lives = w.me.lives;
  orb(w, w.me.x, w.me.y + 0.1, 0, 0.01);
  orb(w, w.me.x + 0.05, w.me.y, 0, 0.01);
  run(w, 0.2);
  assert.equal(w.me.lives, lives - 1);
});

test("a dodge goes through shots, and a last moment one gives frozen time", () => {
  const w = quiet();
  w.charge = 10;
  orb(w, w.me.x + 0.6, w.me.y, Math.PI, 3);
  const lives = w.me.lives;
  step(w, { dx: 0, dy: 0, hold: true, flick: [1, 0] });
  const e = w.events.find((x) => x.type === "dash");
  assert.equal(e.close, true);
  assert.ok(w.charge > 30);
  run(w, 0.3);
  assert.equal(w.me.lives, lives);
  step(w, { dx: 0, dy: 0, hold: true, flick: [1, 0] });
  assert.ok(!w.events.some((x) => x.type === "dash"), "it does not return at once");
});

test("at a hundred, the beast takes over, then costs one life but never the last", () => {
  for (const lives of [4, 1]) {
    const w = quiet({ lives });
    w.grip = 99.99;
    const seen = run(w, SEIZED + 1);
    assert.ok(seen.some((e) => e.type === "seized"));
    assert.ok(seen.some((e) => e.type === "freed"));
    assert.equal(w.me.lives, Math.max(1, lives - 1));
    assert.ok(w.grip < 40);
  }
});

test("a closed eyelid stops shots, not blows", () => {
  const w = quiet();
  const f = dummy(w, 0, 5, { life: 500, shut: true });
  wound(w, f, 50);
  assert.equal(f.life, 500);
  wound(w, f, 100, { how: "medusa" });
  assert.ok(f.life < 500 && f.life > 400);
});

test("dangerous places have the shape they show", () => {
  assert.ok(inZone({ shape: "circle", x: 0, y: 0, r: 1 }, 0.9, 0));
  assert.ok(!inZone({ shape: "circle", x: 0, y: 0, r: 1 }, 1.1, 0));
  assert.ok(inZone({ shape: "line", x: -5, y: 0, x2: 5, y2: 0, r: 0.4 }, 3, 0.3));
  assert.ok(!inZone({ shape: "line", x: -5, y: 0, x2: 5, y2: 0, r: 0.4 }, 3, 0.6));
  assert.ok(
    inZone(
      {
        shape: "poly",
        points: [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ],
      },
      1,
      1,
    ),
  );
  assert.ok(
    !inZone(
      {
        shape: "poly",
        points: [
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ],
      },
      3,
      1,
    ),
  );
});

test("qualities, shards and pacts change the numbers they announce", () => {
  const plain = buildOf({});
  assert.ok(buildOf({ qualities: { power: 5 } }).damage > plain.damage);
  assert.ok(buildOf({ qualities: { rate: 5 } }).pace < plain.pace);
  assert.ok(buildOf({ qualities: { reflex: 5 } }).window > plain.window);
  assert.equal(buildOf({ qualities: { will: 3 } }).lives, plain.lives + 1);
  assert.ok(buildOf({ set: ["breath"] }).drain < plain.drain);
  assert.equal(buildOf({ gentle: true }).lives, plain.lives + 3);
  assert.equal(buildOf({ pacts: { 1: "devour" } }).gripStart, 12);
  assert.equal(buildOf({ pacts: { 1: "devour", 2: "soothe" } }).gripStart, 6);
  assert.equal(buildOf({ pacts: { 1: "soothe" } }).gripStart, 0);
  assert.ok(buildOf({ pacts: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [i, "devour"])), set: ["crown"] }).gripStart <= 60);
});

test("every wave ends, on several nights, whatever the player's skill", () => {
  for (const night of [1, 3])
    for (let wave = 0; wave < 4; wave++)
      for (const level of ["clumsy", "expert"]) {
        const r = play({ seed: 40 + wave, wave, night, level, hero: { qualities: { power: 3, will: 3 } } });
        assert.ok(["won", "over"].includes(r.mode), `night ${night}, wave ${wave}, ${level}: ${r.mode} after ${r.time}`);
      }
});

test("the first night stays within reach of an ordinary player", () => {
  const rate = (wave, level) => {
    const all = Array.from({ length: 16 }, (_, i) =>
      play({ seed: 300 + i, wave, level, hero: { qualities: { power: wave, rate: Math.min(2, wave) } } }),
    );
    return all.filter((r) => r.mode === "won").length / all.length;
  };
  assert.equal(rate(0, "clumsy"), 1, "the first wave teaches, it does not punish");
  assert.ok(rate(1, "usual") >= 0.9);
  for (const wave of [2, 3]) assert.ok(rate(wave, "usual") >= 0.55, `wave ${wave}`);
});
