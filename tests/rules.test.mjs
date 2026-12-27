/** The rules of a fight, played without a screen. */
import test from "node:test";
import assert from "node:assert/strict";
import { buildOf } from "../src/js/build.js";
import { blowOf, constellation, ECLIPSE, inZone, newWorld, orb, reach, RING, SEIZED, spawn, step, wound } from "../src/js/world.js";
import { TIERS } from "../src/js/boosts.js";
import { FIGHTS } from "../src/js/fights.js";
import { LEVELS } from "../src/js/levels.js";
import { RITES } from "../src/js/rites.js";
import { heroOf, nightOf, play } from "./robot.mjs";

/** A quiet world: nobody comes, nothing shoots. */
const quiet = (more = {}) => {
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {}, ...more });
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
  const [a, b] = [1, 2].map(() => play({ seed: 12, fight: "market" }));
  assert.equal(JSON.stringify(a.world), JSON.stringify(b.world));
  assert.notEqual(JSON.stringify(a.tally), JSON.stringify(play({ seed: 13, fight: "market" }).tally));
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
  assert.equal(buildOf({}, "tale").lives, plain.lives + 3);
  assert.equal(buildOf({}, "fair", { lives: 2 }).lives, plain.lives + 2);
  assert.ok(buildOf({}, "dawnless").lives >= 1 && buildOf({}, "dawnless").window < plain.window);
  assert.equal(buildOf({ pacts: { betelgeuse: "devour" } }).gripStart, 10);
  assert.equal(buildOf({ pacts: { betelgeuse: "devour", mira: "soothe" } }).gripStart, 5);
  assert.equal(buildOf({ pacts: { betelgeuse: "soothe" } }).gripStart, 0);
});

test("every fight ends, whatever the skill, and nobody stays stuck", () => {
  for (const fight of Object.keys(FIGHTS))
    for (const robot of ["clumsy", "expert"]) {
      const night = nightOf(fight);
      const r = play({ seed: 41, fight, night, robot, hero: heroOf(night, true) });
      assert.ok(["won", "over"].includes(r.mode), `${fight}, ${robot}: ${r.mode} after ${r.time}`);
    }
});

test("the first night stays within reach of an ordinary player", () => {
  const rate = (fight, robot) => {
    const all = Array.from({ length: 12 }, (_, i) => play({ seed: 300 + i, fight, robot, hero: heroOf(1, fight === "betelgeuse") }));
    return all.filter((r) => r.mode === "won").length / all.length;
  };
  assert.equal(rate("quay", "clumsy"), 1, "the first fight teaches, it does not punish");
  for (const fight of ["market", "clinic"]) assert.ok(rate(fight, "usual") >= 0.9, fight);
  for (const fight of ["pier", "betelgeuse"]) assert.ok(rate(fight, "usual") >= 0.6, fight);
});

test("each level is harder than the one before", () => {
  // Lives kept over the same fights: finer than victories, which are nearly all won.
  const kept = Object.keys(LEVELS).map((level) => {
    const all = ["pier", "antares", "mira"].flatMap((fight) =>
      [1, 2, 3, 4, 5, 6].map((seed) => play({ seed, fight, night: nightOf(fight), level, hero: heroOf(nightOf(fight), true) })),
    );
    return all.reduce((sum, r) => sum + (r.mode === "won" ? r.lives : 0), 0);
  });
  for (let i = 1; i < kept.length; i++) assert.ok(kept[i] < kept[i - 1], `lives kept by level: ${kept}`);
});

test("fewer and slower shots when the fine settings ask for it", () => {
  const shots = (fine) => {
    const w = newWorld({ seed: 5, fight: "market", night: 1, hero: {}, fine });
    let n = 0;
    let speed = 0;
    for (let i = 0; i < 60 * 12; i++) {
      const known = new Set(w.orbs);
      step(w, { dx: 0, dy: 0, hold: true });
      for (const o of w.orbs) if (!known.has(o)) [n, speed] = [n + 1, Math.max(speed, Math.hypot(o.vx, o.vy))];
      w.events.length = 0;
      w.me.safe = 1;
    }
    return [n, speed];
  };
  const [n, speed] = shots({});
  assert.ok(shots({ shots: 0.5 })[0] < n * 0.7);
  assert.ok(shots({ speed: 0.6 })[1] < speed * 0.8);
});

