/** The rules of a fight, played without a screen. */
import test from "node:test";
import assert from "node:assert/strict";
import { buildOf } from "../src/js/build.js";
import {
  blowOf,
  constellation,
  ECLIPSE,
  inZone,
  KEEN,
  newWorld,
  orb,
  prey,
  reach,
  RING,
  SEIZED,
  spawn,
  step,
  windowOf,
  wound,
} from "../src/js/world.js";
import { counter, OPEN, ready, windup } from "../src/js/counter.js";
import { STARS } from "../src/js/stars.js";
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

test("without three marks, a thumb put back pierces through shots and enemies", () => {
  const w = quiet();
  w.charge = 10;
  w.me.way = [0, 1];
  const mask = dummy(w, w.me.x, w.me.y + 1.6, { mark: 0, life: 1e5 });
  orb(w, w.me.x + 0.6, w.me.y, Math.PI, 3);
  const [lives, from] = [w.me.lives, w.me.y];
  step(w, { ...up, press: true });
  const e = w.events.find((x) => x.type === "pierce");
  assert.equal(e.close, true);
  assert.ok(w.charge > 30, "at the last moment, frozen time comes back");
  run(w, 0.4);
  assert.equal(w.me.lives, lives);
  assert.ok(w.me.y > from + 2, "it goes the way of the last movement");
  assert.ok(mask.life < 1e5 && mask.mark > 0, "what it crosses is hurt and marked");
  step(w, { ...up, press: true });
  assert.ok(!w.events.some((x) => x.type === "pierce"), "it does not return at once");
  run(w, 1.4);
  step(w, { ...up, press: true });
  assert.ok(w.events.some((x) => x.type === "pierce"));
});

test("with three marks, the same gesture still opens a constellation", () => {
  const w = quiet();
  for (const x of [-2, 0, 2]) dummy(w, x, 5 + Math.abs(x) / 2, { life: 1e5 });
  const seen = run(w, 0.3, up);
  step(w, { ...up, press: true });
  assert.equal(w.mode, "strike");
  assert.ok(![...seen, ...w.events].some((e) => e.type === "pierce"));
});

test("a breakthrough goes for the enemy about to attack, cuts its attack and comes back", () => {
  const w = quiet();
  const horned = spawn(w, "horned", 1, 2, { tx: 1, ty: 2, life: 1e5 });
  horned.full = 1e5;
  while (!(windup(w, horned) > 0.5)) run(w, 1 / 60);
  assert.ok(w.zones.some((z) => z.by === horned.id));
  assert.equal(prey(w), horned);
  const at = [w.me.x, w.me.y];
  step(w, { ...up, press: true });
  const seen = [...w.events, ...run(w, 0.4)];
  assert.ok(seen.some((e) => e.type === "counter" && e.id === horned.id));
  assert.ok(!w.zones.some((z) => z.by === horned.id), "what it announced is erased");
  assert.ok(Math.hypot(w.me.x - at[0], w.me.y - at[1]) < 0.2);
  assert.ok(horned.open > 0);
  const { life } = horned;
  wound(w, horned, 10);
  assert.equal(life - horned.life, 15, "an open enemy takes half as much again");
  assert.ok(!run(w, OPEN.foe / 2).some((e) => e.type === "rush"));
});

test("a constellation also cuts the attacks of those it strikes", () => {
  const w = quiet();
  const foes = [-2, 0, 2].map((x) => Object.assign(dummy(w, x, 5 + Math.abs(x) / 2, { life: 1e5 }), { t: 5, clock: 2.2, pace: 2.4 }));
  step(w, { dx: 0, dy: 0, hold: true });
  assert.ok(foes.every((f) => windup(w, f) > 0.3));
  step(w, up);
  for (let i = 0; i < 12; i++) step(w, up);
  step(w, { ...up, press: true });
  const seen = run(w, 1);
  assert.equal(seen.filter((e) => e.type === "counter").length, 3);
});

