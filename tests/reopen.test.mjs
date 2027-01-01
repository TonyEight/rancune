/** A night of a finished story, opened again. */
import test from "node:test";
import assert from "node:assert/strict";
import { tell } from "../src/js/book.js";
import { apply, decide, dusk, encounter, finish, heard, leavePlace, openNight } from "../src/js/fate.js";
import { nightAt, NIGHTS } from "../src/js/nights.js";
import { goBack, reopen, reopenable } from "../src/js/reopen.js";
import { newSave, repair } from "../src/js/save.js";

/** Plays the nights from the one of the save to the end, always with the first answer. */
function live(s, upTo = NIGHTS.length) {
  for (;;) {
    apply(s, dusk(s).event);
    s.step = "map";
    for (const [id, p] of Object.entries(nightAt(s.night).places)) {
      if (!p.main) continue;
      const { gives, answers } = encounter(s, id);
      apply(s, gives);
      if (answers[0]) apply(s, answers[0].do);
      leavePlace(s, id, answers[0]?.i);
    }
    s.ashes += 100;
    if (s.night >= upTo) return s;
    decide(s, ["betelgeuse", "antares", "mira", "capella"].includes(nightAt(s.night).star) ? "soothe" : null);
  }
}

const begun = () => {
  const s = Object.assign(newSave(), { started: true, told: 4, tale: 7 });
  openNight(s);
  return s;
};

test("each night is photographed when it opens, and only a finished story can be reopened", () => {
  const s = live(begun());
  assert.deepEqual(reopenable(s), []);
  finish(s, "dawn");
  assert.deepEqual(reopenable(s), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(Object.keys(s.photos), ["1"], "the new story starts its own photographs");
});

test("a reopened night gives back what the player had, and its end earns nothing", () => {
  const s = live(begun());
  const third = structuredClone(s.photos[3]);
  finish(s, "dawn");
  s.ashes = 900;
  s.hero.level = 12;
  const before = structuredClone({ hero: s.hero, ashes: s.ashes, cycle: s.cycle, night: s.night, photos: s.photos });
  assert.ok(reopen(s, 3, 99));
  assert.deepEqual([s.night, s.ashes, s.hero.level, s.tale], [3, third.ashes, third.hero.level, 99]);
  assert.deepEqual(s.done, third.done);
  // Everything holds in the save, as a file or in the cloud.
  const again = repair(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([again.aside.state.hero.level, again.night, Object.keys(again.past.photos).length], [12, 3, 7]);
  const other = live(again);
  finish(other, "stay");
  assert.deepEqual({ hero: other.hero, ashes: other.ashes, cycle: other.cycle, night: other.night, photos: other.photos }, before);
  assert.equal(other.aside, null);
  assert.ok(other.endings.includes("stay") && other.endings.includes("dawn"));
  assert.equal(other.shelf.length, 2, "its book is kept");
  assert.deepEqual(reopenable(other), [1, 2, 3, 4, 5, 6, 7], "another night can still be reopened");
});

test("the real story comes back whole when the night is left, even after two of them", () => {
  const s = live(begun());
  finish(s, "dawn");
  live(s, 2);
  const state = structuredClone({ done: s.done, night: s.night, flags: s.flags, step: s.step, ashes: s.ashes });
  reopen(s, 5, 10);
  reopen(s, 2, 11);
  goBack(s);
  assert.deepEqual({ done: s.done, night: s.night, flags: s.flags, step: s.step, ashes: s.ashes }, state);
});

test("the lines of a finished story are recognised in its book", () => {
  const s = live(begun());
  finish(s, "dawn");
  const { lines: said } = tell(s.shelf[0]);
  reopen(s, 3, 12);
  const lines = heard(s, nightAt(3).opening);
  assert.ok(lines.length > 3 && lines.every(([, text]) => said.has(text)));
});
