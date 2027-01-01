/**
 * The weather of each air: rain on the hulls and the water, wind in the smoke, mist that a figure tears.
 *
 * It only belongs to the picture: nothing to learn, always behind the fight, never red, and half of it goes away when
 * the machine slows down. Rain falls aslant, so that it is never taken for the needles of the ship.
 */
import { AIRS } from "./airs.js";
import { FX, HUE } from "./render.js";

/** What falls in each air. rain: streaks at once. wind: units per second. mist: banks that drift. storm: thunder far away. */
export const WEATHER = {
  dusk: { wind: 0.5 },
  sodium: { rain: 14, wind: -0.8 },
  tide: { mist: 7, wind: 0.4 },
  neon: { rain: 26, wind: -1.2 },
  storm: { rain: 38, wind: -3.4, storm: true },
  mint: { mist: 5, wind: 0.6 },
  ember: { wind: 1.6 },
  dawn: { mist: 4, wind: 0.3 },
  brass: { wind: 1.2 },
  iris: { rain: 10, mist: 3, wind: -0.5 },
  verdigris: { mist: 6, wind: -0.5 },
  frost: { mist: 4, wind: -1.8 },
  ash: { wind: -0.9 },
  noon: { wind: 0.3 },
};

/** Seconds between two flashes of a storm. */
const THUNDER = [9, 17];

/**
 * Creates the weather.
 * @param {object} d the director
 * @param {object} stage
 * @param {{ calm: boolean }} taste the setting that lowers the flashes
 */
export function createWeather(d, stage, taste) {
  const any = (a = 1, b = 0) => b + Math.random() * (a - b);
  /** Streaks of rain and banks of mist, in units of the field. */
  const drops = [];
  const banks = [];
  let [next, flash] = [THUNDER[0], 0];

  const fall = (o, wind, high) =>
    Object.assign(o, { x: any(7.5, -7.5) - wind, y: high, v: any(30, 21), l: any(1.1, 0.55), p: any(0.95, 0.45) });
  const bank = (o, side) =>
    Object.assign(o, { x: side, y: any(7, -6), r: any(3.6, 2.2), p: 0, a: any(0.25, -0.25), s: any(1), vx: 0, vy: 0, torn: 0 });

  return {
    /** Speed of the wind, for the smoke. */
    wind: 0,
    /**
     * A figure falls: the mist opens around its points.
     * @param {number} x
     * @param {number} y
     * @param {number} reach
     */
    tear(x, y, reach) {
      for (const b of banks) {
        const [dx, dy] = [b.x - x, b.y - y];
        const far = Math.hypot(dx, dy) || 1;
        if (far > reach + b.r) continue;
        b.torn = 1;
        b.vx += (dx / far) * 7;
        b.vy += (dy / far) * 5;
      }
    },
    /**
     * Draws the weather of the present air, behind every body.
     * @param {number} dt
     * @param {number} flow speed of the fight: the rain hangs when time freezes
     */
    draw(dt, flow) {
      const { rain = 0, wind = 0, mist = 0, storm } = WEATHER[AIRS[d.air] ? d.air : "dusk"];
      const light = stage.quality < 0.7 ? 0.4 : 1;
      this.wind += (wind - this.wind) * Math.min(1, dt * 0.8);
      const go = dt * Math.max(0.05, flow);
      const wanted = Math.round(rain * light);
      if (drops.length < wanted) drops.push(fall({}, wind, any(10, -10)));
      if (drops.length > wanted) drops.pop();
      const slant = Math.atan2(-25, wind * 2.6 - 3);
      for (const o of drops) {
        o.y -= o.v * go;
        o.x += (wind * 2.6 - 3) * go * (o.v / 25);
        if (o.y < -10) {
          // Where it lands, a ring opens on the black water.
          if (any() < 0.3 * light)
            d.bit(FX.wave, o.x, any(-4, -8.5), { w: 0.3, h: 0.09, life: 0.3, grow: 2, hue: HUE.pale, power: 0.35, z: -4 });
          fall(o, wind, 10);
        }
        stage.fx.add(o.x, o.y, -3, o.l, 0.028, slant, 0, FX.spark, 0.2, HUE.pale, o.p, 0.4);
      }
      // On the hull too: a drop that bursts, now and then.
      const at = d.hull;
      if (at && rain && any() < rain * 0.006 * light * Math.min(1, flow))
        d.bit(FX.spark, at.x + any(0.6, -0.6), at.y + any(0.7, -0.3), {
          vx: any(1.5, -1.5),
          vy: any(2.2, 1),
          w: 0.09,
          h: 0.025,
          along: true,
          life: 0.16,
          fall: 9,
          hue: HUE.pale,
          power: 0.8,
        });
      const most = Math.round(mist * light);
      if (banks.length < most) banks.push(bank({}, any(7, -7)));
      if (banks.length > most) banks.pop();
      for (const b of banks) {
        b.x += (wind * 0.5 + b.vx) * go;
        b.y += (b.vy - 0.25) * go;
        b.vx *= 1 - Math.min(1, dt * 1.5);
        b.vy *= 1 - Math.min(1, dt * 1.5);
        b.torn = Math.max(0, b.torn - dt * 0.35);
        b.p += ((b.torn > 0 ? 0 : 0.85) - b.p) * Math.min(1, dt * (b.torn > 0 ? 6 : 0.7));
        if (Math.abs(b.x) > 8.5 || b.y < -10) bank(b, wind > 0 ? -8 : 8);
        stage.fx.add(b.x, b.y, -3.5, b.r * 2.1, b.r * 0.8, b.a, 0, FX.mist, 0, HUE.pale, b.p, b.s);
      }
      if (!storm || taste.calm) return void (flash = 0);
      if ((next -= dt) < 0) {
        next = any(THUNDER[1], THUNDER[0]);
        flash = 1;
        d.thunder = true;
      }
      flash = Math.max(0, flash - dt * 2.4);
      // Two beats, as a real one, and only in the sky behind the towers.
      d.sheet = flash * (flash > 0.75 || flash < 0.55 ? 1 : 0.35);
    },
  };
}
