/** Limbs of the stars, grafts, those who fly beside the ship, and what the hull remembers. */
import test from "node:test";
import assert from "node:assert/strict";
import { openNight } from "../src/js/fate.js";
import { FIGHTS } from "../src/js/fights.js";
import { ALLIES, allyOf, graft, GRAFTS, LIMBS, SEVERED, suns } from "../src/js/limbs.js";
import { fall, newSave, repair, win } from "../src/js/save.js";
import { STARS } from "../src/js/stars.js";
import { hurt, mark, newWorld, orb, spawn, step, wound } from "../src/js/world.js";

const REST = { dx: 0, dy: 0, hold: true };
const seven = Object.keys(LIMBS);

/** A star alone in a fight, once her limbs have grown. */
function facing(star, more = {}) {
  const w = newWorld({ seed: 5, fight: star, night: 1, hero: {}, ...more });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  Object.assign(w.me, { x: 0, y: -7, safe: 1e9 });
  const s = spawn(w, star, 0, 5);
  s.life = s.full = 1e6;
  run(w, 2);
  return [w, s];
}

/** Lets the fight go on with a still hand, needles aside. */
function run(w, seconds, each = () => {}) {
  for (let i = 0; i < seconds * 60; i++) {
    w.shots.length = 0;
    step(w, REST);
    each(w);
    w.events.length = 0;
  }
}

/** Brings the ship onto the severed limb. */
function take(w) {
  Object.assign(w.severed[0], { t: 1, x: w.me.x, y: w.me.y, vx: 0, vy: 0 });
  run(w, 0.05);
}

test("each star has three limbs, each one carries an attack that the star really uses", () => {
  for (const star of seven) {
    assert.equal(new Set(LIMBS[star]).size, 3, star);
    for (const act of LIMBS[star]) assert.ok(STARS[star].acts.flat().includes(act), `${star}: ${act}`);
    const [w, s] = facing(star);
    assert.deepEqual(
      s.limbs.map((m) => m.act),
      LIMBS[star],
    );
    for (const m of s.limbs) assert.ok(Math.hypot(m.x - s.x, m.y - s.y) > s.r, `${star}: a limb stands outside`);
    assert.equal(w.foes.filter((f) => f.kind === "limb").length, 3);
  }
});

test("a severed limb takes its attack away for good, in every phase", () => {
  for (const star of seven) {
    const [w, s] = facing(star);
    const [gone] = LIMBS[star];
    wound(w, s.limbs[0], 1e5, { how: "slash" });
    const seen = new Set();
    for (const share of [1, 0.6, 0.3]) {
      s.life = s.full * share;
      run(w, 45, () => seen.add(s.state));
    }
    assert.ok(!seen.has(gone), `${star} still uses ${gone}`);
    assert.ok(seen.size > 3, `${star} still fights`);
    if (star !== "algol") assert.ok(s.fury > 1, `${star} hurries`);
  }
});

test("a star without limbs still attacks", () => {
  for (const star of seven) {
    const [w, s] = facing(star);
    for (const m of s.limbs) wound(w, m, 1e5, { how: "slash" });
    let shots = 0;
    run(w, 20, () => (shots = Math.max(shots, w.orbs.length, 3 * w.zones.length)));
    assert.ok(shots > 8, star);
  }
});

test("cutting the limb that attacks stops the attack at once", () => {
  const [w, s] = facing("betelgeuse");
  Object.assign(s, { state: "gaze", clock: 0.8, step: 0 });
  run(w, 0.05);
  assert.ok(w.zones.some((z) => z.by === s.id));
  wound(w, s.limbs[0], 1e5, { how: "slash" });
  assert.equal(s.state, "rest");
  assert.ok(!w.zones.some((z) => z.by === s.id));
});

test("going through a severed limb grafts it, against some hold; out of reach it is lost", () => {
  const [w, s] = facing("mira");
  wound(w, s.limbs[1], 1e5, { how: "slash" });
  assert.equal(w.severed.length, 1);
  const before = w.grip;
  take(w);
  assert.equal(w.graft.star, "mira");
  assert.ok(w.grip > before + SEVERED.grip * 0.4);
  assert.equal(w.severed.length, 0);

  const [other, star] = facing("mira");
  wound(other, star.limbs[1], 1e5, { how: "slash" });
  other.me.x = 4.4;
  run(other, SEVERED.life + 0.5);
  assert.equal(other.graft, null);
  assert.equal(other.severed.length, 0);
});

test("the next wound tears the graft off, and nothing else does", () => {
  const [w] = facing("sol");
  graft(w, "sol");
  run(w, 12);
  assert.ok(w.graft);
  Object.assign(w.me, { safe: 0, dash: 0 });
  hurt(w, 0, 0);
  assert.equal(w.graft, null);
});

