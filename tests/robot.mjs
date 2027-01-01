/** Robots that play the rules without any screen, to set the difficulty and find dead ends. */
import { FORMS } from "../src/js/arms.js";
import { FIGHTS } from "../src/js/fights.js";
import { charged, guarded, newWorld, prey as target, step, STEP, RING, inZone } from "../src/js/world.js";
import { degreeOf } from "../src/js/dark.js";
import { allyOf } from "../src/js/limbs.js";
import { chance, newChance } from "../src/js/math.js";
import { rivals, SPOILS } from "../src/js/spoils.js";

/** Three ways to play: clumsy, usual, expert. */
export const LEVELS = {
  clumsy: { see: 0.35, react: 14, aim: 0.25, marks: 3, speed: 9 },
  usual: { see: 0.6, react: 8, aim: 0.55, marks: 5, speed: 12 },
  expert: { see: 0.95, react: 3, aim: 0.9, marks: 6, speed: 16 },
};

/** How each weapon is played. near: distance kept under the prey, brave: share of the shots still feared. */
const HANDS = {
  needles: { brave: 1 },
  blade: { near: 1.5, brave: 0.45 },
  thread: { sway: 2.6, brave: 1 },
  beam: { line: 1.5, brave: 1 },
};

/**
 * What a place costs to a robot that looks after the ferry: people in the water first, then the ferry itself when
 * something aims at it and there are enough marks to close a figure around it.
 * @param {object} w
 * @param {number} x
 * @param {number} y
 * @param {number} marked
 */
function minding(w, x, y, marked) {
  const swimmer = w.boat.swimmers[0];
  if (swimmer) return Math.hypot(swimmer.x - x, swimmer.y - y) * 5;
  const danger = w.boat.raid || w.orbs.some((o) => o.boat);
  return danger && marked >= 2 ? Math.max(0, Math.hypot(w.boat.x - x, w.boat.y - y) - 1.6) * 3 : 0;
}

/** The enemy that a hand at rest would go for: a player sees it wherever the ship is going. */
const nearest = (w) => target({ ...w, me: { ...w.me, push: [0, 0] } });

/**
 * A player for one fight: returns a function that gives the gestures of each step.
 * @param {object} w
 * @param {number} seed
 * @param {string} level
 */
