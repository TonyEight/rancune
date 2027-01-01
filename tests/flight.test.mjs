/** The first flight and the breakthrough: what each gesture asks, and where it leads. */
import test from "node:test";
import assert from "node:assert/strict";
import { cardOf } from "../src/js/cards.js";
import { gesture, HELP, LESSONS, newFall, newLesson } from "../src/js/practice.js";
import { ready } from "../src/js/counter.js";
import { newWorld, step, STEP } from "../src/js/world.js";

const page = new EventTarget();
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener: page.addEventListener.bind(page) });
globalThis.document ??= { querySelector: () => null };
const { wordsOf } = await import("../src/js/coach.js");

const IDLE = { dx: 0, dy: 0, hold: true, press: false, rite: null };

/** Plays steps and gathers what happened. */
function run(w, n, input = () => ({})) {
  const met = [];
  for (let i = 0; i < n; i++) {
    step(w, { ...IDLE, ...input(w, i) });
    met.push(...w.events);
    w.events.length = 0;
  }
  return met;
}

/** Goes toward a point, at the speed of a hand. */
const toward = (w, x, y) => {
  const [dx, dy] = [x - w.me.x, y - w.me.y];
  const k = Math.min(1, 0.35 / (Math.hypot(dx, dy) || 1));
  return { dx: dx * k, dy: dy * k };
};

/** What a player who understands does for each gesture. */
const RIGHT = {
  fly: (w) => (w.drill.goal ? toward(w, ...w.drill.goal) : {}),
  mark(w) {
    const f = w.foes.find((o) => !(o.mark > 0));
    return f ? toward(w, f.x, -5) : {};
  },
  strike: (w) => (w.mode === "held" ? (w.held.t > 0.5 ? { press: true } : { hold: false }) : { hold: w.mode !== "fight" }),
  pierce(w) {
    if (w.drill.wall === null || w.me.leap) return {};
    if (Math.abs(w.me.y - (w.drill.wall - 1.5)) > 0.2) return toward(w, w.me.x, w.drill.wall - 1.5);
    return { dy: 0.05, press: w.me.dashWait <= 0 };
  },
  counter(w) {
    const f = w.foes.find((o) => o.state === "aim");
    if (!f) return toward(w, w.drill.t > 0 ? 0 : w.me.x, -2.4);
    // Nothing but flying straight into it, the thumb down.
    return w.me.dashWait <= 0 ? toward(w, f.x, f.y) : {};
  },
};

/** Flies until a gesture has been learnt. */
function learn(w, until) {
  const met = [];
  for (let i = 0; i < 60 * 60 && !met.some((e) => e.type === "learned" && e.name === until); i++)
    met.push(...run(w, 1, () => (w.drill.open ? RIGHT[gesture(w)](w) : {})));
  return met;
}

for (const [i, name] of LESSONS.entries())
  test(`first flight, ${name}: it only ends when the gesture has been made, without any life lost`, () => {
    const w = newLesson({});
    if (i) learn(w, LESSONS[i - 1]);
    // A minute without the gesture: nothing is lost, the lesson waits, the help says more.
    const waited = run(w, 60 * 60);
    assert.equal(gesture(w), name);
    assert.ok(!waited.some((e) => e.type === "learned" || e.type === "won" || e.type === "over"));
    assert.ok(w.drill.fails >= HELP);
    for (const mode of ["touch", "mouse", "keys"]) {
      const said = wordsOf(w, mode);
      assert.equal(said.count, `${i + 1} sur 5`);
      assert.ok(said.help, `${name}, ${mode}: help after two failures`);
      const fresh = { ...w, drill: { ...w.drill, fails: 0 } };
      assert.equal(wordsOf(fresh, mode).help, "");
    }
    assert.match(wordsOf(w, "touch").how, /pouce|seul/i);
    if (name !== "mark") assert.match(wordsOf(w, "keys").how, /espace|flèche/);
    const met = learn(w, name);
    assert.ok(met.some((e) => e.type === "learned" && e.name === name));
    assert.equal(w.me.lives, w.me.max);
  });

