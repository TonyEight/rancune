/** The figure: what it encloses counts, and the ferry can be one of its corners. */
import test from "node:test";
import assert from "node:assert/strict";

import { BOAT, moored, newBoat, SWIM } from "../src/js/boat.js";
import { enclosed, figure, HELD, newWorld, orb, spawn, step } from "../src/js/world.js";

const still = { dx: 0, dy: 0, hold: true, dark: false, rite: null, dodge: false };

/** An empty sky, with enemies where they are wanted. */
const sky = (...places) => {
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: undefined });
  w.foes = [];
  w.script = { ...w.script, beats: [] };
  const foes = places.map(([x, y, mark]) => Object.assign(spawn(w, "mask", x, y), { t: 2, mark: mark ? 4 : 0, life: 1e6, full: 1e6 }));
  return { w, foes };
};

test("three corners around two enemies are worth five marks", () => {
  const { w } = sky([-3, 6, true], [3, 6, true], [0, 0, true], [0, 4.5], [0.6, 5]);
  const f = figure(w);
  assert.equal(f.inside.length, 2);
  assert.equal(f.blow, "medusa");
});

test("an enemy outside the lines counts for nothing", () => {
  const { w } = sky([-1, 6, true], [1, 6, true], [0, 4, true], [3.5, 1]);
  assert.equal(figure(w).inside.length, 0);
  assert.equal(figure(w).blow, "blade");
});

test("two marks draw nothing", () => {
  const { w, foes } = sky([-3, 6, true], [3, 6, true], [0, 6]);
  assert.equal(figure(w).blow, null);
  assert.deepEqual(enclosed(w, [[-3, 6], [3, 6]], foes.slice(0, 2)), []); // prettier-ignore
});

test("enclosing gives some frozen time back, never more than a full figure", () => {
  assert.ok(HELD.breath * 3 < HELD.most && HELD.most < 50);
});

/** A sky with the ferry, and nobody to shoot at it. */
const crossing = (people = 4) => {
  // One enemy stays far away, or the fight would be won.
  const { w, foes } = sky([-4.5, 8.5]);
  foes[0].stone = 1e6;
  w.boat = newBoat(Array.from({ length: people }, (_, id) => ({ id })));
  return w;
};

test("the ferry is a corner when the ship is beside it, and only then", () => {
  const w = crossing();
  Object.assign(w.me, { x: w.boat.x, y: w.boat.y + 1 });
  assert.ok(moored(w));
  Object.assign(w.me, { x: w.boat.x - BOAT.near - 1 });
  assert.ok(!moored(w));
});

test("a shot that reaches the ferry throws somebody into the water, and the ship brings them back", () => {
  const w = crossing();
  w.boat.safe = 0;
  orb(w, w.boat.x, w.boat.y + 0.4, -Math.PI / 2, 1, { boat: true });
  Object.assign(w.me, { x: -4, y: -7 });
  for (let n = 0; n < 60 && !w.boat.swimmers.length; n++) step(w, still);
  const [s] = w.boat.swimmers;
  assert.ok(s, "nobody fell");
  assert.equal(w.boat.aboard.length, 3);
  for (let n = 0; n < (SWIM.hold + 0.2) * 60; n++) {
    Object.assign(w.me, { x: s.x, y: s.y, safe: 1 });
    w.shots.length = 0;
    step(w, still);
    if (w.boat.swimmers.length) assert.equal(w.shots.length, 0, "the ship does not fire while it holds somebody");
  }
  assert.equal(w.boat.aboard.length, 4);
  assert.equal(w.boat.saved, 1);
});

test("nobody fetched in four seconds is lost until the next quay", () => {
  const w = crossing(1);
  w.boat.safe = 0;
  orb(w, w.boat.x, w.boat.y + 0.4, -Math.PI / 2, 1, { boat: true });
  Object.assign(w.me, { x: -4, y: 2 });
  for (let n = 0; n < 60 * (SWIM.life + 1.5); n++) ((w.me.safe = 1), step(w, still));
  assert.equal(w.boat.lost.length, 1);
});
