/** The last act of the stars: floors, ways, nerves, the crust that closes, and what the four pilots can do there. */
import test from "node:test";
import assert from "node:assert/strict";

import { GIANT, laneOf, WAYS } from "../src/js/giant.js";
import { PILOTS } from "../src/js/arms.js";
import { STARS } from "../src/js/stars.js";
import { newWorld, step, wound } from "../src/js/world.js";
import { brain, heroOf, nightOf } from "./robot.mjs";

/** A star that fills the sky, and the hand of a robot. */
/** The seven stars, without the bodies that go with them. */
const KINDS = Object.keys(STARS).filter((k) => STARS[k].acts);

const rise = (star, more = {}) => {
  const w = newWorld({ seed: 5, fight: star, night: nightOf(star), act: 2, hero: heroOf(nightOf(star), true), ...more });
  const act = brain(w, 5, "usual");
  const play = (until, limit = 90) => {
    const said = [];
    for (let n = 0; n < limit * 60 && !until(w); n++) {
      w.me.lives = Math.max(w.me.lives, 3);
      step(w, act());
      said.push(...w.events);
      w.events.length = 0;
    }
    return said;
  };
  play((w) => w.foes.some((f) => f.giant));
  return { w, play, star: w.foes.find((f) => f.giant) };
};

test("each star has her own way of filling the sky, in one sentence", () => {
  assert.deepEqual(Object.keys(WAYS).sort(), [...KINDS].sort());
  for (const [k, { text, at }] of Object.entries(WAYS)) {
    assert.ok(text.length < 70, `${k}: ${text.length} letters`);
    assert.ok(
      at.every((t) => t < GIANT.gate - GIANT.warn),
      `${k} attacks before the crust closes, not with it`,
    );
  }
});

test("nobody beats her without having climbed to her eye", () => {
  for (const kind of KINDS) {
    const { w, play, star } = rise(kind);
    wound(w, star, 1e7, { how: "blow" });
    assert.ok(!star.dead, `${kind} falls on the first floor`);
    const floors = play((w) => w.mode === "won", 200).filter((e) => e.type === "floor");
    assert.equal(w.mode, "won", kind);
    assert.equal(floors.length, GIANT.high.length - 1, kind);
  }
});

test("a struck nerve goes out, and comes back later", () => {
  const { w, play, star } = rise("betelgeuse");
  play((w) => w.events.length === 0 && star.nerves.some((f) => !f.shut && f.mark > 0 && !f.away) && w.mode === "strike", 60);
  const before = star.nerves.filter((f) => f.out > 0).length;
  play((w) => w.mode === "fight", 10);
  assert.ok(star.nerves.filter((f) => f.out > 0).length > before);
  assert.ok(star.nerves.every((f) => f.out <= GIANT.dark));
});

test("the crust closes on the narrow way only, after its announce", () => {
  const { w, play, star } = rise("sol");
  for (let n = 0; n < 3; n++) {
    play((w) => w.zones.some((z) => z.crust));
    const z = w.zones.find((z) => z.crust);
    assert.ok(Math.abs(z.x - laneOf(star.giant)) < 0.01);
    assert.ok(z.warn >= 1.2);
    // The wide way stays free: the ship always has somewhere to go.
    assert.ok(4.75 + Math.abs(z.x) - z.r > 2 * 1.5);
    play((w) => !w.zones.some((z) => z.crust));
  }
});

test("each lost limb leaves a wider way", () => {
  const whole = rise("capella").star.giant;
  const { star, play } = rise("capella", { lost: ["scale", "bridge"] });
  play(() => star.giant.n >= 0);
  assert.ok(star.giant.width > whole.width + GIANT.more);
});

test("the four pilots all reach the end, and never under a cloud of shots", () => {
  for (const pilot of Object.keys(PILOTS)) {
    const { w, play } = rise("antares", { pilot });
    let most = 0;
    play((w) => ((most = Math.max(most, w.orbs.length)), w.mode === "won"), 200);
    assert.equal(w.mode, "won", pilot);
    assert.ok(most <= GIANT.most + 16, `${pilot}: ${most} shots`);
  }
});
