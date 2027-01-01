/**
 * The last act of a star: she comes down over the city and fills the sky. The ship climbs along her body, floor after
 * floor, up to her eye.
 *
 * Every few seconds her crust opens on two ways. The wide one is safe and empty. The narrow one hides three nerves to
 * link, then closes on whoever stayed. What the crust covers hardly feels the blows: going through the narrow way is a
 * choice, never a duty. Each star keeps her own way of fighting, one attack at a time.
 */
import { fan } from "./foes.js";
import { chase, clamp, TAU } from "./math.js";
import { between, orb, say, spawn, threat, toward } from "./world.js";

/**
 * floor: seconds of a floor, least: seconds before a strong player leaves it. high: height of her centre on each floor, far: where she comes from. scale: her size.
 * gate: seconds of a pair of ways, warn: announce of the closing, shut: seconds during which the crust hurts.
 * narrow: width of the narrow way, more: what each lost limb adds to it. dark: seconds during which a struck nerve is
 * out. crust: share of a needle that goes through it. most: shots in the air.
 */
export const GIANT = {
  ...{ floor: 12, least: 5, high: [8.3, 6.6, 5], far: 15, scale: 3 },
  ...{ gate: 4, warn: 1.2, shut: 0.35, narrow: 3.3, more: 0.25, dark: 6, crust: 0.3, most: 25 },
};

/** Places of the three nerves in the narrow way: across it, from its middle, then under the centre of the star. */
const NERVES = [
  [-0.62, -3.5],
  [0.1, -1.9],
  [0.62, -4.3],
];

/** What the player reads when each star fills the sky, and her attack: n counts the gates, k the seconds of this one. */
export const WAYS = {
  // Her heart beats under the crust, and the whole sky with it.
  betelgeuse: {
    text: "Son coeur bat sous la croûte. Passe par l'étroit quand il s'ouvre.",
    at: [0.9, 2.3],
    act(w, s, g, i) {
      const gap = toward(w, s.x, s.y) + between(w, -0.25, 0.25);
      for (let n = 0; n < 13; n++) {
        const a = -Math.PI / 2 + (n / 12 - 0.5) * 2.1;
        if (Math.abs(a - gap) > 0.2) orb(w, s.x + Math.cos(a) * 3, s.y + Math.sin(a) * 3, a, 2.9 + i * 0.5);
      }
      say(w, "slam", { x: s.x, y: s.y, soft: true });
    },
  },
  // She never stays: she throws her whole body from one side to the other, and falls where you were.
  antares: {
    text: "Elle bondit d'un bord à l'autre. Laisse-la tomber où tu n'es plus.",
    at: [0.8, 2],
    act(w, s, g, i) {
      if (i === 0) {
        g.lean = -(g.lean || 1);
        // One time out of two she falls across the narrow way, whoever is there.
        const x = clamp(g.n % 2 ? laneOf(g) + between(w, -0.5, 0.5) : w.me.x, -3.8, 3.8);
        threat(w, { by: s.id, shape: "line", x, y: 9.5, x2: x, y2: -9.5, r: 0.95, warn: 1.05, last: 0.2, slash: true });
        return say(w, "lock", { x, y: 4 });
      }
      for (let n = 0; n < 9; n++) orb(w, s.x + g.lean * 2, s.y - 3.4, -Math.PI / 2 + (n / 8 - 0.5) * 1.9, 3.1, { push: 0.3 });
      say(w, "slam", { x: s.x, y: s.y - 2, soft: true });
    },
  },
  // She goes out: only her nerves still shine, and the rain has one door.
  mira: {
    text: "Elle s'éteint. Seuls ses nerfs brillent encore.",
    at: [0.6, 1.9],
    act(w, s, g, i) {
      const door = i ? clamp(w.me.x + between(w, -1.6, 1.6), -3.4, 3.4) : g.side * between(w, 1.4, 2.6);
      for (let x = -4.6; x < 4.7; x += 0.72) if (Math.abs(x - door) > 1.05) orb(w, x, 8.8, -Math.PI / 2, 3.3, { r: 0.15 });
      say(w, "tick", { x: door, y: 6 });
    },
  },
  // The balance: the side where you stand is weighed.
  capella: {
    text: "Elle pèse le côté où tu es. Change de bord, et reviens.",
    at: [0.5, 1.9],
    act(w, s, g, i) {
      if (i) return fan(w, { x: -g.side * 2, y: s.y - 3 }, 7, 1.2, 3.8);
      const side = Math.sign(w.me.x) || 1;
      threat(w, { by: s.id, shape: "line", x: side * 2.5, y: 9.5, x2: side * 2.5, y2: -9.5, r: 2.3, warn: 1.15, last: 0.2, scale: true });
      say(w, "scale", { side });
    },
  },
  // One eye as wide as the sky: it sweeps the field from one edge to the other.
  algol: {
    text: "Son oeil balaie tout le ciel. Passe derrière son regard.",
    at: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
    act(w, s, g, i) {
      if (i === 0) g.sweep = Math.sign(w.me.x) || 1;
      const a = -Math.PI / 2 + g.sweep * (0.6 - i * 0.2);
      const [x2, y2] = [s.x + Math.cos(a) * 26, s.y + Math.sin(a) * 26];
      threat(w, { by: s.id, shape: "line", x: s.x, y: s.y, x2, y2, r: 0.42, warn: 0.95, last: 0.2, beam: true });
      if (i % 3 === 0) say(w, "tick", { x: s.x, y: s.y });
    },
  },
  // The sun goes down: its light comes from the side.
  sol: {
    text: "Sa lumière rase vient du bord. Change d'étage à chaque rayon.",
    at: [0.5, 1.7],
    act(w, s, g, i) {
      const y = clamp(w.me.y, -7, 1);
      for (const d of i ? [-2.4, 2.4] : [0])
        threat(w, { by: s.id, shape: "line", x: -5.5, y: y + d, x2: 5.5, y2: y + d, r: 0.65, warn: 1.1, last: 0.25, beam: true });
      fan(w, { x: s.x, y: s.y - 3 }, 5, 1.1, 3.4);
    },
  },
  // She writes around the ship: three points, then five, then seven.
  vesper: {
    text: "Elle écrit autour de toi : trois points, cinq, sept.",
    at: [0.5, 1.7],
    act(w, s, g, i) {
      const sides = [3, 5, 7][(g.n + i) % 3];
      const [from, r] = [between(w, 0, TAU), 1.3 + 0.13 * sides];
      const points = Array.from({ length: sides }, (_, n) => [
        w.me.x + Math.cos(from + (n / sides) * TAU) * r,
        w.me.y + Math.sin(from + (n / sides) * TAU) * r,
      ]);
      threat(w, { by: s.id, shape: "poly", points, x: w.me.x, y: w.me.y, warn: 1, last: 0.16, after: 0.25 });
      fan(w, { x: g.side * 2, y: s.y - 3 }, 3, 0.6, 3.8);
      say(w, "cage", { x: w.me.x, y: w.me.y });
    },
  },
};