export function brain(w, seed, level = "usual") {
  const skill = typeof level === "string" ? LEVELS[level] : level;
  const luck = newChance(seed + 99);
  const hand = HANDS[w.arm?.kind ?? "needles"];
  let [goal, tick, will] = [[0, -5], 0, 0];
  /** Steps left before the breakthrough that crosses the shots, then the enemy that the hand flies into, and until when. */
  let [lean, at, given] = [0, null, 0];
  return () => {
    tick++;
    const input = { dx: 0, dy: 0, hold: true, press: false };
    if (w.mode === "held") {
      input.hold = false;
      if (!will) will = RING + 0.12 + (chance(luck) < skill.aim ? (chance(luck) - 0.5) * 0.08 : 0.25 + chance(luck) * 0.2);
      if (w.held.t >= will) input.press = true;
    } else will = 0;
    if (w.mode === "fight") {
      if (w.rites.length && tick % 20 === 0) {
        // Rites leave when many enemies are there, or many shots are close.
        const [crowd, danger] = [
          w.foes.filter((f) => !f.away && f.kind !== "soul" && f.kind !== "nerve").length,
          w.orbs.filter((o) => Math.hypot(o.x - w.me.x, o.y - w.me.y) < 2.6).length,
        ];
        const slot = tick % 40 === 0 ? 0 : 1;
        if (w.charge > 55 && (crowd > 3 || danger > 5) && chance(luck) < skill.aim) input.rite = slot;
      }
      const marked = w.foes.filter((f) => f.mark > 0 && !f.dead && !f.away).length;
      const many = Math.min(
        skill.marks,
        Math.max(
          3,
          w.foes.filter((f) => !f.dead && !f.away && !f.unmarked && !guarded(f) && (f.kind !== "nerve" || !f.shut || f.mark > 0)).length,
        ),
      );
      // A robot may have its own reason to lift the thumb: see figure.mjs.
      if (skill.mind && w.boat && marked >= 2 && w.charge > 15 && w.seized <= 0) {
        const danger = w.boat.raid?.t > 1.2 || w.orbs.some((o) => o.boat);
        if (danger && marked >= 3 && Math.hypot(w.boat.x - w.me.x, w.boat.y - w.me.y) < 2.4) input.hold = false;
      }
      if ((skill.lift ? skill.lift(w, marked) : marked >= many) && w.charge > 22 && w.seized <= 0) input.hold = false;
      if (tick % 15 === 7) {
        // The eye: a sky of her own is the best answer to the one of a star, and the beast is never far above ninety.
        const degree = degreeOf(w);
        const near = w.orbs.filter((o) => Math.hypot(o.x - w.me.x, o.y - w.me.y) < 2.4).length;
        const useful = degree > 2 || (degree === 2 && (near > 4 || w.sky)) || (degree && (w.foes.length > 5 || w.grip > 90));
        if (useful && chance(luck) < skill.aim) input.dark = true;
      }
      // The beast pulls: whoever has little to lose lets her tear, the others bring her back into the circle.
      const reins = skill.rein !== false && w.reins && (skill.rein || (w.me.lives > 1 && w.me.lives < 4 && skill.see > 0.5));
      if (reins) goal = [w.reins.x, w.reins.y];
      if (tick % skill.react === 0 && !reins) {
        // A spoil that would end a running effect, or that lies under an enemy, is left alone. Some stay up there: the robot climbs for them.
        const spoil =
          w.gift ??
          w.spoils.find(
            (s) =>
              !rivals(w, s.kind).some((k) => w.boons[k] > 1) && !w.foes.some((f) => !f.away && Math.hypot(f.x - s.x, f.y - s.y) < f.r + 1),
          ) ??
          w.severed[0] ??
          w.embers[0];
        const top =
          spoil === w.gift && spoil ? Math.max(2, spoil.y) : SPOILS[spoil?.kind]?.fall === 0 ? Math.max(2, spoil.y) : Math.max(2, w.me.y);
        /** At close quarters, the prey is the one that is the easiest to reach. */
        const close =
          hand.near &&
          w.foes
            .filter((f) => !f.away && f.kind !== "soul" && !(f.lit > 0) && f.y < 7.6 && f.y > -6)
            .sort((a, b) => Math.hypot(a.x - w.me.x, a.y - w.me.y) - Math.hypot(b.x - w.me.x, b.y - w.me.y))[0];
        const held = hand.sway && w.arm.held[0]?.f;
        const cost = (x, y) => {
          let c = 0;
          for (const o of w.orbs) {
            if (Math.hypot(o.x - w.me.x, o.y - w.me.y) > 5) continue;
            for (const t of [0.05, 0.18, 0.35, 0.55]) {
              const d = Math.hypot(o.x + o.vx * t - x, o.y + o.vy * t - y);
              if (d < 1.1) c += ((1.1 - d) * 6 * skill.see * hand.brave) / (t + 0.2);
            }
          }
          for (const z of w.zones) if (z.t < z.warn + z.last && inZone(z, x, y, 0.45)) c += 20 * skill.see;
          for (const f of w.foes)
            if (!f.away && f.kind !== "soul" && f.kind !== "nerve" && !f.giant && (!hand.near || f.rush || f.star))
              c += Math.max(0, (hand.near ? f.r + 0.5 : 1.9) - Math.hypot(f.x - x, f.y - y)) * 8;
          const prey =
            skill.prey?.(w) ??
            w.sky?.knot ??
            w.foes
              .filter(
                (f) =>
                  !f.away && !f.mark && f.kind !== "soul" && !(f.lit > 0) && !guarded(f) && !f.giant && (f.kind !== "nerve" || !f.shut),
              )
              .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ??
            w.foes[0];
          // People in the air and embers are worth a detour, not a wound.
          const soul = w.foes.find((f) => f.kind === "soul" && f.y < 3);
          if (soul) c += Math.hypot(soul.x - x, soul.y - y) * 0.9 * skill.see;
          if (skill.mind && w.boat) c += minding(w, x, y, marked);
          if (spoil) c += Math.hypot(spoil.x - x, spoil.y - y) * 0.5 * skill.see;
          if (close) {
            // Just under it, or behind the door of a bearer.
            const at = close.guard ? close.y + hand.near : close.y - hand.near - (close.star ? close.r * 0.7 : 0);
            return c + Math.hypot(close.x - x, at - y) * 2 + Math.max(0, Math.abs(x) - 4.2) * 2;
          }
          // The thread cuts when the hand sweeps: from one side of the enemy to the other.
          if (held) c += Math.abs(held.x + Math.sin(w.t * 3.4) * hand.sway - x) * 0.9;
          else if (prey) c += Math.abs(prey.x - x) * 0.8 * (hand.line ?? 1);
          return c + Math.abs(y + 5) * 0.35 + Math.max(0, Math.abs(x) - 3.8) * 2;
        };
        let best = Infinity;
        for (let i = 0; i < 26; i++) {
          const [x, y] = i ? [w.me.x + (chance(luck) - 0.5) * 5, w.me.y + (chance(luck) - 0.5) * 4] : [w.me.x, w.me.y];
          if (x < w.edge.left || x > w.edge.right || y < w.edge.low || y > Math.min(close ? 7 : top, w.edge.top)) continue;
          const c = cost(x, y);
          if (c < best) [best, goal] = [c, [x, y]];
        }
        // Surrounded, the thumb lifts: with three marks it opens a constellation, without them it crosses the shots.
        // An enemy that gathers itself, or a door, is flown into, the thumb down, whatever the marks.
        if (w.me.dashWait <= 0 && !lean && !at) {
          if (best > 14 && chance(luck) < skill.see) {
            if (marked < 3) lean = 1;
            else if (w.charge > 22 && w.seized <= 0 && !skill.lift) input.hold = false;
          } else if (chance(luck) < skill.aim && nearest(w)) [at, given] = [nearest(w), tick + 40];
        }
      }
      if (lean > 0 && !--lean) input.press = true;
      if (at && (tick > given || w.me.leap || w.oaths.has("still") || !charged(w, at))) at = null;
      const [hx, hy] = w.me.leap?.home ?? [w.me.x, w.me.y];
      const [tx, ty] = at ? [at.x, at.y] : goal;
      const [gx, gy] = [tx - hx, ty - hy];
      const l = Math.hypot(gx, gy) || 1;
      const m = Math.min(l, skill.speed * STEP);
      [input.dx, input.dy] = [(gx / l) * m, (gy / l) * m];
    }
    return input;
  };
}

