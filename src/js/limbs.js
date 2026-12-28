/**
 * The limbs of the stars, and those who fly beside the ship.
 *
 * Each star has three limbs, and each limb carries one of her attacks. Cut it, and she never uses that attack again.
 * What falls can be flown through: it grafts itself onto the hull and fights for the player, against some hold of
 * Algol, until the next wound.
 *
 * Suri and Nova fly beside Ilan when the story puts them there. They become one more point of the constellation.
 */
import { heat } from "./boosts.js";
import { pry } from "./counter.js";
import { chase, clamp, TAU } from "./math.js";
import { LIMB } from "./stars.js";
import { addGrip, mark, orbless, say, spawn, wound } from "./world.js";

/** Attack carried by each limb: low left, low right, top. */
export const LIMBS = {
  betelgeuse: ["gaze", "spiral", "tears"],
  antares: ["lash", "coil", "spiral"],
  mira: ["comet", "gone", "spiral"],
  capella: ["scale", "bridge", "spiral"],
  algol: ["regard", "cage", "spiral"],
  sol: ["noon", "blot", "tears"],
  vesper: ["figure", "mirror", "regard"],
};

/** Where the three limbs leave the star. The way straight down stays free: the star itself can be aimed at. */
export const ROOTS = [-2.5, -0.64, Math.PI / 2];

/** Life given to a star for the three attacks she can lose. Algol hits hard enough with one: she neither gains life nor hurries. */
export const TOUGH = { betelgeuse: 2.6, antares: 2.7, mira: 2.1, capella: 2.35, algol: 1.65, sol: 2.5, vesper: 2.4 };

/** Share of her life that a star brings to the survival. */
const BRIEF = 0.62;

/** A severed limb: seconds before it is lost, and hold taken by Algol when it grafts itself. */
export const SEVERED = { life: 9, reach: 1.05, grip: 12 };

/** What each graft does by itself, and how often, in seconds. */
export const GRAFTS = {
  betelgeuse: { name: "Côte de Bételgeuse", text: "Une vague brûle les tirs et les ennemis proches.", hue: "red", every: 2.6 },
  antares: { name: "Dard d'Antarès", text: "Il pique l'ennemi le plus proche et le marque.", hue: "jade", every: 1.1 },
  mira: { name: "Traîne de Mira", text: "Les tirs s'effacent dans ton sillage.", hue: "violet", every: 0.1 },
  capella: { name: "Soleils de Capella", text: "Deux soleils tournent autour de toi et brûlent tout.", hue: "gold", every: 0.2 },
  algol: { name: "Paupière d'Algol", text: "Elle s'ouvre, et ce qui est devant toi devient pierre.", hue: "pale", every: 4.5 },
  sol: { name: "Rayon du soleil peint", text: "Une colonne de lumière frappe tout droit.", hue: "gold", every: 3 },
  vesper: { name: "Plume de Vesper", text: "Elle marque trois ennemis à la fois.", hue: "bone", every: 3.5 },
};

/**
 * Places of the two suns of Capella around the ship.
 * @param {object} w
 */
export const suns = (w) =>
  [0, TAU / 2].map((a) => [w.me.x + Math.cos(w.graft.t * 3.4 + a) * 1.5, w.me.y + Math.sin(w.graft.t * 3.4 + a) * 1.5]);

/**
 * Attacks left to a star in a list: what a lost limb carried is gone.
 * @param {object} s
 * @param {string[]} acts
 */
export function left(s, acts) {
  const kept = acts.filter((a) => !s.lost?.includes(a));
  return kept.length ? kept : ["rings"];
}

/**
 * Grows the limbs of a star, then holds them around her.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 */
export function hold(w, s, dt) {
  s.lost ??= [];
  if (!s.limbs) {
    // Those she had already lost before a defeat stay lost.
    s.lost = [...w.lost];
    if (s.lost.length && s.kind !== "algol") s.fury = 1 + LIMB.haste * s.lost.length;
    s.limbs = LIMBS[s.kind].flatMap((act, i) =>
      s.lost.includes(act) ? [] : [spawn(w, "limb", s.x, s.y, { of: s, star_: s.kind, act, i })],
    );
    // In the survival, a star is one wave among others.
    for (const k of ["life", "full"]) s[k] *= w.script.brief ? BRIEF : TOUGH[s.kind];
  }
  for (const m of s.limbs) {
    if (m.dead) continue;
    // The limb that carries the attack rises before it comes: this is the one to cut.
    m.rise = chase(m.rise ?? 0, s.state === m.act ? 1 : 0, 7, dt);
    const grown = clamp((s.t - 0.35 - m.i * 0.18) / 0.7);
    const a = ROOTS[m.i] + Math.sin(s.t * 1.3 + m.i * 2.1) * 0.12 + (m.i ? 1 : -1) * m.rise * 0.22 * (m.i === 2 ? 0 : 1);
    const far = s.r * 0.78 + (0.85 + 0.25 * m.rise) * grown;
    Object.assign(m, {
      x: s.x + Math.cos(a) * far,
      y: s.y + Math.sin(a) * far,
      turn: a - Math.PI / 2,
      grown,
      away: !!s.away || grown < 0.5,
    });
  }
}

