/** Spoils: what falls, when it falls, and what each one does. */
import test from "node:test";
import assert from "node:assert/strict";
import { KINDS } from "../src/js/foes.js";
import { GLYPHS } from "../src/js/glyphs.js";
import { counter, pry } from "../src/js/counter.js";
import { FAMILIES, fullClock, isWhole, leave, LEFT, SPOILS, stepOf, take, worn, WORN } from "../src/js/spoils.js";
import { heat } from "../src/js/boosts.js";
import { hurt, mark, newWorld, orb, spawn, step, toward, wound } from "../src/js/world.js";

const quiet = (more = {}) => {
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {}, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  w.me.safe = 0;
  return w;
};
const run = (w, seconds, input = { dx: 0, dy: 0, hold: true }) => {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    step(w, input);
    seen.push(...w.events.map((e) => ({ ...e })));
    w.events.length = 0;
  }
  return seen;
};
const dummy = (w, x, y, more = {}) => {
  const f = spawn(w, "mask", x, y, { clock: -1e9, tx: x, ty: y });
  return Object.assign(f, { life: 1e6, full: 1e6, ...more });
};
const press = { dx: 0, dy: 0, hold: true, press: true };
const get = (w, kind, strong = false) => take(w, { kind, strong, x: 0, y: 0 });
const linked = (w, f) => ((w.mode = "strike"), wound(w, f, 1e7, { how: "slash" }), (w.mode = "fight"));

test("every ordinary enemy leaves its own spoil, with its own drawing, and none is red", () => {
  const common = Object.keys(KINDS).filter(
    (k) => !["echo", "soul", "finger", "moon", "vertebra", "sting", "husk"].includes(k) && !KINDS[k].boss,
  );
  assert.deepEqual(Object.keys(LEFT).sort(), common.sort());
  assert.equal(new Set(Object.values(LEFT)).size, common.length);
  assert.deepEqual(Object.keys(SPOILS).sort(), Object.values(LEFT).sort());
  assert.deepEqual(Object.keys(GLYPHS).sort(), Object.keys(SPOILS).sort());
  assert.equal(new Set(Object.values(GLYPHS)).size, common.length);
  for (const [k, s] of Object.entries(SPOILS)) {
    assert.ok(["pale", "bone", "gold", "violet", "jade"].includes(s.hue), k);
    assert.ok(s.text.length <= 45, k);
    assert.ok(FAMILIES[s.family], k);
    if (s.steps) assert.equal(s.steps.length, WORN.most, k);
  }
});

test("needles leave embers, a constellation leaves the spoil, a riposte makes it stronger", () => {
  for (const [how, strong] of [
    ["shot", null],
    ["slash", false],
    ["counter", true],
  ]) {
    const w = quiet();
    const f = spawn(w, "horned", 0, 5);
    if (how === "counter") {
      Object.assign(f, { t: 3, state: "aim", charge: 0.95, clock: 1 });
      assert.ok(counter(w, f));
      wound(w, f, 1e6, { how: "shot" });
    } else if (how === "slash") linked(w, f);
    else wound(w, f, 1e6, { how });
    assert.ok(w.embers.length > 0);
    assert.deepEqual(
      w.spoils.map((s) => [s.kind, s.strong]),
      strong === null ? [] : [["blood", strong]],
    );
  }
});

test("a door forced open is not a riposte, and a riposte fades with its opening", () => {
  const w = quiet();
  const f = spawn(w, "bearer", 0, 5);
  assert.ok(pry(w, f));
  wound(w, f, 1e6, { how: "shot" });
  assert.equal(w.spoils.length, 0);
});

test("a sworn enemy always leaves its spoil, stronger", () => {
  const w = quiet();
  wound(w, Object.assign(spawn(w, "pilgrim", 0, 5), { elite: "heavy" }), 1e6, { how: "shot" });
  assert.deepEqual(
    w.spoils.map((s) => [s.kind, s.strong]),
    [["breath", true]],
  );
});

test("one constellation leaves one spoil: it is worth going after", () => {
  const w = quiet();
  w.strike = {};
  for (const k of ["mask", "mask", "horned", "pilgrim"]) linked(w, spawn(w, k, 0, 5));
  assert.deepEqual(
    w.spoils.map((s) => s.kind),
    ["face"],
  );
});

