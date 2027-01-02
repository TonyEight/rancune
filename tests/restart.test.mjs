/** Starting again loses nothing: the story in progress waits, and everything that is not the story stays. */
import test from "node:test";
import assert from "node:assert/strict";
import { agenda, answer, CALLS } from "../src/js/calls.js";
import { apply, encounter, leavePlace, openNight, placesOf } from "../src/js/fate.js";
import { nightAt } from "../src/js/nights.js";
import { KEPT, restart, takeBack, treasures } from "../src/js/reopen.js";
import { newSave, repair } from "../src/js/save.js";
import { met } from "../src/js/survival.js";

/** A player in the middle of the fourth night, who has played everything. */
function veteran() {
  const save = Object.assign(newSave(), { started: true, told: 4, tale: 11, night: 1 });
  openNight(save);
  Object.assign(save, { night: 4, done: { "1.quay": 0, "1.market": 0, "2.tower": 1 }, flags: ["josue"], ashes: 320 });
  save.hero.rites = { swarm: 1, suture: 1 };
  save.hero.owned = ["tooth"];
  Object.assign(save.hero, { level: 9 });
  save.time.story = 4000;
  openNight(save);
  Object.assign(save, { step: "map", hours: 2 });
  save.done["4.radio"] = 0;
  save.survival.best = { fair: { wave: 25, at: 1 } };
  Object.assign(save.best, { night: 4, kills: 812 });
  save.settings.pace = 2;
  save.ranks = { "1.quay": "A" };
  save.feats = [];
  save.shelf = [
    {
      end: "pay",
      cycle: 1,
      night: 7,
      done: { "3.ferry": 0 },
      trips: {},
      lost: [],
      missed: [],
      pacts: {},
      known: [],
      level: "fair",
      time: 9,
      tale: 3,
    },
  ];
  return save;
}

/** What a new start must not touch. */
const kept = ({ survival, best, settings, shelf, endings, ranks, feats, crossing, daily }) =>
  structuredClone({ survival, best, settings, shelf, endings, ranks, feats, crossing, daily });

test("the night starts again as it opened, and the one in progress waits whole", () => {
  const save = veteran();
  const [rest, was] = [kept(save), structuredClone({ done: save.done, hours: save.hours, hero: save.hero })];
  assert.ok(restart(save, "night", 99, newSave()));
  assert.equal(save.night, 4);
  assert.equal(save.hours, nightAt(4).hours);
  assert.equal(save.step, "opening");
  assert.ok(!("4.radio" in save.done) && "2.tower" in save.done);
  assert.deepEqual(kept(save), rest);
  // Written and read again by the browser, then taken back.
  const back = repair(JSON.parse(JSON.stringify(save)));
  assert.equal(back.waiting.length, 1);
  assert.ok(takeBack(back, 0));
  assert.deepEqual({ done: back.done, hours: back.hours }, { done: was.done, hours: was.hours });
  assert.equal(back.hero.level, was.hero.level);
  assert.equal(back.tale, 11);
});

test("the story starts again from the gate, and survival keeps every power, place and record", () => {
  const save = veteran();
  const [rest, seen, owned] = [kept(save), met(save), treasures(save)];
  assert.ok(restart(save, "story", 99, newSave()));
  assert.deepEqual([save.night, save.done, save.told, save.hero.level, save.time.story], [1, {}, 0, 1, 0]);
  assert.deepEqual(kept(save), rest);
  for (const one of [save, repair(JSON.parse(JSON.stringify(save)))]) {
    assert.deepEqual(met(one).places.sort(), seen.places.sort());
    assert.deepEqual(met(one).stars, seen.stars);
    assert.deepEqual(treasures(one).rites.sort(), owned.rites.sort());
    assert.deepEqual(treasures(one).owned, owned.owned);
  }
  // The new story can wait in turn, while the first one goes on.
  save.done["1.quay"] = 2;
  assert.ok(takeBack(save, 0));
  assert.deepEqual([save.night, save.ashes, save.hero.level, save.time.story], [4, 320, 9, 4000]);
  assert.deepEqual(
    save.waiting.map((w) => w.state.done),
    [{ "1.quay": 2 }],
  );
});

test("a few stories wait, never more, and an empty one never takes a place", () => {
  const save = veteran();
  for (let i = 0; i < 6; i++) {
    restart(save, "night", 100 + i, newSave());
    save.ashes = i;
  }
  assert.equal(save.waiting.length, KEPT);
  restart(save, "story", 200, newSave());
  const before = save.waiting.length;
  restart(save, "story", 201, newSave());
  assert.equal(save.waiting.length, before);
});

test("a reopened night starts again without touching the real story, which waits already", () => {
  const save = veteran();
  save.aside = { state: structuredClone({ ...save, night: 2 }), photos: {}, time: 5, tale: 7 };
  restart(save, "night", 99, newSave());
  assert.equal(save.waiting.length, 0);
  assert.equal(save.aside.tale, 7);
  assert.equal(takeBack(save, 0), false);
});

/** A save of version 5.0.2, in the middle of a night, as it was written by the game. */
const former = () => {
  const { missed, aids, waiting, ...rest } = newSave();
  assert.ok(missed && aids && waiting);
  for (const k of ["calls", "light", "signal", "carry", "flee"]) delete rest.learned[k];
  return {
    ...rest,
    shape: 5,
    started: true,
    told: 4,
    night: 3,
    hours: 6,
    step: "map",
    done: { "1.quay": 1, "2.tower": 0, "3.school": 0 },
    flags: ["tip"],
  };
};

test("a night begun in 5.0.2 goes on until its star, with everything it held", () => {
  const save = repair(JSON.parse(JSON.stringify(former())));
  assert.deepEqual([save.night, save.step, save.hours], [3, "map", 6]);
  assert.deepEqual(save.done, { "1.quay": 1, "2.tower": 0, "3.school": 0 });
  const met = new Set();
  for (let turn = 0; turn < 12; turn++) {
    const calling = agenda(save, placesOf(save));
    if (!calling.length) break;
    const [id] = calling;
    assert.ok(CALLS[`3.${id}`], id);
    met.add(id);
    const { gives, answers } = encounter(save, id);
    apply(save, gives);
    if (answers[0]) apply(save, answers[0].do);
    leavePlace(save, id, answers[0]?.i);
    answer(save, id, calling);
  }
  assert.ok(!save.hours || placesOf(save).every((p) => p.state !== "open"));
  for (const id of ["archives", "ferry"]) assert.ok(met.has(id), `${id} carries the thread`);
});

test("a place won in 5.0.2 whose choice was still to be made is not lost", () => {
  const save = repair(JSON.parse(JSON.stringify({ ...former(), place: "chapel", hours: 3 })));
  assert.equal(save.place, "chapel");
  assert.ok(encounter(save, "chapel").answers.length);
});
