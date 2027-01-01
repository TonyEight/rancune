/** Bodies that move from the inside, and the fires that light the city: what the eye must be able to trust. */
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

import { createDirector } from "../src/js/director.js";
import { bend, JOINTS } from "../src/js/joints.js";
import { newWorld, step } from "../src/js/world.js";
import { brain } from "./robot.mjs";

const bytes = readFileSync(new URL("../src/models/forge.bin", import.meta.url));
const size = bytes.readUInt32LE(0);
const head = JSON.parse(bytes.subarray(4, 4 + size));

/**
 * Share of the turn of every point of a body, with its place.
 * @param {string} name
 * @returns {{ x: number, y: number, share: number }[]}
 */
const points = (name) => {
  const [scale, start, count] = head[name];
  return Array.from({ length: count }, (_, i) => {
    const at = 4 + size + start + i * 16;
    return { x: (bytes.readInt16LE(at) / 32767) * scale, y: (bytes.readInt16LE(at + 2) / 32767) * scale, share: bytes.readInt8(at + 8) };
  });
};

/**
 * A stage that draws nothing, and remembers the last order given for each body.
 * @param {(name: string, look: object) => void} seen
 */
const stage = (seen) => {
  const list = () => Object.assign([], { count: 0, push: () => 0, add: () => 0 });
  const kept = { smashes: [], models: [], discs: [], faces: [], fx: list(), signs: list(), quality: 1 };
  kept.view = { half: 9, high: 16, span: [9, 16] };
  kept.model = (name, _, look) => seen(name, look);
  return new Proxy(kept, { get: (o, k) => (k in o ? o[k] : () => [0, 0, 0]), set: (o, k, v) => ((o[k] = v), true) });
};

test("each body with a joint has points that turn and points that hold", () => {
  for (const name of Object.keys(JOINTS)) {
    const shares = points(name).map((p) => Math.abs(p.share));
    assert.ok(Math.max(...shares) > 100, `${name} does not move: run python tools/forge/joints.py`);
    assert.ok(shares.filter((v) => v < 3).length > shares.length * 0.01, `${name} has nothing that holds still`);
  }
});

test("a body that wears a picture and has no joint keeps these two bytes empty", () => {
  for (const [name, entry] of Object.entries(head))
    if (entry.length > 5 && !JOINTS[name])
      assert.ok(
        points(name).every((p) => p.share === 0),
        name,
      );
});

test("the left of a body opens when its right does", () => {
  for (const name of ["weaver", "eel", "pilgrim", "thief"])
    for (const { x, share } of points(name)) assert.ok(share === 0 || Math.sign(share) === Math.sign(x), name);
});

test("a body holds its breath before it strikes, and does not breathe when the player asked for calm", () => {
  const look = { age: 1, sway: 1, coil: 0 };
  assert.ok(bend("weaver", look).uBend[0] > 0.1);
  assert.equal(bend("weaver", { ...look, coil: 1 }).uBend[0], 0);
  assert.ok(Math.abs(bend("weaver", { ...look, coil: 1 }).uBend[2]) > 0.1);
  const calm = bend("weaver", { ...look, sway: 0, coil: 1 }).uBend;
  assert.equal(calm[0], 0);
  assert.ok(calm[2] > 0.1, "the warning of an attack stays");
  assert.deepEqual(bend("bell", look), { uJoint: [0, 0, 0], uBend: [0, 0, 0] });
});

test("no body grows by more than a tenth when it gathers its blow: what is hit has not moved", () => {
  for (const [name, [hx, hy, , push]] of Object.entries(JOINTS)) {
    const width = (turn) => {
      const xs = points(name).map(({ x, y, share }) => {
        const [side, angle] = [share < 0 ? -hx : hx, (share / 127) * turn];
        return side + (x - side) * Math.cos(angle) - (y - hy) * Math.sin(angle);
      });
      return xs.reduce((a, b) => Math.max(a, b)) - xs.reduce((a, b) => Math.min(a, b));
    };
    assert.ok(width(push) < width(0) * 1.1, name);
  }
});

test("a body turned to stone keeps its pose", () => {
  const ages = [];
  const d = createDirector(
    stage((name, look) => name === "weaver" && ages.push(look.age)),
    { calm: false, shake: 1 },
  );
  d.open("algol", "hush");
  const w = newWorld({ seed: 3, fight: "hush", night: 3, tuning: "fair" });
  const play = brain(w, 3, "usual");
  while (!w.foes.some((f) => f.kind === "weaver" && f.t > 1 && !f.away) && w.t < 60) (step(w, play()), (w.events.length = 0));
  w.foes = w.foes.filter((f) => f.kind === "weaver").slice(0, 1);
  const [f] = w.foes;
  assert.ok(f, "no weaver came: the test says nothing");
  const look = (time) => ((f.t = time), (ages.length = 0), d.frame(w, 1 / 60), ages[0]);
  const before = look(2);
  assert.ok(look(2.2) > before);
  f.stone = 1;
  const held = look(2.3);
  assert.equal(look(3), held);
  f.stone = 0;
  assert.ok(look(3.1) - held < 0.2, "it must start again from where it was");
});

test("the city never lights up more than three times a second", () => {
  let asked;
  const s = stage(() => {});
  s.draw = (look) => (asked = look.gleams);
  const d = createDirector(s, { calm: false, shake: 1 });
  d.open("algol", "hush");
  const w = newWorld({ seed: 3, fight: "hush", night: 3, tuning: "fair" });
  const play = brain(w, 3, "usual");
  const starts = [];
  let [before, most] = [new Set(), 0];
  for (let n = 0; n < 60 * 60 && !w.over; n++) {
    step(w, play());
    d.watch(w);
    w.events.length = 0;
    d.frame(w, 1 / 60);
    const now = new Set(d.gleams.map((g) => `${g.x} ${g.y} ${g.life}`));
    if ([...now].some((g) => !before.has(g))) starts.push(d.time);
    before = now;
    most = Math.max(most, asked?.length ?? 0);
  }
  assert.ok(starts.length > 10, "hardly anything burned: the test says nothing");
  assert.ok(most <= 4, "the program that draws the city knows four fires");
  starts.forEach((t, i) => i > 2 && assert.ok(t - starts[i - 3] > 0.99, `four fires in a second at ${t}`));
});
