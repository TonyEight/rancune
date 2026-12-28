/** Four pilots, four weapons, their forms, the room between enemies, and what the last copy of a reinforcement does. */
import test from "node:test";
import assert from "node:assert/strict";
import { ARM_HUE } from "../src/js/armory.js";
import { EVOLVES, FORMS, PILOTS } from "../src/js/arms.js";
import { counter } from "../src/js/counter.js";
import { spread } from "../src/js/crowd.js";
import { NIGHTS } from "../src/js/nights.js";
import { newSave } from "../src/js/save.js";
import { COATS } from "../src/js/ships.js";
import { take } from "../src/js/spoils.js";
import { SURGE, swell, trailed, landed } from "../src/js/surges.js";
import * as S from "../src/js/survival.js";
import { hurt, newWorld, orb, orbless, relive, spawn, step, STEP, wound } from "../src/js/world.js";
import { survive } from "./endless.mjs";

/** An empty sky with one ship. perks: complete reinforcements. */
function sky({ pilot = "ilan", forms = [], perks = [], worn = [], more = {} } = {}) {
  const w = newWorld({
    seed: 4,
    fight: "trial",
    night: 1,
    hero: { worn, rites: Object.fromEntries(worn.map((k) => [k, 1])) },
    pilot,
    forms,
    boost: (b) => perks.forEach((k) => b.surge.add(k)),
    script: { beats: [{ go() {} }], acts: 1 },
    ...more,
  });
  // No wave ever comes, and the fight does not end.
  Object.assign(w.beat, { i: 0, t: 0, wait: 1e9 });
  w.foes = [];
  w.orbs = [];
  w.me.safe = 0;
  return w;
}

/** An enemy that stays where it is and does nothing. */
const still = (w, x, y, life = 1e5, kind = "mask") => {
  const f = spawn(w, kind, x, y, { tx: x, ty: y, pace: 1e6, stay: 1e6 });
  return Object.assign(f, { life, full: life, x, y });
};

/** Plays some seconds, with the thumb down. */
function hold(w, seconds, move = () => ({})) {
  const heard = [];
  for (let t = 0; t < seconds; t += STEP) {
    step(w, { dx: 0, dy: 0, hold: true, press: false, ...move(t) });
    heard.push(...w.events);
    w.events.length = 0;
  }
  return heard;
}

test("two enemies one over the other move apart, and nobody stays in front of a star", () => {
  const w = sky();
  const [a, b] = [still(w, 0, 4), still(w, 0, 4)];
  const star = still(w, 0, 6, 1e5);
  Object.assign(star, { boss: true, size: 2 });
  for (let i = 0; i < 240; i++) spread(w, STEP);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.size + b.size, "still one over the other");
  for (const f of [a, b]) assert.ok(Math.hypot(f.x - star.x, f.y - star.y) > star.size + f.size * 0.9, "in front of the star");
});

test("the last one of a wave comes down within reach of a short weapon", () => {
  const w = newWorld({ seed: 3, fight: "market", night: 1, script: { beats: [], acts: 1 } });
  w.foes.length = 0;
  const last = spawn(w, "lantern", 0, 7.7);
  Object.assign(last, { tx: 0, ty: 7.7 });
  for (let i = 0; i < 60 * 8; i++) spread(w, STEP);
  assert.ok(last.ty < 3.7 && last.ty > 3, `its place is at ${last.ty}`);
});

test("whoever charges keeps its way", () => {
  const w = sky();
  const [a] = [still(w, 0, 4), still(w, 0.1, 4)];
  a.rush = true;
  for (let i = 0; i < 60; i++) spread(w, STEP);
  assert.deepEqual([a.x, a.y], [0, 4]);
});

test("every weapon wounds and marks by itself, with the thumb down", () => {
  for (const pilot of Object.keys(PILOTS)) {
    const w = sky({ pilot });
    Object.assign(w.me, { x: 0, y: -3 });
    const f = still(w, 0, pilot === "nova" ? -1.2 : 2);
    hold(w, 3);
    assert.ok(f.life < 1e5, `${pilot} does not wound`);
    assert.ok(f.mark > 0, `${pilot} does not mark`);
  }
});

test("the blade cuts shots and strikes nobody far away, the beam burns shots in its light", () => {
  const w = sky({ pilot: "nova" });
  const f = still(w, 0, 5);
  Object.assign(w.me, { x: 0, y: -4 });
  for (let i = 0; i < 6; i++) orb(w, (i - 2.5) * 0.3, -2, -Math.PI / 2, 2);
  hold(w, 0.6);
  assert.ok(w.tally.cuts > 0);
  assert.equal(f.life, 1e5);
  const v = sky({ pilot: "watcher" });
  Object.assign(v.me, { x: 0, y: -5 });
  v.arm.clock = 0.98;
  hold(v, 0.1);
  orb(v, 0, 3, -Math.PI / 2, 0.1);
  hold(v, 0.2);
  assert.ok(v.tally.cuts > 0);
});