test("every rite goes, costs reserve, and strikes twice as hard inside a constellation", () => {
  for (const id of Object.keys(RITES)) {
    const w = quiet({ hero: { worn: [id], rites: { [id]: 1 } } });
    const all = [-2, 0, 2].map((x) => dummy(w, x, 5 + Math.abs(x) / 2, { life: 1e6 }));
    w.charge = 100;
    w.grip = 40;
    step(w, { dx: 0, dy: 0, hold: true, rite: 0 });
    assert.ok(
      w.events.some((e) => e.type === "rite" && e.id === id),
      id,
    );
    const spent = 100 - w.charge;
    if (id !== "witness") assert.ok(Math.abs(spent - RITES[id].cost) < 2, `${id} ${spent}`);
    orb(w, 0, -3, -Math.PI / 2, 2);
    run(w, 6);
    if (!["witness", "palm", "absence"].includes(id))
      assert.ok(
        all.some((f) => f.life < 1e6 - 30),
        `${id} hurts nobody`,
      );
  }
  const w = quiet({ hero: { worn: ["crown"], rites: { crown: 1 } } });
  for (const x of [-2, 0, 2]) dummy(w, x, 5 + Math.abs(x) / 2, { life: 1e6 });
  step(w, up);
  step(w, { ...up, rite: 0 });
  assert.equal(w.held.rite, 0);
  step(w, { ...up, rite: 0 });
  assert.equal(w.held.rite, null, "the same button takes it back");
  step(w, { ...up, rite: 0 });
  for (let i = 0; i < 12; i++) step(w, up);
  step(w, { ...up, press: true });
  assert.ok(run(w, 2).some((e) => e.type === "rite" && e.set));
});

test("a rite without reserve is paid to Algol", () => {
  const w = quiet({ hero: { worn: ["grasp"], rites: { grasp: 1 } } });
  w.charge = 2;
  w.grip = 10;
  step(w, { dx: 0, dy: 0, hold: true, rite: 0 });
  assert.ok(w.grip > 30);
  assert.ok(w.events.some((e) => e.type === "credit"));
});

test("embers raise the fervour, a hit takes one step away", () => {
  const w = quiet();
  for (let i = 0; i < TIERS[1]; i++) w.embers.push({ x: w.me.x, y: w.me.y, vx: 0, vy: 0, t: 1 });
  run(w, 0.3);
  assert.equal(w.tier, 2);
  orb(w, w.me.x, w.me.y, 0, 0.01);
  run(w, 0.2);
  assert.equal(w.tier, 1);
});

test("oaths take what they announce and bring more ashes", () => {
  assert.equal(quiet({ oaths: ["one"] }).me.max, 1);
  assert.equal(quiet({ oaths: ["fast"] }).tier, 3);
  assert.equal(quiet({ oaths: ["one", "fast"] }).reward, 2);
  const still = quiet({ oaths: ["still"] });
  step(still, { dx: 0, dy: 0, hold: true, flick: [1, 0] });
  assert.ok(!still.events.some((e) => e.type === "dash"));
  const bare = quiet({ oaths: ["bare"], hero: { worn: ["crown"], rites: { crown: 1 } } });
  step(bare, { dx: 0, dy: 0, hold: true, rite: 0 });
  assert.ok(!bare.events.some((e) => e.type === "rite"));
});

test("a lantern protects its neighbours, then breathes and lets them be hit", () => {
  const w = quiet();
  const lantern = dummy(w, 0, 5, { kind: "lantern", life: 1e5, clock: 0 });
  const mask = dummy(w, 1.5, 5, { life: 1e5 });
  const seen = new Set();
  for (let i = 0; i < 60 * 9; i++) {
    step(w, { dx: 0, dy: 0, hold: true });
    const before = mask.life;
    wound(w, mask, 1);
    seen.add(`${Boolean(lantern.dark)} ${mask.life < before}`);
  }
  assert.ok(seen.has("true true"), [...seen].join());
  assert.ok(seen.has("false false"), [...seen].join());
});

test("people in the air are caught, never shot", () => {
  const w = quiet();
  const soul = spawn(w, "soul", w.me.x, w.me.y + 0.1, { tx: 0 });
  wound(w, soul, 1e6);
  assert.ok(!soul.dead);
  assert.ok(run(w, 0.2).some((e) => e.type === "saved"));
  assert.equal(w.tally.saved, 1);
});

test("the threads of a weaver fall with it", () => {
  const w = quiet();
  const [one, two] = [-3, 3].map((x) => spawn(w, "weaver", x, 6, { tx: x, ty: 6 }));
  run(w, 3.4);
  assert.deepEqual([...new Set(w.zones.map((z) => z.by))].sort(), [one.id, two.id].sort());
  wound(w, one, 1e6, { how: "slash" });
  assert.deepEqual([...new Set(w.zones.map((z) => z.by))], [two.id]);
});
