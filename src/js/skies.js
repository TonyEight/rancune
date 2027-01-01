/**
 * The skies of the stars: the dark power turned against the player.
 *
 * A wounded star closes her own sky on the field. For a few seconds, her law is the only one. There are three ways out,
 * and none of them asks for luck: respect the law, cut the knot that holds the sky together, or answer with a power of
 * one's own, the reversal that nothing goes through or a sky opened under hers. A sky that breaks leaves the star wide open.
 */
import { fan } from "./foes.js";
import { clamp } from "./math.js";
import { addGrip, between, orb, orbless, say, spawn, threat } from "./world.js";

/**
 * Each sky. name: written when it opens, law: how to live under it, figure: constellation drawn on it. The gestures of
 * the law are in LAWS.
 */
export const SKIES = {
  betelgeuse: {
    name: "Le dernier soir",
    law: "Un battement brûle près d'elle, le suivant brûle au loin.",
    way: "Descends, puis remonte.",
    figure: "orion",
  },
  antares: { name: "Le désert des dards", law: "Le sable pique ce qui s'arrête.", way: "Ne t'arrête jamais.", figure: "scorpion" },
  mira: { name: "La nuit de la mer", law: "La pluie tombe en rideau, avec une seule porte.", way: "Suis la porte.", figure: "whale" },
  capella: {
    name: "Le tribunal",
    law: "Le quart du ciel où tu te tiens est condamné.",
    way: "Change de place à chaque coup.",
    figure: "coach",
  },
  algol: { name: "La salle d'attente", law: "Quand elle regarde, ce qui bouge brûle.", way: "Arrête-toi net.", figure: "perseus" },
  sol: { name: "Midi sans fin", law: "Il ne reste qu'une ombre, et elle marche.", way: "Marche avec elle.", figure: "sun" },
  vesper: { name: "La page blanche", law: "Elle récite les ciels des autres.", way: "Réponds comme la première fois.", figure: "boat" },
  nova: {
    name: "La salle des lames",
    law: "Les coupes tombent dans l'ordre où elles s'écrivent.",
    way: "Va où la première est tombée.",
    figure: "blade",
  },
};

/**
 * wait: seconds before the law applies. sealed: seconds after that before the knot can be cut. last: seconds of the sky.
 * hold: hold gained per second under it. open: seconds during which a star whose sky breaks stays open.
 * at: shares of her life where she opens it. brief: the same in the survival. duel: the same for a pilot.
 */
export const SKY = { wait: 2.1, sealed: 1.8, last: 12.5, hold: 1.8, open: 4.2, at: [0.56, 0.37], brief: [0.5], duel: [0.6] };

/** Radius of the heart of Betelgeuse, size of the still place under Algol, of the shadow that walks. */
const REACH = { heart: 7.6, still: 0.75, shade: 1.7 };

/**
 * Where the shadow of the painted sun stands at an instant.
 * @param {number} t
 */
export const shadeAt = (t) => [Math.sin(t * 0.62) * 2.9, -3.4 + Math.sin(t * 1.05 + 0.6) * 2.3];

