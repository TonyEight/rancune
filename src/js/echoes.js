/**
 * What was said on the ground and comes back in the sky: five answers of the player change something in the fights.
 *
 * Two of them are on the way of everybody. The first answer, on the quay, decides how close Suri flies. What is said to
 * Nova, in front of the ferry, decides whether she comes or only watches. The three others bring somebody back, once in
 * a fight. The screen and the sounds read the events "visit" and "visited": nothing here touches them.
 */
import { orbless, say, wound } from "./world.js";

/** The night that has no night, after which nobody comes back. */
const DREAM = 6;

/** Distance that Suri keeps, on the side of the ship: after the lie, when nothing is settled, after the confession. */
export const GAPS = { near: 1.05, plain: 1.7, far: 2.9 };

/**
 * Those who come back. flag: what has been decided, star: whether they come against a star, name and text: what is
 * written when they arrive.
 */
export const ECHOES = {
  kid: { flag: "spared", star: true, name: "Le pilote épargné", text: "Il t'ouvre la voie." },
  nova: { flag: "novaTruth", star: false, name: "Nova", text: "Tu lui as dit la vérité. Elle passe devant." },
  hall: { flag: "josue", star: false, name: "La halle rallumée", text: "D'en bas, on les éblouit pour toi." },
  convoy: { flag: "convoy", star: true, name: "Les voix du convoi", text: "Elles prendront un coup à ta place." },
};

/**
 * Distance that Suri keeps. After a lie she stays very close, until the day she learns it.
 * @param {string[]} flags
 * @returns {keyof typeof GAPS}
 */
export function gapOf(flags) {
  if (["confessed", "late", "public", "awa", "exposed"].some((f) => flags.includes(f))) return "far";
  return flags.includes("lied") ? "near" : "plain";
}

/**
 * What the answers of the player bring to a fight. One visit only: they take turns from one fight to the next.
 * @param {{ night: number, flags: string[], done: object }} save
 * @param {{ star: boolean, ally: string | null }} fight
 */
export function echoesOf({ night, flags, done }, { star, ally }) {
  const none = { gap: "plain", visit: null, aloof: false };
  if (night >= DREAM) return none;
  const come = Object.keys(ECHOES).filter((id) => {
    const e = ECHOES[id];
    return flags.includes(e.flag) && (e.star || !star) && !(id === "nova" && ally === "nova");
  });
  return {
    gap: gapOf(flags),
    visit: come.length ? come[Object.keys(done).length % come.length] : null,
    // She came, and she does not help: far behind the fight, a ship that does not move.
    aloof: flags.includes("excuse") && !flags.includes("novaAlly") && !star && ally !== "nova",
  };
}

/** Speed of a ship that crosses the field, half width of the way it opens, and what it does to whoever stands there. */
const PASS = { speed: 9, wide: 1.5, blow: 42 };

/** Seconds of the second act before somebody comes: the place has said its own turn by then. */
const SETTLE = 9;

/**
 * Lane where the most enemies are.
 * @param {object} w
 */
const thickest = (w) => {
  const near = (x) => w.foes.filter((f) => !f.away && !f.dead && Math.abs(f.x - x) < PASS.wide).length;
  return [0, -1.5, 1.5, -3, 3].reduce((best, x) => (near(x) > near(best) ? x : best));
};

/**
 * One step of a visit. It comes with the second act, never twice in a fight.
 * @param {object} w
 * @param {number} dt
 */
export function visit(w, dt) {
  const e = w.echo;
  if (!e || e.done) return;
  if (!e.on) {
    const second = w.act >= 1 || w.foes.some((f) => f.star && f.phase >= 2);
    if (!second || w.breath > 0 || w.mode !== "fight" || w.seized > 0 || w.sky) return;
    e.t += dt;
    if (e.t < SETTLE) return;
    Object.assign(e, { on: true, t: 0, x: thickest(w), y: w.edge.low - 1.5 });
    say(w, "visit", { id: e.id, x: e.x, y: e.y, name: ECHOES[e.id].name, text: ECHOES[e.id].text });
    if (e.id === "convoy") {
      w.me.veil = Math.min(2, w.me.veil + 1);
      e.done = true;
    }
    return;
  }
  e.t += dt;
  if (e.id === "hall") {
    // The lights come up from the ground, then nothing moves for a moment.
    if (e.t < 0.5) return;
    orbless(w, () => true);
    w.still = Math.max(w.still, 1.6);
    e.done = true;
    return say(w, "visited", { id: e.id });
  }
  e.y += PASS.speed * dt;
  orbless(w, (o) => Math.abs(o.x - e.x) < PASS.wide && Math.abs(o.y - e.y) < 1.4);
  for (const f of w.foes) {
    if (f.dead || f.away || f.kind === "soul" || e.struck.includes(f.id)) continue;
    if (Math.abs(f.x - e.x) > PASS.wide || Math.abs(f.y - e.y) > 0.9) continue;
    e.struck.push(f.id);
    wound(w, f, PASS.blow * (e.id === "nova" ? 1.5 : 1), { how: "slash", angle: Math.PI / 2 });
  }
  if (e.y > w.edge.top + 3) e.done = true;
}

/**
 * Side place of an ally, in units from the ship.
 * @param {{ who: string, gap?: keyof typeof GAPS }} ally
 * @param {number} side -1 or 1
 */
export const besides = ({ who, gap = "plain" }, side) => side * (who === "suri" ? GAPS[gap] : GAPS.plain);

/**
 * New visit of a fight.
 * @param {string | null} id
 */
export const newVisit = (id) => (id ? { id, t: 0, x: 0, y: 0, on: false, done: false, struck: [] } : null);
