/** The three acts of a fight: turns, hordes, breaths, chiefs, stars without limbs, accords and the frenzy. */
import test from "node:test";
import assert from "node:assert/strict";
import { ACCORD, ACCORDS, answering } from "../src/js/accords.js";
import { BARE } from "../src/js/bare.js";
import { CHIEFS } from "../src/js/chiefs.js";
import { actsOf, FIGHTS } from "../src/js/fights.js";
import { KINDS } from "../src/js/foes.js";
import { horde, PATHS } from "../src/js/horde.js";
import { LIMBS } from "../src/js/limbs.js";
import { NIGHTS } from "../src/js/nights.js";
import { RITES } from "../src/js/rites.js";
import { fall, newSave, repair, win } from "../src/js/save.js";
import { take } from "../src/js/spoils.js";
import { FIELD, settleDown, turnOver, TURNS } from "../src/js/turns.js";
import { newWorld, SPREE, spawn, step, wound } from "../src/js/world.js";

const REST = { dx: 0, dy: 0, hold: true };
const places = NIGHTS.flatMap((n, i) =>
  Object.entries(n.places)
    .filter(([, p]) => p.fight)
    .map(([id, p]) => [i + 1, id, p.fight]),
);

/** A field where nobody comes unless the test says so. */
const quiet = (more = {}) => {
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {}, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  w.me.safe = 1e9;
  return w;
};

/** Lets the fight go on and returns what happened. */
function run(w, seconds, input = REST, each = () => {}) {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60) && w.mode !== "won" && w.mode !== "over"; i++) {
    step(w, typeof input === "function" ? input(w) : input);
    each(w);
    seen.push(...w.events.map((e) => ({ ...e })));
    w.events.length = 0;
  }
  return seen;
}

/** Plays a whole fight with a hand that beats everything it sees. */
function through(w) {
  w.me.safe = 1e9;
  return run(w, 400, REST, () => {
    w.me.safe = 1e9;
    for (const f of w.foes) if (!f.away && !f.dead && f.t > 1 && !f.limb) wound(w, f, 1e7, { how: "burn" });
  });
}

test("every place is played in three acts, turns over once, and breathes twice", () => {
  for (const [night, id, fight] of places) {
    assert.equal(actsOf(FIGHTS[fight]), 3, id);
    assert.ok(TURNS[fight], `${id} has its own turn`);
    const seen = through(newWorld({ seed: 2, fight, night, hero: {} }));
    const all = (type) => seen.filter((e) => e.type === type);
    assert.equal(all("won").length, 1, id);
    assert.deepEqual(
      all("act").map((e) => e.act),
      [1, 2],
      id,
    );
    assert.equal(all("breath").length, 2, id);
    assert.ok(all("turn").length >= 1 && all("turn").every((e) => e.id === fight), id);
    assert.ok(all("horde").length >= 1, `${id} has a horde to mow`);
  }
  assert.equal(new Set(Object.values(TURNS).map((t) => t.name)).size, Object.keys(TURNS).length);
});

test("each turn really changes the field or the hand, then leaves everything as it was", () => {
  for (const id of Object.keys(TURNS)) {
    const w = quiet();
    turnOver(w, id);
    let changed = false;
    run(w, 14, REST, () => {
      changed ||=
        w.zones.length > 0 ||
        w.wind.some((v) => Math.abs(v) > 0.5) ||
        w.dark > 0.5 ||
        w.mute ||
        w.tempo !== 1 ||
        w.orbs.length > 0 ||
        w.foes.length > 0 ||
        Object.keys(FIELD).some((k) => Math.abs(w.edge[k] - FIELD[k]) > 0.5);
    });
    assert.ok(changed, id);
    settleDown(w);
    run(w, 3);
    assert.deepEqual([w.turn, w.edge, w.wind, w.dark, w.mute, w.tempo], [null, { ...FIELD }, [0, 0], 0, false, 1], id);
  }
});

test("the dangers of a turn are announced for a second, or nearly", () => {
  for (const id of Object.keys(TURNS)) {
    const w = quiet();
    turnOver(w, id);
    run(w, 12, REST, () => {
      for (const z of w.zones) assert.ok(z.warn >= 0.9, `${id}: ${z.warn} s`);
    });
  }
});

test("a constellation in a horde takes the neighbours with it, a needle does not", () => {
  const pair = (how) => {
    const w = quiet();
    horde("rain", 12)(w);
    const [a, b, c] = w.foes;
    for (const f of [a, b, c]) f.away = false;
    [a.x, a.y, b.x, b.y, c.x, c.y] = [0, 3, 1, 3, 4, -3];
    wound(w, a, 1e5, { how });
    return [!!b.dead, !!c.dead, w.tally.reaped];
  };
  assert.deepEqual(pair("slash"), [true, false, 2]);
  assert.equal(pair("shot")[0], false);
});

test("every way of a horde crosses the field and leaves it", () => {
  for (const path of Object.keys(PATHS)) {
    const w = quiet();
    horde(path, 20)(w);
    w.build.damage = 0;
    let most = 0;
    run(w, 40, REST, () => (most = Math.max(most, w.foes.filter((f) => !f.away && Math.abs(f.y) < 9 && Math.abs(f.x) < 5.5).length)));
    assert.ok(most >= 5, `${path}: ${most} at once`);
    assert.equal(w.foes.length, 0, path);
  }
});

