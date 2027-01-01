/** What was said on the ground and comes back in the sky. */
import test from "node:test";
import assert from "node:assert/strict";
import { ECHOES, echoesOf, gapOf, GAPS } from "../src/js/echoes.js";
import { NIGHTS } from "../src/js/nights.js";
import { newSave } from "../src/js/save.js";
import { FIGHTS } from "../src/js/fights.js";
import { newWorld, STEP, step } from "../src/js/world.js";

const of = (flags, more = {}) => echoesOf({ ...newSave(), night: 4, flags, ...more }, { star: false, ally: "suri" });

test("every answer that comes back can really be given", () => {
  const given = new Set(NIGHTS.flatMap((n) => Object.values(n.places).flatMap((p) => (p.answers ?? []).flatMap((a) => a.do?.flags ?? []))));
  for (const e of [...Object.values(ECHOES).map((x) => x.flag), "excuse", "lied", "confessed"]) assert.ok(given.has(e), e);
});

test("Suri flies close after a lie, until she learns it, and far after a confession", () => {
  assert.equal(gapOf([]), "plain");
  assert.equal(gapOf(["lied"]), "near");
  assert.equal(gapOf(["lied", "awa"]), "far");
  assert.equal(gapOf(["confessed"]), "far");
  const at = (gap) => {
    const w = newWorld({ seed: 3, fight: "register", night: 2, hero: {}, ally: "suri", echoes: { gap, visit: null } });
    for (let t = 0; t < 3; t += STEP) step(w, { x: 0, y: -3, hold: false });
    return Math.abs(w.ally.x - w.me.x);
  };
  for (const gap of Object.keys(GAPS)) assert.ok(Math.abs(at(gap) - GAPS[gap]) < 0.2, gap);
});

test("Nova passes in front after the truth, and only watches after the excuse", () => {
  assert.equal(of(["novaTruth"]).visit, "nova");
  assert.deepEqual([of(["excuse"]).visit, of(["excuse"]).aloof], [null, true]);
  assert.equal(of(["excuse", "novaAlly"]).aloof, false);
  assert.equal(of(["novaTruth", "spared", "josue", "convoy"], { night: 6 }).visit, null, "nobody comes back in the dream");
});

test("each visitor comes once, in the second act, and a fight without an answer has none", () => {
  for (const id of [...Object.keys(ECHOES), null]) {
    const w = newWorld({ seed: 5, fight: "register", night: 4, hero: {}, level: "tale", echoes: { gap: "plain", visit: id } });
    let [came, when] = [0, 0];
    for (let t = 0; t < 150 && !["won", "over"].includes(w.mode); t += STEP) {
      w.me.lives = Math.max(w.me.lives, 4);
      step(w, { x: Math.sin(t) * 3, y: -4, hold: t % 4 < 0.4 });
      for (const e of w.events) if (e.type === "visit") (came++, (when = w.act));
      w.events.length = 0;
    }
    assert.equal(came, id ? 1 : 0, String(id));
    if (id) assert.ok(when >= 1 && w.echo.done, id);
  }
  assert.ok(FIGHTS.register);
});
