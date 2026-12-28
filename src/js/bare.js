/**
 * A star without limbs: she has lost the three attacks they carried, and fights in a way that nobody has seen yet.
 *
 * She leaves her place in the sky, and the player has to learn her again. Each way is one gesture that repeats, always
 * announced, with a moment when a riposte can break it.
 */
import { crown, fan } from "./foes.js";
import { chase, clamp, TAU } from "./math.js";
import { between, orb, say, threat, toward } from "./world.js";

/** What the player reads, and what she does. pace: how fast, 1 being hers with all her limbs. charge: from 0 to 1, the moment before she strikes. */
export const BARE = {
  // She beats like a heart, and comes lower with each beat.
  betelgeuse: {
    name: "Son coeur bat à nu",
    pace: 1.2,
    text: "Elle descend à chaque battement. Repousse-la d'une constellation.",
    step(w, s, dt) {
      s.sink = Math.min(1, (s.sink ?? 0) + dt * 0.055);
      place(s, Math.sin(s.t * 0.7) * 2.4, 5.2 - 4.4 * s.sink, 2.4, dt);
      if (!beat(s, 1.5)) return;
      crown(w, s, 26, 3.4, 0, { gap: toward(w, s.x, s.y) + between(w, -0.5, 0.5), wide: 0.36 });
      if (++s.step % 3 === 0) crown(w, s, 20, 2.3, 0.1, { gap: toward(w, s.x, s.y), wide: 0.5 });
      say(w, "slam", { x: s.x, y: s.y, soft: true });
    },
  },
  // Without a tail, she throws herself.
  antares: {
    name: "Elle n'a plus de queue, elle bondit",
    pace: 0.9,
    text: "Elle vise, puis traverse le ciel. Écarte-toi, et frappe quand elle se pose.",
    step(w, s, dt) {
      const k = s.clock % 2.3;
      s.charge = clamp((k - 0.5) / 0.9);
      if (k < 1.4) s.leapt = false;
      if (k < 0.5) return place(s, s.x, Math.max(s.y, 3.4), 3, dt);
      if (!s.locked) {
        s.locked = true;
        s.goal = [clamp(w.me.x, -3.6, 3.6), clamp(w.me.y + 0.4, -6, 1)];
        threat(w, { by: s.id, shape: "line", x: s.x, y: s.y, x2: s.goal[0], y2: s.goal[1], r: 1.05, warn: 0.9, last: 0.2, slash: true });
        say(w, "lock", { x: s.x, y: s.y });
      }
      if (k > 1.4 && !s.leapt) {
        [s.leapt, s.locked, s.back] = [true, false, 1.1];
        [s.x, s.y] = s.goal;
        crown(w, s, 18, 3, between(w, 0, 1), { more: { push: 0.4 } });
        say(w, "slam", { x: s.x, y: s.y, soft: true });
      }
      // She stays where she fell for a moment, open to blows, then climbs back.
      if (s.leapt && (s.back -= dt) < 0) place(s, -s.goal[0] * 0.8, 5, 2.2, dt);
    },
  },
  // She blinks: never twice at the same place.
  mira: {
    name: "Elle clignote",
    pace: 1.4,
    text: "Elle disparaît et revient ailleurs. Une riposte la garde allumée.",
    step(w, s, dt) {
      const k = s.clock % 2.6;
      s.hidden = k < 0.45 ? clamp(1 - k / 0.35) : clamp((k - 2.2) / 0.35);
      s.away = s.hidden > 0.6;
      s.charge = clamp((k - 0.7) / 0.8);
      if (k > 2.45 && !s.moved) {
        s.moved = true;
        [s.x, s.y] = [clamp(-s.x + between(w, -2.4, 2.4), -3.4, 3.4), between(w, 1.6, 5.8)];
        say(w, "appear", { x: s.x, y: s.y });
      }
      if (k < 0.5) [s.moved, s.fired] = [false, false];
      if (k < 1.5 || s.fired) return;
      s.fired = true;
      crown(w, s, 30, 3.6, 0, { gap: toward(w, s.x, s.y) + between(w, -0.6, 0.6), wide: 0.4 });
      fan(w, s, 5, 0.8, 5.4);
    },
  },
  // The balance has lost its arms: the whole star swings.
  capella: {
    name: "La balance s'est renversée",
    pace: 1.15,
    text: "Elle passe d'un bord à l'autre et brûle son côté. Croise-la en perçant.",
    step(w, s, dt) {
      const k = s.clock % 2.5;
      s.side_ ??= 1;
      s.charge = clamp(k / 1.2);
      if (k < 1.2) {
        place(s, s.side_ * 3.2, 4.4, 3, dt);
        if (!s.locked) {
          s.locked = true;
          threat(w, {
            by: s.id,
            shape: "line",
            x: s.side_ * 2.5,
            y: 9.5,
            x2: s.side_ * 2.5,
            y2: -9.5,
            r: 2.35,
            warn: 1.2,
            last: 0.22,
            scale: true,
          });
          say(w, "scale", { side: s.side_ });
        }
        return;
      }
      if (s.locked) {
        s.locked = false;
        s.side_ *= -1;
        fan(w, s, 7, 1.3, 4.6);
      }
      place(s, s.side_ * 3.2, 2.2, 3.2, dt);
    },
  },
  // One eye, no lid: it sweeps the field without stopping.
  algol: {
    name: "Son oeil ne se ferme plus",
    pace: 0.9,
    text: "Son regard balaie le ciel. Passe dessous en perçant, jamais deux fois au même endroit.",
    step(w, s, dt) {
      place(s, Math.sin(s.t * 0.5) * 1.2, 5.4, 2, dt);
      const k = s.clock % 3.6;
      s.charge = clamp((k - 0.3) / 1);
      const n = Math.floor((k - 0.3) / 0.2);
      if (k < 0.3) return void ([s.sent, s.way_] = [-1, Math.sign(w.me.x - s.x) || 1]);
      if (n > (s.sent ?? -1) && n < 8) {
        s.sent = n;
        const a = -Math.PI / 2 + s.way_ * (0.72 - n * 0.144);
        threat(w, {
          by: s.id,
          shape: "line",
          x: s.x,
          y: s.y,
          x2: s.x + Math.cos(a) * 24,
          y2: s.y + Math.sin(a) * 24,
          r: 0.42,
          warn: 0.95,
          last: 0.22,
          beam: true,
        });
        if (n % 5 === 0) say(w, "tick", { x: s.x, y: s.y });
      }
    },
  },
  // The painted sun goes down: the noon it kept comes from the side.
  sol: {
    name: "Le soleil se couche",
    pace: 0.9,
    text: "La lumière rase vient de côté. Change d'étage à chaque rayon.",
    step(w, s, dt) {
      place(s, Math.cos(s.t * 0.45) * 3.3, 2.6 + Math.sin(s.t * 0.9) * 2.6, 1.6, dt);
      s.charge = clamp((s.clock % 1.5) / 1.2);
      if (!beat(s, 1.5)) return;
      const y = clamp(w.me.y, -7, 2);
      for (const d of ++s.step % 2 ? [0] : [-2.6, 2.6])
        threat(w, { by: s.id, shape: "line", x: -5.5, y: y + d, x2: 5.5, y2: y + d, r: 0.7, warn: 1.05, last: 0.26, beam: true });
      crown(w, s, 14, 2.9, between(w, 0, 1));
    },
  },
  // She knows every gesture: she draws them all, one after the other, without a breath.
  vesper: {
    name: "Elle écrit sans plume",
    pace: 1.05,
    text: "Trois points, cinq, sept, sans s'arrêter. Le milieu reste toujours libre un instant.",
    step(w, s, dt) {
      place(s, Math.sin(s.t * 0.9) * 2.8, 4.6 + Math.cos(s.t * 1.3) * 1.1, 2.6, dt);
      s.charge = clamp((s.clock % 1.15) / 0.95);
      if (!beat(s, 1.15)) return;
      const sides = [3, 5, 7][s.step++ % 3];
      const [from, r] = [between(w, 0, TAU), 1.4 + 0.14 * sides];
      const points = Array.from({ length: sides }, (_, i) => [
        w.me.x + Math.cos(from + (i / sides) * TAU) * r,
        w.me.y + Math.sin(from + (i / sides) * TAU) * r,
      ]);
      threat(w, { by: s.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 0.95, last: 0.16, after: 0.25 });
      for (const side of [-1, 1]) orb(w, s.x + side, s.y, toward(w, s.x, s.y) + side * 0.3, 4.6, { shape: 1, r: 0.14 });
      if (sides === 7) crown(w, s, 22, 3.2, 0, { gap: toward(w, s.x, s.y), wide: 0.4 });
      say(w, "cage", { x: w.me.x, y: w.me.y });
    },
  },
};

