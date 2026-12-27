/** Plays many waves with the three robots and prints how they end. Usage: npm run test:bots -- 20 */
import { play, LEVELS } from "./robot.mjs";
import { WAVES } from "../src/js/waves.js";

const games = Number(process.argv[2] || 12);
for (const level of Object.keys(LEVELS))
  for (let wave = 0; wave < 4; wave++) {
    const all = Array.from({ length: games }, (_, i) =>
      play({ seed: 100 + i, wave, level, hero: { qualities: { power: wave, rate: Math.min(wave, 2) } } }),
    );
    const mean = (f) => (all.reduce((s, r) => s + f(r), 0) / games).toFixed(1);
    const share = (m) => `${Math.round((100 * all.filter((r) => r.mode === m).length) / games)}%`;
    console.log(
      level.padEnd(7),
      WAVES[wave].padEnd(12),
      "gagné",
      share("won").padStart(4),
      "sans fin",
      share("fight").padStart(3),
      "durée",
      mean((r) => r.time).padStart(6),
      "vies",
      mean((r) => r.lives),
      "frappes",
      mean((r) => r.tally.strikes),
      "justes",
      mean((r) => r.tally.perfect),
      "lame",
      mean((r) => r.events["blow:blade"] || 0),
      "méduse",
      mean((r) => r.events["blow:medusa"] || 0),
      "éclipse",
      mean((r) => r.events["blow:eclipse"] || 0),
      "emprise",
      mean((r) => r.events.seized || 0),
      "xp",
      mean((r) => r.tally.xp),
    );
  }
