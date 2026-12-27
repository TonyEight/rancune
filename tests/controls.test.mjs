/** The same gesture with a thumb, a mouse and a keyboard, on a false screen. */
import test from "node:test";
import assert from "node:assert/strict";
import { newWorld, step } from "../src/js/world.js";

const page = new EventTarget();
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener: page.addEventListener.bind(page) });
const { createControls } = await import("../src/js/controls.js");

const surface = Object.assign(new EventTarget(), {
  clientHeight: 800,
  setPointerCapture() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 800 }),
});
const send = (target, type, more) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));

/** A fight without anybody, played with the real controls. */
const game = () => {
  const c = createControls(surface, () => ({ half: 10, aspect: 0.5 }));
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
  assert.equal(run(6), 0);
  assert.ok(w.flow < 0.5);
  send(surface, "pointerdown", thumb);
  assert.equal(run(6), 1);
  send(surface, "pointerup", thumb);
});

test("mouse: a click pierces, the right button does nothing", () => {
  const { run } = game();
  const mouse = { pointerType: "mouse", pointerId: 2, clientX: 200, clientY: 600, button: 0 };
  send(surface, "pointermove", mouse);
  run(30);
  send(surface, "pointerdown", { ...mouse, button: 2 });
  send(surface, "pointerup", { ...mouse, button: 2 });
  assert.equal(run(6), 0);
  send(surface, "pointerdown", mouse);
  assert.equal(run(6), 0);
  send(surface, "pointerup", mouse);
  assert.equal(run(6), 1);
});

test("mouse: after a breakthrough toward an enemy, the ship comes back under the pointer", () => {
  const { w, run } = game();
  const mouse = { pointerType: "mouse", pointerId: 2, clientX: 200, clientY: 600, button: 0 };
  send(surface, "pointermove", mouse);
  run(60);
  const at = [w.me.x, w.me.y];
  send(surface, "pointerdown", mouse);
  send(surface, "pointerup", mouse);
  run(40);
  assert.ok(Math.hypot(w.me.x - at[0], w.me.y - at[1]) < 0.3);
});

test("keyboard: space let go pierces, shift does nothing", () => {
  const { run } = game();
  send(page, "keydown", { code: "ShiftLeft" });
  send(page, "keyup", { code: "ShiftLeft" });
  assert.equal(run(6), 0);
  send(page, "keydown", { code: "Space" });
  assert.equal(run(6), 0);
  send(page, "keyup", { code: "Space" });
  assert.equal(run(6), 1);
});
