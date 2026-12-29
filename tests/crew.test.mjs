/** The drowned crew: each one asks for its own answer. Then the waves that bring them. */
import test from "node:test";
import assert from "node:assert/strict";
import { NET, SHOAL, TOGETHER } from "../src/js/crew.js";
import { FIGHTS } from "../src/js/fights.js";
import { NIGHTS } from "../src/js/nights.js";
import { SPOILS } from "../src/js/spoils.js";
import { guarded, inZone, newWorld, spawn, step, wound } from "../src/js/world.js";
import { heroOf, nightOf } from "./robot.mjs";

const quiet = (more = {}) => {
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {}, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  w.me.safe = 1e9;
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
const until = (w, done, max = 20) => {
  const seen = [];
  while (!done() && (max -= 1 / 60) > 0) seen.push(...run(w, 1 / 60));
  assert.ok(done(), "it never happens");
  return seen;
};
const press = { dx: 0, dy: 0, hold: true, press: true };
const slash = (w, f, more = {}) => ((w.mode = "strike"), wound(w, f, 1e6, { how: "slash" }), Object.assign(w, { mode: "fight", ...more }));

test("a bearer: its door stops every needle, a breakthrough breaks it for good", () => {
  const w = quiet();
  const f = spawn(w, "bearer", 0, 3, { tx: 0, ty: 3, clock: -1e9 });
  f.life = f.full = 600;
  const seen = run(w, 3);
  assert.equal(f.life, f.full);
  assert.ok(!(f.mark > 0), "a closed door cannot be marked");
  assert.ok(seen.some((e) => e.type === "clang"));
  run(w, 1 / 60, press);
  run(w, 0.4);
  assert.ok(f.open > 0 && !guarded(f));
  assert.ok(f.life < f.full);
  const after = f.life;
  run(w, 0.8);
  assert.ok(f.life < after && f.mark > 0, "once open it takes everything");
  run(w, 3);
  assert.ok(!guarded(f) && !(f.open > 0), "the door does not come back, even once it stands again");
});

test("a bearer walks on the ship, and leaves a hole in its wall of shots", () => {
  const w = quiet();
  const f = spawn(w, "bearer", 0, 5, { tx: 0, ty: 5, life: 1e6 });
  until(w, () => w.orbs.length > 0);
  const xs = w.orbs.map((o) => o.x).sort((a, b) => a - b);
  assert.ok(xs.some((x, i) => i && x - xs[i - 1] > 0.9) || xs[0] > f.x - 1.3 || xs.at(-1) < f.x + 1.3, "there is a way through");
  run(w, 9);
  assert.ok(f.y < 2.5, `still at ${f.y}`);
});

test("whoever swore never to pierce gets a moment when the door is low", () => {
  const w = quiet({ oaths: ["still"] });
  const f = spawn(w, "bearer", 0, 4, { tx: 0, ty: 4, life: 1e6 });
  until(w, () => f.low > 0);
  assert.ok(!guarded(f));
});

test("a thief takes the embers, runs away with them, and gives them back when it falls or when it is countered", () => {
  const embers = (w, n) => {
    for (let i = 0; i < n; i++) w.embers.push({ x: -2 + i * 0.4, y: 4, vx: 0, vy: 0, t: 1, n: 1 });
  };
  const w = quiet();
  const f = spawn(w, "thief", 0, 6, { tx: 0, ty: 5 });
  Object.assign(f, { life: 1e6, full: 1e6 });
  w.me.x = 4;
  embers(w, 6);
  until(w, () => f.sack > 3);
  const seen = until(w, () => f.left, NET.wait + 6);
  assert.ok(seen.some((e) => e.type === "stolen" && e.n > 3) || w.tally.stolen > 3);
  const w2 = quiet();
  const g = spawn(w2, "thief", 0, 6, { tx: 0, ty: 5, sack: 6 });
  w2.embers.length = 0;
  wound(w2, g, 1e6, { how: "shot" });
  assert.ok(w2.embers.length >= 9, `${w2.embers.length} embers`);
});

test("a ferrier raises whoever fell, unless its call is cut", () => {
  for (const cutIt of [false, true]) {
    const w = quiet();
    const f = spawn(w, "ferrier", -2, 5, { tx: -2, ty: 5 });
    Object.assign(f, { life: 1e6, full: 1e6 });
    run(w, 1);
    const mask = spawn(w, "mask", 2, 5);
    wound(w, mask, 1e6, { how: "shot" });
    until(w, () => f.state === "call" && f.charge > 0.5);
    if (cutIt) {
      w.me.x = f.x;
      w.me.y = f.y - 4;
      run(w, 1 / 60, press);
    }
    run(w, 1.4);
    const back = w.foes.find((o) => o.raised);
    assert.equal(!!back, !cutIt);
    if (!back) continue;
    assert.ok(back.full < mask.full);
    const xp = w.tally.xp;
    slash(w, back);
    assert.equal(w.tally.xp, xp, "nobody earns twice from the same one");
    assert.equal(w.spoils.length, 0);
    assert.equal(w.fallen.length, 0, "and nobody comes back twice");
  }
});

test("a shoal dives together after a warning, a constellation bites them all, and the last ones give up", () => {
  const shoal = (w, n = 7) => {
    const school = { tx: 0, ty: 5, x: 0, y: 6, t: 0, clock: 0, state: "drift", aim: 0 };
    return Array.from({ length: n }, (_, i) =>
      Object.assign(spawn(w, "fry", i * 0.3 - 1, 7, { school, tx: 0, ty: 5 }), { life: 1e5, full: 1e5 }),
    );
  };
  const w = quiet();
  const all = shoal(w);
  let warned = false;
  until(w, () => ((warned ||= w.zones.some((z) => z.by === all[0].id)), all.some((f) => f.rush)));
  assert.ok(warned);
  const w2 = quiet();
  const few = shoal(w2);
  run(w2, 1);
  w2.mode = "strike";
  wound(w2, few[0], 100, { how: "slash" });
  assert.ok(few.every((f) => f.life < f.full));
  assert.ok(few[1].life > few[0].life);
  w2.mode = "fight";
  for (const f of few.slice(SHOAL.min - 1)) wound(w2, f, 1e9, { how: "shot" });
  const orbs = run(w2, 12);
  assert.ok(few.slice(0, SHOAL.min - 1).every((f) => !f.rush));
  assert.ok(!orbs.some((e) => e.type === "rush"));
  assert.equal(w2.foes.filter((f) => f.kind === "fry").length, 0, "they leave by themselves");
});

test("an eel shows its way before it comes from below or from a side", () => {
  const from = new Set();
  const w = quiet();
  const f = spawn(w, "eel", 0, 11, { tx: 0, ty: 5 });
  Object.assign(f, { life: 1e6, full: 1e6 });
  for (let i = 0; i < 3; i++) {
    until(w, () => f.state === "lurk");
    assert.ok(f.away);
    const z = w.zones.find((o) => o.by === f.id);
    assert.ok(z && z.warn >= 1);
    assert.ok(Math.abs(f.x) > 7 || f.y < -10, "out of the field");
    from.add(f.y < -10 ? "below" : f.x < 0 ? "left" : "right");
    const [x, y] = [(z.x + z.x2) / 2, (z.y + z.y2) / 2];
    assert.ok(inZone(z, x, y));
    until(w, () => f.state === "rest");
    assert.ok(!f.away && Math.abs(f.x) < 4.5 && f.y > 0);
    const rest = w.t;
    until(w, () => f.state !== "rest");
    assert.ok(w.t - rest > 2, "it stays long enough to be hit");
  }
  assert.equal(from.size, 3);
});

test("two moored ones pull their rope where the ship is, and the one left alone goes mad", () => {
  const pair = (w) => {
    const [a, b] = [-2, 2].map((x) => spawn(w, "moored", x, 5, { tx: x, ty: 5 }));
    [a.mate, b.mate] = [b, a];
    return [a, b];
  };
  const w = quiet();
  const [a, b] = pair(w);
  a.life = b.life = a.full = b.full = 1e6;
  w.me.y = -4;
  const zone = () => w.zones.find((z) => z.rope);
  until(w, zone);
  assert.ok(inZone(zone(), w.me.x, w.me.y, 0.4), "right across the ship");
  assert.ok(!zone().live, "after a warning");
  until(w, () => zone()?.live);
  wound(w, a, 1e9, { how: "shot" });
  run(w, 0.2);
  assert.ok(b.raging && b.widow);
  for (const [wait, strong] of [
    [0.1, true],
    [TOGETHER + 0.5, false],
  ]) {
    const w2 = quiet();
    const [c, e] = pair(w2);
    slash(w2, c);
    assert.equal(w2.spoils.length, 0, "one spoil for two");
    run(w2, wait);
    slash(w2, e);
    assert.deepEqual(
      w2.spoils.map((s) => [s.kind, s.strong]),
      [["knot", strong]],
    );
  }
});

/** Plays a fight without danger, one enemy falling after the other, and counts who comes at each beat. */
function parade(fight) {
  const night = nightOf(fight);
  const w = newWorld({ seed: 3, fight, night, hero: heroOf(night, true) });
  const [seen, schools, beats] = [new Set(), new Set(), []];
  while (w.t < 200 && w.mode !== "won") {
    w.me.safe = 9;
    step(w, { dx: 0, dy: 0, hold: true });
    for (const f of w.foes) {
      if (!seen.has(f.id) && !f.raised) {
        seen.add(f.id);
        // A shoal is one arrival.
        if (!f.school || !schools.has(f.school)) (beats[w.beat.i] ??= []).push(f);
        if (f.school) schools.add(f.school);
      }
      if (f.t > 1.5 && !f.dead) wound(w, f, 1e7, { how: "burn" });
    }
    w.events.length = 0;
  }
  assert.equal(w.mode, "won", fight);
  return beats.map((b) => b.filter((f) => !f.boss && !f.limb && f.kind !== "soul").map((f) => f.kind));
}

test("masks and horned ones are one ordinary enemy in three, and each night brings somebody new, alone first", (t) => {
  const [count, met] = [{}, new Set()];
  const news = { bearer: 1, fry: 1, eel: 2, ferrier: 3, thief: 4, moored: 5 };
  const waves = Object.keys(FIGHTS).filter((f) => FIGHTS[f].beats.length > 1);
  const starts = {};
  for (const fight of waves) {
    const night = nightOf(fight);
    const beats = parade(fight);
    beats.forEach((kinds, i) => {
      // A horde is not an ordinary enemy: it is counted apart.
      for (const k of kinds) if (k !== "husk") count[k] = (count[k] ?? 0) + 1;
      for (const k of new Set(kinds)) {
        if (!news[k]) continue;
        assert.ok(night >= news[k], `${k} in ${fight}`);
        starts[k] ??= night;
        // On its first night the player chooses the road: wherever they go, it comes alone the first time.
        // The quay comes before everything: who was met there alone is known.
        if (night === news[k] && !met.has(`quay ${k}`) && !met.has(`${fight} ${k}`))
          assert.deepEqual([...new Set(kinds)], [k], `${fight}, beat ${i}`);
        met.add(`${fight} ${k}`);
      }
    });
  }
  assert.deepEqual(starts, news);
  const all = Object.values(count).reduce((a, b) => a + b, 0);
  const share = (k) => (100 * (count[k] ?? 0)) / all;
  const table = Object.keys(count).sort((a, b) => count[b] - count[a]);
  t.diagnostic(`${all} arrivals: ${table.map((k) => `${k} ${share(k).toFixed(1)} %`).join(", ")}`);
  assert.ok(share("mask") + share("horned") <= 35, `${share("mask") + share("horned")} %`);
  for (const k of Object.keys(news)) assert.ok(share(k) >= 2, `${k} is too rare: ${share(k)} %`);
});

test("nothing says that the last nights hold anything new", () => {
  const told = JSON.stringify([NIGHTS.slice(0, 5).map((n) => n.places), SPOILS]);
  for (const word of ["Maîtresse", "maîtresse", "La plume"]) assert.ok(!told.includes(word), word);
});