/**
 * A limb falls: the star loses what it carried.
 * @param {object} w
 * @param {object} m
 */
export function sever(w, m) {
  const s = m.of;
  s.lost.push(m.act);
  if (s.kind !== "algol") s.fury = 1 + LIMB.haste * s.lost.length;
  w.severed.push({ star: m.star_, x: m.x, y: m.y, vx: (m.x - s.x) * 0.5, vy: 1.6, turn: m.turn, t: 0 });
  w.tally.limbs++;
  if (s.state === m.act) {
    w.zones = w.zones.filter((z) => z.by !== s.id);
    Object.assign(s, { state: "rest", clock: 0, step: 0, whip: null, hidden: 0, away: false, charge: 0 });
  }
  say(w, "sever", { x: m.x, y: m.y, star: m.star_, act: m.act, n: s.lost.length, angle: m.turn });
}

/**
 * Severed limbs fall slowly. The ship that goes through one wears it.
 * @param {object} w
 * @param {number} dt
 */
export function fallen(w, dt) {
  const { me } = w;
  w.severed = w.severed.filter((l) => {
    l.t += dt;
    l.vy = Math.max(-1.15, l.vy - 2.6 * dt);
    l.vx *= 1 - 0.8 * dt;
    l.x = clamp(l.x + l.vx * dt, -4, 4);
    l.y += l.vy * dt;
    l.turn += dt * 1.1;
    if (l.t > 0.3 && Math.hypot(l.x - me.x, l.y - me.y) < SEVERED.reach) return void graft(w, l.star);
    return l.t < SEVERED.life && l.y > -9;
  });
}

/**
 * The ship takes a limb. One at a time: a new one replaces the old one.
 * @param {object} w
 * @param {string} star
 */
export function graft(w, star) {
  w.graft = { star, t: 0, wait: 0.5, pulse: 0, wake: [] };
  w.tally.grafts++;
  addGrip(w, SEVERED.grip);
  say(w, "graft", { x: w.me.x, y: w.me.y, star });
}

/** What each graft does when its time comes. */
const WIELD = {
  betelgeuse(w, force) {
    orbless(w, (o) => near(w, o) < 2.4);
    for (const f of prey(w)) if (near(w, f) < 4.6) wound(w, f, 34 * force, { how: "wave" });
  },
  antares(w, force) {
    const f = prey(w).sort((a, b) => near(w, a) - near(w, b) || a.id - b.id)[0];
    if (!f || near(w, f) > 9) return false;
    say(w, "prick", { x: w.me.x, y: w.me.y, to: [f.x, f.y] });
    if (!wound(w, f, 20 * force, { how: "slash", angle: Math.atan2(f.y - w.me.y, f.x - w.me.x) }) && !f.unmarked && !f.shut) mark(w, f);
  },
  mira(w) {
    const { wake } = w.graft;
    wake.push([w.me.x, w.me.y]);
    if (wake.length > 16) wake.shift();
    orbless(w, (o) => wake.some(([x, y], i) => i < wake.length - 2 && Math.hypot(o.x - x, o.y - y) < 0.6));
  },
  capella(w, force) {
    for (const [x, y] of suns(w)) {
      orbless(w, (o) => Math.hypot(o.x - x, o.y - y) < 0.55);
      for (const f of prey(w)) if (Math.hypot(f.x - x, f.y - y) < 0.55 + f.r) wound(w, f, 12 * force, { how: "burn" });
    }
  },
  algol(w, force) {
    const seen = (o) => o.y > w.me.y && Math.abs(o.x - w.me.x) < 0.5 + (o.y - w.me.y) * 0.32;
    orbless(w, seen);
    for (const f of prey(w))
      if (seen(f)) {
        if (!f.boss) f.stone = 1.4;
        wound(w, f, 30 * force, { how: "medusa" });
      }
  },
  sol(w, force) {
    const lit = (o) => o.y > w.me.y && Math.abs(o.x - w.me.x) < 0.75;
    orbless(w, lit);
    for (const f of prey(w)) if (lit(f)) wound(w, f, 46 * force, { how: "wave" });
  },
  vesper(w) {
    const list = prey(w)
      .filter((f) => !f.mark && !f.unmarked && !f.shut)
      .sort((a, b) => near(w, a) - near(w, b) || a.id - b.id);
    for (const f of list.slice(0, 3)) mark(w, f);
    return list.length > 0;
  },
};

