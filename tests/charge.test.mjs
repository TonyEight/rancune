/** Flying into the circle: the riposte that asks for no gesture of its own, the door that breaks, and what a miss says. */
import test from "node:test";
import assert from "node:assert/strict";
import { ready } from "../src/js/counter.js";
import { DOOR } from "../src/js/crew.js";
import { newSave, isGreen } from "../src/js/save.js";
import { PILOTS } from "../src/js/arms.js";
import { guarded, newWorld, PIERCE, spawn, step } from "../src/js/world.js";

/** A fight where nobody else comes. */
const quiet = (more) => {
  const w = newWorld({ seed: 4, fight: "quay", night: 1, hero: {}, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  Object.assign(w.me, { x: 0, y: -3, safe: 0 });
  return w;
};
const STILL = { dx: 0, dy: 0, hold: true, press: false };
const UP = { ...STILL, dy: 0.12 };
const run = (w, steps, input = STILL) => {
  const seen = [];
  for (let i = 0; i < steps; i++) {
    step(w, typeof input === "function" ? input() : input);
    seen.push(...w.events);
    w.events.length = 0;
  }
  return seen;
};
/** A horned one about to rush, that takes its time. */
const horned = (w, x = 0, y = 0.6, more = {}) => {
  const f = spawn(w, "horned", x, y, { tx: x, ty: y, life: 1e5, pace: 1e6, stay: 1e6, ...more });
  Object.assign(f, { t: 3, state: "aim", clock: 0.2, charge: 0.4 });
  return f;
};
const marks = (w) => {
  for (const x of [-3, 0, 3]) spawn(w, "mask", x, 6.5, { tx: x, ty: 6.5, life: 1e5, pace: 1e6, mark: 9 });
};
const has = (seen, type) => seen.some((e) => e.type === type);

test("flying into the circle cuts the attack, with or without marks, for every pilot", () => {
  for (const pilot of Object.keys(PILOTS))
    for (const marked of [false, true]) {
      const w = quiet({ pilot });
      w.me.fire = 1e9;
      if (marked) marks(w);
      const f = horned(w);
      assert.ok(ready(w, f));
      const seen = run(w, 24, UP);
      assert.ok(has(seen, "pierce") && has(seen, "counter"), `${pilot}, marks: ${marked}`);
      assert.ok(!has(seen, "hurt"));
    }
});

test("an open enemy is safe to touch, and hurts again once it closes", () => {
  const w = quiet();
  w.me.fire = 1e9;
  const f = spawn(w, "mask", 0, -3, { tx: 0, ty: -3, life: 1e5, pace: 1e6, stay: 1e6 });
  f.open = 0.3;
  assert.ok(!has(run(w, 12), "hurt"));
  assert.ok(has(run(w, 60), "hurt"));
});

test("nobody is thrown without a circle, without a movement, or when flying away from it", () => {
  const calm = quiet();
  horned(calm, 0, 1.2, { state: "" }).state = "wait";
  assert.ok(!has(run(calm, 6, UP), "pierce"), "no circle");
  const rest = quiet();
  horned(rest);
  assert.ok(!has(run(rest, 10), "pierce"), "the hand rests");
  const away = quiet();
  horned(away);
  assert.ok(!has(run(away, 10, { ...STILL, dx: 0.12 }), "pierce"), "another way");
  const far = quiet();
  Object.assign(far.me, { y: -5 });
  horned(far, 0, PIERCE.near + 1);
  assert.ok(!has(run(far, 3, UP), "pierce"), "too far for now");
});

test("whoever swore never to pierce is not thrown either", () => {
  const w = quiet({ oaths: ["still"] });
  horned(w);
  assert.ok(!has(run(w, 12, UP), "pierce"));
});

test("a thumb that lifts during the riposte does not cancel it", () => {
  const w = quiet();
  marks(w);
  horned(w);
  const seen = [];
  for (let i = 0; i < 30 && !w.me.leap; i++) seen.push(...run(w, 1, UP));
  seen.push(...run(w, 12, { ...STILL, hold: false }));
  assert.ok(has(seen, "counter"));
});

test("the free hand breaks through at once, whatever the marks, even while time is stopped", () => {
  const w = quiet();
  marks(w);
  assert.ok(has(run(w, 1, { ...STILL, pierce: true }), "pierce"));
  const held = quiet();
  marks(held);
  run(held, 6, { ...STILL, hold: false });
  assert.equal(held.mode, "held");
  assert.ok(has(run(held, 1, { ...STILL, hold: false, pierce: true }), "pierce"));
  assert.ok(
    held.foes.every((f) => f.mark > 0),
    "the marks stay",
  );
  run(held, 30, { ...STILL, hold: false });
  assert.equal(held.mode, "held", "the hand that still holds time gets it back");
});

test("a door: flying into it breaks it for good, and shots that insist end up doing it", () => {
  const w = quiet();
  const f = spawn(w, "bearer", 0, 0.5, { tx: 0, ty: 0.5, life: 1e5, clock: -1e9 });
  w.me.fire = 1e9;
  const seen = run(w, 60, UP);
  assert.ok(has(seen, "breach") && f.open > 0);
  w.me.y = -5;
  run(w, 300);
  assert.ok(!guarded(f) && !(f.open > 0));
  for (const pilot of Object.keys(PILOTS)) {
    const s = quiet({ pilot });
    const g = spawn(s, "bearer", 0, -0.6, { tx: 0, ty: -0.6, life: 1e6, clock: -1e9 });
    s.me.y = pilot === "nova" ? -2.6 : -4.6;
    let steps = 0;
    for (; guarded(g) && steps < 60 * DOOR * 3; steps++) {
      s.me.safe = 9;
      step(s, STILL);
      s.events.length = 0;
      Object.assign(g, { x: 0, y: -0.6 });
    }
    assert.ok(steps > 60 * DOOR * 0.9 && steps < 60 * DOOR * 1.6, `${pilot}: ${(steps / 60).toFixed(1)} s`);
  }
});

test("a breakthrough that meets nobody says why", () => {
  const why = (f, more = {}) => {
    const w = quiet();
    f(w);
    return run(w, 14, { ...STILL, pierce: true, ...more }).find((e) => e.type === "astray")?.why;
  };
  assert.equal(
    why((w) => ((w.me.y = -6), horned(w, 0, 4))),
    "far",
  );
  assert.equal(
    why((w) => ((w.me.push = [9, 0]), horned(w, 0, 1))),
    "aside",
  );
  assert.equal(
    why((w) => (horned(w, 0, -1.6).state = "wait")),
    "early",
  );
  assert.equal(
    why((w) => horned(w, 0, 0)),
    undefined,
  );
});

test("the first circle slows the world down, once per fight, until three ripostes have been made that way", () => {
  const w = quiet({ green: true });
  horned(w);
  assert.ok(has(run(w, 4), "first") && w.flow < 0.8);
  assert.ok(!has(run(w, 200), "first"));
  const usual = quiet();
  horned(usual);
  assert.ok(!has(run(usual, 4), "first"));
  const save = newSave();
  assert.ok(isGreen(save));
  save.learned.charge = 3;
  assert.ok(!isGreen(save));
});
