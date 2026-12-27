/** The heads: the file of tools/people.py, the smoothing done by the browser, and the muscles the faces ask for. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOOKS, MODEL, MOODS, MUSCLES, createFace } from "../src/js/faces.js";
import { readPeople, smoother } from "../src/js/people.js";

const file = readPeople(new Uint8Array(readFileSync("src/models/people.bin")));
const models = new Uint8Array(readFileSync("src/models/models.bin"));

test("everyone who has a look has a head, and clothes", () => {
  const size = new DataView(models.buffer).getUint32(0, true);
  const worn = Object.keys(JSON.parse(new TextDecoder().decode(models.subarray(4, 4 + size))));
  for (const who in LOOKS) {
    const name = MODEL[who] ?? who;
    assert.ok(file.names.includes(name), name);
    assert.ok(worn.includes(name), name);
  }
});

test("the muscles of the file are the ones of the program, in the same order", () => {
  assert.deepEqual(file.muscleNames, MUSCLES);
});

test("a face that closes its eyes pulls the lids down, and one that speaks lowers the chin", () => {
  const lowest = (m, part) =>
    file.muscles[MUSCLES.indexOf(m)].reduce((a, v, i) => (i % 3 === 1 && part((i / 3) | 0) ? Math.min(a, v) : a), 0);
  const skin = (i) => file.part[i] === 0;
  assert.ok(lowest("shut", skin) < -0.05);
  assert.ok(lowest("open", skin) < -0.1);
});

test("every mood gives finite muscles, between a rest and a limit", () => {
  for (const mood in MOODS) {
    const f = createFace();
    f.say("nova", mood, "Le suivant arrive.");
    for (let i = 0; i < 90; i++) {
      f.live(1 / 30, i / 30);
      const { uMuscle } = f.pose();
      assert.equal(uMuscle.length, MUSCLES.length);
      for (const v of uMuscle) assert.ok(Number.isFinite(v) && Math.abs(v) < 2, `${mood} ${uMuscle}`);
    }
  }
});

test("the smoothing keeps a flat sheet flat, rounds a cube, and gives four squares for one", () => {
  const sheet = smoother(Int32Array.of(0, 1, 4, 3, 1, 2, 5, 4), 6);
  assert.equal(sheet.quads.length, 2 * 16);
  const flat = sheet.smooth(Float32Array.of(0, 0, 7, 1, 0, 7, 2, 0, 7, 0, 1, 7, 1, 1, 7, 2, 1, 7), 3);
  for (let i = 2; i < flat.length; i += 3) assert.ok(Math.abs(flat[i] - 7) < 1e-6);
  const corners = Float32Array.from({ length: 24 }, (_, i) => (((i / 3) >> (i % 3)) & 1 ? 1 : -1));
  const cube = smoother(Int32Array.of(0, 1, 3, 2, 4, 6, 7, 5, 0, 4, 5, 1, 2, 3, 7, 6, 0, 2, 6, 4, 1, 5, 7, 3), 8);
  const round = cube.smooth(corners, 3);
  for (let i = 0; i < 8; i++) assert.ok(Math.abs(Math.hypot(...round.slice(i * 3, i * 3 + 3)) - (5 / 9) * Math.sqrt(3)) < 1e-6);
});
