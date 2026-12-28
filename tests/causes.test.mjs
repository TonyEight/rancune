/** A fall always teaches something: every attack of the game has a name and an answer, in one line. */
import assert from "node:assert/strict";
import test from "node:test";
import { ATTACKS, lineOf, nameOf } from "../src/js/causes.js";
import { FIGHTS } from "../src/js/fights.js";
import { newWorld, step } from "../src/js/world.js";
import { brain, heroOf, nightOf } from "./robot.mjs";

/** Everything that was sent at the ship in a fight, with the bodies that were met. */
function sent(fight, seed) {
  const night = nightOf(fight);
  const w = newWorld({ seed, fight, night, hero: heroOf(night) });
  const act = brain(w, seed, "usual");
  const [keys, kinds] = [new Set(), new Map()];
  while (w.t < 200 && w.mode !== "won") {
    w.me.lives = 99;
    step(w, act());
    w.events.length = 0;
    for (const o of w.orbs) keys.add(o.from);
    for (const z of w.zones) keys.add(z.from);
    for (const f of w.foes) kinds.set(f.kind, f);
  }
  return { keys, kinds };
}

/** Fights shared between four tests, so that they run side by side. */
const PARTS = 4;
for (let part = 0; part < PARTS; part++)
  test(`every attack has a name and an answer (${part + 1} of ${PARTS})`, { concurrency: true }, () => {
    for (const fight of Object.keys(FIGHTS).filter((_, i) => i % PARTS === part)) {
      const { keys, kinds } = sent(fight, 1);
      for (const key of keys) assert.ok(key && lineOf(key), `${fight}: nothing says what "${key}" is`);
      for (const [kind, f] of kinds) {
        if (["soul", "husk"].includes(kind)) continue;
        const [name] = nameOf({ key: kind, how: "shock", kind, star: !!f.star });
        assert.doesNotMatch(name, /^Un coup venu/, `${fight}: touching "${kind}" has no name`);
      }
    }
  });

test("a name is short and an answer holds in one line", () => {
  for (const [key, [name, answer]] of Object.entries(ATTACKS)) {
    assert.ok(name.length <= 34, `${key}: ${name}`);
    assert.ok(answer.length >= 25 && answer.length <= 100, `${key}: ${answer.length} characters`);
    assert.match(answer, /[.]$/, key);
  }
});

test("the last blow stays in the air, and says who gave it", () => {
  const w = newWorld({ seed: 3, fight: "quay", night: 1, hero: heroOf(1), lives: 1 });
  while (w.mode !== "over" && w.t < 200) step(w, { x: w.me.x, y: w.me.y, down: true });
  assert.equal(w.mode, "over");
  assert.ok(nameOf(w.fatal)[1]);
  if (w.fatal.how === "shot") assert.ok(w.orbs.some((o) => o.x === w.fatal.x && o.y === w.fatal.y));
});
