/**
 * Plays every fight of the story with the three robots and prints how they end.
 * Usage: npm run test:bots -- 20 [fight] [level]
 */
import { FIGHTS } from "../src/js/fights.js";
import { RANKS, rankOf } from "../src/js/ranks.js";
import { heroOf, LEVELS, nightOf, play } from "./robot.mjs";

const [, , games = 8, only, level = "fair"] = process.argv;
for (const robot of Object.keys(LEVELS))
  for (const fight of Object.keys(FIGHTS)) {
    if (only && only !== "all" && fight !== only) continue;
    const night = nightOf(fight);
    const all = Array.from({ length: Number(games) }, (_, i) =>
      play({ seed: 100 + i, fight, night, robot, level, hero: heroOf(night, FIGHTS[fight].star) }),
    );
    const mean = (f) => (all.reduce((s, r) => s + f(r), 0) / all.length).toFixed(1);
    const share = (m) => `${Math.round((100 * all.filter((r) => r.mode === m).length) / all.length)}%`;
    const columns = {
      gagné: share("won"),
      "sans fin": share("fight"),
      durée: mean((r) => r.time),
      vies: mean((r) => r.lives),
      touché: mean((r) => r.tally.hurt),
      frappes: mean((r) => r.tally.strikes),
      justes: mean((r) => r.tally.perfect),
      éclipse: mean((r) => r.events["blow:eclipse"] || 0),
      percées: mean((r) => r.tally.pierces),
      ripostes: mean((r) => r.tally.counters),
      rites: mean((r) => r.tally.rites),
      braises: mean((r) => r.tally.embers),
      sauvés: mean((r) => r.tally.saved),
      dépouilles: mean((r) => r.tally.spoils),
      laissées: mean((r) => r.tally.dropped),
      bête: mean((r) => r.events.seized || 0),
      xp: mean((r) => r.tally.xp),
      rangs: RANKS.map((k) => all.filter((r) => r.mode === "won" && rankOf(r.tally, fight).rank === k).length).join("/"),
    };
    console.log(robot.padEnd(7), fight.padEnd(11), ...Object.entries(columns).map(([k, v]) => `${k} ${v.padStart(5)}`));
  }