/**
 * Distance from the ship.
 * @param {object} w
 * @param {{ x: number, y: number }} o
 */
const near = (w, o) => Math.hypot(o.x - w.me.x, o.y - w.me.y);
/**
 * Everything that a graft may hurt.
 * @param {object} w
 */
const prey = (w) => w.foes.filter((f) => !f.dead && !f.away && f.kind !== "soul");

/**
 * The graft fights by itself.
 * @param {object} w
 * @param {number} dt
 */
export function wield(w, dt) {
  const g = w.graft;
  if (!g) return;
  g.t += dt;
  g.pulse = Math.max(0, g.pulse - dt * 3);
  if ((g.wait -= dt) > 0) return;
  // Nothing within reach: it waits for something, instead of striking the air.
  if (WIELD[g.star](w, w.build.damage * heat(w)) === false) return void (g.wait = 0.2);
  g.wait = GRAFTS[g.star].every;
  if (g.wait < 0.5) return;
  g.pulse = 1;
  say(w, "wield", { x: w.me.x, y: w.me.y, star: g.star });
}

/** Fights where Nova flies beside Ilan. Before the night of the ferry she hunts him, and she never comes near Algol. */
const NOVA = ["viaduct", "house", "abyss", "second", "ledger"];

/** Fights that Ilan flies alone: against Nova, against those who wait underneath, against Algol, and all along the sixth night. */
const ALONE = ["ferry", "hush", "algol"];

/** The night that has no night. */
const DREAM = 6;

/**
 * Who flies beside Ilan in a fight.
 * @param {{ night: number, flags?: string[] }} save
 * @param {string} fight
 */
export function allyOf({ night, flags = [] }, fight) {
  if (night === DREAM || ALONE.includes(fight)) return null;
  if (NOVA.includes(fight)) return flags.includes("novaSafe") && night < DREAM ? null : "nova";
  // Once she has given her wings back, Suri flies only one last time.
  return flags.includes("freed") && fight !== "vesper" ? null : "suri";
}

/** What an ally brings to a constellation, and how long before Suri can heal again, in seconds. */
export const ALLIES = { side: { suri: -1, nova: 1 }, rest: 24, gift: 14, force: 26 };

/**
 * The ally keeps her place beside the ship, a little behind.
 * @param {object} w
 * @param {number} dt
 */
export function escort(w, dt) {
  const { ally: a, me } = w;
  if (!a) return;
  const x = clamp(me.x + ALLIES.side[a.who] * 1.7, -4.6, 4.6);
  const [ox, oy] = [a.x, a.y];
  a.x = chase(a.x, x, 3.2, dt);
  a.y = chase(a.y, Math.max(-8, me.y - 0.9), 3.2, dt);
  if (dt > 0) [a.vx, a.vy] = [(a.x - ox) / dt, (a.y - oy) / dt];
  a.wait = Math.max(0, a.wait - dt);
  a.lent = Math.max(0, a.lent - dt);
}

/**
 * The constellation goes through the ally: Suri heals, Nova breaks.
 * @param {object} w
 * @param {object[]} links enemies of the constellation
 * @param {number} force
 */
export function lend(w, links, force) {
  const { ally: a, me } = w;
  a.lent = 1;
  let gift = "break";
  if (a.who === "nova")
    for (const f of links) {
      if (f.dead) continue;
      pry(w, f);
      wound(w, f, ALLIES.force * force, { how: "slash", angle: 0.8 });
    }
  else if (me.lives < me.max && a.wait <= 0) {
    gift = "life";
    a.wait = ALLIES.rest;
    me.lives++;
    say(w, "heal", { x: me.x, y: me.y });
  } else {
    gift = "breath";
    w.charge = Math.min(100, w.charge + ALLIES.gift);
  }
  say(w, "lend", { who: a.who, x: a.x, y: a.y, gift });
}