test("different spoils add up, and the same one goes up to three steps", () => {
  const w = quiet();
  for (const k of ["breath", "thread", "knot", "knot", "blood"]) get(w, k);
  assert.deepEqual(worn(w).sort(), ["blood", "breath", "knot", "thread"]);
  assert.deepEqual([w.boons.knot, w.boons.blood], [2, 1]);
  for (let i = 0; i < 5; i++) get(w, "knot");
  assert.equal(w.boons.knot, WORN.most);
  get(w, "hush", true);
  assert.equal(w.boons.hush, WORN.strong, "a stronger one gives two steps");
  // Each step gives more than the one before.
  const shots = [1, 2, 3].map((n) => ((w.boons.hush = n), stepOf(w, "hush")));
  assert.ok(shots[0] > shots[1] && shots[1] > shots[2]);
});

test("one clock holds them all: a spoil and a riposte fill it, and everything goes out with it", () => {
  const w = quiet();
  get(w, "blood");
  run(w, 5);
  const low = w.clock;
  assert.ok(Math.abs(low - (fullClock(w) - 5)) < 0.1);
  get(w, "breath");
  assert.equal(w.clock, fullClock(w));
  run(w, 5);
  const f = spawn(w, "horned", 0, 5);
  Object.assign(f, { t: 3, state: "aim", charge: 0.95, clock: 1 });
  assert.ok(counter(w, f));
  assert.equal(w.clock, fullClock(w));
  Object.assign(f, { dead: true });
  w.foes = [];
  const seen = run(w, fullClock(w) + 0.1);
  assert.deepEqual(worn(w), []);
  assert.deepEqual(seen.find((e) => e.type === "lapsed").lost.sort(), ["blood", "breath"]);
});

test("a wound takes half of the steps, the deepest ones first, and deep pockets hold some back", () => {
  const lose = (effects) => {
    const w = quiet();
    w.build.effects = effects;
    for (const k of ["blood", "blood", "blood", "breath", "breath", "knot"]) get(w, k);
    hurt(w, w.me.x, w.me.y);
    return w.boons;
  };
  assert.deepEqual(lose(0), { blood: 1, breath: 1, knot: 1 });
  assert.deepEqual(lose(2), { blood: 2, breath: 2, knot: 1 });
  const alone = quiet();
  get(alone, "blood");
  hurt(alone, alone.me.x, alone.me.y);
  assert.deepEqual(worn(alone), [], "a single step is lost too");
});

test("a point, a shield and a drop together change the ship, until one of them is lost", () => {
  const w = quiet();
  for (const k of ["blood", "knot"]) get(w, k);
  const before = heat(w);
  get(w, "hush");
  assert.equal(w.whole, false);
  get(w, "breath");
  assert.ok(isWhole(w) && w.whole);
  assert.ok(Math.abs(heat(w) / before - WORN.heat) < 1e-9);
  assert.equal(w.events.filter((e) => e.type === "whole").length, 1);
  hurt(w, w.me.x, w.me.y);
  assert.equal(w.whole, false);
  assert.ok(w.events.some((e) => e.type === "parted"));
});

test("each family has several spoils", () => {
  for (const f of Object.keys(FAMILIES)) assert.ok(Object.values(SPOILS).filter((s) => s.family === f).length > 2, f);
});

test("some spoils stay where the enemy fell, some burn out quickly, the others come down", () => {
  const w = quiet();
  w.me.x = 4;
  w.me.y = -7;
  for (const k of ["rail", "obol", "bone"]) leave(w, 0, 4, k);
  run(w, 2);
  const at = Object.fromEntries(w.spoils.map((s) => [s.kind, s.y]));
  assert.equal(at.rail, 4);
  assert.ok(at.bone < 2);
  run(w, 3);
  assert.ok(!w.spoils.some((s) => s.kind === "obol"));
  run(w, 3);
  assert.ok(!w.spoils.some((s) => s.kind === "rail"));
});

test("an oath never leaves a useless spoil", () => {
  for (const [oath, kind] of [
    ["still", "wing"],
    ["still", "ink"],
    ["still", "fang"],
    ["fast", "purse"],
  ]) {
    const w = quiet({ oaths: [oath] });
    leave(w, 0, 0, kind);
    assert.equal(w.spoils[0].kind, "bone");
  }
});

