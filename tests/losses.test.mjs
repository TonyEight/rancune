/** The price of Algol, and the nights that end without the player: what is taken, what comes back, what never closes. */
import test from "node:test";
import assert from "node:assert/strict";
import { decide, holds, placesOf } from "../src/js/fate.js";
import * as L from "../src/js/losses.js";
import { NIGHTS } from "../src/js/nights.js";
import { fall, newSave, repair } from "../src/js/save.js";
import { cast } from "../src/js/shots.js";
import { NAMES } from "../src/js/story.js";
import { FIGHTS } from "../src/js/fights.js";
import { newWorld, rally, step } from "../src/js/world.js";

const at = (night, more = {}) => Object.assign(newSave(), { started: true, night, hours: 5, step: "map", ...more });

test("she buys from the second night to the fourth, two memories to choose from, and one a night", () => {
  for (const [night, n] of [[1, 0], [2, 2], [3, 2], [4, 2], [5, 0], [6, 0], [7, 0]]) assert.equal(L.asked(at(night)).length, n, night); // prettier-ignore
  const s = at(2);
  L.sell(s, L.asked(s)[0]);
  assert.deepEqual(L.asked(s), []);
  s.night = 3;
  assert.ok(!L.asked(s).includes(Object.keys(s.sold)[0]));
});

test("the colours come back with the morning, the two others only in the false day or in front of a star", () => {
  const s = at(3, { sold: { colour: 3, suri: 2 } });
  assert.deepEqual(L.missing(s).sort(), ["colour", "suri"]);
  assert.deepEqual(L.redeemable(s), ["suri"]);
  s.night = 4;
  assert.deepEqual(L.missing(s), ["suri"]);
  s.night = 6;
  assert.deepEqual(L.missing(s), []);
  assert.ok(holds(s, "faceless"));
  s.night = 7;
  assert.deepEqual(L.missing(s), ["suri"]);
});

test("a star gives her rite or a memory, never both, and her pact is written either way", () => {
  const s = at(3, { sold: { suri: 2 } });
  const got = decide(s, "soothe", "suri");
  assert.deepEqual([s.sold, s.hero.rites, s.hero.pacts.mira], [{}, {}, "soothe"]);
  assert.ok(got.some((g) => g.kind === "back"));
});

test("she only comes by herself to whoever has not fallen tonight, and once", () => {
  const s = at(2);
  assert.ok(L.tempts(s));
  fall(s, newWorld({ seed: 1, fight: "tunnel", night: 2, hero: s.hero }));
  assert.ok(!L.tempts(s));
  assert.ok(!L.tempts(at(2, { tempted: 2 })));
});

test("the night never ends without him where the thread of the story goes through", () => {
  for (const where of Object.keys(L.LOST)) {
    const [n, id] = where.split(".");
    const p = NIGHTS[n - 1].places[id];
    assert.ok(p.fight && !p.main && !p.first && n > 1, where);
  }
  const all = NIGHTS.flatMap((n, i) => Object.entries(n.places).filter(([, p]) => i && p.fight && !p.main).map(([id]) => `${i + 1}.${id}`)); // prettier-ignore
  assert.deepEqual(Object.keys(L.LOST).sort(), all.sort());
  assert.ok(!L.canLeave(at(2), null));
});

test("a place lost is closed with its hours, and its scene can be read at a glance", () => {
  const s = at(2);
  L.letGo(s, "dam");
  assert.equal(s.hours, 4);
  assert.equal(placesOf(s).find((p) => p.id === "dam").state, "lost");
  assert.ok(!("2.dam" in s.done));
  assert.deepEqual(repair(JSON.parse(JSON.stringify(s))).lost, ["2.dam"]);
  for (const lines of [...Object.values(L.LOST), L.STARE])
    for (const [who, text] of lines) {
      assert.ok(who === null || NAMES[cast(who).name], who);
      assert.ok(text.length > 1 && text.length < 130, text);
    }
});

test("whoever pays stands up on the spot, with the closed sky at hand", () => {
  const w = newWorld({ seed: 2, fight: "antares", night: 2, hero: newSave().hero, depth: 2 });
  for (let i = 0; i < 400; i++) step(w, {});
  Object.assign(w, { mode: "over" });
  w.me.lives = 0;
  rally(w, L.LOAN);
  assert.deepEqual([w.mode, w.me.lives, w.depth, w.orbs.length], ["fight", 3, 3, 0]);
  step(w, { dark: true });
  assert.equal(w.realm?.degree, 3);
  assert.ok(FIGHTS.antares);
});

test("a damaged save never invents a memory or a lost place", () => {
  const s = repair({ shape: 6, started: true, night: 3, sold: { suri: 9, moon: 2, melody: 2 }, lost: ["2.tunnel", "1.quay", 4], lent: -2 });
  assert.deepEqual([s.sold, s.lost, s.lent], [{ melody: 2 }, ["2.tunnel"], 0]);
});
