/** The same gesture with a thumb, a mouse and a keyboard, on a false screen. */
import test from "node:test";
import assert from "node:assert/strict";
import { newWorld, spawn, step } from "../src/js/world.js";

const page = new EventTarget();
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener: page.addEventListener.bind(page) });
const { createControls, PACE } = await import("../src/js/controls.js");

const surface = Object.assign(new EventTarget(), {
  clientHeight: 800,
  setPointerCapture() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 800 }),
});
const send = (target, type, more) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));

/** A fight without anybody, played with the real controls. */
const game = (reach) => {
  const c = createControls(surface, () => ({ half: 10, aspect: 0.5 }), reach);
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {} });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  c.live = true;
  c.reset();
  const run = (n) => {
    let pierced = 0;
    for (let i = 0; i < n; i++) {
      step(w, c.read(w));
      pierced += w.events.filter((e) => e.type === "pierce").length;
      w.events.length = 0;
    }
    return pierced;
  };
  return { c, w, run };
};

test("thumb: the first touch takes the controls, the next one pierces", () => {
  const { c, w, run } = game();
  c.mode = "touch";
  c.reset();
  const thumb = { pointerType: "touch", pointerId: 1, clientX: 200, clientY: 600 };
  send(surface, "pointerdown", thumb);
  assert.equal(run(10), 0);
  send(surface, "pointermove", { ...thumb, clientX: 330, clientY: 420 });
  assert.equal(run(10), 0, "a quick gesture only moves the ship");
  send(surface, "pointerup", thumb);
  assert.equal(run(12), 0);
  assert.equal(w.flow, 1, "a thumb that has just lifted still flies: it may be on its way to a button");
  assert.equal(run(14), 0);
  assert.ok(w.flow < 0.5);
  send(surface, "pointerdown", thumb);
  assert.equal(run(6), 1);
  send(surface, "pointerup", thumb);
});

/** A fight where the thumb flies, with three marks ahead or none, two rites and an open eye. */
const oneThumb = (marks) => {
  const g = game();
  g.c.mode = "touch";
  g.c.reset();
  g.w.rites = ["swarm", "suture"].map((id) => ({ id, level: 1, wait: 0 }));
  const seen = [];
  const run = (n) => {
    for (let i = 0; i < n; i++) {
      Object.assign(g.w, { charge: 100 });
      Object.assign(g.w.me, { lives: 3 });
      step(g.w, g.c.read(g.w));
      seen.push(...g.w.events.map((e) => e.type));
      g.w.events.length = 0;
    }
    return seen.splice(0);
  };
  const thumb = { pointerType: "touch", pointerId: 1, clientX: 200, clientY: 600, preventDefault() {} };
  send(surface, "pointerdown", thumb);
  run(20);
  if (marks) {
    for (const x of [-2, 0, 2]) spawn(g.w, "mask", x, 6);
    for (const f of g.w.foes) Object.assign(f, { hp: 1e6, max: 1e6, mark: 8 });
  }
  return { ...g, run, thumb };
};
/** What a thumb must never do by calling a power. */
const blows = (events) => events.filter((e) => ["pierce", "release"].includes(e));

for (const marks of [false, true])
  for (const slot of [0, 1, null])
    test(`thumb: it calls ${slot === null ? "the eye" : `rite ${slot + 1}`} and flies from there, ${marks ? "time frozen" : "without marks"}`, () => {
      const { c, w, run, thumb } = oneThumb(marks);
      if (slot === null) Object.assign(w, { grip: 70, depth: 4, tired: 0 });
      send(surface, "pointerup", thumb);
      run(30);
      assert.equal(w.mode, marks ? "held" : "fight");
      const button = { ...thumb, pointerId: 2, clientX: 50, clientY: 560 };
      c.call(button, slot);
      const events = run(40);
      assert.ok(events.includes(slot === null ? "dark" : "rite"), events.join());
      assert.equal(w.mode, "fight");
      const from = w.me.x;
      send(surface, "pointermove", { ...button, clientX: 130 });
      events.push(...run(10));
      assert.ok(w.me.x > from + 1, "the same thumb flies");
      assert.deepEqual(blows(events), []);
      send(surface, "pointerup", button);
    });

