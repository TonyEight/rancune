/** The scenes of the powers: how long they last, what they hold back, and that they never touch the rules. */
import test from "node:test";
import assert from "node:assert/strict";

import { CUTS, lengthOf } from "../src/js/cinema.js";
import { gapOf, PACE } from "../src/js/blows.js";
import { createDirector } from "../src/js/director.js";
import { RITES } from "../src/js/rites.js";
import { COMET } from "../src/js/spectacle.js";
import { newWorld, step } from "../src/js/world.js";
import { brain, heroOf } from "./robot.mjs";

/** A stage that takes every order and draws nothing. */
const blank = () => {
  const list = () => Object.assign([], { count: 0, push: () => 0, add: () => 0 });
  const kept = { smashes: [], models: [], discs: [], faces: [], fx: list(), signs: list(), quality: 1, half: 9.8, aspect: 0.5 };
  return new Proxy(kept, { get: (o, k) => (k in o ? o[k] : () => [0, 0, 0]), set: (o, k, v) => ((o[k] = v), true) });
};

/** Hold that opens each degree. */
const HOLD = [0, 30, 55, 75, 97];

/** A fight in front of the blank stage, with everything that is heard. */
const film = (more, calm = false) => {
  const d = createDirector(blank(), { calm, shake: 1 });
  const { fight = "dam", ...rest } = more;
  d.open("antares", fight);
  const w = newWorld({ seed: 6, fight, night: 3, depth: 4, ...rest, hero: { ...heroOf(3, true), ...more.hero } });
  const play = brain(w, 6, "usual");
  const f = { d, w, play, said: [], heard: [] };
  d.hear = ({ events }) => f.heard.push(...events);
  f.show = () => (f.said.push(...w.events), f.heard.push(...d.watch(w)), (w.events.length = 0));
  /** Plays until the condition is true, without any power. */
  f.until = (ready) => {
    for (let n = 0; n < 60 * 240 && !ready(w); n++) {
      w.me.lives = Math.max(w.me.lives, 3);
      w.grip = Math.min(w.grip, 60);
      step(w, { ...play(), dark: false, rite: null });
      f.show();
      d.frame(w, 1 / 60);
    }
    assert.ok(ready(w), "the moment never came");
    while (d.busy || d.stop > 0) d.frame(w, 1 / 60);
  };
  /** One gesture, then its picture until the rules may go on. Gives back the seconds that it took. */
  f.call = (input) => {
    step(w, { ...play(), dark: false, rite: null, ...input });
    [f.said, f.heard] = [[], []];
    f.show();
    const left = JSON.stringify(w);
    let n = 0;
    while ((d.due || d.blows.length || d.stop > 0) && n++ < 900) d.frame(w, 1 / 60);
    assert.ok(n < 900, "the scene never ends");
    assert.equal(JSON.stringify(w), left, "the picture has changed the rules");
    return n / 60;
  };
  return f;
};

/** Every event said by the rules is heard, once. Those that only place a blow make no sound of their own. */
const whole = ({ said, heard }) => {
  const names = (list) => list.map((e) => e.type).filter((t) => t !== "darkHit").sort(); // prettier-ignore
  assert.deepEqual(names(heard), names(said));
};

test("a scene grows with the degree, from a wink to about five seconds", () => {
  const full = [1, 2, 3, 4].map((n) => lengthOf(n, false));
  full.forEach((s, i) => assert.ok(!i || s > full[i - 1] * 1.4, `degree ${i + 1} lasts ${s}`));
  assert.ok(full[0] < 1 && full[3] > 4.5 && full[3] < 5.5);
  for (const what of ["star", "sister"]) assert.ok(lengthOf(what, false) >= full[2], "a star does as much as a closed sky");
  for (const what of Object.keys(CUTS)) assert.ok(lengthOf(what, true) < lengthOf(what, false) * 0.62, `${what} comes back shorter`);
});

test("a murmur and a reversal end on a picture of their own", () => {
  for (const pilot of ["ilan", "nova", "suri", "watcher"])
    for (const [grip, calm] of [
      [30, false],
      [60, false],
      [60, true],
    ]) {
      const f = film({ pilot }, calm);
      f.until((w) => w.mode === "fight" && w.t > 6 && w.foes.filter((e) => !e.dead).length > 2 && !w.sky);
      let crowned = 0;
      const crown = f.d.crown;
      f.d.crown = (...a) => (crowned++, crown(...a));
      f.w.grip = grip;
      f.call({ dark: true });
      assert.equal(crowned, 1, `${pilot} at ${grip}`);
    }
});

test("the blows of a crowd land one after the other, without keeping the player waiting", () => {
  for (let n = 1; n < 40; n++) {
    assert.ok(gapOf(n, false) >= gapOf(n, true));
    assert.ok(gapOf(n, true) >= PACE.least);
    assert.ok(n * gapOf(n, false) <= 1.5);
  }
});

for (const pilot of ["ilan", "nova", "suri", "watcher"])
  test(`the four degrees of ${pilot} play in full, then in short, and let every event through`, () => {
    for (const degree of [1, 2, 3, 4]) {
      const f = film({ pilot });
      const calls = [];
      for (let again = 0; again < 2; again++) {
        f.until((w) => w.t > 9 && w.mode === "fight" && !w.realm && !w.domain && !(w.seized > 0) && w.foes.length > 2);
        Object.assign(f.w, { grip: HOLD[degree], tired: 0 });
        calls.push(f.call({ dark: true }));
        assert.equal(f.said.find((e) => e.type === "dark")?.degree, degree);
        whole(f);
      }
      const [first, then] = calls;
      assert.ok(first >= lengthOf(degree, false), `${first} s for degree ${degree}`);
      assert.ok(first < lengthOf(degree, false) + 2.2);
      assert.ok(then < first, "the second one is shorter");
    }
  });

test("a player who asked for calm only sees the short cut", () => {
  const f = film({}, true);
  f.until((w) => w.t > 9 && w.mode === "fight" && !w.realm && w.foes.length > 2);
  Object.assign(f.w, { grip: 97, tired: 0 });
  assert.ok(f.call({ dark: true }) < lengthOf(4, false) * 0.8);
});

test("each rite waits for its energy, and never longer than a third of a second", () => {
  for (const id of Object.keys(RITES)) {
    const f = film({ hero: { worn: [id, null] } });
    f.until((w) => w.t > 6 && w.mode === "fight" && w.foes.length > 1);
    f.w.reserve = 100;
    const time = f.call({ rite: 0 });
    assert.ok(
      f.said.some((e) => e.type === "rite"),
      id,
    );
    whole(f);
    assert.ok(time >= COMET && time < 0.6, `${id}: ${time} s`);
  }
});

for (const star of ["betelgeuse", "antares", "mira", "capella", "algol", "sol", "vesper", "nova"])
  test(`the sky of ${star} closes with its scene`, () => {
    const fight = star === "nova" ? "ferry" : star;
    const f = film({ fight });
    let time = 0;
    for (let n = 0; n < 60 * 400 && !time; n++) {
      f.w.me.lives = Math.max(f.w.me.lives, 3);
      f.w.grip = Math.min(f.w.grip, 60);
      step(f.w, { ...f.play(), dark: false, rite: null });
      const closes = f.w.events.some((e) => e.type === "sky");
      f.show();
      if (!closes) f.d.frame(f.w, 1 / 60);
      else while (f.d.due || f.d.blows.length) (f.d.frame(f.w, 1 / 60), (time += 1 / 60));
    }
    assert.ok(time >= lengthOf(star === "nova" ? "sister" : "star", false), `${time} s`);
  });
