/**
 * Plays the survival with the three robots.
 * Usage: npm run test:survival -- 50 [level]        how far each robot goes
 *        npm run test:survival -- 20 pilots         the usual robot with each pilot: how it plays, and how far
 *        npm run test:survival -- 40 perks [level]  the usual robot, always taking the same reinforcement when it is offered
 */
import { FORMS, PILOTS } from "../src/js/arms.js";
import { NIGHTS } from "../src/js/nights.js";
import { newSave } from "../src/js/save.js";
import * as S from "../src/js/survival.js";
import { step } from "../src/js/world.js";
import { brain, heroOf, LEVELS } from "./robot.mjs";

/** Waves after which a robot is told to stop, and seconds after which a wave is said to be stuck. */
const [LAST, STUCK] = [60, 420];

/**
 * Save of an ordinary player who has reached a night.
 * @param {number} night
 */
export function saveOf(night) {
  const save = newSave();
  save.started = true;
  save.night = save.best.night = night;
  for (let n = 1; n <= night; n++)
    for (const [id, p] of Object.entries(NIGHTS[n - 1].places)) if (p.fight && (n < night || p.first)) save.done[`${n}.${id}`] = 0;
  const hero = heroOf(night);
  Object.assign(save.hero, {
    qualities: hero.qualities,
    worn: hero.worn,
    rites: hero.rites,
    slots: hero.slots,
    set: hero.set,
    owned: hero.set,
  });
  return save;
}

/**
 * One whole attempt.
 * @param {number} seed
 * @param {string} robot
 * @param {string} level
 * @param {string} [wanted] reinforcement always taken when it is offered
 * @param {string} [pilot]
 * @param {(w: object) => void} [look] called after each step, before the events are forgotten
 */
export function survive(seed, robot, level = "fair", wanted, pilot = "ilan", look = () => {}) {
  const save = saveOf(3);
  const run = S.newRun(seed, level, { ...S.kitOf(save), pilot });
  let from = null;
  for (;;) {
    const next = S.evolving(run);
    // Forms are drawn like the rest: every one of them is played.
    if (next !== null) S.evolve(run, Object.keys(FORMS[PILOTS[pilot].arm][next])[(seed >> next) % 2]);
    const w = S.worldOf(run, save, from);
    const act = brain(w, seed + run.wave, robot);
    while (w.mode !== "over" && w.mode !== "won" && w.t < STUCK) {
      step(w, act());
      look(w);
      w.events.length = 0;
    }
    if (w.mode === "over") S.finishRun(save, run, w);
    if (w.mode !== "won") return { run, stuck: w.mode !== "over" };
    if (run.wave >= LAST) return { run, stuck: false };
    S.pass(run, w);
    from = w.me;
    S.choose(run, run.offer.includes(wanted) ? wanted : run.offer[(seed * 13 + run.wave * 7) % 3]);
  }
}

/** Prints how far the attempts went. */
function tell(name, all) {
  const of = (f) => all.map(f).sort((a, b) => a - b);
  const [waves, times] = [of((r) => r.run.wave), of((r) => r.run.time)];
  const mid = (list) => list[list.length >> 1];
  const mean = waves.reduce((a, b) => a + b, 0) / all.length;
  console.log(
    `${name.padEnd(8)} vague ${String(mid(waves)).padStart(3)} (moyenne ${mean.toFixed(1)}, de ${waves[0]} à ${waves.at(-1)})  durée ${mid(times).toFixed(0)} s  bloquées ${all.filter((r) => r.stuck).length}`,
  );
}

/**
 * What one shot is for each weapon: a needle, a swing of the blade, a thread as long as it holds the same enemy, a
 * beam. Returns whether the one in progress has just ended.
 */
const ENDS = {
  ilan: (w, e) => e.type === "touch",
  nova: (w, e) => e.type === "swing",
  suri: (w, e, now) => e.type === "touch" && now.held !== (now.held = w.arm.held.map((h) => h.f.id).join()),
  watcher: (w, e) => e.type === "beam",
};

/**
 * How a pilot plays: distance to the nearest enemy, enemies touched by one shot, ripostes for a hundred enemies.
 * @param {string} pilot
 * @param {number} games
 */
function profile(pilot, games) {
  let [far, steps, blows, touched, counters, kills] = [0, 0, 0, 0, 0, 0];
  let met = new Set();
  const now = { held: "" };
  const all = Array.from({ length: games }, (_, i) =>
    survive(i * 17 + 3, "usual", "fair", undefined, pilot, (w) => {
      if (w.survival.wave > 12) return;
      for (const e of w.events) {
        if (e.type === "touch") met.add(e.id);
        if (e.type === "counter") counters++;
        if (e.type === "kill" && e.kind !== "husk") kills++;
        if (!ENDS[pilot](w, e, now)) continue;
        if (met.size) (blows++, (touched += met.size));
        met = new Set();
      }
      const near = w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul").map((f) => Math.hypot(f.x - w.me.x, f.y - w.me.y) - f.r);
      if (near.length && w.mode === "fight") (steps++, (far += Math.min(...near)));
    }),
  );
  console.log(
    `${pilot.padEnd(8)} distance ${(far / steps).toFixed(1)}  touchés par tir ${(touched / blows).toFixed(2)}  ripostes pour cent abattus ${((100 * counters) / kills).toFixed(0)}`,
  );
  tell(pilot, all);
}

if (process.argv[1] === import.meta.filename) {
  const [, , games = 20, ...more] = process.argv;
  const level = more.at(-1) in { tale: 1, fair: 1, cruel: 1, dawnless: 1 } ? more.at(-1) : "fair";
  const play = (robot, wanted) => Array.from({ length: Number(games) }, (_, i) => survive(i * 17 + 3, robot, level, wanted));
  if (more[0] === "perks") for (const k of [...Object.keys(S.PERKS), undefined]) tell(k ?? "hasard", play("usual", k));
  else if (more[0] === "pilots") for (const k of PILOTS[more[1]] ? [more[1]] : Object.keys(PILOTS)) profile(k, Number(games));
  else for (const robot of Object.keys(LEVELS)) tell(robot, play(robot));
}
