/** The crossing: who waits where, what each passenger changes in a fight, and what a night leaves behind it. */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as C from "../src/js/crossing.js";
import { doubleOf, DUOS, FAMILIES, gift, GIFTS, muster, NAMES, PEOPLE, strengths } from "../src/js/passengers.js";
import { newSave, repair } from "../src/js/save.js";
import { newWorld, pointsOf, spawn, step, windowOf } from "../src/js/world.js";
import { lean, newBoat, SWIM } from "../src/js/boat.js";

/** A save where three stars have fallen. */
const ready = () => Object.assign(newSave(), { started: true, night: 4, best: { night: 4, hours: 8 } });
const kit = { seed: 11, pilot: "ilan", worn: ["crown", null], set: [], level: "fair" };
/** One person for each power. */
const one = (power) => NAMES.find((id) => PEOPLE[id].gift === power);
/** A calm sky with these powers on board. */
const sea = (powers, told = false) => {
  const w = newWorld({ seed: 3, fight: "quay", night: 1, hero: {}, script: { beats: [{ calm: 99, go: () => 0 }] } });
  w.boat = newBoat(powers.map((p) => ({ id: one(p), rode: 0, told })));
  muster(w);
  return w;
};

test("forty people, twelve powers, three families of four, four who say nothing", () => {
  assert.equal(NAMES.length, 40);
  for (const k of Object.keys(FAMILIES)) assert.equal(Object.values(GIFTS).filter((g) => g.family === k).length, 4);
  // Everything can be met from the first night on.
  assert.deepEqual(new Set(NAMES.slice(0, C.OPENS.people).map((id) => PEOPLE[id].gift)), new Set(Object.keys(GIFTS)));
  assert.equal(NAMES.filter((id) => PEOPLE[id].mute).length, 4);
  for (const { pair } of Object.values(DUOS)) for (const p of pair) assert.ok(GIFTS[p]);
  for (const p of Object.values(PEOPLE)) assert.ok(p.mute ? p.tells.length >= 4 : p.tells.length === 1);
});

test("the ferry leaves after the third star, with five more people for each star after", () => {
  assert.equal(C.sails(Object.assign(newSave(), { night: 3, best: { night: 3, hours: 8 } })), false);
  assert.equal(C.sails(ready()), true);
  assert.equal(C.poolOf(ready()), 30);
  assert.equal(C.poolOf(Object.assign(ready(), { best: { night: 6, hours: 8 } })), 40);
});

test("the same number gives the same people, never twice the same, four powers on each quay", () => {
  for (let seed = 1; seed < 60; seed++) {
    const { start, quays, places } = C.nightOf(seed, 30);
    const all = [...start, ...quays.flat()];
    assert.equal(new Set(all).size, 22);
    assert.equal(new Set(places).size, C.LEGS);
    for (const q of quays) assert.equal(new Set(q.map((id) => PEOPLE[id].gift)).size, 4);
    assert.deepEqual(C.nightOf(seed, 30), C.nightOf(seed, 30));
  }
});

test("there are always more people than seats", () => {
  const run = C.newNight(ready(), kit);
  for (let leg = 1; leg <= C.LEGS; leg++) {
    run.leg = leg;
    const here = [...run.aboard.map((p) => p.id), ...C.waitingAt(run)];
    assert.ok(here.length > C.seatsAt(leg), `quay ${leg}`);
    C.embark(run, here);
    assert.equal(run.aboard.length, C.seatsAt(leg));
  }
  assert.ok(run.behind.length > 5);
});

test("somebody confides after two stretches, asks at the fourth quay, and a lie closes the others", () => {
  const run = C.newNight(ready(), kit);
  assert.equal(C.confiding(run), null);
  run.leg = 3;
  for (const p of run.aboard) p.rode = 2;
  const id = C.confiding(run);
  C.trust(run, id);
  assert.equal(C.confiding(run), null, "one at each quay");
  assert.equal(strengths(run.aboard).gifts[PEOPLE[id].gift], 2);
  run.leg = 4;
  const who = C.asking(run);
  assert.ok(who && !PEOPLE[who].mute);
  const liar = structuredClone(run);
  C.reply(liar, who, "lie");
  assert.equal(liar.aboard.length, run.aboard.length);
  assert.equal(C.confiding(liar), null);
  C.reply(run, who, "truth");
  assert.ok(!run.aboard.some((p) => p.id === who));
  assert.equal(C.asking(run), null);
});