/**
 * The star comes down: nothing else is left in the sky.
 * @param {object} w
 * @param {object} s
 */
function rise(w, s) {
  s.small = { r: s.r, size: s.size };
  s.giant = { t: 0, floor: 0, on: -2, n: -1, k: 0, side: 1, width: GIANT.narrow, grown: 0, sent: 0, from: s.life, struck: 0 };
  Object.assign(s, { state: "giant", bare: true, touch: false, unmarked: true, away: false, hidden: 0, whip: null, charge: 0, open: 0 });
  Object.assign(s, { x: 0, y: GIANT.far, mark: 0 });
  for (const m of [...(s.moons ?? []), ...(s.limbs ?? [])]) m.dead = true;
  s.moons = [];
  w.zones = w.zones.filter((z) => z.by !== s.id);
  // Six nerves, three on each side: only those of the way that opens can be reached.
  s.nerves = [-1, 1].flatMap((side) =>
    NERVES.map(([x, y], i) => spawn(w, "nerve", 0, y, { of: s, side, i, dx: x, dy: y, out: 0, shut: true })),
  );
  say(w, "giant", { x: 0, y: 5, star: s.kind, text: WAYS[s.kind].text, id: s.id });
}

/**
 * Opens the two ways of the next gate. The narrow one goes where the player is not, more often than not.
 * @param {object} w
 * @param {object} s
 */
function open(w, s) {
  const g = s.giant;
  const away = Math.sign(-w.me.x) || 1;
  Object.assign(g, { n: g.n + 1, k: 0, sent: 0, warned: false, shut: 0, side: between(w, 0, 1) < 0.62 ? away : -away });
  g.width = GIANT.narrow + GIANT.more * (s.lost?.length ?? 0);
  say(w, "ways", { side: g.side, width: g.width, n: g.n });
}