for (const marks of [false, true])
  for (const slot of [0, null])
    test(`thumb: going quickly to ${slot === null ? "the eye" : "a rite"} orders nothing else, ${marks ? "with three marks" : "without marks"}`, () => {
      const { c, w, run, thumb } = oneThumb(marks);
      if (slot === null) Object.assign(w, { grip: 70, depth: 4, tired: 0 });
      const fired = w.arm.count;
      send(surface, "pointerup", thumb);
      const events = run(16);
      assert.deepEqual([w.mode, w.flow], ["fight", 1], "time has not moved");
      const button = { ...thumb, pointerId: 2, clientX: 50 };
      c.call(button, slot);
      events.push(...run(2));
      assert.ok(w.arm.count > fired, "the needles never stop");
      events.push(...run(40));
      assert.ok(events.includes(slot === null ? "dark" : "rite"));
      assert.deepEqual([...blows(events), ...events.filter((e) => e === "hold")], []);
      send(surface, "pointerup", button);
    });

test("thumb: put back on the sky before time stops, it strikes with three marks and pierces without", () => {
  for (const marks of [false, true]) {
    const { run, thumb } = oneThumb(marks);
    send(surface, "pointerup", thumb);
    run(6);
    send(surface, "pointerdown", { ...thumb, pointerId: 2 });
    assert.deepEqual(blows(run(20)), [marks ? "release" : "pierce"]);
    send(surface, "pointerup", { ...thumb, pointerId: 2 });
  }
});

test("thumb: a short touch still mixes the rite with the strike, for one hand or two", () => {
  for (const both of [false, true]) {
    const { c, w, run, thumb } = oneThumb(true);
    send(surface, "pointerup", thumb);
    run(30);
    const button = { ...thumb, pointerId: 2, clientX: 50 };
    c.call(button, 0);
    run(4);
    if (!both) send(surface, "pointerup", button);
    run(2);
    assert.deepEqual([w.mode, w.held.rite], ["held", 0]);
    send(surface, "pointerdown", { ...thumb, pointerId: 3 });
    assert.ok(run(3).includes("release"));
    if (both) send(surface, "pointerup", button);
    send(surface, "pointerup", { ...thumb, pointerId: 3 });
  }
});

test("thumb: the other hand calls a rite without taking the ship", () => {
  const { c, w, run, thumb } = oneThumb(false);
  const other = { ...thumb, pointerId: 2, clientX: 50 };
  c.call(other, 0);
  assert.ok(run(3).includes("rite"));
  const from = w.me.x;
  send(surface, "pointermove", { ...thumb, clientX: 260 });
  send(surface, "pointerup", other);
  assert.deepEqual(blows(run(10)), []);
  assert.ok(w.me.x > from + 1, "the first thumb still flies");
  assert.ok(c.down);
  send(surface, "pointerup", thumb);
});

test("mouse: a click pierces once let go, the right button at once, even while the left one is held", () => {
  const { run } = game();
  const mouse = { pointerType: "mouse", pointerId: 2, clientX: 200, clientY: 600, button: 0, buttons: 0 };
  send(surface, "pointermove", mouse);
  run(30);
  send(surface, "pointerdown", { ...mouse, button: 2, buttons: 2 });
  assert.equal(run(6), 1);
  send(surface, "pointerup", { ...mouse, button: 2, buttons: 0 });
  assert.equal(run(120), 0, "one press, one breakthrough");
  send(surface, "pointerdown", { ...mouse, buttons: 1 });
  assert.equal(run(6), 0);
  // The browser only tells the second button in a movement.
  send(surface, "pointermove", { ...mouse, button: 2, buttons: 3 });
  assert.equal(run(6), 1);
  send(surface, "pointermove", { ...mouse, button: 2, buttons: 1 });
  assert.equal(run(120), 0);
  send(surface, "pointerup", { ...mouse, buttons: 0 });
  assert.equal(run(6), 1);
});