test("who arrives has a name again, who was left comes back another night, a fall keeps the names of those who confided", () => {
  const save = ready();
  const run = C.newNight(save, kit);
  C.embark(run, [...run.aboard.map((p) => p.id), C.waitingAt(run)[0]]);
  const [stayed] = run.behind;
  const { names, won } = C.endNight(save, run);
  assert.ok(won);
  assert.deepEqual(save.crossing.names, names);
  assert.equal(names.length, 3);
  assert.ok(save.crossing.left.includes(stayed));
  // Another night, one of them claims the seat.
  const next = C.newNight(save, { ...kit, seed: 77 });
  if (next.claim) assert.ok(save.crossing.left.includes(next.claim));
  C.embark(
    next,
    next.aboard.map((p) => p.id),
  );
  next.aboard[0].told = true;
  const w = C.seaOf(next, save);
  const fallen = C.endNight(save, next, w);
  assert.deepEqual([fallen.won, fallen.kept], [false, [next.aboard[0].id]]);
});

test("a link gives the same sky, the same people and the same hull, and nonsense gives nothing", () => {
  const run = C.newNight(ready(), { ...kit, set: ["tooth"] });
  const how = C.readLink(`#${C.linkOf(run)}`);
  const friend = C.newNight(ready(), { ...how, level: "tale", shared: true });
  assert.deepEqual(C.nightOf(friend.seed, friend.pool), C.nightOf(run.seed, run.pool));
  assert.deepEqual([friend.pilot, friend.worn, friend.set], [run.pilot, run.worn, run.set]);
  for (const bad of ["", "#bac=", "#bac=zz_30", "#bac=1_31_ilan__", "#bac=1_30_nobody__", "#bac=<b>_30_ilan__"])
    assert.equal(C.readLink(bad), null);
});

test("a night is written down and read again as it was", () => {
  const save = ready();
  save.crossing.run = C.newNight(save, kit);
  C.embark(save.crossing.run, [...save.crossing.run.aboard.map((p) => p.id), ...C.waitingAt(save.crossing.run)]);
  const back = repair(structuredClone(save)).crossing;
  assert.deepEqual(back.run, { soaked: [], ...save.crossing.run });
  assert.equal(repair({ ...save, crossing: { run: { level: "fair", leg: 9 }, names: ["nobody", 4] } }).crossing.run, null);
});

test("the double is a corner, the watchmaker widens the right moment, two of a trade give the second form", () => {
  const w = sea(["twins", "clock"]);
  const plain = sea([]);
  w.me.x = 2;
  assert.deepEqual(doubleOf(w), { x: -2, y: w.me.y });
  const f = spawn(w, "mask", 0, 5);
  assert.equal(pointsOf(w, { links: [f] }).length, 2);
  assert.ok(windowOf(w) > windowOf(plain) * 1.3);
  const [a, b] = NAMES.filter((id) => PEOPLE[id].gift === "weld");
  assert.equal(strengths([{ id: a }, { id: b }]).gifts.weld, 2);
  assert.ok(strengths([{ id: one("weld") }, { id: one("relay") }]).duos.has("web"));
});

test("whoever falls in the water keeps their power until the edge takes them, and the swimmer climbs back alone", () => {
  const fall = (w) => {
    const who = w.boat.aboard.shift();
    w.boat.swimmers.push({ who, x: 3, y: -5, t: 0, held: 0, side: 1 });
    muster(w);
    return who;
  };
  const w = sea(["weld", "net"]);
  fall(w);
  w.me.x = -4;
  assert.equal(gift(w, "weld"), 1);
  for (let i = 0; i < (SWIM.life + 1) * 60; i++) step(w, { dx: 0, dy: 0, hold: true });
  assert.equal(gift(w, "weld"), 0);
  assert.equal(w.boat.lost.length, 1);
  const swims = sea(["swim", "weld", "net"], true);
  swims.boat.aboard.reverse();
  fall(swims);
  swims.me.x = -4;
  for (let i = 0; i < 3 * 60; i++) step(swims, { dx: 0, dy: 0, hold: true });
  assert.deepEqual([swims.boat.aboard.length, swims.boat.lost.length], [3, 0]);
});

test("nothing brings down the one who was left, and a figure leaning on the ferry brings them on board", () => {
  const w = sea(["net"]);
  const f = spawn(w, "stayed", 0, 4, { tx: 0, ty: 4, stray: true, family: "strike", who: { id: one("lamp"), rode: 0, told: false } });
  for (let i = 0; i < 600; i++) step(w, { dx: 0, dy: 0, hold: true });
  assert.ok(!f.dead && !f.left);
  lean(w, [
    [f.x - 1, f.y],
    [f.x + 1, f.y + 1],
    [w.boat.x, w.boat.y],
  ]);
  assert.ok(f.left);
  assert.equal(gift(w, "lamp"), 1);
});