/**
 * Moves a star toward a place of her own.
 * @param {object} s
 * @param {number} x
 * @param {number} y
 * @param {number} speed
 * @param {number} dt
 */
function place(s, x, y, speed, dt) {
  s.x = chase(s.x, x, speed, dt);
  s.y = chase(s.y, y, speed, dt);
}

/**
 * True at each beat. The charge rises until then.
 * @param {object} s
 * @param {number} every
 */
function beat(s, every) {
  s.charge = clamp((s.clock % every) / (every * 0.85));
  const n = Math.floor(s.clock / every);
  if (n === s.beats) return false;
  s.beats = n;
  return n > 0;
}

/**
 * One step of a star without limbs. Every third of her life, she still calls her last ones.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 */
export function bareStar(w, s, dt) {
  if (!s.bare) {
    s.bare = true;
    s.fury = BARE[s.kind].pace;
    // Whatever she was doing stops: with a gesture left in progress, her eye could stay shut for good.
    Object.assign(s, { state: "rest", clock: 0, step: 0, beats: 0, away: false, hidden: 0, whip: null, lid: 1 });
    w.zones = w.zones.filter((z) => z.by !== s.id);
    say(w, "naked", { x: s.x, y: s.y, star: s.kind, name: BARE[s.kind].name, text: BARE[s.kind].text });
  }
  BARE[s.kind].step(w, s, dt);
  s.y = Math.max(-3, s.y);
}