// One test for each effect -------------------------------------------------------------------------

test("bone: each step takes one shot", () => {
  for (const [strong, n] of [
    [false, 1],
    [true, 2],
  ]) {
    const w = quiet();
    get(w, "bone", strong);
    const lives = w.me.lives;
    for (let i = 0; i <= n; i++) {
      w.me.safe = 0;
      orb(w, w.me.x, w.me.y + 0.1, -Math.PI / 2, 1);
      run(w, 0.05);
      assert.equal(w.me.lives, lives - (i === n ? 1 : 0));
    }
  }
});

/** Damage taken by an enemy in one second, with and without an effect. */
const damage = (kind) =>
  [null, kind].map((k) => {
    const w = quiet();
    w.me.safe = 1e9;
    const f = dummy(w, 0, 3);
    if (k) get(w, k);
    run(w, 1);
    return f.full - f.life;
  });

test("blood: stronger blows", () => {
  const [plain, strong] = damage("blood");
  assert.ok(Math.abs(strong / plain - SPOILS.blood.steps[0]) < 0.2, `${strong / plain}`);
});

test("breath: a full hold, which no longer goes down at the third step", () => {
  const w = quiet();
  w.charge = 5;
  for (const x of [-2, 0, 2]) dummy(w, x, 5, { mark: 5 });
  for (let i = 0; i < 3; i++) get(w, "breath");
  assert.equal(w.charge, 100);
  run(w, 0.4, { dx: 0, dy: 0, hold: false });
  assert.equal(w.charge, 100);
});

test("hush: slower shots", () => {
  const [plain, slow] = [false, true].map((on) => {
    const w = quiet();
    if (on) get(w, "hush");
    orb(w, 4, 6, -Math.PI / 2, 4);
    run(w, 1);
    return 6 - w.orbs[0].y;
  });
  assert.ok(Math.abs(slow / plain - SPOILS.hush.steps[0]) < 0.05);
});

test("face: the enemies aim at the mask left behind, as long as it lasts", () => {
  const w = quiet();
  w.me.x = -3;
  get(w, "face");
  w.me.x = 3;
  assert.ok(Math.cos(toward(w, 0, w.me.y)) < 0);
  run(w, 4.2);
  assert.ok(w.boons.face > 0 && Math.cos(toward(w, 0, w.me.y)) > 0, "the mask is gone, and the spoil is still worn");
});

test("wick: burns the shots that come close, and each one shortens the clock", () => {
  const w = quiet();
  get(w, "wick");
  for (const x of [-0.5, 0, 0.5]) orb(w, w.me.x + x, w.me.y + 2, -Math.PI / 2, 5);
  const seen = run(w, 1);
  assert.equal(seen.filter((e) => e.type === "ash").length, 3);
  assert.equal(seen.filter((e) => e.type === "hurt").length, 0);
  assert.ok(w.clock < fullClock(w) - 1.4);
});

test("thread: a needle marks a second enemy", () => {
  const marked = [false, true].map((on) => {
    const w = quiet();
    const far = dummy(w, 3, 4);
    dummy(w, 0, 4);
    if (on) get(w, "thread");
    run(w, 0.7);
    return far.mark > 0;
  });
  assert.deepEqual(marked, [false, true]);
});

test("wing: the breakthrough comes back twice as fast", () => {
  const [plain, fast] = [false, true].map((on) => {
    const w = quiet();
    if (on) get(w, "wing");
    run(w, 1 / 60, press);
    return w.me.dashWait;
  });
  assert.ok(fast < plain * 0.55);
});

test("powder: bursts around the ship, again and again, and further at each step", () => {
  const w = quiet();
  w.me.safe = 1e9;
  const [near, far] = [dummy(w, w.me.x + 2.5, w.me.y + 3, { unmarked: true }), dummy(w, w.me.x + 2.5, w.me.y + 9)];
  orb(w, w.me.x + 2, w.me.y + 2, 0, 1);
  get(w, "powder");
  assert.ok(near.life < near.full && far.life === far.full);
  assert.equal(w.orbs.filter((o) => !o.gone).length, 0);
  assert.equal(run(w, 8.5).filter((e) => e.type === "powder").length, 3);
  const [one, two] = [1, 2].map((n) => {
    const v = quiet();
    for (let i = 0; i < n; i++) get(v, "powder");
    return v.events.filter((e) => e.type === "powder").at(-1).reach;
  });
  assert.ok(two > one);
});

