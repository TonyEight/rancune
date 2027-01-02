/**
 * Accords: two powers of the same colour answer each other.
 *
 * One rule for everything that is worn or picked up. A rite cast while something of its colour is at work falls
 * stronger, comes back sooner, gives a part of its price back and makes the other one last. A shard of that colour set
 * on the hull makes the accord perfect.
 */
import { SHARDS } from "./build.js";
import { GRAFTS } from "./limbs.js";
import { RITES } from "./rites.js";
import { fullClock, SPOILS } from "./spoils.js";
import { say } from "./world.js";

/** Name of the accord of each colour. */
export const ACCORDS = {
  pale: "Accord clair",
  bone: "Accord d'os",
  red: "Accord de sang",
  violet: "Accord d'éclipse",
  gold: "Accord d'or",
  jade: "Accord de venin",
};

/** force: of the rite, alone then perfect. back: share of its price. lasts: seconds given back to the clock of the spoils. echo: seconds during which a rite still answers. */
export const ACCORD = { force: 1.45, perfect: 1.9, back: 0.5, wait: 0.45, lasts: 3, echo: 5 };

/**
 * What answers a rite now: names of the powers of its colour that are at work, and whether a shard deepens them.
 * @param {object} w
 * @param {string} id
 */
export function answering(w, id) {
  const { hue } = RITES[id];
  const boons = Object.keys(w.boons).filter((k) => w.boons[k] > 0 && SPOILS[k].hue === hue);
  const graft = w.graft && GRAFTS[w.graft.star].hue === hue ? w.graft.star : null;
  const sung = w.sung && w.sung.id !== id && w.t - w.sung.t < ACCORD.echo && RITES[w.sung.id].hue === hue ? w.sung.id : null;
  const shard = w.build.shards.find((k) => SHARDS[k].hue === hue) ?? null;
  return { hue, boons, graft, sung, shard, found: boons.length > 0 || !!graft || !!sung };
}

/**
 * Force of a rite, once everything that answers it has been heard.
 * @param {object} w
 * @param {{ id: string }} rite
 * @param {{ x: number, y: number }} at
 */
export function accord(w, rite, at) {
  const a = answering(w, rite.id);
  w.sung = { id: rite.id, t: w.t };
  if (!a.found) return 1;
  if (a.boons.length) w.clock = Math.min(fullClock(w), w.clock + ACCORD.lasts);
  rite.wait *= ACCORD.wait;
  w.charge = Math.min(100, w.charge + RITES[rite.id].cost * ACCORD.back);
  w.tally.accords++;
  say(w, "accord", { hue: a.hue, name: ACCORDS[a.hue], perfect: !!a.shard, x: at.x, y: at.y, id: rite.id });
  return a.shard ? ACCORD.perfect : ACCORD.force;
}
