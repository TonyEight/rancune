/**
 * What is seen in the flights without danger: lights to fly into, hidden things, a voice that moves, people carried.
 *
 * Reads the flight and never changes it.
 */
import { clamp } from "./math.js";
import { DOOR, LAMP, LOAD, TUNE } from "./passage.js";
import { FX, HUE, SIGN } from "./render.js";

/** Colour of each light. */
const COLOUR = { pale: "pale", gold: "gold", fight: "violet" };

/**
 * @param {object} d the director
 * @param {object} stage
 */
export function createBeacons(d, stage) {
  const { bit, sparks, shock, lamp } = d;
  const { fx, signs } = stage;
  const wave = (k, a = 0) => 0.5 + 0.5 * Math.sin(d.time * k + a);
  const arc = (x, y, r, part, hue, power = 1, turn = 0) => signs.add(x, y, 0.3, r, r, 0, 0, SIGN.arc, clamp(part), hue, power, turn);
  const halo = (x, y, r, hue, power) => fx.add(x, y, -0.2, r, r, 0, 0, FX.glow, 0, hue, power, 0);
  /** What is carried: a small flame. */
  const soul = (x, y, size, warm = 1) => {
    halo(x, y, size * 2.4, HUE.gold, 1.2 * warm);
    for (let i = 0; i < 2; i++) fx.add(x, y + size * (0.25 + i * 0.3), 0.1, size * (0.62 - i * 0.2), size * (0.8 - i * 0.2), d.time * 0.3 + i, 0, FX.flame, 0, HUE.gold, 1.5 * warm, 0); // prettier-ignore
    halo(x, y, size * 0.5, HUE.bone, 2.2 * warm);
  };

  /** A light to fly into: a column that rises from the ground, and a circle that fills while the ship stays. */
  const door = (o) => {
    const hue = HUE[COLOUR[o.hue]] ?? HUE.pale;
    const breath = 0.85 + 0.15 * wave(3, o.x);
    halo(o.x, o.y, (o.star ? 3.4 : 2.4) * breath + o.held, hue, 1.1 + 1.6 * o.held);
    for (let i = 0; i < 3; i++) halo(o.x, o.y + 0.9 + i * 0.95, 0.75 - i * 0.14, hue, (0.9 - i * 0.24) * breath);
    signs.add(o.x, o.y, 0.3, DOOR.r * breath, DOOR.r * breath, 0, 0, SIGN.ring, 0, hue, 1.1, 0.03);
    if (o.held > 0.02) arc(o.x, o.y, DOOR.r * 1.18, o.held, HUE.gold, 1.6, 0.05);
  };

  /** The night seen from above: a flame where somebody was helped, smoke, water, and the way already flown. */
  const quarters = (map) => {
    const way = map.filter((q) => q.order >= 0).sort((a, b) => a.order - b.order);
    way.forEach((q, i) => {
      const p = way[i - 1];
      if (p) signs.add((p.x + q.x) / 2, (p.y + q.y) / 2, 0.1, Math.hypot(q.x - p.x, q.y - p.y) / 2, 0.05, Math.atan2(q.y - p.y, q.x - p.x), 0, SIGN.line, 0, HUE.bone, 0.45, 0); // prettier-ignore
    });
    for (const { x, y, look } of map) {
      if (look === "lit") (halo(x, y, 1.5 + 0.1 * wave(2, x), HUE.gold, 1.5), halo(x, y, 0.35, HUE.bone, 2));
      if (look === "burnt")
        for (let i = 0; i < 4; i++) {
          const t = (d.time * 0.22 + i / 4) % 1;
          fx.add(
            x + Math.sin(i * 2 + t * 3) * 0.3,
            y + t * 2.2,
            -0.1,
            0.5 + t,
            0.5 + t,
            i + t,
            0,
            FX.smoke,
            0,
            HUE.gold,
            0.7 * (1 - t) * Math.min(1, t * 5),
            0,
          );
        }
      if (look === "drowned")
        for (let i = 0; i < 2; i++) {
          const t = (d.time * 0.3 + i / 2) % 1;
          signs.add(x, y, 0.1, 0.4 + t * 1.3, 0.2 + t * 0.5, 0, 0, SIGN.ring, 0, HUE.jade, 0.7 * (1 - t), 0.02);
        }
    }
  };

  const TASK = {
    light(k, w) {
      halo(w.me.x, w.me.y, LAMP.r * 2.6, HUE.pale, 1.1);
      for (const s of k.spots) {
        const glint = s.found ? 1 : 0.35 + 0.65 * wave(2.2, s.x) ** 6;
        halo(s.x, s.y, s.found ? 1.7 : 0.9, HUE.gold, glint * (s.found ? 1.2 : 1));
        if (!s.found) signs.add(s.x, s.y, 0.3, 0.3 + 0.25 * glint, 0.3 + 0.25 * glint, 0, 0, SIGN.ring, 0, HUE.gold, glint * 1.4, 0.04);
        if (s.held > 0 && !s.found) arc(s.x, s.y, 0.95, s.held, HUE.gold, 1.5);
      }
    },
    signal(k) {
      const [x, y] = k.at;
      const near = k.tuned;
      halo(x, y, 1.9 + near, HUE.pale, 0.9 + near);
      signs.add(x, y, 0.3, TUNE.r, TUNE.r, 0, 0, SIGN.ring, 0, near > 0.5 ? HUE.gold : HUE.pale, 1.2, 0.03);
      // The voice seen: rings that leave it, wide when it is heard.
      for (let i = 0; i < 3; i++) {
        const t = (d.time * 0.7 + i / 3) % 1;
        signs.add(x, y, 0.25, 0.3 + t * TUNE.r, 0.3 + t * TUNE.r, 0, 0, SIGN.ring, 0, HUE.pale, (1 - t) * (0.5 + near), 0.02);
      }
    },
    carry(k) {
      const [x, y] = k.to;
      halo(x, y, 2.4, HUE.pale, 1);
      signs.add(x, y, 0.3, LOAD.home, LOAD.home, 0, 0, SIGN.ring, 0, HUE.pale, 1.3, 0.04);
      k.loads.forEach((l, i) => {
        if (l.home) return soul(x + (i - 1) * 0.55, y - 0.1, 0.42, 1.2);
        soul(l.x, l.y, 0.5);
        if (!l.held) signs.add(l.x, l.y, 0.3, LOAD.r, LOAD.r, 0, 0, SIGN.ring, 0, HUE.gold, 0.6 + 0.6 * wave(4, i), 0.03);
      });
    },
    flee(k, w) {
      // How long is left, around the ship: it is the only thing to know.
      arc(w.me.x, w.me.y, 0.95, k.past / (k.past + Math.max(0, k.rest)), HUE.pale, 1.1);
    },
  };

  const shows = {
    chosen(e) {
      shock(e.x, e.y, 0.9, 2);
      lamp(e.x, e.y, 1.6, [1.6, 1.3, 0.8], 0.5);
      sparks(e.x, e.y, 34, 13, { hue: HUE.gold });
      bit(FX.wave, e.x, e.y, { w: 1, h: 1, life: 0.5, hue: HUE.gold, grow: 3, power: 2, z: 1 });
    },
    lift: (e) => sparks(e.x, e.y, 10, 6, { hue: HUE.gold }),
    slip: (e) => sparks(e.x, e.y, 8, 5, { hue: HUE.pale }),
    seen(e) {
      shock(e.x, e.y, 0.5, 1.2);
      lamp(e.x, e.y, 1, [1.6, 1.6, 1.4], 0.25);
    },
  };

  return {
    shows,
    /** @param {object} w */
    draw(w) {
      const t = w.drill;
      if (t?.kind !== "passage") return;
      if (t.map) quarters(t.map);
      for (const o of t.doors ?? []) door(o);
      if (t.task) TASK[t.task.kind](t.task, w);
    },
  };
}