/**
 * Plays one fight to its end.
 * @param {{ seed: number, fight: string, night?: number, hero?: object, lives?: number, robot?: string, limit?: number }} from
 */
export function play({ seed, fight, night = 1, robot = "usual", limit = 420, ...more }) {
  const w = newWorld({
    seed,
    fight,
    night,
    hero: {},
    forms: formsOf(nightOf(fight), seed),
    ally: allyOf({ night: nightOf(fight) || night }, fight),
    ...more,
  });
  const act = brain(w, seed, robot);
  const events = {};
  while (w.t < limit && w.mode !== "over" && w.mode !== "won") {
    step(w, act());
    for (const e of w.events) {
      const name = e.type === "blow" ? `blow:${e.blow}` : e.type;
      events[name] = (events[name] || 0) + 1;
    }
    w.events.length = 0;
  }
  return { mode: w.mode, time: w.t, lives: w.me.lives, grip: w.grip, tally: w.tally, events, world: w };
}

/** Fights of each night, the star last. */
const NIGHTS = Object.keys(FIGHTS).reduce(
  (nights, fight) => {
    nights.at(-1).push(fight);
    if (FIGHTS[fight].star) nights.push([]);
    return nights;
  },
  [[]],
);

/**
 * Night of a fight.
 * @param {string} fight
 */
export const nightOf = (fight) => NIGHTS.findIndex((n) => n.includes(fight)) + 1;

/**
 * Forms of the needles that a player has on a night. Both are played, one game out of two.
 * @param {number} night
 * @param {number} seed
 */
export const formsOf = (night, seed) => FORMS.needles.map((two, i) => (night > [1, 3][i] ? Object.keys(two)[(seed >> i) % 2] : null));

/**
 * Hero of an ordinary player on a night: points spread evenly, two rites found on the way.
 * @param {number} night
 * @param {boolean} late whether the fights of the night have already been won
 */
export function heroOf(night, late = false) {
  const points = Math.round((night - 1) * 4.6 + (late ? 3 : 1));
  const keys = ["power", "will", "rate", "reflex"];
  const qualities = Object.fromEntries(keys.map((k, i) => [k, Math.floor((points + 3 - i) / 4)]));
  const worn =
    night === 1 && !late
      ? []
      : [
          ["swarm", "suture"],
          ["palm", "grasp"],
          ["web", "sting"],
          ["toll", "absence"],
          ["suns", "call"],
          ["crown", "slough"],
          ["trail", "scales"],
        ][night - 1];
  const rank = Math.min(3, 1 + Math.floor(night / 2));
  return {
    qualities,
    worn,
    rites: Object.fromEntries(worn.map((k) => [k, 1])),
    slots: [rank, rank],
    set: ["tooth", "nail", "breath"].slice(0, night),
  };
}
