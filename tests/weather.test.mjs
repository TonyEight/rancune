/** What the sky and the city show around a fight: the weather, and the marks that only a victory leaves. */
import test from "node:test";
import assert from "node:assert/strict";

import { AIRS } from "../src/js/airs.js";
import { scarsOf } from "../src/js/fate.js";
import { FX, HUE } from "../src/js/render.js";
import { newSave } from "../src/js/save.js";
import { createWeather, WEATHER } from "../src/js/weather.js";

/**
 * A sky that keeps what is drawn in it.
 * @param {string} air
 * @param {{ calm?: boolean, quality?: number }} [how]
 */
const sky = (air, { calm = false, quality = 1 } = {}) => {
  const drawn = [];
  // The same sky at every run.
  let n = 1;
  Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const d = { air, hull: { x: 0, y: -4 }, bit: (kind, x, y, how) => drawn.push({ z: how.z ?? 0, hue: how.hue, bit: true }) };
  const stage = { quality, fx: { add: (x, y, z, w, h, a, b, kind, soft, hue, power) => drawn.push({ x, y, z, kind, hue, power }) } };
  const weather = createWeather(d, stage, { calm });
  /**
   * One picture after some seconds.
   * @param {number} seconds
   * @param {number} [flow]
   */
  const after = (seconds, flow = 1) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      drawn.length = 0;
      weather.draw(1 / 30, flow);
    }
    return drawn.filter((o) => !o.bit);
  };
  return { d, weather, after };
};

test("every air has its weather, always behind the fight and never red", () => {
  assert.deepEqual(Object.keys(WEATHER).sort(), Object.keys(AIRS).sort());
  for (const air of Object.keys(AIRS)) for (const o of sky(air).after(6)) assert.ok(o.z < 0 && o.hue === HUE.pale, air);
});

test("the weather gets lighter when the machine slows down", () => {
  const [fine, slow] = [1, 0.5].map((quality) => sky("storm", { quality }).after(6).length);
  assert.equal(fine, WEATHER.storm.rain);
  assert.ok(slow <= fine / 2, `${slow} drops instead of ${fine}`);
});

test("the rain hangs when time freezes", () => {
  const { after } = sky("storm");
  const before = after(6).map((o) => o.y);
  const moved = after(1 / 30, 0).map((o, i) => Math.abs(o.y - before[i]));
  // A drop that lands starts again from the top: one or two may jump.
  assert.ok(moved.filter((m) => m > 0.1).length <= 2);
});

test("a figure tears the mist, which closes again", () => {
  const { weather, after } = sky("tide");
  /** @param {object[]} banks */
  const thick = (banks) => banks.reduce((sum, o) => sum + o.power, 0);
  const before = after(12);
  assert.ok(before.length && before.every((o) => o.kind === FX.mist), "soot is black on a night sky");
  weather.tear(0, 0, 20);
  assert.ok(thick(after(1)) < thick(before) * 0.3);
  assert.ok(thick(after(12)) > thick(before) * 0.6);
});

test("the storm bursts, except for whoever lowers the flashes", () => {
  /** @param {boolean} calm */
  const flashes = (calm) => {
    const { d, after } = sky("storm", { calm });
    after(18);
    return !!d.thunder;
  };
  assert.deepEqual([flashes(false), flashes(true)], [true, false]);
});

test("only a won fight marks the city, and the marks stay the next nights", () => {
  const save = newSave();
  Object.assign(save, { night: 3, lost: [] });
  save.done = { "1.quay": 0, "1.market": 0, "2.tunnel": 0 };
  const [seams, roofs] = scarsOf(save);
  assert.ok(seams > 0 && roofs > 0);
  // The same place, lost: the night ended without the player, and nothing is marked there.
  assert.ok(scarsOf({ ...save, lost: ["2.tunnel"] })[0] < seams);
  assert.ok(scarsOf({ ...save, night: 4 })[1] > roofs);
  assert.deepEqual(scarsOf({ ...save, night: 1 }), [0, 0]);
});
