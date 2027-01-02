/** The player under a sky of their own: the count, the second touch of the eye, the fall, what it gives back, and how the picture breaks. */
import test from "node:test";
import assert from "node:assert/strict";
import { callDark, DEGREES, POWERS } from "../src/js/dark.js";
import { createDirector } from "../src/js/director.js";
import { FALLS, FURY, STEPS, feed, ripe } from "../src/js/fury.js";
import { breakUp, LASTS, MOST, stateOf } from "../src/js/ruin.js";
import { isWhole, worn } from "../src/js/spoils.js";
import { newWorld, spawn, step, STEP } from "../src/js/world.js";
import { blank } from "./blank.mjs";
import { heroOf } from "./robot.mjs";

const still = { dx: 0, dy: 0, hold: true, dark: false, rite: null };

/** A fight with four quiet enemies and a hold that opens the degree asked for. */
function sky(pilot = "ilan", degree = 4, life = 1e6) {
  const w = newWorld({ seed: 3, fight: "market", night: 3, depth: 4, pilot, hero: heroOf(3) });
  w.foes = [];
  for (const [i, x] of [-3, -1, 1, 3].entries()) Object.assign(spawn(w, "mask", x, 4 + (i % 2)), { life, full: life });
  Object.assign(w, { grip: degree === 4 ? 97 : 70, charge: 20 });
  assert.equal(callDark(w), degree);
  return w;
}

/** Lives until the sky has fallen. Gives back everything that was said. */
function live(w, hand = () => still, most = 60) {
  const said = [...w.events];
  for (let n = 0; n < most / STEP && w.realm; n++) {
    w.events.length = 0;
    step(w, hand(n));
    said.push(...w.events);
  }
  assert.equal(w.realm, null, "the sky never falls");
  return said;
}

test("under a sky of one's own, raising the thumb strikes again and again, and the sky still ends", () => {
  for (const pilot of Object.keys(POWERS)) {
    const w = sky(pilot);
    // Up for a few images, down for one: as fast as a hand can go.
    const said = live(w, (n) => ({ ...still, hold: n % 12 > 8, press: n % 12 === 9 }));
    const strikes = said.filter((e) => e.type === "blow").length;
    assert.ok(strikes > 4, `${pilot}: ${strikes} strikes`);
    assert.ok(strikes < 20, `${pilot}: ${strikes} strikes`);
    assert.ok(!said.some((e) => e.type === "domain"), "one night at a time");
    assert.equal(said.filter((e) => e.type === "furyStep").length, 3);
  }
});

test("each step lengthens the sky, and its name is only said once", () => {
  const w = sky();
  const before = w.realm.last;
  for (let n = 0; n < FURY.steps[2] + 5; n++) feed(w, { x: 0, y: 0 });
  assert.equal(w.realm.step, STEPS.length);
  assert.equal(w.realm.last, before + FURY.more * STEPS.length);
  assert.deepEqual(w.events.filter((e) => e.type === "furyStep").map((e) => e.step), [1, 2, 3]); // prettier-ignore
});

test("touching the eye again brings the sky down, never by the same press", () => {
  const w = sky();
  assert.equal(ripe(w), false);
  step(w, { ...still, dark: true });
  assert.ok(w.realm, "too early");
  while (!ripe(w)) step(w, still);
  w.events.length = 0;
  step(w, { ...still, dark: true });
  assert.equal(w.realm, null);
  assert.ok(w.events.some((e) => e.type === "fall"));
});

test("the fall hits everybody, and harder when the fury was high", () => {
  const lost = (pilot, degree, n) => {
    const w = sky(pilot, degree);
    w.events.length = 0;
    for (let i = 0; i < n; i++) feed(w, { x: 0, y: 0 });
    w.realm.t = w.realm.last;
    w.foes.forEach((f) => (f.stone = f.open = 0));
    const before = w.foes.map((f) => f.life);
    // The law may fall once more in the same step: the same for both.
    w.realm.clock = -9;
    step(w, still);
    assert.equal(w.realm, null);
    return w.foes.map((f, i) => before[i] - f.life);
  };
  for (const pilot of Object.keys(POWERS)) {
    for (const degree of [3, 4]) {
      const [calm, mad] = [lost(pilot, degree, 0), lost(pilot, degree, 40)];
      assert.ok(Math.min(...calm) > 150, pilot);
      assert.ok(Math.min(...mad) > Math.max(...calm) * 1.8, pilot);
    }
    assert.ok(Math.min(...lost(pilot, 4, 0)) > Math.max(...lost(pilot, 3, 0)) * 1.8, "the bare sky is the strongest");
  }
});

