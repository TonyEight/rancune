/** What travels between devices: copies of the game, and the way to install it. */
import test from "node:test";
import assert from "node:assert/strict";

// These modules read the page they live in: a plain one is enough here.
globalThis.document = { documentElement: { dataset: {} }, querySelector: () => null };
const { settleCopies } = await import("../src/js/drive.js");
const { deviceOf, STEPS } = await import("../src/js/home.js");
const { latest, newSave } = await import("../src/js/save.js");

/** A game written at an instant. */
const game = (at, started = true) => ({ ...newSave(), at, started });

test("two copies: the one that moved wins, and the player decides when both did", () => {
  assert.equal(settleCopies(game(5), null, 0), "send");
  assert.equal(settleCopies(game(5), game(5), 3), "same");
  assert.equal(settleCopies(game(9), game(5), 5), "send");
  assert.equal(settleCopies(game(5), game(9), 5), "take");
  assert.equal(settleCopies(game(8), game(9), 5), "ask");
  assert.equal(settleCopies(game(0, false), game(9), 0), "take");
  assert.equal(settleCopies(game(4), game(9), 0), "ask", "a first link never overwrites in silence");
});

test("the mirror comes back when the first home of the save was emptied, never when it is older", () => {
  assert.equal(latest(newSave(), game(7)).at, 7);
  assert.equal(latest(game(9), game(7)).at, 9);
  assert.equal(latest(game(7), game(9)).at, 9);
  assert.equal(latest(game(7), undefined).at, 7);
  assert.equal(latest(game(7), { shape: "oops" }).at, 7);
});

test("each device has its own steps to install", () => {
  const agents = {
    apple: ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1"],
    android: ["Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile"],
    mac: ["Mozilla/5.0 (Macintosh; Intel Mac OS X) Version/18 Safari/605"],
    desk: ["Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537"],
    firefox: ["Mozilla/5.0 (X11; Linux) Gecko Firefox/140"],
    innerApple: ["Mozilla/5.0 (iPhone) Instagram 300"],
    inner: ["Mozilla/5.0 (Linux; Android 15) FBAN/x"],
  };
  for (const [kind, [agent]] of Object.entries(agents)) assert.equal(deviceOf(agent), kind);
  assert.equal(deviceOf(agents.mac[0], 5), "apple", "an iPad that claims to be a Mac");
  assert.deepEqual(Object.keys(STEPS).sort(), Object.keys(agents).sort());
});
