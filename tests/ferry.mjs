/** Plays whole nights of the crossing with the three robots: how many arrive, with how many people, and how long it takes. */
import { PILOTS } from "../src/js/arms.js";
import * as C from "../src/js/crossing.js";
import { PEOPLE, strengths } from "../src/js/passengers.js";
import { newSave } from "../src/js/save.js";
import { step } from "../src/js/world.js";
import { brain, LEVELS } from "./robot.mjs";

/** A save where three stars have fallen. */
const ready = () => Object.assign(newSave(), { started: true, night: 4, best: { night: 4, hours: 8 } });

/**
 * One night, to its end. The robot takes whoever completes a pair, then whoever brings something new.
 * @param {object} save
 * @param {{ seed: number, robot: string, level: string, pilot: string, mind?: boolean }} how
 */
export function night(save, { seed, robot, level, pilot, mind = true }) {
  const run = C.newNight(save, { seed, pilot, worn: ["crown", "palm"], set: [], level });
  const told = { legs: [], raids: 0, cut: 0, fell: 0, back: 0, lost: 0, joined: 0 };
  for (;;) {
    const id = C.confiding(run);
    if (id) C.trust(run, id);
    const who = C.asking(run);
    if (who) C.reply(run, who, seed % 2 ? "truth" : "lie");
    const crew = run.aboard.map((p) => p.id);
    for (const next of C.waitingAt(run)
      .map((k) => [k, strengths([...crew, k].map((x) => ({ id: x })))])
      .sort((a, b) => b[1].duos.size - a[1].duos.size || Object.keys(b[1].gifts).length - Object.keys(a[1].gifts).length))
      if (crew.length < C.seatsAt(run.leg)) crew.push(next[0]);
    C.embark(run, crew);
    const w = C.seaOf(run, save);
    const act = brain(w, seed + run.leg, { ...LEVELS[robot], mind });
    while (w.t < 1500 && w.mode !== "over" && w.mode !== "won") {
      step(w, act());
      for (const e of w.events) {
        if (e.type === "raid") told.raids++;
        if (e.type === "raidCut") told.cut++;
        if (e.type === "boatHit") told.fell++;
        if (e.type === "aboard") told.back++;
        if (e.type === "drowned") told.lost++;
        if (e.type === "rejoined") told.joined++;
      }
      w.events.length = 0;
    }
    told.legs.push(w.t);
    told.stuck = ["fight", "held", "strike"].includes(w.mode);
    if (told.stuck && process.env.WHY)
      console.log(
        seed,
        run.leg,
        w.act,
        w.foes
          .filter((f) => !f.away)
          .map((f) => f.kind)
          .join(),
        w.beat,
      );
    if (w.mode !== "won") return { ...told, ...C.endNight(save, run, w), leg: run.leg, time: run.time };
    C.berth(run, w);
    if (run.leg > C.LEGS) return { ...told, ...C.endNight(save, run), leg: C.LEGS + 1, time: run.time };
  }
}

if (process.argv[1] === import.meta.filename) {
  const [, , games = 20, level = "fair", only, until] = process.argv;
  if (only === "register") {
    // Nights until every name is back, then until every pair has been made with every pilot.
    const save = ready();
    save.best.night = 6;
    for (let n = 1, full = 0; n < 200; n++) {
      night(save, { seed: n * 37, robot: "usual", level, pilot: Object.keys(PILOTS)[n % 4] });
      if (!full && save.crossing.names.length === Object.keys(PEOPLE).length) console.log(`registre complet à la nuit ${(full = n)}`);
      if (C.pairsOf(save) === 32 || n === 199) {
        console.log(`${C.pairsOf(save)} duos à la nuit ${n}`);
        break;
      }
    }
  } else
    for (const robot of Object.keys(LEVELS))
      for (const pilot of only === "pilots" ? Object.keys(PILOTS) : ["ilan"])
        for (const mind of until === "blind" ? [false, true] : [true]) {
          const all = Array.from({ length: Number(games) }, (_, i) => night(ready(), { seed: i * 17 + 3, robot, level, pilot, mind }));
          const mean = (f) => all.reduce((a, r) => a + f(r), 0) / all.length;
          const won = all.filter((r) => r.won);
          console.log(
            `${robot.padEnd(7)} ${pilot.padEnd(8)}${mind ? "" : "ignore le bac "} arrivées ${((100 * won.length) / all.length).toFixed(0)} %  quai ${mean((r) => r.leg).toFixed(1)}  ramenés ${(won.reduce((a, r) => a + r.kept.length, 0) / (won.length || 1)).toFixed(1)}  durée ${(won.reduce((a, r) => a + r.time, 0) / (won.length || 1)).toFixed(0)} s  attaques ${mean((r) => r.raids).toFixed(0)} coupées ${mean((r) => r.cut).toFixed(0)}  à l'eau ${mean((r) => r.fell).toFixed(1)} repris ${mean((r) => r.back).toFixed(1)} perdus ${mean((r) => r.lost).toFixed(1)}  bloquées ${all.filter((r) => r.stuck).length}`,
          );
        }
}