/** Gestures of each law. s: who opened the sky, k: the sky. Each one keeps its own clock in k. */
const LAWS = {
  betelgeuse(w, s, k) {
    if (k.clock < 1.75) return;
    k.clock = 0;
    const near = k.step++ % 2 === 0;
    const at = { by: s.id, x: s.x, y: s.y, warn: 1.25, last: 0.2, after: 0.25 };
    if (near) threat(w, { ...at, shape: "circle", r: REACH.heart, heart: true });
    else threat(w, { ...at, shape: "gaze", safe: [[s.x, s.y, REACH.heart]], heart: true });
    say(w, "beatSky", { near, x: s.x, y: s.y });
  },
  antares(w, s, k, dt) {
    const { me } = w;
    k.at ??= [me.x, me.y];
    if (Math.hypot(me.x - k.at[0], me.y - k.at[1]) > 1.35) [k.at, k.idle] = [[me.x, me.y], 0];
    k.idle = (k.idle ?? 0) + dt;
    if (k.idle > 0.6) {
      k.idle = 0;
      threat(w, { by: s.id, shape: "circle", x: me.x, y: me.y, r: 1.15, warn: 0.62, last: 0.2, after: 0.3, claw: true });
    }
    if (k.clock > 1.5) {
      k.clock = 0;
      fan(w, s, 5, 1.3, 3.8);
    }
  },
  mira(w, s, k) {
    if (k.clock < 1.55) return;
    k.clock = 0;
    k.door = clamp((k.door ?? w.me.x) + between(w, 1.2, 2.7) * (k.step++ % 2 ? 1 : -1), -3.3, 3.3);
    for (let x = -4.7; x < 4.8; x += 0.62) if (Math.abs(x - k.door) > 1.05) orb(w, x, 8.7, -Math.PI / 2, 3.5, { r: 0.15 });
    say(w, "tick", { x: k.door, y: 6 });
  },
  capella(w, s, k) {
    if (k.clock < 1.3) return;
    k.clock = 0;
    const [sx, low] = [Math.sign(w.me.x) || 1, w.me.y < -3.6];
    const [x1, x2, y1, y2] = [sx * 0.12, sx * 4.9, low ? -8.6 : -3.5, low ? -3.7 : 8.6];
    threat(w, {
      by: s.id,
      shape: "poly",
      points: [
        [x1, y1],
        [x2, y1],
        [x2, y2],
        [x1, y2],
      ],
      x: (x1 + x2) / 2,
      y: (y1 + y2) / 2,
      warn: 1,
      last: 0.2,
      after: 0.25,
      block: true,
    });
    if (k.step++ % 2) fan(w, s, 3, 0.8, 4);
    say(w, "scale", { side: sx });
  },
  algol(w, s, k) {
    if (k.step === 0 && k.clock > 0.35) {
      k.step = 1;
      fan(w, s, 7, 1.5, 4.4);
    }
    if (k.step === 1 && k.clock > 1.35) {
      k.step = 2;
      // What was flying turns to stone: only the hand can still betray the ship.
      for (const o of w.orbs) say(w, "ash", { x: o.x, y: o.y, stone: true });
      w.orbs = [];
      const { x, y } = w.me;
      threat(w, { by: s.id, shape: "gaze", safe: [[x, y, REACH.still]], x: s.x, y: s.y, warn: 0.85, last: 0.75, after: 0.2 });
      say(w, "regard", { x: s.x, y: s.y, safe: [[x, y, REACH.still]] });
    }
    if (k.clock > 3) [k.clock, k.step] = [0, 0];
  },
  sol(w, s, k) {
    if (k.clock < 1.25) return;
    k.clock = 0;
    const [x, y] = shadeAt(k.t + 1.05);
    threat(w, { by: s.id, shape: "gaze", safe: [[x, y, REACH.shade]], x: s.x, y: s.y, warn: 1.05, last: 0.16, after: 0.2 });
    say(w, "tick", { x, y });
  },
  vesper(w, s, k, dt) {
    const turn = Math.floor((k.t - SKY.wait) / 3.5) % 3;
    if (turn !== k.turn) {
      Object.assign(k, { turn, clock: 0.6, step: 0, at: undefined, idle: 0 });
      w.zones = w.zones.filter((z) => z.by !== s.id);
      say(w, "recite", { key: ["betelgeuse", "antares", "algol"][turn] });
    }
    LAWS[["betelgeuse", "antares", "algol"][turn]](w, s, k, dt);
  },
  nova(w, s, k) {
    if (k.clock < 1.9) return;
    k.clock = 0;
    const from = between(w, -0.5, 0.5);
    for (let i = 0; i < 3; i++) {
      const a = from + (i * Math.PI) / 3;
      const [x, y] = [w.me.x + between(w, -0.5, 0.5), w.me.y + between(w, -0.5, 0.5)];
      const [c, d] = [Math.cos(a) * 11, Math.sin(a) * 11];
      threat(w, {
        by: s.id,
        shape: "line",
        x: x - c,
        y: y - d,
        x2: x + c,
        y2: y + d,
        r: 0.45,
        warn: 0.85 + i * 0.26,
        last: 0.14,
        after: 0.2,
        slash: true,
      });
    }
    say(w, "lock", { x: s.x, y: s.y });
  },
};