test("rail: needles go through everything", () => {
  const hit = [false, true].map((on) => {
    const w = quiet();
    dummy(w, 0, 2);
    const behind = dummy(w, 0, 5);
    if (on) get(w, "rail");
    run(w, 1);
    return behind.life < behind.full;
  });
  assert.deepEqual(hit, [false, true]);
});

test("gaze: nothing moves any more, except the ship, and a riposte starts it again", () => {
  const w = quiet();
  const f = dummy(w, 0, 5, { clock: 0 });
  orb(w, 4, 6, -Math.PI / 2, 4);
  get(w, "gaze");
  const at = f.t;
  run(w, 1, { dx: 0.02, dy: 0, hold: true });
  assert.equal(w.orbs[0].y, 6);
  assert.equal(f.t, at);
  assert.ok(w.me.x > 0.5);
  w.still = 0;
  Object.assign(f, { t: 3, state: "aim", charge: 0.95, clock: 1, kind: "horned" });
  assert.ok(counter(w, f));
  assert.ok(w.still > 0);
});

test("ink: a breakthrough cuts twice as deep and burns the shots on its way", () => {
  const [plain, deep] = [false, true].map((on) => {
    const w = quiet();
    w.me.safe = 1e9;
    w.me.y = -2;
    const f = dummy(w, 0, 1);
    const before = w.build.damage;
    if (on) get(w, "ink");
    orb(w, 0.5, -0.4, 0, 0.01);
    run(w, 1 / 60, press);
    run(w, 0.16);
    return [f.full - f.life, w.orbs.length, before];
  });
  assert.ok(deep[0] > plain[0]);
  assert.deepEqual([plain[1], deep[1]], [1, 0]);
});

test("purse: embers come from everywhere and count twice", () => {
  const got = [false, true].map((on) => {
    const w = quiet();
    w.me.y = -6;
    if (on) get(w, "purse");
    w.embers.push({ x: 4, y: 3, vx: 0, vy: 0, t: 1, n: 1 });
    run(w, 1.2);
    return w.fervor;
  });
  assert.ok(got[1] > got[0]);
});

test("obol: Algol lets go a little, and the third step gives a life back", () => {
  const w = quiet();
  w.grip = 90;
  w.me.lives--;
  const lives = w.me.lives;
  for (const left of [65, 40]) {
    get(w, "obol");
    assert.deepEqual([w.grip, w.me.lives], [left, lives]);
  }
  get(w, "obol");
  assert.equal(w.me.lives, lives + 1);
});

test("scale: needles look for their prey", () => {
  const hit = [false, true].map((on) => {
    const w = quiet();
    const f = dummy(w, 2.4, 4);
    if (on) get(w, "scale");
    run(w, 1.2);
    return f.life < f.full;
  });
  assert.deepEqual(hit, [false, true]);
});

test("fang: any breakthrough opens its target", () => {
  const open = [false, true].map((on) => {
    const w = quiet();
    w.me.safe = 1e9;
    w.me.y = -1;
    const f = dummy(w, 0, 0.8);
    if (on) get(w, "fang");
    run(w, 1 / 60, press);
    run(w, 0.2);
    return f.open > 0;
  });
  assert.deepEqual(open, [false, true]);
});

test("knot: what one marked enemy takes, the others take too", () => {
  const hurt = [false, true].map((on) => {
    const w = quiet();
    const other = dummy(w, 4, 5);
    dummy(w, 0, 4);
    mark(w, other);
    if (on) get(w, "knot");
    run(w, 0.8);
    return other.life < other.full;
  });
  assert.deepEqual(hurt, [false, true]);
});

test("two spoils never cover each other", () => {
  const w = quiet();
  for (const k of ["blood", "bone", "wick"]) leave(w, 0, 4, k);
  const xs = w.spoils.map((s) => s.x).sort((a, b) => a - b);
  assert.ok(xs[1] - xs[0] >= 1.3 && xs[2] - xs[1] >= 1.3);
});
