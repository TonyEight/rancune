/**
 * What the limbs of the stars look like, whole, severed, then grafted; who flies beside the ship; and how each star dies.
 *
 * A star dies as the real one would: Betelgeuse falls in on herself then bursts, Antares sheds her shells, Mira goes
 * out and comes back weaker, the four suns of Capella fall together, Algol is eclipsed for good, the painted sun
 * runs, and Vesper goes out point by point.
 */
import { GRAFTS, SEVERED, suns } from "./limbs.js";
import { chase, clamp, easeOut, mix, place, smooth, TAU } from "./math.js";
import { FX, HUE, SIGN } from "./render.js";
import { FIRE, FLESH } from "./ships.js";

/** Seconds that each death lasts. A touch or a key ends it. */
export const DEATH = 3;

/**
 * @param {object} d the director
 * @param {object} stage
 * @param {{ tints: Record<string, number>, crusts: Record<string, object> }} paint colours and crusts of the stars
 */
export function createAnatomy(d, stage, { tints, crusts }) {
  const { bit, blast, sparks, smoke, cut, lightning, shock, lamp, freeze, tremble, strike } = d;
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  const { fx, signs } = stage;

  const shows = {
    sever(e) {
      strike(1);
      freeze(0.12);
      cut(e.x, e.y, e.angle, 5, 0.5, { power: 2, life: 0.45 });
      blast(e.x, e.y, 1.5, { hue: tints[e.star] });
      sparks(e.x, e.y, 34, 17, { size: 1.5, hue: tints[e.star] });
      shock(e.x, e.y, 1.3, 2);
      tremble(0.7);
      d.show?.("tranche");
    },
    graft(e) {
      const hue = HUE[GRAFTS[e.star].hue];
      bit(FX.wave, e.x, e.y, { w: 2.6, h: 2.6, life: 0.4, grow: -1.6, hue, power: 1.8 });
      for (let i = 0; i < 6; i++) lightning(e.x, e.y, 2.4, { angle: (i / 6) * TAU, hue, life: 0.25 });
      shock(e.x, e.y, 1.1, 1.8);
      freeze(0.1);
      d.show?.("greffe", e.star);
    },
    torn(e) {
      const { x, y } = e;
      sparks(x, y, 26, 14, { hue: HUE[GRAFTS[e.star].hue], size: 1.3 });
      d.halves.push({
        kind: `limb.${e.star}`,
        x,
        y,
        turn: 0.6,
        size: 0.7,
        a: 0,
        t: 0,
        life: 1,
        sharp: false,
        v: 0,
        spin: 5,
        drop: 10,
        drift: any(2, -2),
      });
    },
    wield(e) {
      const hue = HUE[GRAFTS[e.star].hue];
      if (e.star === "betelgeuse") {
        bit(FX.wave, e.x, e.y, { w: 0.9, h: 0.9, life: 0.42, grow: 9, hue, power: 1.5 });
        for (let i = 0; i < 12; i++)
          bit(FX.flame, e.x + Math.cos((i / 12) * TAU), e.y + Math.sin((i / 12) * TAU), {
            w: 0.4,
            h: 1,
            a: (i / 12) * TAU - Math.PI / 2,
            vx: Math.cos((i / 12) * TAU) * 9,
            vy: Math.sin((i / 12) * TAU) * 9,
            life: 0.4,
            hue,
          });
      } else if (e.star === "sol") {
        bit(FX.trail, e.x, e.y + 7, { w: 7, h: 0.75, a: Math.PI / 2, life: 0.34, hue, power: 1.6 });
        lamp(e.x, e.y + 3, 1.6, [1.6, 1.1, 0.4], 0.25);
      } else if (e.star === "algol") {
        bit(FX.wave, e.x, e.y + 1.4, { w: 0.8, h: 0.8, life: 0.4, grow: 4, hue, power: 1.6 });
        for (const k of [-1, 0, 1]) cut(e.x + k * 1.6, e.y + 5, Math.PI / 2 - k * 0.3, 5, 0.3, { hue, life: 0.3 });
      } else if (e.star === "vesper") sparks(e.x, e.y, 14, 12, { hue, angle: Math.PI / 2, spread: 2 });
    },
    prick(e) {
      const [dx, dy] = [e.to[0] - e.x, e.to[1] - e.y];
      bit(FX.trail, e.x + dx / 2, e.y + dy / 2, {
        w: Math.hypot(dx, dy) / 2,
        h: 0.14,
        a: Math.atan2(dy, dx),
        life: 0.2,
        hue: HUE.jade,
        power: 1.4,
      });
      sparks(e.to[0], e.to[1], 5, 8, { hue: HUE.jade });
    },
    lend(e) {
      const hue = FIRE[e.who];
      bit(FX.wave, e.x, e.y, { w: 0.9, h: 0.9, life: 0.5, grow: 3, hue, power: 1.8, z: 1 });
      if (e.who === "nova") {
        strike(2);
        for (let i = 0; i < 4; i++) cut(e.x, e.y + 2, Math.PI / 2 + any(0.6, -0.6), 7, 0.3, { hue: HUE.red, life: 0.3, wait: i * 0.03 });
      } else lamp(e.x, e.y, 2, [1.6, 1.5, 1.2], 0.6);
    },
  };

  /**
   * A limb of a star. It lights up before the attack it carries.
   * @param {object} m
   * @param {object} look
   */
  const limb = (m, look) => {
    const flesh = FLESH[m.star_];
    const { rise = 0, grown = 1 } = m;
    const beat = 1 + 0.05 * Math.sin(m.t * 5 + m.i) + 0.14 * rise;
    const hot = 0.35 + 2.4 * rise * (0.75 + 0.25 * Math.sin(d.time * 22));
    const back = 0.51;
    const [x, y] = [m.x - Math.cos(m.turn + Math.PI / 2) * back, m.y - Math.sin(m.turn + Math.PI / 2) * back];
    if (rise > 0.2) fx.add(m.x, m.y, -0.4, 1.4, 1.4, 0, 0, FX.glow, 0, tints[m.star_], rise * 1.3, 0);
    stage.model(
      `limb.${m.star_}`,
      place(
        [x, y, 0.1],
        [0.35 * Math.sin(m.t * 1.1 + m.i), 0, m.turn + 0.09 * Math.sin(m.t * 1.9 + m.i * 2)],
        [grown * 1.08, grown * beat * 1.08, grown * 1.08],
      ),
      {
        ...look,
        ...flesh,
        // The colours that Blender engraved on it, except on the night of ashes.
        dye: [1, 1, 1],
        bleach: d.tint === HUE.bone ? 1 : 0,
        glow: flesh.glow.map((v) => v * hot),
        wear: look.wear,
        skin: -1,
      },
    );
  };

  /** What lies on the field, what the ship wears, and who flies with it. */
  const draw = (w, me, dt) => {
    for (const l of w.severed) {
      const hue = HUE[GRAFTS[l.star].hue];
      const left = 1 - l.t / SEVERED.life;
      const blink = left < 0.3 && Math.floor(d.time * 9) % 2 ? 0.4 : 1;
      fx.add(l.x, l.y, -0.3, 1.65, 1.65, 0, 0, FX.glow, 0, hue, 1.1 * blink, 0);
      signs.add(l.x, l.y, 0.4, 0.9, 0.9, d.time, 0, SIGN.arc, left, hue, 1, -0.03);
      stage.model(`limb.${l.star}`, place([l.x, l.y, 0], [0.3, l.turn * 0.7, l.turn], 0.6), { ...FLESH[l.star], flash: 0.25 * blink });
    }
    const { graft: g, ally: a } = w;
    if (g?.star === "capella")
      for (const [x, y] of suns(w)) {
        const [px, py] = [x + me.x - w.me.x, y + me.y - w.me.y];
        fx.add(px, py, 0, 0.95, 0.95, 0, 0, FX.glow, 0, HUE.gold, 1.6, 0);
        fx.add(px, py, 0.1, 0.45, 0.45, d.time * 3, 0, FX.wave, 0.4, HUE.gold, 1.4, 0);
      }
    if (g?.star === "mira")
      g.wake.forEach(
        ([x, y], i) => i % 2 || fx.add(x, y, -0.3, 0.3 + i * 0.025, 0.3 + i * 0.025, i, 0, FX.glow, 0, HUE.violet, 0.05 * i, 0),
      );
    // Those whom the answers of the player bring back: one crosses the field, another only watches from far away.
    const e = w.echo;
    if (e?.on && !e.done && e.id !== "hall") {
      const who = e.id === "nova" ? "nova" : "watcher";
      d.ship(who, [e.x, e.y, 0.1], [-0.3, 0, 0], 0.92, { dye: null, rim: [1.1, 1.2, 1.3] }, { rush: 1 });
      d.exhaust(who, e.x, e.y, 0.92, 1.9);
      fx.add(e.x, e.y - 1, 0, 2.6, 2.6, 0, 0, FX.glow, 0, HUE.pale, 0.5, 0);
    }
    if (e?.on && !e.done && e.id === "hall")
      for (let i = 0; i < 5; i++)
        fx.add(-4 + i * 2, -1, 0, 0.9, 9.5, (i - 2) * -0.09, 0, FX.glow, 0, HUE.gold, 1.6 * Math.sin(Math.min(1, e.t / 0.5) * Math.PI), 0);
    if (w.aloof) {
      const [x, y] = [2.9 + Math.sin(d.time * 0.3) * 0.2, 5.3];
      const still = { dye: [0.1, 0.06, 0.06], glow: [3, 0.3, 0.16], rim: [1.3, 0.3, 0.25] };
      d.ship("nova", [x, y, -1.5], [0.1, Math.sin(d.time * 0.5) * 0.15, -0.35], 0.42, still);
      fx.add(x - 0.1, y - 0.5, -1.6, 0.7, 0.7, 0, 0, FX.glow, 0, HUE.red, 0.5, 0);
    }
    if (!a) return;
    a.lean = chase(a.lean ?? 0, clamp(a.vx * -0.09, -0.8, 0.8), 8, dt);
    const at = [a.x, a.y + 0.06 * Math.sin(d.time * 2.1), -0.5];
    d.ship(
      a.who,
      at,
      [clamp(a.vy * -0.03, -0.4, 0.4), a.lean, 0],
      0.62,
      { ...COAT[a.who], flash: 0.7 * a.lent },
      { time: d.time, rush: a.lent },
    );
    d.exhaust(a.who, at[0], at[1], 0.62, 0.7 + 0.5 * a.lent, 0, a.lean);
    if (w.mode === "held") signs.add(a.x, a.y, 0.6, 0.55, 0.55, 0, 0, SIGN.sigil, 0, FIRE[a.who], 1, 0.4);
  };

  const COAT = {
    suri: { glow: [2.2, 2, 1.5], rim: [0.6, 0.55, 0.42] },
    nova: { glow: [3.2, 0.3, 0.16], rim: [1.1, 0.12, 0.06] },
  };

  // --- Deaths ----------------------------------------------------------------------------------------

  /** One star drawn at a place. */
  const disc = (g, x, y, size, more) =>
    stage.discs.push({
      x,
      y,
      size,
      look: {
        uTint: tints[g.sky],
        uOpen: 0,
        uLook: [0, -0.3],
        uPupil: 0.03,
        uCrack: 0.5,
        uHot: 1.2,
        uReach: 1,
        uBurn: 0,
        uFade: 1,
        uCrusted: 1,
        ...crusts[g.sky],
        ...more,
      },
    });

  /** Does something once, when a death goes past a moment. */
  const once = (g, at, act) => {
    if (g.t < at || g.done.has(at)) return;
    g.done.add(at);
    act();
  };

  const DEATHS = {
    // A supergiant: she swells, her heart gives way, everything falls in, then the light of a thousand suns.
    betelgeuse(g, x, y, s) {
      const swell = smooth(0, 1.2, g.t);
      const fall = smooth(1.25, 1.62, g.t);
      if (g.t < 1.66)
        disc(g, x + any(0.06, -0.06) * g.t, y, s * (1 + 0.45 * swell + 0.04 * Math.sin(g.t * 26) * swell) * (1 - 0.93 * fall), {
          uOpen: 1.1 * (1 - fall),
          uCrack: 1 + 2 * swell,
          uHot: 1.2 + 2 * swell,
          uReach: 1.6 + swell,
        });
      if (g.t > 1.25 && g.t < 1.6) for (let i = 0; i < 3; i++) drawn(x, y, any(7, 4), g.sky);
      once(g, 1.62, () => {
        strike(1, 2);
        shock(x, y, 3, 1.2);
        tremble(1.6);
        d.cityFlash = 2;
        blast(x, y, 6.4, { life: 1.3, z: 0 });
        for (let i = 0; i < 9; i++)
          blast(x + Math.cos(i * 0.7) * 2.6, y + Math.sin(i * 0.7) * 2.6, any(3.2, 1.8), {
            wait: 0.05 + i * 0.03,
            vx: Math.cos(i * 0.7) * 4,
            vy: Math.sin(i * 0.7) * 4,
          });
        sparks(x, y, 120, 30, { size: 2.4 });
        for (const k of [0.4, 0.8, 1.2])
          bit(FX.wave, x, y, { w: 1, h: 1, life: 1.1, grow: 9 * k, hue: k > 1 ? HUE.bone : HUE.red, power: 2 });
      });
      // What remains: a star as small as a city, that turns and sweeps the sky.
      const born = smooth(1.75, 2.1, g.t) * (1 - smooth(2.8, 3, g.t));
      if (born > 0) {
        fx.add(x, y, 0.6, 1.1, 1.1, 0, 0, FX.glow, 0, HUE.bone, 3 * born, 0);
        for (const k of [0, Math.PI])
          fx.add(
            x + Math.cos(g.t * 9 + k) * 4,
            y + Math.sin(g.t * 9 + k) * 4,
            0.5,
            4,
            0.16,
            g.t * 9 + k,
            0,
            FX.trail,
            0,
            HUE.pale,
            1.8 * born,
            0,
          );
      }
    },
    // A cool giant blown away by its own wind: one shell after the other, down to the small blue one she hid.
    antares(g, x, y, s) {
      for (const [i, at] of [0.3, 0.8, 1.3, 1.8].entries())
        once(g, at, () => {
          for (let k = 0; k < 22; k++) {
            const a = (k / 22) * TAU + i;
            bit(FX.smoke, x + Math.cos(a) * s * (0.9 - i * 0.17), y + Math.sin(a) * s * (0.9 - i * 0.17), {
              w: 0.8,
              h: 0.8,
              a,
              vx: Math.cos(a) * (3.4 - i * 0.4),
              vy: Math.sin(a) * (3.4 - i * 0.4),
              life: 1.5,
              grow: 0.9,
              drag: 0.6,
              hue: i % 2 ? HUE.gold : HUE.jade,
              power: 1,
            });
          }
          bit(FX.wave, x, y, { w: s, h: s, life: 0.8, grow: 2.4, hue: HUE.jade, power: 1.5 });
          shock(x, y, 0.9, 1.6);
          tremble(0.5);
          d.sound?.("crack");
        });
      const bare = clamp(g.t / 2.1);
      if (bare < 1)
        disc(g, x, y, s * (1 - 0.86 * easeOut(bare)), {
          uOpen: 1 - bare,
          uCrack: 1 + bare * 2,
          uHot: 1.2 + bare,
          uBurn: 0.25 * (Math.sin(bare * 12) + 1) * bare,
        });
      const last = smooth(1.9, 2.2, g.t) * (1 - smooth(2.7, 3, g.t));
      fx.add(x, y, 0.6, 1.5 * last, 1.5 * last, 0, 0, FX.glow, 0, HUE.pale, 3 * last, 0);
      once(g, 2.65, () => (strike(1), sparks(x, y, 60, 20, { hue: HUE.pale, size: 1.7 }), shock(x, y, 1.8, 1.8)));
    },
    // She breathes: dark, then lit again, each time weaker, while her tail carries her away.
    mira(g, x, y, s) {
      const k = clamp(g.t / DEATH);
      const breath = Math.pow(Math.abs(Math.cos(g.t * 3.3)), 1.4) * (1 - k);
      const at = [x + 2.6 * k * k, y + 1.4 * k];
      disc(g, at[0], at[1], s * (0.42 + 0.58 * breath) * (1 - 0.5 * k), {
        uOpen: breath,
        uHot: 0.15 + 1.8 * breath,
        uReach: 0.2 + 1.4 * breath,
        uCrack: k * 2.4,
        uFade: 1 - smooth(0.9, 1, k),
      });
      for (let i = 0; i < 3; i++)
        bit(FX.smoke, at[0] + any(0.9, -0.9) * s * (1 - k), at[1] + any(0.9, -0.9) * s * (1 - k), {
          w: 0.6,
          h: 0.6,
          a: any(TAU),
          vx: -5 - 3 * k,
          vy: -2.6,
          life: 1.2,
          grow: 0.7,
          hue: HUE.violet,
          power: 0.9,
        });
      for (const at2 of [0.95, 1.9]) once(g, at2, () => (shock(x, y, 0.8, 1.6), d.sound?.("crack")));
      once(g, 2.75, () => (strike(3), sparks(at[0], at[1], 50, 16, { hue: HUE.violet, size: 1.6 }), shock(x, y, 1.7, 1.6)));
    },
    // Four suns that held each other: the circle tightens, they turn faster, and touch.
    capella(g, x, y, s) {
      const k = clamp(g.t / 2.3);
      const spin = g.t * 2 + 9 * k ** 3;
      const far = 2.9 * smooth(0, 0.35, g.t) * (1 - k ** 3);
      if (k < 1)
        for (const [i, big] of [0.62, 0.55, 0.3, 0.26].entries()) {
          const a = spin + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.57 : 0);
          const r = far * (i > 1 ? 1.5 : 0.8);
          disc(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, s * big, {
            uOpen: i ? 0 : 1 - k,
            uHot: 1.2 + 1.6 * k,
            uReach: 0.9 + k,
            uCrack: 0.6 + k,
          });
          bit(FX.flame, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, {
            w: 0.4 + big,
            h: 1.2,
            a: a + Math.PI,
            life: 0.35,
            hue: HUE.gold,
            power: 1.1,
          });
        }
      once(g, 2.3, () => {
        strike(1, 2);
        shock(x, y, 2.8, 1.3);
        tremble(1.4);
        d.cityFlash = 1.6;
        blast(x, y, 5, { hue: HUE.gold });
        for (let i = 0; i < 16; i++) cut(x, y, (i / 16) * TAU, 7, 0.24, { hue: HUE.gold, life: 0.5 });
        sparks(x, y, 90, 26, { hue: HUE.gold, size: 2 });
      });
    },
    // A star that another one hides: this time the shadow stays.
    algol(g, x, y, s) {
      const over = smooth(0.2, 1.9, g.t);
      const out = smooth(2.2, 2.9, g.t);
      disc(g, x, y, s, {
        uOpen: 1.15 * (1 - over),
        uHot: 1.5 * (1 - 0.8 * over),
        uReach: 1.4 * (1 - over * 0.4),
        uCrack: 1.4,
        uFade: 1 - out,
      });
      // The sister she ate comes between her and us.
      disc(g, x + mix(5.2, 0, over), y + mix(1.6, 0, over), s * 1.02, {
        uHot: 0.1,
        uReach: 0.25 * over,
        uCrack: 0,
        uCrust: undefined,
        ...crusts.algol,
        uSkinTone: [0.01, 0.012, 0.02],
        uFade: 1 - out,
      });
      if (over > 0.05 && over < 0.98)
        for (let i = 0; i < 2; i++) {
          const k = any();
          bit(FX.flame, mix(x, x + mix(5.2, 0, over), k), mix(y, y + mix(1.6, 0, over), k) + Math.sin(k * 3) * 0.6, {
            w: 0.35,
            h: 0.9,
            a: any(TAU),
            life: 0.5,
            hue: HUE.pale,
            power: 1,
          });
        }
      once(g, 1.9, () => (strike(3), shock(x, y, 2, 1.2), tremble(0.9), d.sound?.("crack")));
      const ring = smooth(1.8, 2, g.t) * (1 - out);
      fx.add(x, y, 0.4, s * 1.35, s * 1.35, 0, 0, FX.wave, 0.35, HUE.pale, 2.4 * ring, 0);
      once(g, 2.6, () => (sparks(x, y, 60, 14, { hue: HUE.pale, size: 1.6 }), shock(x, y, 1.6, 1.8)));
    },
    // Paint does not die: it swells like the real one will, blisters, then runs down the sky.
    sol(g, x, y, s) {
      const k = clamp(g.t / DEATH);
      const melt = smooth(0.35, 1, k);
      disc(g, x, y - 1.4 * melt, s * (1 + 0.35 * smooth(0, 0.35, k)) * (1 - 0.45 * melt), {
        uOpen: 1 - melt,
        uBurn: smooth(0.4, 1, k),
        uCrack: 0.4 + 2 * k,
        uHot: 1.4,
        uReach: 1.5 * (1 - melt),
        uFade: 1 - smooth(0.9, 1, k),
      });
      if (melt > 0)
        for (let i = 0; i < 2; i++) {
          const at = any(0.9, -0.9) * s;
          bit(FX.chip, x + at, y - s * 0.4, {
            w: any(0.3, 0.1),
            h: any(1.1, 0.4),
            vy: -any(5, 2),
            fall: 5,
            life: 0.9,
            hue: any() < 0.7 ? HUE.gold : HUE.red,
            power: 1.3,
          });
        }
      once(g, 1.05, () => (shock(x, y, 1.2, 1.5), tremble(0.6), d.sound?.("crack")));
      once(g, 2.7, () => (strike(1), sparks(x, y - 1.5, 50, 16, { hue: HUE.gold, size: 1.7 }), shock(x, y, 1.7, 1.7)));
    },
    // The evening star goes out like a sky at dawn: point by point, without a sound.
    vesper(g, x, y, s) {
      const k = clamp(g.t / DEATH);
      disc(g, x, y, s * (1 - 0.7 * easeOut(k)), {
        uOpen: 1.1 * (1 - smooth(0.5, 0.9, k)),
        uHot: 1.3 * (1 - k) + 0.2,
        uReach: 1.2 * (1 - k),
        uCrack: k,
        uFade: 1 - smooth(0.75, 0.98, k),
      });
      const points = Array.from({ length: 7 }, (_, i) => [
        x + Math.cos(i * 0.9 - 0.6) * (3.1 + (i % 3) * 0.4),
        y + Math.sin(i * 0.9 - 0.6) * (2.7 + (i % 2) * 0.6),
      ]);
      points.forEach(([px, py], i) => {
        const lit = smooth(0.2 + i * 0.22, 0.4 + i * 0.22, g.t) * (1 - smooth(1.75 + i * 0.16, 1.95 + i * 0.16, g.t));
        if (lit <= 0) return;
        fx.add(px, py, 0.4, 0.8, 0.8, 0, 0, FX.glow, 0, HUE.bone, 2.2 * lit, 0);
        const [nx, ny] = points[(i + 1) % 7];
        signs.add(
          (px + nx) / 2,
          (py + ny) / 2,
          0.4,
          Math.hypot(nx - px, ny - py) / 2,
          0.06,
          Math.atan2(ny - py, nx - px),
          0,
          SIGN.line,
          lit,
          HUE.bone,
          0.9 * lit,
          i * 0.3,
        );
      });
      once(g, 0.25, () => shock(x, y, 1.2, 1));
    },
  };

  /** Matter falling toward a point. */
  const drawn = (x, y, r, star) => {
    const a = any(TAU);
    bit(FX.spark, x + Math.cos(a) * r, y + Math.sin(a) * r, {
      vx: -Math.cos(a) * r * 3,
      vy: -Math.sin(a) * r * 3,
      w: 0.7,
      h: 0.06,
      along: true,
      life: 0.32,
      hue: tints[star],
      power: 2,
    });
  };

  return {
    shows,
    limb,
    draw,
    /** One moment of the death of a star. */
    die(g, size) {
      g.done ??= new Set();
      DEATHS[g.sky](g, g.x, g.y, size);
    },
  };
}