test("the beam leaves at a fixed pace, whatever is in front, and three beats announce it", () => {
  const times = (empty) => {
    const w = sky({ pilot: "watcher" });
    if (!empty) still(w, 0, 3);
    const out = [];
    let beats = 0;
    for (let t = 0; t < 8; t += STEP) {
      step(w, { dx: 0, dy: 0, hold: true, press: false });
      for (const e of w.events) {
        if (e.type === "climb") beats++;
        if (e.type === "beam") (out.push(Math.round(w.t * 100)), assert.equal(beats, 3), (beats = 0));
      }
      w.events.length = 0;
    }
    return out;
  };
  const [alone, facing] = [times(true), times(false)];
  assert.ok(alone.length >= 3);
  assert.deepEqual(alone, facing);
});

test("the thread stays hooked to the last one touched and cuts what the ship makes it sweep", () => {
  const w = sky({ pilot: "suri" });
  Object.assign(w.me, { x: 0, y: -4 });
  const far = still(w, 0, 5);
  hold(w, 1);
  assert.equal(w.arm.held[0]?.f, far);
  // Off the way of the darts: only the thread can reach it.
  const aside = still(w, 1.6, 0.8);
  hold(w, 2, (t) => ({ dx: t < 1 ? 0.06 : -0.06 }));
  assert.ok(aside.life < 1e5);
});

test("each form changes the way the weapon goes", () => {
  /** What can be seen of a weapon after some seconds. */
  const trace = (pilot, forms) => {
    const w = sky({ pilot, forms });
    Object.assign(w.me, { x: 0, y: -3 });
    [
      [0, -1],
      [-2.4, 1],
      [-0.4, 4],
    ].forEach(([x, y]) => still(w, x, y));
    const seen = [];
    for (let t = 0; t < 3; t += STEP) {
      if (Math.round(t / STEP) % 40 === 0) orb(w, w.me.x + 0.3, w.me.y + 1.5, -Math.PI / 2, 1);
      step(w, { dx: Math.sin(t * 3) * 0.09, dy: 0, hold: true, press: false });
      w.me.safe = 1;
      seen.push(
        w.shots.map((s) => [s.x.toFixed(1), s.y.toFixed(1)]).join(),
        JSON.stringify(w.arm.rays),
        w.arm.swing?.reach,
        w.arm.swing?.half,
        w.burns.length,
      );
      w.events.length = 0;
    }
    return seen.join("|");
  };
  for (const [pilot, { arm }] of Object.entries(PILOTS)) {
    const plain = trace(pilot, []);
    const all = FORMS[arm].flatMap((two) => Object.keys(two)).map((id) => trace(pilot, [id]));
    all.forEach((t, i) => assert.notEqual(t, plain, `${arm} ${i}`));
    assert.equal(new Set(all).size, 4, `${arm}: two forms look the same`);
  }
});

test("an evolution is asked after waves 3 and 10, and a form of another weapon is refused", () => {
  const run = S.newRun(3, "fair", { worn: [], set: [], pilot: "nova" });
  assert.deepEqual(EVOLVES, [3, 10]);
  for (run.wave = 1; run.wave < 3; run.wave++) assert.equal(S.evolving(run), null);
  assert.equal(S.evolving(run), 0);
  assert.equal(S.evolve(run, "fan"), false);
  assert.equal(S.evolve(run, "scythe"), true);
  assert.equal(S.evolving(run), null);
  run.wave = 10;
  assert.equal(S.evolving(run), 1);
});

test("in the story the needles evolve after the first and the third star, even in a game already further", () => {
  const s = newSave();
  s.started = true;
  assert.equal(S.ripe(s), null);
  s.night = s.best.night = 4;
  assert.equal(S.ripe(s), 0);
  s.hero.forms[0] = "fan";
  assert.equal(S.ripe(s), 1);
  s.hero.forms[1] = "bounce";
  assert.equal(S.ripe(s), null);
});

test("a pilot is only offered once met in the story", () => {
  const s = newSave();
  s.started = true;
  s.best.night = 2;
  assert.ok(S.pilotsOf(s).includes("ilan"));
  assert.ok(!S.pilotsOf(s).includes("watcher"));
  s.night = s.best.night = NIGHTS.length;
  for (const [i, n] of NIGHTS.entries()) for (const [id, p] of Object.entries(n.places)) if (p.fight) s.done[`${i + 1}.${id}`] = 0;
  assert.deepEqual(S.pilotsOf(s).sort(), Object.keys(PILOTS).sort());
});