test("every enemy that attacks shows it first, and can be cut there", () => {
  const kinds = [
    "mask",
    "horned",
    "pilgrim",
    "lantern",
    "bell",
    "weaver",
    "wagon",
    "mistress",
    "quill",
    "watcher",
    "echo",
    "bearer",
    "thief",
    "ferrier",
    "eel",
  ];
  for (const kind of [...kinds, "hand", "nova", "shade", ...Object.keys(STARS).filter((k) => STARS[k].star)]) {
    const w = quiet();
    const f = spawn(w, kind, 0, 4, { tx: 0, ty: 4, way: 1, speed: 0.1, life: 1e6 });
    f.full = 1e6;
    w.me.safe = 1e9;
    for (let i = 0; i < 60 * 60 && !ready(w, f); i++) {
      if (i % 200 === 0) w.tally.strikes++;
      run(w, 1 / 60);
    }
    assert.ok(ready(w, f), `${kind} never gathers`);
    assert.ok(counter(w, f), kind);
    assert.equal(windup(w, f), 0, kind);
    assert.ok(f.open > 0, kind);
    run(w, 12);
    assert.ok(!(f.open > 0), `${kind} stays open`);
  }
});

test("a boss stays open for less time, and holds firm for a while", () => {
  const w = quiet();
  const hand = spawn(w, "hand", 0, 5, { life: 1e6 });
  hand.full = 1e6;
  w.me.safe = 1e9;
  while (!ready(w, hand)) run(w, 1 / 60);
  assert.ok(counter(w, hand));
  assert.ok(hand.open < OPEN.foe);
  run(w, OPEN.boss + 0.1);
  hand.state = "slam";
  Object.assign(hand, { step: 0, clock: 0.3 });
  assert.ok(windup(w, hand) > 0 && !ready(w, hand));
  run(w, OPEN.firm);
  assert.ok(!(hand.firm > 0));
});

test("nearly beaten, an enemy hurries once and for all", () => {
  const times = [1, 0.2].map((share) => {
    const w = quiet();
    const mask = Object.assign(dummy(w, 0, 6, { mark: 0 }), { life: 1e5 * share, full: 1e5, clock: 0, pace: 4, t: 2 });
    const seen = [];
    let n = 0;
    while (!seen.some((e) => e.type === "spit") && n++ < 600) seen.push(...run(w, 1 / 60));
    assert.equal(seen.filter((e) => e.type === "rage").length, share < 1 ? 1 : 0);
    assert.equal(Boolean(mask.raging), share < 1);
    return n;
  });
  assert.ok(times[1] < times[0] * 0.8, `${times}`);
  const w = quiet();
  spawn(w, "soul", 0, 6, { tx: 0 }).life = 0.001;
  assert.ok(!run(w, 1).some((e) => e.type === "rage"), "people in the air are not enemies");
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
    if (lives === 1) assert.ok(w.charge < 20, "the last life is paid with the reserve");
  }
});

test("held in the circle, the beast takes no life, once in a fight", () => {
  const w = quiet({ lives: 3 });
  dummy(w, 3, 5);
  const fly = () => {
    w.grip = 99.99;
    const said = [];
    for (let n = 0; n < (SEIZED + 1) * 60; n++) {
      const { reins } = w;
      const to = (a, b) => Math.max(-0.15, Math.min(0.15, a - b));
      step(w, { dx: reins ? to(reins.x, w.me.x) : 0, dy: reins ? to(reins.y, w.me.y) : 0, hold: true });
      said.push(...w.events.map((e) => e.type));
      w.events.length = 0;
    }
    return said;
  };
  w.charge = 100;
  const first = fly();
  assert.ok(first.includes("reined") && !first.includes("freed") && !first.includes("claw"));
  assert.equal(w.me.lives, 3);
  assert.ok(fly().includes("freed"));
  assert.equal(w.me.lives, 2);
});

test("on a full reserve, grazed shots widen the next right moment, then are forgotten", () => {
  const w = quiet();
  const near = () => orb(w, w.me.x + 0.5, w.me.y, 0, 0.01);
  w.charge = 50;
  near();
  run(w, 0.05);
  assert.equal(w.keen.n, 0, "the reserve comes first");
  w.charge = 100;
  for (let i = 0; i < 6; i++) (near(), run(w, 0.05), (w.charge = 100));
  assert.equal(w.keen.n, KEEN.most);
  assert.ok(Math.abs(windowOf(w) / w.build.window - 1.4) < 1e-9);
  w.orbs.length = 0;
  run(w, KEEN.last + 0.1);
  assert.equal(w.keen.n, 0);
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
  step(still, { ...up, press: true });
  assert.ok(!still.events.some((e) => e.type === "pierce"));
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
