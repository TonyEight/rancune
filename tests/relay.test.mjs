/** What happens in a fight is told once, even to somebody who breaks. */
import test from "node:test";
import assert from "node:assert/strict";
import { relay } from "../src/js/relay.js";
import { mark, newWorld } from "../src/js/world.js";

test("a listener that breaks costs its own sound, and the same blow never comes back", (t) => {
  const errors = t.mock.method(console, "error", () => {});
  const heard = [];
  const w = { events: [{ type: "blow" }, { type: "won" }] };
  const listeners = [
    () => {
      throw new TypeError("a sound that does not exist");
    },
    ({ events }) => heard.push(...events.map((e) => e.type)),
  ];
  assert.equal(relay(w, listeners).type, "won", "the end of the fight is not lost");
  assert.equal(relay(w, listeners), undefined);
  assert.deepEqual(heard, ["blow", "won"], "the next one hears everything, once");
  assert.equal(errors.mock.callCount(), 2, "the error is still written for whoever looks for it");
});

test("nobody marks the dead: the wave that ends a constellation may have killed the star first", () => {
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: {} });
  const f = { id: 9, x: 0, y: 0, dead: true };
  w.foes.push(f);
  mark(w, f);
  assert.equal(f.mark, undefined);
  assert.ok(!w.events.some((e) => e.type === "mark"));
});
