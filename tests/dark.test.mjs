/** Dark powers: the hold as a fuel, the four degrees of each pilot, the skies of the stars and the ways out of them. */
import test from "node:test";
import assert from "node:assert/strict";
import { cardOf } from "../src/js/cards.js";
import { callDark, DEGREES, degreeOf, depthOf, POWERS, WARD } from "../src/js/dark.js";
import { FIGURES } from "../src/js/heavens.js";
import { DEPTHS, NIGHTS_CLOSED, sheets, SKIES_KEPT } from "../src/js/lore.js";
import { newSave } from "../src/js/save.js";
import { shadeAt, SKIES, SKY } from "../src/js/skies.js";
import { STARS } from "../src/js/stars.js";
import { addGrip, hurt, newWorld, orb, spawn, step, wound } from "../src/js/world.js";

const REST = { dx: 0, dy: 0, hold: true };
const PILOTS = Object.keys(POWERS);

/** A fight where nothing comes by itself. */
function calm(more = {}) {
  const w = newWorld({ seed: 5, fight: "market", night: 3, hero: {}, depth: 4, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  Object.assign(w.me, { x: 0, y: -5, safe: 0 });
  return w;
}

/** Lets time go on, needles aside, and gives back what happened. */
function run(w, seconds, each = () => {}) {
  const said = [];
  for (let i = 0; i < seconds * 60; i++) {
    w.shots.length = 0;
    each(w);
    step(w, REST);
    said.push(...w.events.map((e) => e.type));
    w.events.length = 0;
  }
  return said;
}

/** A star wounded enough to close her sky, and the instant when she has done it. */
function under(star, more = {}) {
  const w = newWorld({ seed: 5, fight: star, night: 5, hero: {}, depth: 4, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  Object.assign(w.me, { x: 0, y: -6, safe: 1e9 });
  const s = spawn(w, star, 0, 5);
  s.life = s.full = 1e6;
  run(w, 2);
  s.life = s.full * 0.5;
  for (let i = 0; i < 1200 && !w.sky; i++) run(w, 1 / 60);
  assert.ok(w.sky, `${star} closes her sky`);
  return [w, s];
}

test("the higher the hold, the deeper the power, within what the pilot has learnt", () => {
  const w = calm();
  for (const [grip, degree] of [
    [0, 0],
    [19, 0],
    [20, 1],
    [42, 2],
    [64, 3],
    [86, 4],
    [99, 4],
  ]) {
    w.grip = grip;
    assert.equal(degreeOf(w), degree, `hold ${grip}`);
  }
  w.depth = 2;
  assert.equal(degreeOf(w), 2);
  assert.deepEqual([0, 1, 2, 3, 4, 7].map(depthOf), [1, 2, 3, 3, 4, 4]);
});

test("calling a power spends the hold and wears the ship out for a while", () => {
  const w = calm();
  w.grip = 50;
  assert.equal(callDark(w), 2);
  assert.equal(w.grip, 50 - DEGREES[1].cost);
  assert.equal(callDark(w), 0, "worn out");
  run(w, DEGREES[1].tired + DEGREES[1].lasts + 0.1);
  w.grip = 50;
  assert.ok(degreeOf(w) > 0);
});

test("each pilot has four powers of its own, and each one does something", () => {
  for (const pilot of PILOTS)
    for (const degree of [1, 2, 3, 4]) {
      const w = calm({ pilot });
      const f = spawn(w, "mask", 0, 0, { tx: 0, ty: 0 });
      f.life = f.full = 1e6;
      run(w, 1, () => (w.orbs = []));
      const at = f.life;
      w.grip = DEGREES[degree - 1].need;
      w.me.lives = 1;
      assert.equal(callDark(w), degree);
      const lives = w.me.lives;
      w.orbs = Array.from({ length: WARD.eaten + 2 }, (_, i) => ({
        x: Math.cos(i) * 1.2,
        y: -5 + Math.sin(i) * 1.2,
        vx: 0,
        vy: 0,
        r: 0.1,
        t: 1,
      }));
      run(w, degree > 2 ? 2 : 0.2);
      const done = f.life < at || w.me.lives > lives || w.me.lives > 1 || (w.ward && !w.orbs.length);
      assert.ok(done, `${pilot} ${degree}`);
    }
});

test("nothing goes through the reversal, and Ilan gets a life back from ten shots", () => {
  const w = calm();
  w.me.lives = 1;
  w.grip = 45;
  callDark(w);
  hurt(w);
  assert.equal(w.me.lives, 1);
  run(w, 1, () => w.orbs.length < 4 && orb(w, w.me.x + 1, w.me.y + 1, -Math.PI / 2, 1));
  assert.ok(w.me.lives > 1);
});

test("every star and Nova have a sky with a name, a law, a way out and a figure", () => {
  assert.deepEqual(Object.keys(SKIES).sort(), [...Object.keys(STARS).filter((k) => STARS[k].boss !== false && SKIES[k]), "nova"].sort());
  assert.ok(Object.keys(SKIES).length === 8);
  for (const [k, s] of Object.entries(SKIES)) {
    for (const word of ["name", "law", "way"]) assert.ok(s[word].length < 80, `${k}: ${word}`);
    assert.ok(FIGURES[s.figure], `${k}: ${s.figure}`);
  }
});

test("a sky closes over the player, leaves time to read its law, and ends by itself", () => {
  for (const star of Object.keys(SKIES).filter((k) => k !== "nova")) {
    const [w, s] = under(star);
    assert.ok(w.me.safe >= 1);
    const grip = w.grip;
    wound(w, s, 500);
    assert.ok(s.life > s.full * 0.4995 || s.shut, `${star} cannot be reached under her own sky`);
    const said = run(w, SKY.last + 0.2, () => ((w.me.safe = 9), (w.tired = 9), (w.grip = Math.min(w.grip, 90))));
    assert.ok(said.includes("skyEnd"), star);
    assert.equal(w.sky, null);
    assert.ok(w.grip > grip, "her sky feeds the hold");
    assert.equal(w.tally.lived, 1);
  }
});

test("first way out: cutting the knot breaks the sky and leaves the star open", () => {
  const [w, s] = under("mira");
  const { knot } = w.sky;
  wound(w, knot, 1e6);
  assert.ok(!knot.dead, "the law must be lived first");
  run(w, SKY.wait + SKY.sealed + 0.1);
  wound(w, knot, 1e6);
  const said = run(w, 0.1);
  assert.ok(said.includes("skyBreak"));
  assert.ok(s.open > SKY.open - 0.5);
  assert.equal(w.tally.skies, 1);
});

test("second way out: a sky opened under another one breaks it, and lasts less", () => {
  const [w, s] = under("algol");
  w.grip = 70;
  assert.equal(callDark(w), 3);
  assert.equal(w.sky, null);
  assert.ok(s.open > 0);
  assert.ok(w.realm.last < DEGREES[2].lasts);
});

test("third way out: her law cannot reach a ship behind its reversal", () => {
  const [w] = under("sol");
  run(w, SKY.wait);
  Object.assign(w.me, { safe: 0, x: 4, y: 6, lives: 3 });
  w.grip = 45;
  callDark(w);
  run(w, 3);
  assert.ok(w.me.lives >= 3);
});

test("whoever follows the law is not touched by it", () => {
  // The shadow of the painted sun is the easiest to follow for a machine: it only has to stand in it.
  const [w] = under("sol");
  const said = run(w, SKY.last, () => {
    if (!w.sky) return;
    [w.me.x, w.me.y] = shadeAt(w.sky.t);
    Object.assign(w.me, { safe: 0 });
    w.orbs = [];
    w.tired = 9;
  });
  assert.ok(!said.includes("hurt"));
});

test("the notebook only tells the skies already lived, and never the last one", () => {
  const save = newSave();
  assert.deepEqual([sheets(save).depth, sheets(save).pilots, sheets(save).skies], [1, ["ilan"], []]);
  save.best.night = 3;
  assert.deepEqual(
    sheets(save).skies.map((s) => s.id),
    ["betelgeuse", "antares"],
  );
  assert.equal(sheets(save).depth, 3);
  assert.ok(!SKIES_KEPT.vesper);
  assert.equal(DEPTHS.length, DEGREES.length);
  assert.deepEqual(Object.keys(NIGHTS_CLOSED), PILOTS);
  assert.equal(cardOf("dark", "ilan3").much, "Dès 64 d'emprise, en reprend 42. Dure 8 secondes.");
});

test("with a calm hunger the hold rises and stays, and the beast never takes the controls", () => {
  const seized = (set) => {
    const w = newWorld({ seed: 4, fight: "quay", hero: { ...newSave().hero, set, owned: set } });
    for (let i = 0; i < 40; i++) addGrip(w, 10);
    return [w.grip, w.seized > 0];
  };
  assert.deepEqual(seized(["hunger"]), [99, false]);
  assert.deepEqual(seized([]), [100, true]);
});