test("mouse: after a breakthrough toward an enemy, the ship comes back under the pointer", () => {
  const { w, run } = game();
  const mouse = { pointerType: "mouse", pointerId: 2, clientX: 200, clientY: 600, button: 0, buttons: 0 };
  send(surface, "pointermove", mouse);
  run(60);
  const at = [w.me.x, w.me.y];
  send(surface, "pointerdown", { ...mouse, buttons: 1 });
  send(surface, "pointerup", { ...mouse, buttons: 0 });
  run(40);
  assert.ok(Math.hypot(w.me.x - at[0], w.me.y - at[1]) < 0.3);
});

test("keyboard: space let go pierces, shift pierces at once", () => {
  const { run } = game();
  send(page, "keydown", { code: "ShiftLeft" });
  send(page, "keyup", { code: "ShiftLeft" });
  assert.equal(run(6), 1);
  assert.equal(run(120), 0);
  send(page, "keydown", { code: "Space" });
  assert.equal(run(6), 0);
  send(page, "keyup", { code: "Space" });
  assert.equal(run(6), 1);
});

test("keyboard: a short press adjusts, a long one goes faster than before", () => {
  const { c, w, run } = game();
  /** Speed of the ship in the former versions, whatever the length of the press. */
  const FORMER = 10.5;
  w.me.x = -4;
  send(page, "keydown", { code: "ArrowRight" });
  c.mode = "keys";
  run(4);
  const short = w.me.x + 4;
  assert.ok(short > 0.1 && short < (FORMER * 4) / 60, `short: ${short}`);
  run(20);
  const from = w.me.x;
  run(10);
  send(page, "keyup", { code: "ArrowRight" });
  assert.ok((w.me.x - from) * 6 > FORMER * 1.2 && PACE.long > FORMER, `long: ${(w.me.x - from) * 6}`);
});

test("mouse: the ship is under the pointer in less than a quarter of a second", () => {
  const { w, run } = game();
  send(surface, "pointermove", { pointerType: "mouse", pointerId: 2, clientX: 200, clientY: 600, button: 0, buttons: 0 });
  run(40);
  send(surface, "pointermove", { pointerType: "mouse", pointerId: 2, clientX: 330, clientY: 420, button: 0, buttons: 0 });
  run(14);
  assert.ok(Math.hypot(w.me.x - 3.25, w.me.y + 0.5) < 0.15, `${w.me.x}, ${w.me.y}`);
});

test("each way to play has its own sensitivity", () => {
  const far = (reach, mode) => {
    const { c, w, run } = game(reach);
    c.mode = mode;
    c.reset();
    const at = w.me.x;
    if (mode === "touch") {
      const thumb = { pointerType: "touch", pointerId: 1, clientX: 100, clientY: 600 };
      send(surface, "pointerdown", thumb);
      send(surface, "pointermove", { ...thumb, clientX: 130 });
      run(8);
      send(surface, "pointerup", thumb);
    } else {
      send(page, "keydown", { code: "ArrowRight" });
      run(8);
      send(page, "keyup", { code: "ArrowRight" });
    }
    return w.me.x - at;
  };
  const plain = { touch: 1, mouse: 1, keys: 1 };
  for (const mode of ["touch", "keys"]) {
    const [slow, usual, fast] = [0.5, 1, 1.5].map((v) => far({ ...plain, [mode]: v }, mode));
    assert.ok(slow < usual * 0.7 && fast > usual * 1.2, `${mode}: ${slow}, ${usual}, ${fast}`);
  }
});