/** Share of life under which a boss without limbs cannot fall before her sky. */
export const HOLDS = { nova: 0.4 };

/**
 * Shares of her life where a boss opens her sky, in this fight.
 * @param {object} w
 * @param {object} s
 */
const momentsOf = (w, s) => (s.star ? (w.script.brief ? SKY.brief : SKY.at) : SKY.duel);

/**
 * Opens the sky of a boss when it is time. Returns whether one is open over the field.
 * @param {object} w
 * @param {object} s
 */
export function closesIn(w, s) {
  if (w.sky) return true;
  const share = s.life / s.full;
  const moments = momentsOf(w, s);
  // Nothing closes a sky that she already fills.
  if (s.giant) return false;
  // A fight taken back from a later act does not go through the skies of the ones before.
  s.skies ??= s.phase === 3 ? moments.length : moments.filter((m) => share < m - 0.08).length;
  if (s.dead || !(share < moments[s.skies]) || w.realm || w.domain > 0 || w.seized > 0) return false;
  s.skies++;
  orbless(w, () => false);
  // What her limbs had started goes too: only the law counts now.
  w.zones = w.zones.filter((z) => z.lasting || z.turn);
  w.pull = 0;
  Object.assign(s, {
    state: "sky",
    clock: 0,
    step: 0,
    whip: null,
    hidden: 0,
    away: false,
    free: false,
    charge: 0,
    turn: s.star ? s.turn : 0,
  });
  w.sky = { key: s.kind, of: s, t: 0, last: SKY.last, clock: 1, step: 0 };
  w.sky.knot = spawn(w, "knot", 0, 1.5, { holder: s, sky_: s.kind, shut: true });
  w.me.safe = Math.max(w.me.safe, SKY.wait * 0.8);
  say(w, "sky", { key: s.kind, x: s.x, y: s.y, id: s.id });
  return true;
}

/**
 * The sky gives way before its time: cut at its knot, or broken by the one of the pilot. The star is left open.
 * @param {object} w
 * @param {"cut" | "clash"} how
 */
export function breakSky(w, how) {
  const { of: s, key, knot } = w.sky;
  shut(w);
  w.tally.skies++;
  if (!knot.dead) knot.dead = true;
  Object.assign(s, { open: SKY.open, cut: true, firm: SKY.open + 1, lid: 1 });
  say(w, "skyBreak", { how, key, x: how === "cut" ? knot.x : s.x, y: how === "cut" ? knot.y : s.y, id: s.id });
}

/**
 * Takes a sky away, with what it was about to do.
 * @param {object} w
 */
function shut(w) {
  const { of: s } = w.sky;
  w.sky = null;
  w.zones = w.zones.filter((z) => z.by !== s.id);
  orbless(w, () => false);
  Object.assign(s, { state: s.star ? "rest" : "drift", clock: 0, step: 0, shut: false });
  w.me.safe = Math.max(w.me.safe, 0.8);
}

/**
 * Applies the law of the open sky for one step.
 * @param {object} w
 * @param {number} dt
 */
export function underSky(w, dt) {
  const k = w.sky;
  if (!k) return;
  const { of: s, knot } = k;
  if (s.dead) {
    shut(w);
    knot.dead = true;
    return say(w, "skyEnd", { key: k.key, x: s.x, y: s.y });
  }
  if (knot.dead) return breakSky(w, "cut");
  k.t += dt;
  // It weaves across the middle of the field, always within reach.
  knot.x = Math.sin(k.t * 0.8) * 2.7;
  knot.y = 0.7 + Math.sin(k.t * 1.3) * 1.1;
  // The pressure of a star feeds the hold: her own power brings the answer.
  addGrip(w, SKY.hold * dt);
  // It only shows its thread once the law has spoken: the law must be lived before it can be cut.
  knot.shut = k.t < SKY.wait + SKY.sealed;
  if (k.t < SKY.wait) return;
  k.clock += dt;
  w.actor = s;
  LAWS[k.key](w, s, k, dt);
  w.actor = null;
  if (k.t < k.last) return;
  shut(w);
  knot.dead = true;
  w.tally.lived++;
  say(w, "skyEnd", { key: k.key, x: s.x, y: s.y, lived: true });
}