test("first flight: it ends by itself after the fifth gesture", () => {
  const w = newLesson({});
  learn(w, "counter");
  assert.ok(run(w, 300).some((e) => e.type === "won"));
});

/** A flight where someone is about to attack on each side, at the same distance. */
const between = () => {
  const w = newLesson({});
  learn(w, "pierce");
  for (let i = 0; i < 3600 && !w.foes.some((f) => ready(w, f)); i++) run(w, 1);
  const [f] = w.foes;
  Object.assign(w.me, { x: 0, y: 0 });
  Object.assign(f, { x: -3, y: 0, clock: 0.3, charge: 0.4 });
  w.foes.push({ ...f, id: f.id + 100, x: 3 });
  return w;
};

test("the breakthrough goes where the hand was going", () => {
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {} });
    Object.assign(w.beat, { i: 99, wait: 1e9 });
    Object.assign(w.me, { x: 0, y: 0 });
    run(w, 5, () => ({ dx: dx * 0.12, dy: dy * 0.12 }));
    const e = run(w, 1, () => ({ press: true })).find((o) => o.type === "pierce");
    assert.ok(e.way[0] * dx + e.way[1] * dy > 0.95, `${dx},${dy}: ${e.way}`);
  }
  // An enemy on each side: the hand decides which one is crossed.
  for (const side of [-1, 1]) {
    const w = between();
    const e = run(w, 6, () => ({ dx: side * 0.1 })).find((o) => o.type === "pierce");
    assert.ok(e.way[0] * side > 0.9, `${side}: ${e.way}`);
  }
});

test("without a movement, the breakthrough keeps choosing its target", () => {
  for (const side of [0, 1]) {
    const w = between();
    w.foes.splice(side, 1);
    const e = run(w, 1, () => ({ press: true })).find((o) => o.type === "pierce");
    assert.ok(e.way[0] * (side ? -1 : 1) > 0.9, `${e.way}`);
  }
});

test("a riposte gives the breakthrough back at once", () => {
  const w = newLesson({});
  learn(w, "pierce");
  const met = learn(w, "counter");
  assert.ok(met.some((e) => e.type === "counter"));
  assert.ok(w.me.dashWait <= 0.05, `${w.me.dashWait}`);
});

test("the trial names the rite and gives the words of its card", () => {
  const w = { drill: { kind: "trial", id: "swarm", left: 9.2, casts: 0 } };
  assert.equal(wordsOf(w, "touch").name, cardOf("rite", "swarm").name);
  assert.equal(wordsOf(w, "touch").count, "10 s");
});

test("whoever went past the wall without piercing finds it ahead again", () => {
  const w = newLesson({});
  Object.assign(w.drill, { i: LESSONS.indexOf("pierce"), rest: 0 });
  w.me.y = 7;
  run(w, 1);
  assert.ok(w.me.y > w.drill.wall, "the ship starts beyond the wall");
  run(w, 11 * 60);
  assert.ok(w.me.y < w.drill.wall, "the wall is ahead again");
  assert.equal(gesture(w), "pierce");
});

test("the fall that opens the story lasts half a minute, whoever plays, and always ends in the water", () => {
  for (const lifts of [false, true]) {
    const w = newFall({});
    let [t, hurt, most, diving] = [0, 0, 0, false];
    for (; w.mode !== "won" && t < 60; t += STEP) {
      const late = Math.floor(t * 60) % 90;
      step(w, { x: Math.sin(t) * 3, y: -3, hold: lifts && w.drill.stage === "horde" && late < 30 });
      hurt += w.events.filter((e) => e.type === "hurt").length;
      most = Math.max(most, w.foes.filter((f) => !f.away).length);
      diving ||= w.drill.stage === "dive";
      assert.ok(w.me.lives > 0);
      w.events.length = 0;
    }
    assert.ok(t > 24 && t < 40, `${t} s`);
    assert.ok(diving && most > 12, `${most} enemies`);
    assert.ok(w.me.y < -7, "the ship is in the water");
  }
});
