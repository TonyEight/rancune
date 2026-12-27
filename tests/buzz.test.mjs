/** What the hand feels, with a false clock and a false phone. */
import test from "node:test";
import assert from "node:assert/strict";
import { createBuzz, pulse } from "../src/js/buzz.js";
import { repair } from "../src/js/save.js";

const events = (...types) => ({ events: types.map((type) => ({ type })) });

test("blows, counters and wounds vibrate, plain shots do not", () => {
  for (const type of ["slash", "blow", "pierce", "counter", "hurt"]) assert.ok(pulse(events(type).events), type);
  assert.equal(pulse(events("fire", "touch", "mark").events), null);
  assert.equal(pulse(events("slash", "hurt").events)[0], "hurt", "the strongest wins");
});

test("a strong vibration is not cut by a weaker one", () => {
  let now = 0;
  const felt = [];
  const buzz = createBuzz(
    { buzz: true },
    (pattern) => felt.push(pattern),
    () => now,
  );
  buzz.watch(events("hurt"));
  now = 20;
  buzz.watch(events("slash"));
  assert.equal(felt.length, 1);
  now = 400;
  buzz.watch(events("slash"));
  buzz.watch(events("counter"));
  assert.equal(felt.length, 3);
});

test("the setting turns vibrations off, and is kept", () => {
  const settings = { buzz: false };
  const felt = [];
  const buzz = createBuzz(settings, () => felt.push(1));
  buzz.watch(events("hurt"));
  assert.equal(felt.length, 0);
  settings.buzz = true;
  buzz.watch(events("hurt"));
  assert.equal(felt.length, 1);
  assert.equal(repair({ shape: 2, settings: { buzz: false } }).settings.buzz, false);
});