test("no weapon and no paint wears the red of the enemy shots", () => {
  for (const hue of Object.values(ARM_HUE)) assert.ok(!["red", 0].includes(hue));
  for (const [k, { look }] of Object.entries(COATS)) {
    const [r, g, b] = JSON.stringify(look)
      .match(/-?[\d.]+/g)
      .map(Number);
    assert.ok(!(r > 0.45 && g < 0.2 && b < 0.2), k);
  }
});

/** Each complete reinforcement, and the proof that it does what its card says. */
const SURGES = {
  point() {
    const w = sky({ perks: ["point"] });
    const f = still(w, 0, 3, 100);
    const near = still(w, 1.2, 3, 1000);
    wound(w, f, 80);
    assert.ok(f.dead);
    assert.ok(near.life < 1000);
  },
  rate() {
    const w = sky({ perks: ["rate"] });
    w.combo = 14;
    wound(w, still(w, 0, 3, 1), 5);
    assert.equal(w.rush, SURGE.rush.last);
  },
  twins() {
    const w = sky({ perks: ["twins"] });
    w.me.x = 3;
    const other = still(w, -3, 4);
    hold(w, 1);
    assert.ok(other.life < 1e5);
  },
  life() {
    const w = sky({ perks: ["life"] });
    w.me.lives = 1;
    hurt(w, 0, 0);
    assert.equal(w.mode, "fight");
    assert.equal(w.me.lives, SURGE.rise.lives);
    Object.assign(w.me, { lives: 1, safe: 0 });
    hurt(w, 0, 0);
    assert.equal(w.mode, "over");
  },
  scythe() {
    const w = sky({ perks: ["scythe"] });
    const near = still(w, 1, 3);
    wound(w, still(w, 0, 3, 1), 5);
    assert.ok(near.life < 1e5);
  },
  tide() {
    const w = sky({ perks: ["tide"] });
    still(w, 0, 4);
    orb(w, 4, 6, 0, 0);
    Object.assign(w, { charge: 100, tide: 0 });
    swell(w, STEP);
    assert.equal(w.orbs.length, 0);
  },
  voice() {
    const w = sky({ perks: ["voice"], worn: ["swarm"] });
    still(w, 0, 3);
    w.charge = 100;
    const heard = hold(w, 2, (t) => (t < STEP / 2 ? { rite: 0 } : {}));
    assert.equal(heard.filter((e) => e.type === "surge" && e.id === "voice").length, 1);
  },
  haste() {
    const w = sky({ perks: ["haste"], worn: ["swarm"] });
    const f = spawn(w, "horned", 0, 3, { tx: 0, ty: 3, life: 1e5 });
    w.rites[0].wait = 9;
    Object.assign(f, { x: 0, y: 3, state: "aim", clock: 0 });
    for (let i = 0; i < 400 && w.rites[0].wait > 0; i++) {
      step(w, { dx: 0, dy: 0, hold: true, press: false });
      Object.assign(w.me, { safe: 2 });
      w.rites[0].wait = Math.max(w.rites[0].wait, 5);
      if (counter(w, f)) break;
    }
    assert.equal(w.rites[0].wait, 0);
    assert.equal(w.free, true);
  },
  prow() {
    const w = sky({ perks: ["prow"] });
    const f = still(w, 0, 0);
    trailed(w, [0, -3], [0, 3]);
    w.mute = true;
    hold(w, 0.5);
    assert.ok(f.life < 1e5);
    assert.equal(sky().burns.length, 0);
  },
  burst() {
    const w = sky({ perks: ["burst"] });
    const both = [-2, 2].map((x) => Object.assign(spawn(w, "horned", x, 3, { tx: x, ty: 3, life: 1e5 }), { x, y: 3 }));
    let done = false;
    for (let i = 0; i < 900 && !done; i++) {
      step(w, { dx: 0, dy: 0, hold: true, press: false });
      w.me.safe = 2;
      w.events.length = 0;
      done = counter(w, both[0]);
    }
    assert.ok(done);
    assert.ok(both.every((f) => f.open > 0));
  },
  echo() {
    const w = sky({ perks: ["echo"] });
    landed(w, [[-2, 2], [2, 2], [0, 4]], 3); // prettier-ignore
    assert.equal(w.burns.length, 3);
  },
  atlas() {
    const w = sky({ perks: ["atlas"] });
    const f = still(w, 3, 5);
    landed(w, [[0, 0], [1, 1]], 6); // prettier-ignore
    assert.equal(f.life, 1e5);
    landed(w, [[0, 0], [1, 1]], 7); // prettier-ignore
    assert.ok(f.life < 1e5);
  },
  lead() {
    const w = sky({ perks: ["lead"] });
    w.mute = true;
    orb(w, w.me.x + 0.75, w.me.y + 3, -Math.PI / 2, 5);
    const before = w.embers.length + w.tally.embers;
    let most = 0;
    for (let i = 0; i < 90; i++) {
      step(w, { dx: 0, dy: 0, hold: true, press: false });
      most = Math.max(most, w.embers.length + w.tally.embers);
    }
    assert.ok(most > before);
    assert.equal(w.tally.hurt, 0);
  },
  thirst() {
    const w = sky({ perks: ["thirst"] });
    w.before = 59;
    wound(w, still(w, 0, 3, 1), 5);
    assert.equal(w.me.veil, 1);
  },
  pockets() {
    const count = (perks) => {
      const w = sky({ perks });
      take(w, { kind: "scale", x: 0, y: 0 });
      return w.events.filter((e) => e.type === "spoil").length;
    };
    assert.equal(count([]), 1);
    assert.equal(count(["pockets"]), 2);
  },
  brazier() {
    const w = sky({ perks: ["brazier"] });
    w.mute = true;
    w.embers.push({ x: w.me.x, y: w.me.y, vx: 0, vy: 0, t: 1 });
    hold(w, 0.3);
    assert.ok(w.shots.some((s) => s.sent));
  },
  leash() {
    const lasts = (perks) => {
      const w = sky({ perks });
      w.grip = 100;
      for (let i = 0; i < 5; i++) step(w, { dx: 0, dy: 0, hold: true, press: false });
      const [from, lives] = [w.seized, w.me.lives];
      for (let i = 0; i < 1800 && w.seized > 0; i++) step(w, { dx: 0, dy: 0, hold: true, press: false });
      return [from, lives - w.me.lives];
    };
    const [[short, cost], [long, free]] = [lasts([]), lasts(["leash"])];
    assert.ok(long > short * 1.5 && short > 0);
    assert.deepEqual([cost, free], [1, 0]);
  },
  shell() {
    const w = sky({ perks: ["shell"] });
    w.me.veil = 1;
    orb(w, w.me.x + 1, w.me.y + 1, 0, 0);
    hurt(w, w.me.x, w.me.y);
    assert.equal(w.orbs.length, 0);
    assert.ok(w.shots.some((s) => s.sent));
  },
};
for (const id of Object.keys(S.PERKS))
  test(`the last copy of ${id} changes the way to play, and its card says how`, () => {
    assert.ok(S.PERKS[id].last.length > 20);
    assert.ok(S.fullAt(id) <= 3);
    SURGES[id]();
  });