test("each graft fights in its own way", () => {
  const armed = (star) => {
    const w = newWorld({ seed: 5, fight: "quay", night: 1, hero: {} });
    Object.assign(w.beat, { i: 99, wait: 1e9 });
    Object.assign(w.me, { x: 0, y: 0, safe: 1e9 });
    const f = spawn(w, "mask", 0.3, 3, { tx: 0.3, ty: 3, life: 1e5 });
    graft(w, star);
    return [w, f];
  };
  for (const star of ["betelgeuse", "antares", "algol", "sol"]) {
    const [w, f] = armed(star);
    run(w, 1);
    assert.ok(f.life < f.full, `${star} wounds`);
    if (star === "algol") assert.ok(f.stone > 0);
    if (star === "antares") assert.ok(f.mark > 0);
  }
  for (const star of ["betelgeuse", "algol", "sol"]) {
    const [w] = armed(star);
    w.graft.wait = 0.02;
    orb(w, 0, 1.4, 0, 0);
    run(w, 0.05);
    assert.equal(w.orbs.length, 0, `${star} erases shots`);
  }
  const [mira] = armed("mira");
  run(mira, 1.2, (w) => (w.me.x += 0.03));
  orb(mira, mira.me.x - 1, 0, 0, 0);
  run(mira, 0.15);
  assert.equal(mira.orbs.length, 0, "mira erases her wake");
  const [capella] = armed("capella");
  const [[x, y]] = suns(capella);
  spawn(capella, "mask", x, y, { tx: x, ty: y, life: 1e5 });
  run(capella, 2.5);
  assert.ok(capella.foes.at(-1).life < capella.foes.at(-1).full, "capella burns what she touches");
  const [vesper] = armed("vesper");
  for (const k of [-2, 2]) spawn(vesper, "mask", k, 3, { tx: k, ty: 3 });
  run(vesper, 0.7);
  assert.equal(vesper.foes.filter((f) => f.mark > 0).length, 3);
  assert.deepEqual(Object.keys(GRAFTS), seven);
});

test("Suri and Nova fly where the story puts them, and nowhere else", () => {
  const at = (night, fight, ...flags) => allyOf({ night, flags }, fight);
  assert.equal(at(1, "quay"), "suri");
  assert.equal(at(3, "ferry"), null, "Nova is the enemy");
  assert.equal(at(4, "viaduct"), "nova");
  assert.equal(at(4, "viaduct", "novaSafe"), null, "he told her to leave");
  assert.equal(at(5, "algol"), null);
  assert.equal(at(5, "roof"), "suri");
  assert.equal(at(7, "queue", "freed"), null, "she gave her wings back");
  assert.equal(at(7, "vesper", "freed"), "suri", "one last flight");
  for (const fight of ["beach", "outing", "edge", "sol"]) assert.equal(at(6, fight), null, "nobody flies in the dream");
  for (const fight of Object.keys(FIGHTS)) assert.ok(["suri", "nova", null].includes(at(2, fight)));
});

/** Three marked masks, an ally, then a whole constellation. */
function drawn(ally, more = {}) {
  const w = newWorld({ seed: 5, fight: "quay", night: 1, hero: {}, ally });
  Object.assign(w.beat, { i: 99, wait: 1e9 });
  Object.assign(w.me, { x: 0, y: -4, safe: 1.6, ...more });
  const list = [-2, 0, 2].map((x) => spawn(w, "mask", x, 3, { tx: x, ty: 3, life: 1e5 }));
  run(w, 0.1);
  list.forEach((f) => mark(w, f));
  w.charge = 60;
  const events = [];
  for (let i = 0; i < 240; i++) {
    step(w, { dx: 0, dy: 0, hold: w.mode !== "fight" || i > 40 ? true : false, press: w.mode === "held" && w.held.t > 0.3 });
    events.push(...w.events.splice(0));
  }
  return { w, list, events, find: (type) => events.find((e) => e.type === type) };
}

test("an ally is one more point of the constellation", () => {
  assert.equal(drawn(null).find("hold").n, 3);
  for (const who of ["suri", "nova"]) {
    const d = drawn(who);
    assert.equal(d.find("hold").n, 4, who);
    assert.equal(d.find("blow").points.length, 4, who);
    assert.equal(d.find("lend").who, who);
  }
});

test("Suri gives a life back, then has to rest; Nova breaks what is linked", () => {
  const suri = drawn("suri", { lives: 2 });
  assert.equal(suri.w.me.lives, 3);
  assert.ok(suri.w.ally.wait > ALLIES.rest - 6);
  assert.equal(drawn("suri").find("lend").gift, "breath", "nothing to heal");
  const [alone, nova] = [drawn(null), drawn("nova")];
  assert.ok(nova.list[0].life < alone.list[0].life - 10);
  assert.ok(nova.list.every((f) => f.open > 0 || f.life < f.full));
});

test("the hull keeps its wounds until morning, and what each star became for ever", () => {
  const save = newSave();
  const w = newWorld({ seed: 1, fight: "quay", night: 1, hero: save.hero });
  w.tally.hurt = 2;
  win(save, w, "quay");
  fall(save, w);
  assert.equal(save.scars, 4);
  assert.equal(repair(JSON.parse(JSON.stringify(save))).scars, 4);
  save.hero.pacts.betelgeuse = "devour";
  openNight(save);
  assert.equal(save.scars, 0);
  assert.equal(save.hero.pacts.betelgeuse, "devour");
  const old = JSON.parse(JSON.stringify(newSave()));
  delete old.scars;
  assert.equal(repair(old).scars, 0, "a game in progress is kept");
});