/**
 * Middle of the narrow way.
 * @param {{ side: number, width: number }} g
 */
export const laneOf = (g) => g.side * (4.75 - g.width / 2);

/**
 * One step of a star that fills the sky.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 */
export function actGiant(w, s, dt) {
  if (!s.giant) rise(w, s);
  const g = s.giant;
  g.t += dt;
  g.grown = clamp(g.t / 2.2);
  // Nothing but her nerves can be caught: a riposte goes there.
  s.firm = 9;
  // Time climbs by itself, and a player who hits hard climbs faster.
  const floors = w.script.brief ? 1 : GIANT.high.length;
  g.on += dt;
  const bound = s.life <= g.from * (1 - (g.floor + 1) / floors) + 1;
  if (g.floor < floors - 1 && (g.on > GIANT.floor || (bound && g.on > GIANT.least))) {
    Object.assign(g, { floor: g.floor + 1, on: 0 });
    say(w, "floor", { n: g.floor, x: s.x, y: s.y });
  }
  // Her life holds until the next floor: nobody beats her without having seen her eye.
  s.holds = g.floor < floors - 1 ? g.from * (1 - (g.floor + 1) / floors) : g.on < GIANT.least ? 1 : 0;
  const k = GIANT.scale * g.grown;
  Object.assign(s, { r: s.small.r + (4.7 - s.small.r) * g.grown, size: s.small.size * Math.max(1, k) });
  const high = GIANT.high[w.script.brief ? 1 : g.floor];
  s.y = chase(s.y, high + Math.sin(s.t * 0.9) * 0.18, g.t < 3 ? 1.9 : 0.9, dt);
  s.x = chase(s.x, (g.lean ?? 0) * 1.1, 5, dt);
  s.shut = false;
  s.lid = chase(s.lid ?? 0, 1, 4, dt);
  s.look_ = [clamp((w.me.x - s.x) / 5, -1, 1), clamp((w.me.y - s.y) / 9, -1, 1)];
  // Mira goes out between two rains.
  s.dim = s.kind === "mira" ? 0.5 + 0.5 * Math.sin(s.t * 1.1) : 0;
  if (g.t > 2.4) gate(w, s, dt);
  for (const f of s.nerves) {
    const way = f.side === g.side && g.n >= 0;
    f.out = Math.max(0, f.out - dt);
    f.shut = !way || g.shut > 0;
    f.away = f.out > 0 || g.grown < 1;
    f.x = f.side * (4.75 - g.width / 2) + f.dx * (g.width / 2) + (s.x || 0) * 0.15;
    f.y = s.y + f.dy + Math.sin(s.t * 1.7 + f.i * 2) * 0.12;
  }
}

/**
 * One step of a pair of ways: her attack, the announce, then the crust that closes.
 * @param {object} w
 * @param {object} s
 * @param {number} dt
 */
function gate(w, s, dt) {
  const g = s.giant;
  if (g.n < 0 || g.k > GIANT.gate) open(w, s);
  g.k += dt;
  const way = WAYS[s.kind];
  if (g.sent < way.at.length && g.k > way.at[g.sent]) {
    const i = g.sent++;
    if (w.orbs.length < GIANT.most) way.act(w, s, g, i);
  }
  const close = GIANT.gate - GIANT.warn - GIANT.shut;
  if (!g.warned && g.k > close) {
    g.warned = true;
    // The nerve in the middle carries the announce: a riposte on it keeps the crust open.
    const by = s.nerves.find((f) => f.side === g.side && !f.away && f.i === 1) ?? s.nerves.find((f) => f.side === g.side && !f.away);
    const x = laneOf(g);
    const at = { shape: "line", x, y: 9.5, x2: x, y2: -9.5, r: g.width / 2 - 0.1, warn: GIANT.warn, last: GIANT.shut };
    g.crust = { by: by?.id ?? s.id, from: "crust", crust: true, side: g.side, ...at };
    threat(w, g.crust);
    say(w, "closing", { side: g.side, x, width: g.width });
  }
  if (g.warned && !g.jammed && g.k > close + 0.1 && g.k < close + GIANT.warn && !w.zones.some((z) => z.crust)) {
    // Kept open: three marks are worth the detour.
    g.jammed = true;
    g.k = close - 1.3;
    g.warned = false;
    say(w, "jammed", { side: g.side, x: laneOf(g), y: s.y - 2 });
  }
  if (g.k > close + GIANT.warn) [g.shut, g.jammed] = [1, false];
}