test("past wave 25 nothing heals any more, and a star adds attacks instead of life", () => {
  const w = sky();
  w.me.lives = 1;
  assert.equal(relive(w), true);
  w.dry = true;
  assert.equal(relive(w), false);
  const s = newSave();
  Object.assign(s, { started: true, night: 4 });
  s.best.night = 4;
  s.done["1.quay"] = 0;
  const at = (wave) => {
    const run = { ...S.newRun(8, "fair", { worn: [], set: [], pilot: "ilan" }), wave };
    const world = S.worldOf(run, s);
    const life = () => {
      for (let i = 0; i < 6000 && !world.foes.some((f) => f.star); i++) step(world, { dx: 0, dy: 0, hold: false, press: false });
      return world.foes.find((f) => f.star).full;
    };
    return { life: life(), late: world.survival.late, dry: world.dry, offer: S.offers(run) };
  };
  const [a, b] = [at(25), at(40)];
  assert.deepEqual([a.dry, a.late], [false, 0]);
  assert.deepEqual([b.dry, b.late], [true, 3]);
  // Stars differ from one wave to the other: none may be harder than twice the other.
  assert.ok(b.life < a.life * 2);
  for (let wave = 25; wave < 60; wave++)
    for (const k of S.offers({ ...S.newRun(wave, "fair", { worn: [], set: [] }), wave }))
      assert.ok(!["life", "thirst", "shell"].includes(k));
});

test("each pilot goes through the first waves without a dead end", () => {
  for (const pilot of Object.keys(PILOTS)) {
    const { run, stuck } = survive(3, "clumsy", "fair", undefined, pilot);
    assert.equal(stuck, false, pilot);
    assert.ok(run.wave >= 3, `${pilot} falls at wave ${run.wave}`);
  }
});

test("shots taken out of the sky are counted", () => {
  const w = sky();
  orb(w, 0, 0, 0, 0);
  orb(w, 3, 0, 0, 0);
  assert.equal(
    orbless(w, (o) => o.x < 1),
    1,
  );
});
