/**
 * What the ferry looks like: its hull on the black water, the people on deck, whoever has fallen in, the attack that
 * takes aim, and the lines that stop the shots. The same hull waits at the quay, behind the pages of the crossing.
 *
 * Reads the fight and never changes it. Everybody on deck is a small light in the colour of what they lend.
 */
import { BOAT, SWIM } from "./boat.js";
import { clamp, place, TAU } from "./math.js";
import { doubleOf, FAMILIES, GIFTS, PEOPLE } from "./passengers.js";
import { FX, HUE, SIGN } from "./render.js";

/** Size of the hull in a fight, and the height of its deck, in parts of this size. */
const HULL = { size: 0.78, deck: 0.1, from: -0.3, to: 1.02 };

/** Light of each family. */
const LIGHT = { strike: [2, 1.1, 0.35], guard: [0.9, 1.5, 1.9], gesture: [1.5, 0.8, 2.1] };

/**
 * @param {object} d the director
 * @param {object} stage
 */
export function createWake(d, stage) {
  const { bit, sparks, smoke, shock, lamp, tremble, strike, lightning } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const { fx, signs } = stage;
  /** Powers already named during this stretch. */
  let named = new Set();

  /** A line of light between two points. */
  const rod = (x, y, x2, y2, thick, hue, power, seed = 0, z = 0.2) =>
    signs.add((x + x2) / 2, (y + y2) / 2, z, Math.hypot(x2 - x, y2 - y) / 2, thick, Math.atan2(y2 - y, x2 - x), 0, SIGN.line, 1, hue, power, seed); // prettier-ignore

  /** Colour of light of somebody. */
  const familyOf = (id) => GIFTS[PEOPLE[id].gift].family;
  const hueOf = (id) => HUE[FAMILIES[familyOf(id)].hue];

  /** Somebody, seen from afar: a small body and the light they carry. */
  const figure = (id, x, y, size, turn = 0) => {
    const glow = LIGHT[familyOf(id)];
    stage.model("soul", place([x, y, 0.2], [0.1, 0.4 + Math.sin(d.time * 0.7 + x * 3) * 0.3, turn], size), {
      glow,
      rim: glow.map((v) => v * 0.7),
      flash: 0.04,
    });
    fx.add(x, y + size * 0.1, 0.1, size * 1.1, size * 1.1, 0, 0, FX.glow, 0, hueOf(id), 0.9, 0);
  };

  /** The hull and who is on it. */
  const hull = (x, y, size, crew, { roll = 0, hit = 0 } = {}) => {
    const sway = Math.sin(d.time * 1.3) * 0.03 + roll;
    stage.model("barge", place([x, y + Math.sin(d.time * 1.1) * 0.05 * size, 0], [0.12, -0.18, sway], size), {
      glow: [2.1, 1.35, 0.5],
      rim: [0.9, 0.62, 0.3],
      flash: hit,
    });
    // Its wake, and the lamp of the mast on the water.
    for (let i = 0; i < 5; i++)
      fx.add(x + (i - 2) * 0.42 * size, y - (0.52 + 0.1 * (i % 2)) * size, -0.2, 0.5 * size, 0.07 * size, 0, 0, FX.glow, 0, i % 2 ? HUE.gold : HUE.pale, 0.55 + 0.2 * Math.sin(d.time * 2 + i * 1.9), 0); // prettier-ignore
    fx.add(x + 0.42 * size, y + 0.9 * size, 0.1, 0.55 * size, 0.55 * size, 0, 0, FX.glow, 0, HUE.gold, 1.3, 0);
    const room = (HULL.to - HULL.from) / Math.max(5, crew.length);
    crew.forEach((id, i) => figure(id, x + (HULL.from + room * (i + 0.5)) * size, y + (HULL.deck + 0.16) * size, 0.34 * size));
  };

  const shows = {
    raid(e) {
      lamp(e.x, e.y, 0.9, [1.9, 0.3, 0.2], 0.3);
      bit(FX.wave, e.x, e.y, { w: 0.8, h: 0.8, life: 0.45, hue: HUE.red, grow: 2, power: 1.6, z: 1 });
    },
    raidCut(e) {
      for (let i = 0; i < 4; i++) lightning(e.x, e.y, 1.6, { angle: any(TAU), hue: HUE.pale, life: 0.2 });
      sparks(e.x, e.y, 16, 11, { hue: HUE.pale });
      shock(e.x, e.y, 0.5, 1.6);
    },
    boatHit(e) {
      strike(1);
      tremble(0.7);
      shock(e.x, e.y, 0.9, 1.6);
      for (let i = 0; i < 9; i++) smoke(e.x + any(0.8, -0.8), e.y - 0.3, 1, any(0.9, 0.4));
      sparks(e.x, e.y, 26, 10, { hue: HUE.pale, angle: Math.PI / 2, spread: 1.6 });
      d.show?.("spoil", `${PEOPLE[e.who].name}, à l'eau`, { text: "Reste un instant sur sa lumière", hue: "pale" });
    },
    fenced(e) {
      sparks(e.x, e.y, 6, 7, { hue: HUE.pale });
      bit(FX.wave, e.x, e.y, { w: 0.35, h: 0.35, life: 0.25, hue: HUE.pale, grow: 1.6, power: 1.6, z: 1 });
    },
    aboard(e) {
      bit(FX.wave, e.x, e.y, { w: 0.9, h: 0.9, life: 0.5, hue: HUE.pale, grow: 2.6, power: 2, z: 1 });
      sparks(e.x, e.y, 18, 9, { hue: HUE.gold });
      d.show?.("spoil", `${PEOPLE[e.who].name}, à bord`, { text: "Son pouvoir est toujours là", hue: "gold" });
    },
    drowned(e) {
      for (let i = 0; i < 5; i++) smoke(e.x, e.y, 1, any(1, 0.5));
      d.show?.("spoil", `L'eau a pris ${PEOPLE[e.who].name}`, { text: "Son pouvoir s'éteint jusqu'au quai", hue: "pale" });
    },
    claims(e) {
      strike(1);
      d.show?.("turn", PEOPLE[e.who].name, "Resté sur un quai, une autre nuit. Une figure entre vous deux et le bac le ramène.");
    },
    rejoined(e) {
      strike(2);
      shock(e.x, e.y, 1.2, 2);
      lamp(e.x, e.y, 2, [1.6, 1.4, 1], 0.6);
      sparks(e.x, e.y, 40, 14, { hue: HUE.gold });
      d.show?.("turn", `${PEOPLE[e.who].name} monte à bord`, "Son pouvoir est à toi, jusqu'au bout de la nuit");
    },
    lent(e) {
      if (e.from) for (let i = 0; i < 2; i++) lightning(e.from[0], e.from[1], Math.hypot(e.x - e.from[0], e.y - e.from[1]), { angle: Math.atan2(e.y - e.from[1], e.x - e.from[0]), hue: HUE.gold, life: 0.3 }); // prettier-ignore
      if (e.gift === "piano") shock(e.x, e.y, 1, 3);
      if (e.gift === "flare") (shock(e.x, e.y, 0.7, 1.8), sparks(e.x, e.y, 20, 12, { hue: HUE.gold }));
      if (e.gift === "nurse") sparks(e.x, e.y, 20, 7, { hue: HUE.pale });
      // Named once in each stretch: what has just happened comes from somebody on board.
      if (named.has(e.gift)) return;
      named.add(e.gift);
      const { name, one, family } = GIFTS[e.gift];
      d.show?.("spoil", name, { text: one, hue: FAMILIES[family].hue });
    },
  };

  return {
    shows,

    /** A new stretch: everything can be named again. */
    open: () => (named = new Set()),

    /**
     * The ferry in a fight.
     * @param {object} w
     */
    draw(w) {
      const b = w.boat;
      if (!b) return;
      hull(b.x, b.y, HULL.size, b.aboard.map((p) => p.id), { roll: clamp(b.vx * -0.04, -0.1, 0.1), hit: clamp(b.safe - 1) * 0.3 }); // prettier-ignore
      for (const s of b.swimmers) {
        figure(s.who.id, s.x, s.y + Math.sin(d.time * 3 + s.x) * 0.06, 0.34, Math.sin(d.time * 2) * 0.3);
        // What is left of their time, outside, and how long the ship has been there, inside.
        signs.add(s.x, s.y, 0.4, 0.62, 0.62, 0, 0, SIGN.arc, clamp(s.left ?? 1), HUE.pale, s.left < 0.35 && Math.floor(d.time * 8) % 2 ? 0.4 : 1, 0.02); // prettier-ignore
        if (s.held > 0) signs.add(s.x, s.y, 0.4, 0.44, 0.44, 0, 0, SIGN.arc, clamp(s.held / SWIM.hold), HUE.gold, 1, 0.06);
      }
      const r = b.raid;
      if (r && (r.f || r.sky)) {
        // A line of aim that tightens: red, because it is a danger.
        const k = clamp(r.t / BOAT.aim);
        rod(r.x, r.y, b.x, b.y + 0.2, 0.03 + 0.04 * k, HUE.red, 0.35 + 0.5 * k, r.x);
        signs.add(b.x, b.y, 0.3, 1.5 - 0.5 * k, 1.5 - 0.5 * k, 0, 0, SIGN.arc, k, HUE.red, 0.9, -0.05);
        if (r.f) signs.add(r.x, r.y, 0.5, r.f.r + 0.45, r.f.r + 0.45, 0, 0, SIGN.arc, k, HUE.red, 1, 0);
      }
      if (b.fence) {
        const { points, t } = b.fence;
        const power = clamp(t * 1.5);
        points.forEach((p, i) => rod(...p, ...points[(i + 1) % points.length], 0.1, HUE.gold, 0.9 * power, i * 0.37));
      }
      const two = doubleOf(w);
      if (two && w.mode !== "over") signs.add(two.x, two.y, 0.2, 0.8, 0.8, 0, 0, SIGN.sigil, 0, HUE.violet, 0.8, d.time * 0.05);
    },

    /**
     * Somebody who was left on a quay: taller than the others, and the water still runs off them.
     * @param {object} f
     * @param {object} look
     */
    stayed(f, look) {
      const glow = LIGHT[f.family].map((v) => v * (1 + f.charge));
      stage.model("soul", place([f.x, f.y, 0], [Math.sin(f.t * 0.6) * 0.12, Math.sin(f.t * 0.5) * 0.5, Math.sin(f.t * 0.7) * 0.08], 2.1), {
        ...look,
        glow,
        rim: glow.map((v) => v * 0.8),
      });
      fx.add(f.x, f.y, -0.3, 2.2, 2.2, 0, 0, FX.glow, 0, hueOf(f.who.id), 0.9 + 0.5 * f.charge, 0);
      if (Math.random() < 0.3) smoke(f.x + any(0.5, -0.5), f.y - 0.9, 1, any(0.6, 0.3));
      // A dotted way to the ferry: this is the figure to draw.
      const k = 0.8 + 0.12 * Math.sin(d.time * 4);
      signs.add(f.x, f.y, 0.4, 1.3 * k, 1.3 * k, 0, 0, SIGN.ring, 0, HUE.gold, 1, 0.02);
    },

    /**
     * The same hull at the quay, behind a page.
     * @param {{ x: number, y: number, size: number, crew: string[] }} at
     */
    dock: ({ x, y, size, crew }) => hull(x, y, size, crew),
  };
}
