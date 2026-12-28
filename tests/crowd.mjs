/**
 * How many enemies the player cannot see: share of the bodies covered at more than half, in every place.
 * Usage: npm run test:crowd -- [folder of the rules to weigh] [old]     old: the marks were full discs, not outlines
 */
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const [folder = "src/js", old] = process.argv.slice(2);
const from = (name) => import(pathToFileURL(resolve(folder, name)).href);
const [{ FIGHTS }, { newWorld, step }] = await Promise.all([from("fights.js"), from("world.js")]);
const { brain, heroOf, nightOf } = await import("./robot.mjs");

/** Points looked at on each body, spread evenly on a disc. */
const DOTS = Array.from({ length: 40 }, (_, i) => {
  const [r, a] = [Math.sqrt((i + 0.5) / 40), i * 2.39996];
  return [r * Math.cos(a), r * Math.sin(a)];
});

/** Radius of the former mark, drawn over the body. */
const DISC = 0.52;

/**
 * Whether more than half of a body is covered, by those drawn after it or by the marks.
 * @param {object[]} all
 * @param {number} i
 */
function covered(all, i) {
  const f = all[i];
  const n = DOTS.filter(([x, y]) => {
    const [px, py] = [f.x + x * f.size, f.y + y * f.size];
    return all.some(
      (o, k) => (k > i && Math.hypot(o.x - px, o.y - py) < o.size) || (old && o.mark > 0 && Math.hypot(o.x - px, o.y - py) < DISC),
    );
  }).length;
  return n > DOTS.length / 2;
}

const places = Object.keys(FIGHTS).filter((k) => !FIGHTS[k].star);
let [every, lost] = [0, 0];
for (const fight of places) {
  let [seen, hidden] = [0, 0];
  for (let seed = 1; seed <= 6; seed++) {
    const night = nightOf(fight);
    const w = newWorld({ seed: seed * 17, fight, night, hero: heroOf(night) });
    const act = brain(w, seed * 17, "usual");
    for (let i = 0; w.t < 240 && w.mode !== "over" && w.mode !== "won"; i++) {
      step(w, act());
      w.events.length = 0;
      if (i % 30) continue;
      // Hordes are dense on purpose, and people are not targets.
      const all = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "husk" && f.kind !== "soul" && f.y < 8.6);
      seen += all.length;
      hidden += all.filter((_, k) => covered(all, k)).length;
    }
  }
  every += seen;
  lost += hidden;
  console.log(`${fight.padEnd(10)} ${((hidden / seen) * 100).toFixed(1).padStart(5)} %`);
}
console.log(`${"moyenne".padEnd(10)} ${((lost / every) * 100).toFixed(1).padStart(5)} %   ${places.length} lieux`);