test("the life of a breath goes to whoever fetches it, and becomes a veil for the unhurt", () => {
  for (const [lives, veil] of [
    [2, 0],
    [null, 1],
  ]) {
    const w = quiet();
    if (lives) w.me.lives = lives;
    w.gift = { x: w.me.x, y: w.me.y + 0.4, t: 0 };
    const seen = run(w, 0.5);
    assert.ok(seen.some((e) => e.type === "gift"));
    assert.deepEqual([w.me.lives, w.me.veil, w.gift], [lives ? lives + 1 : w.me.max, veil, null]);
  }
  const w = quiet();
  w.gift = { x: 4, y: 5, t: 0 };
  run(w, 12);
  assert.equal(w.gift, null, "it does not wait for ever");
});

test("a defeat gives back the act that was reached, and the limbs already cut", () => {
  const s = newSave();
  const w = newWorld({ seed: 1, fight: "market", night: 1, hero: s.hero, act: 1 });
  assert.equal(w.act, 1);
  run(w, 1.5);
  assert.equal(FIGHTS.market.beats[Math.max(0, w.beat.i)].act, 1);
  fall(s, w);
  assert.deepEqual(s.again, { where: "1.market", act: 1, lost: [] });
  assert.deepEqual(repair(JSON.parse(JSON.stringify(s))).again, s.again);
  win(s, w, "market");
  assert.equal(s.again, null);
  const star = newWorld({ seed: 1, fight: "betelgeuse", night: 1, hero: s.hero, act: 1, lost: [0, 2] });
  run(star, 3);
  assert.deepEqual(star.foes.find((f) => f.star).lost, [0, 2]);
  // Taken back without any limb, she can still be hurt.
  const bare = newWorld({ seed: 1, fight: "betelgeuse", night: 1, hero: s.hero, act: 1, lost: LIMBS.betelgeuse });
  run(bare, 5);
  const her = bare.foes.find((f) => f.star);
  const life = her.life;
  her.away = false;
  wound(bare, her, 50);
  assert.ok(her.life < life && !her.shut, "her eye is open");
  const fresh = newSave();
  fall(fresh, newWorld({ seed: 1, fight: "market", night: 1, hero: fresh.hero }));
  assert.equal(fresh.again, null, "the first act starts from the beginning");
});

test("a chief is a known enemy, tougher, with one more attack and a name of its own", () => {
  const led = Object.values(FIGHTS).flatMap((f) => f.beats.map((b) => b.chief).filter(Boolean));
  for (const [kind, c] of Object.entries(CHIEFS)) {
    assert.ok(KINDS[kind], kind);
    assert.ok(c.title && c.over && c.more, kind);
  }
  assert.ok(led.length === 0 || led.every((k) => CHIEFS[k]));
  const w = newWorld({ seed: 1, fight: "market", night: 1, hero: {}, act: 2 });
  const seen = through(w);
  const boss = seen.find((e) => e.type === "boss");
  assert.equal(boss.title, CHIEFS.lantern.title);
  assert.ok(boss.chief);
});

test("a star without limbs fights in a way that nobody had seen", () => {
  assert.deepEqual(Object.keys(BARE).sort(), Object.keys(LIMBS).sort());
  for (const star of Object.keys(LIMBS)) {
    const w = quiet({ fight: star });
    w.me.y = -7;
    const s = spawn(w, star, 0, 5);
    s.life = s.full = 1e6;
    run(w, 2);
    for (const m of [...s.limbs]) wound(w, m, 1e5, { how: "slash" });
    const seen = run(w, 12);
    assert.equal(seen.filter((e) => e.type === "naked").length, 1, star);
    assert.ok(s.bare, star);
  }
});

test("plates only break under a riposte", () => {
  const w = quiet();
  const f = spawn(w, "bearer", 0, 4, { tx: 0, ty: 4 });
  Object.assign(f, { elite: "clad", life: 1000, full: 1000, guard: false });
  wound(w, f, 100);
  assert.equal(Math.round(1000 - f.life), 30);
  f.bare = true;
  wound(w, f, 100);
  assert.equal(Math.round(1000 - f.life), 130);
});

test("two powers of the same colour answer each other", () => {
  assert.deepEqual(
    [...new Set(Object.values(RITES).map((r) => r.hue))].filter((h) => !ACCORDS[h]),
    [],
  );
  const w = quiet({ hero: { rites: { sting: 1 }, worn: ["sting", null] } });
  const { hue } = RITES.sting;
  assert.equal(answering(w, "sting").found, false);
  const spoil = { jade: "hush", pale: "ink", gold: "wick", violet: "knot", bone: "bone" }[hue];
  take(w, { kind: spoil, x: 0, y: 0 });
  assert.ok(answering(w, "sting").found);
  w.charge = 100;
  const left = w.boons[spoil];
  spawn(w, "mask", 0, 5, { tx: 0, ty: 5 });
  const seen = run(w, 0.05, { ...REST, rite: 0 });
  assert.ok(seen.some((e) => e.type === "accord" && e.hue === hue));
  assert.ok(w.boons[spoil] > left + ACCORD.lasts - 0.5, "the effect lasts longer");
});

test("a long run carries the hand away, one step at a time", () => {
  const w = quiet();
  const seen = [];
  for (let i = 0; i < SPREE[2]; i++) {
    const f = spawn(w, "mask", 0, 4);
    wound(w, f, 1e5);
    seen.push(...run(w, 1 / 60).filter((e) => e.type === "spree"));
  }
  assert.deepEqual(
    seen.map((e) => e.step),
    [1, 2, 3],
  );
  assert.equal(w.spree, 3);
});
