/** The film of a fight, without a screen: every order of the rules must find its picture. */
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

import { createDirector } from "../src/js/director.js";
import { FIGHTS } from "../src/js/fights.js";
import { PIECES } from "../src/js/gl.js";
import { THINGS } from "../src/js/shots.js";
import { newWorld, step } from "../src/js/world.js";
import { brain } from "./robot.mjs";

/** Names of every body that the page carries. */
const BODIES = ["models", "forge"].flatMap((file) => {
  const bytes = readFileSync(new URL(`../src/models/${file}.bin`, import.meta.url));
  const names = Object.keys(JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE(0))));
  // Those that come apart give two more.
  return names.flatMap((name) => (PIECES[name] ? [name, PIECES[name][0], `${name}.bare`] : name));
});

/** A stage that takes every order and draws nothing. */
const blank = () => {
  const list = () => Object.assign([], { count: 0, push: () => 0, add: () => 0 });
  const kept = {
    smashes: [],
    models: [],
    discs: [],
    faces: [],
    fx: list(),
    signs: list(),
    quality: 1,
    view: { half: 9, high: 16, span: [9, 16] },
  };
  kept.model = (name) => assert.ok(BODIES.includes(name), `no body is called ${name}`);
  return new Proxy(kept, { get: (o, k) => (k in o ? o[k] : () => [0, 0, 0]), set: (o, k, v) => ((o[k] = v), true) });
};

for (const star of ["betelgeuse", "antares", "mira", "capella", "algol", "sol", "vesper"])
  test(`the picture follows a whole fight against ${star}, limbs included`, () => {
    let severed = 0;
    for (let seed = 1; seed < 4; seed++) {
      const d = createDirector(blank(), { calm: false, shake: 1 });
      d.open(star, star);
      const w = newWorld({ seed, fight: star, night: 3, tuning: "tale" });
      const play = brain(w, seed, "usual");
      for (let n = 0; n < 60 * 90 && !w.over; n++) {
        step(w, play());
        severed += w.events.filter((e) => e.kind === "limb").length;
        d.watch(w);
        w.events.length = 0;
        if (n % 6 === 0) d.frame(w, 1 / 10);
      }
    }
    assert.ok(severed > 0, "no limb was touched: the test says nothing");
  });

test("the picture follows every fight of the game", () => {
  for (const fight of Object.keys(FIGHTS)) {
    const d = createDirector(blank(), { calm: false, shake: 1 });
    d.open("algol", fight);
    const w = newWorld({ seed: 2, fight, night: 3, ally: "nova", tuning: "fair" });
    const play = brain(w, 2, "usual");
    for (let n = 0; n < 60 * 45 && !w.over; n++) {
      step(w, play());
      d.watch(w);
      w.events.length = 0;
      if (n % 6 === 0) d.frame(w, 1 / 10);
    }
  }
});

test("everything a line can name has its body", () => {
  for (const [, thing] of THINGS) assert.ok(thing === "ship" || BODIES.includes(thing), thing);
});