test("the fall pays what the fury was worth", () => {
  const after = (n) => {
    const w = sky();
    Object.assign(w.me, { lives: 1 });
    w.boons = {};
    for (let i = 0; i < n; i++) feed(w, { x: 0, y: 0 });
    w.realm.t = w.realm.last;
    const said = live(w);
    return [worn(w).length, w.me.lives, said.some((e) => e.type === "bounty")];
  };
  assert.deepEqual(after(0), [0, 1, false]);
  assert.deepEqual(after(FURY.steps[0]), [0, 1, true]);
  assert.deepEqual(after(FURY.steps[1]), [1, 1, true]);
  assert.deepEqual(after(FURY.steps[2]), [1, 2, true]);
  // What the ship lacks comes first: two forms worn, and the third one makes it whole.
  const w = sky();
  w.boons = { blood: 1, hush: 1 };
  w.clock = 9;
  for (let i = 0; i < FURY.steps[1]; i++) feed(w, { x: 0, y: 0 });
  w.realm.t = w.realm.last;
  live(w);
  assert.ok(isWhole(w));
});

test("the hold does not rise under a sky of one's own, and the reserve has no bottom", () => {
  const w = sky();
  const grip = w.grip;
  for (let n = 0; n < 60; n++) step(w, still);
  assert.equal(w.grip, grip);
  assert.equal(w.charge, 100);
});

test("a broken picture covers the whole screen first, then leaves it", () => {
  for (const kind of [...Object.keys(FALLS), "glass"])
    // Forty breaks of each: their edges come from chance.
    for (const wide of Array.from({ length: 40 }, (_, i) => (i % 2 ? 0.5 : 1.8))) {
      const ruin = breakUp(kind, wide);
      assert.ok(ruin.pieces.length > 1 && ruin.pieces.length <= MOST);
      const state = stateOf(ruin, 0);
      assert.ok([...state.moves].every(Number.isFinite));
      for (let i = 0; i < ruin.pieces.length; i++) assert.ok(Math.hypot(state.moves[i * 4], state.moves[i * 4 + 1]) < 0.01, kind);
      ruin.t = LASTS.life - 0.01;
      const end = stateOf(ruin, 0);
      ruin.pieces.forEach(([x, y], i) => {
        const [dx, dy, , size] = end.moves.slice(i * 4, i * 4 + 4);
        assert.ok(Math.abs(x + dx) > wide / 2 || Math.abs(y + dy) > 0.5 || size > 1.5, `${kind} ${i} stays`);
      });
      ruin.t = LASTS.life;
      assert.equal(stateOf(ruin, 0), null);
    }
});

test("the fall is staged for each pilot, and the rules wait for it", () => {
  for (const pilot of Object.keys(POWERS))
    for (const calm of [false, true]) {
      const d = createDirector(blank(), { calm, shake: 1 });
      d.open("antares", "market");
      const w = sky(pilot, 4, 60);
      const [said, heard] = [[], []];
      d.hear = ({ events }) => heard.push(...events);
      const show = () => (said.push(...w.events), heard.push(...d.watch(w)), (w.events.length = 0));
      const rest = () => {
        for (let n = 0; n < 900 && (d.busy || d.stop > 0); n++) d.frame(w, 1 / 60);
        assert.ok(!d.busy, "the scene never ends");
      };
      (show(), rest());
      for (let n = 0; n < FURY.steps[2]; n++) feed(w, { x: 0, y: 0 });
      (show(), rest());
      w.realm.t = w.realm.last;
      step(w, still);
      show();
      let broken = false;
      for (let n = 0; n < 900 && (d.busy || d.ruin); n++) (d.frame(w, 1 / 60), (broken ||= !!d.ruin));
      assert.equal(broken, !calm, pilot);
      const names = (list) => list.map((e) => e.type).filter((t) => t !== "darkHit").sort(); // prettier-ignore
      assert.deepEqual(names(heard), names(said));
      assert.ok(said.some((e) => e.type === "bounty"));
    }
});

test("the bare sky no longer empties the ship", () => assert.ok(DEGREES[3].cost === 100 && sky().charge > 0));
