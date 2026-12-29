/**
 * Sounds of the game, computed once at the first gesture: no audio file travels with the page.
 *
 * Each recipe returns a list of samples between -1 and 1. Pitched ones are tuned on D, so that the
 * music and the blows always agree.
 */
import { newChance, chance, clamp, TAU } from "./math.js";

/** Reference note of pitched sounds: D3. */
export const D3 = 146.83;

/**
 * Fills a buffer from a function of time.
 * @param {number} rate
 * @param {number} life
 * @param {(t: number, i: number) => number} f
 */
function fill(rate, life, f) {
  const out = new Float32Array(Math.floor(rate * life));
  for (let i = 0; i < out.length; i++) out[i] = f(i / rate, i);
  // A short fade at the end: a sound cut dry would click.
  const tail = Math.min(out.length, Math.floor(rate * 0.012));
  for (let i = 0; i < tail; i++) out[out.length - 1 - i] *= i / tail;
  return out;
}

/**
 * Saturation that keeps the body of a sound and rounds its peaks.
 * @param {number} x
 * @param {number} k strength
 */
const drive = (x, k) => Math.tanh(x * k) / Math.tanh(k);

/** White noise that is the same at each launch. */
const hiss = () => {
  const c = newChance(41);
  return () => chance(c) * 2 - 1;
};

/** One pole low-pass filter: the higher k, the brighter. */
const dull = () => {
  let y = 0;
  return (x, k) => (y += (x - y) * clamp(k));
};

/**
 * Two pole resonant band, for voices, metal and wind.
 * @param {number} rate sampling rate
 */
const band = (rate) => {
  let [a, b] = [0, 0];
  return (x, freq, q) => {
    const f = 2 * Math.sin((Math.PI * Math.min(freq, rate * 0.16)) / rate);
    a += f * b;
    const high = x - a - b / q;
    b += f * high;
    return b;
  };
};

/**
 * A snare drum: a skin tuned on the key of the music, wires under it, and the air of the blow.
 * @param {number} rate
 * @param {{ life: number, notes: number[], ring: number, wires: number, air: number, body: number, hands?: boolean }} o
 * notes: tones of the skin, in multiples of D3. ring, wires: how fast each one dies. hands: a clap comes with it
 */
function skin(rate, { life, notes, ring, wires, air, body, hands = false }) {
  const n = hiss();
  const [low, high] = [band(rate), band(rate)];
  return fill(rate, life, (t) => {
    const bend = 0.35 * (1 - Math.exp(-t * 90));
    const tone = notes.reduce(
      (s, k, i) => s + (Math.sin(TAU * (D3 * k * t + bend)) * Math.exp(-t * ring * (1 + i * 0.7))) / (1 + i * 0.6),
      0,
    );
    const x = n();
    const burst = hands ? [0, 0.012, 0.025].reduce((s, at) => s + (t < at ? 0 : Math.exp(-(t - at) * 190)), 0) * 0.6 : 0;
    const wire = (low(x, 1900, 0.8) * 0.8 + high(x, 5600, 0.9) * air) * (Math.exp(-t * wires) + burst + Math.exp(-t * 130) * 0.6);
    return drive(tone * body * 0.75 + wire + Math.exp(-t * 1000) * 0.4, 1.5) * 0.82;
  });
}

/** Recipes, by name. Each one receives the sampling rate. */
export const RECIPES = {
  /** Large skin drum. */
  taiko(r) {
    const n = hiss();
    const d = dull();
    return fill(r, 1.3, (t) => {
      const f = 62 + 70 * Math.exp(-t * 26);
      const body = Math.sin(TAU * (62 * t + (70 / 26) * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 4.2);
      const second = Math.sin(TAU * f * 1.59 * t) * Math.exp(-t * 11) * 0.35;
      return drive(body + second + d(n(), 0.18) * Math.exp(-t * 55) * 2.4, 1.7) * 0.95;
    });
  },
  /** Bass drum, short and heavy. */
  kick: (r) =>
    fill(r, 0.5, (t) =>
      drive(Math.sin(TAU * (44 * t + (150 / 38) * (1 - Math.exp(-t * 38)))) * Math.exp(-t * 7.5) + Math.exp(-t * 500) * 0.6, 2.6),
    ),
  /** Snare drum, dry. */
  snare(r) {
    const n = hiss();
    const b = band(r);
    return fill(
      r,
      0.34,
      (t) =>
        drive(
          b(n(), 2300, 0.8) * Math.exp(-t * 15) * 1.1 + Math.sin(TAU * 196 * t + 5 * Math.exp(-t * 60)) * Math.exp(-t * 24) * 0.8,
          1.9,
        ) * 0.8,
    );
  },
  /** Edge of a drum, for the ghost notes. */
  tick(r) {
    const n = hiss();
    const b = band(r);
    return fill(r, 0.09, (t) => b(n(), 5200, 2.2) * Math.exp(-t * 70) * 1.3);
  },
  /** Closed cymbal. */
  hat(r) {
    const n = hiss();
    let p = 0;
    return fill(r, 0.07, (t) => {
      const x = n();
      const y = x - p;
      p = x;
      return y * 0.6 * Math.exp(-t * 80);
    });
  },
  /** Struck iron, with overtones that disagree. */
  metal(r) {
    const n = hiss();
    const parts = [1, 1.483, 2.091, 2.713, 3.557, 4.231, 5.611].map((k, i) => [k * 293.66, 0.5 / (1 + i * 0.55), 2.2 + i * 1.5]);
    return fill(
      r,
      1.9,
      (t) =>
        drive(
          parts.reduce((s, [f, a, d]) => s + Math.sin(TAU * f * t + beating(f, t)) * a * Math.exp(-t * d), 0) +
            n() * Math.exp(-t * 130) * 0.7,
          1.3,
        ) * 0.62,
    );
  },
  /** Saturated bass on D, long enough to be cut by the music. */
  bass(r) {
    const d = dull();
    return fill(r, 1.2, (t) => {
      const f = D3 / 4;
      const saw = (k) => 2 * ((f * k * t) % 1) - 1;
      const x = saw(1) + 0.7 * saw(1.007) + 0.8 * Math.sin(TAU * f * t);
      return drive(d(drive(x, 2.4), 0.07 + 0.3 * Math.exp(-t * 5)), 2) * Math.min(1, t * 200) * Math.exp(-t * 1.5) * 0.8;
    });
  },
  /** Bowed string, for the runs. */
  string(r) {
    const d = dull();
    return fill(r, 0.6, (t) => {
      const f = D3 * (1 + 0.004 * Math.sin(TAU * 6 * t));
      const x = 2 * ((f * t) % 1) - 1 + 0.8 * (2 * ((f * 1.004 * t) % 1) - 1) + 0.6 * (2 * ((f * 2.003 * t) % 1) - 1);
      return d(x, 0.24) * Math.min(1, t * 70) * Math.exp(-t * 7) * 0.42;
    });
  },
  /** Choir without words: noise and saws through the shape of a mouth. */
  /** Bowed string that holds its note, and starts to shake a little late: the voice of the melodies. */
  bow(r) {
    const [d, low, high, n] = [dull(), band(r), band(r), hiss()];
    let p = 0;
    return fill(r, 2.6, (t) => {
      const shake = 0.007 * Math.min(1, Math.max(0, t - 0.16) * 5);
      p += (D3 * (1 + shake * Math.sin(TAU * 5.6 * t))) / r;
      const x = 2 * (p % 1) - 1 + 0.7 * (2 * ((p * 1.0025) % 1) - 1) + n() * 0.05;
      const y = d(x, 0.3) * 0.5 + low(x, 760, 2.2) * 0.8 + high(x, 1900, 3) * 0.7;
      return drive(y * Math.min(1, t * 34) * (0.72 + 0.28 * Math.exp(-t * 5)) * Math.min(1, (2.6 - t) * 6), 1.3) * 0.42;
    });
  },
  choir(r) {
    const n = hiss();
    const mouth = [
      [430, 5, 1],
      [820, 7, 0.55],
      [2450, 9, 0.2],
    ].map(([f, q, a]) => [band(r), f, q, a]);
    const voices = [0.994, 0.998, 1.003, 1.007, 0.5].map((k, i) => ({ k, p: i * 0.31 }));
    return fill(r, 4.2, (t) => {
      let x = n() * 0.12;
      for (const v of voices) {
        v.p = (v.p + (D3 * v.k * (1 + 0.004 * Math.sin(TAU * (4.6 + v.k) * t))) / r) % 1;
        x += (2 * v.p - 1) * 0.4;
      }
      const y = mouth.reduce((s, [b, f, q, a]) => s + b(x, f, q) * a, 0);
      return drive(y * Math.min(1, t * 1.6) * Math.min(1, (4.2 - t) * 1.1), 0.9) * 0.55;
    });
  },
  /** Plucked wire: a string that loses its brightness by itself. */
  wire(r) {
    const n = hiss();
    const l = Math.round(r / (D3 * 2));
    const line = Float32Array.from({ length: l }, () => n());
    let p = 0;
    return fill(r, 1.5, () => {
      const a = line[p];
      const b = line[(p + 1) % l];
      line[p] = (a * 0.52 + b * 0.476) * 0.998;
      p = (p + 1) % l;
      return a * 0.6;
    });
  },

  /**
   * Long bass of the shatta and of the drill, on D2: the body stays clean, and its overtones carry the note on a phone.
   */
  sub: (r) =>
    fill(r, 1.9, (t) => {
      const p = TAU * ((D3 / 2) * t + 0.9 * (1 - Math.exp(-t * 55)));
      const warm = drive(Math.sin(p) + 0.3 * Math.sin(2 * p), 1.9) * 0.8 + 0.16 * Math.sin(3 * p) * Math.exp(-t * 3);
      return (warm * Math.exp(-t * 0.95) + Math.exp(-t * 420) * 0.25) * Math.min(1, t * 500) * 0.86;
    }),
  /** Round bass of the reggae: a finger on a thick string, nearly no edge. */
  round(r) {
    const d = dull();
    return fill(r, 1.6, (t) => {
      const p = TAU * (D3 / 2) * t;
      const x = Math.sin(p) + 0.45 * Math.sin(2 * p + 0.4) * Math.exp(-t * 2.4) + 0.2 * Math.sin(3 * p) * Math.exp(-t * 7);
      return drive(d(x, 0.4) * (0.55 * Math.exp(-t * 1.1) + 0.45 * Math.exp(-t * 6)), 1.25) * Math.min(1, t * 110) * 0.95;
    });
  },
  /** Bouncing bass of the soca: a short keyboard, on a round note. */
  bounce(r) {
    const d = dull();
    return fill(r, 0.7, (t) => {
      const f = D3 / 2;
      const saw = 2 * ((f * t) % 1) - 1 + (2 * ((f * 1.005 * t) % 1) - 1);
      return (
        drive(d(saw, 0.03 + 0.2 * Math.exp(-t * 16)) * 0.9 + Math.sin(TAU * f * t) * 0.8, 1.5) *
        Math.min(1, t * 300) *
        Math.exp(-t * 3.2) *
        0.8
      );
    });
  },
  /** Snare of the shatta: small and tight, its skin tuned on D and A. */
  rim: (r) => skin(r, { life: 0.26, notes: [2, 3], ring: 26, wires: 24, air: 0.75, body: 0.85 }),
  /** Snare of the drill: a deeper skin on A, and hands on top of it. */
  crack: (r) => skin(r, { life: 0.42, notes: [1.5, 2], ring: 17, wires: 13, air: 0.8, body: 0.8, hands: true }),
  /** Snare of the reggae and of the soca: a full skin on D, with the wires that answer. */
  drum: (r) => skin(r, { life: 0.36, notes: [2, 3.02], ring: 14, wires: 17, air: 0.6, body: 1 }),
  /** Stick laid across the drum: wood, on D and A. */
  cross: (r) =>
    fill(
      r,
      0.16,
      (t) =>
        drive(
          Math.sin(TAU * D3 * 4 * t) * Math.exp(-t * 52) + 0.7 * Math.sin(TAU * D3 * 6 * t) * Math.exp(-t * 70) + Math.exp(-t * 1100) * 0.7,
          1.6,
        ) * 0.85,
    ),
  /** Hands: three small bursts, then the room. */
  clap(r) {
    const n = hiss();
    const b = band(r);
    return fill(r, 0.42, (t) => {
      const near = [0, 0.011, 0.023].reduce((s, at) => s + (t < at ? 0 : Math.exp(-(t - at) * 160)), 0);
      return drive(b(n(), 1650, 1.1) * (near + (t > 0.023 ? Math.exp(-(t - 0.023) * 15) * 0.7 : 0)) * 1.6, 1.6) * 0.8;
    });
  },
  /** Cowbell: two square waves that do not agree. */
  cow(r) {
    const b = band(r);
    const square = (f, t) => Math.tanh(Math.sin(TAU * f * t) * 6);
    return fill(
      r,
      0.34,
      (t) => b(square(D3 * 4, t) + square(D3 * 5.93, t) * 0.8, 1500, 1.4) * (0.35 * Math.exp(-t * 9) + 0.65 * Math.exp(-t * 48)) * 0.62,
    );
  },
  /** Short brass of a keyboard: three saws and a mouth that closes. */
  stab(r) {
    const d = dull();
    return fill(r, 0.8, (t) => {
      const saw = (k) => 2 * ((D3 * k * t) % 1) - 1;
      const x = saw(1) + saw(1.006) + 0.7 * saw(0.5) + 0.5 * saw(2.003);
      return drive(d(x, 0.1 + 0.42 * Math.exp(-t * 9)) * Math.min(1, t * 160) * Math.exp(-t * 2.6), 1.6) * 0.5;
    });
  },
  /** Muted chord of a guitar, cut short. */
  chop(r) {
    const [b, c] = [band(r), band(r)];
    return fill(r, 0.24, (t) => {
      const saw = (k) => 2 * ((D3 * k * t) % 1) - 1;
      const x = saw(1) + 0.6 * saw(2.004);
      return drive((b(x, 900, 1.1) + c(x, 2300, 1.6) * 0.8) * Math.min(1, t * 400) * Math.exp(-t * 17), 1.2) * 0.5;
    });
  },
  /** Melodica: reeds under a breath, a long way off. */
  reed(r) {
    const [d, b, n] = [dull(), band(r), hiss()];
    let p = 0;
    return fill(r, 2.6, (t) => {
      p += (D3 * (1 + 0.005 * Math.min(1, t * 2) * Math.sin(TAU * 5 * t))) / r;
      const pulse = (k) => Math.tanh((Math.sin(TAU * p * k) + 0.45) * 4);
      const y = d(pulse(1) * 0.7 + pulse(2.003) * 0.35, 0.22) + b(n(), 1800, 1.5) * 0.05;
      return drive(y * Math.min(1, t * 22) * Math.min(1, (2.6 - t) * 6) * (0.8 + 0.2 * Math.exp(-t * 4)), 1.2) * 0.4;
    });
  },
  /** Steel pan: a note that blooms after the blow. */
  pan: (r) =>
    fill(r, 1.5, (t) => {
      const bloom = 1 - 0.65 * Math.exp(-t * 26);
      return (
        (Math.sin(TAU * D3 * t) * Math.exp(-t * 3.4) +
          0.62 * bloom * Math.sin(TAU * D3 * 2.002 * t) * Math.exp(-t * 4.4) +
          0.34 * bloom * Math.sin(TAU * D3 * 3.01 * t) * Math.exp(-t * 7) +
          0.22 * Math.sin(TAU * D3 * 4.03 * t) * Math.exp(-t * 11)) *
        Math.min(1, t * 700) *
        0.55
      );
    }),
  /** Dark piano, a little out of tune. */
  keys(r) {
    const n = hiss();
    const d = dull();
    return fill(r, 2.4, (t) => {
      let x = 0;
      for (let k = 1; k < 8; k++) {
        const f = D3 * k * Math.sqrt(1 + 0.0007 * k * k);
        x += ((Math.sin(TAU * f * t) + Math.sin(TAU * f * 1.0022 * t)) * Math.exp(-t * (1.3 + k * 0.75))) / k ** 1.25;
      }
      return drive(x * 0.5 + d(n(), 0.2) * Math.exp(-t * 90) * 0.7, 1.3) * Math.min(1, t * 500) * 0.62;
    });
  },

  /** A blade passes. */
  slash(r) {
    const n = hiss();
    const b = band(r);
    return fill(r, 0.42, (t) => {
      const wind = b(n(), 6800 * Math.exp(-t * 7) + 700, 1.6) * Math.sin(Math.PI * clamp(t / 0.2)) ** 0.6 * Math.exp(-t * 7);
      const ring = (Math.sin(TAU * 3120 * t) + Math.sin(TAU * 4417 * t) * 0.6) * Math.exp(-t * 17) * 0.16 * clamp((t - 0.02) * 90);
      return drive(wind * 1.5 + ring, 1.5) * 0.85;
    });
  },
  /** The landing of a blow: a wall falls. */
  impact(r) {
    const n = hiss();
    const d = dull();
    return fill(r, 1.9, (t) =>
      drive(
        Math.sin(TAU * (34 * t + (190 / 20) * (1 - Math.exp(-t * 20)))) * Math.exp(-t * 3) * 1.5 +
          d(n(), 0.05 + 0.5 * Math.exp(-t * 18)) * Math.exp(-t * 5.5) * 1.5,
        2.3,
      ),
    );
  },
  /** Stone and glass breaking. */
  break(r) {
    const n = hiss();
    const c = newChance(9);
    const bits = Array.from({ length: 34 }, () => [chance(c) ** 1.8 * 1.1, 900 + chance(c) * 5200, 0.12 + chance(c) * 0.3]);
    const b = band(r);
    return fill(
      r,
      1.7,
      (t) =>
        drive(
          b(n(), 3400, 0.7) * Math.exp(-t * 15) * 1.4 +
            bits.reduce((s, [at, f, a]) => (t < at ? s : s + Math.sin(TAU * f * (t - at)) * a * Math.exp(-(t - at) * 38)), 0),
          1.3,
        ) * 0.8,
    );
  },
  /** Breath drawn before the blow. */
  breath(r) {
    const n = hiss();
    const b = band(r);
    return fill(r, 0.62, (t) => b(n(), 420 + 2600 * (t / 0.62) ** 2, 1.4) * (t / 0.62) ** 2.4 * 1.3);
  },
  /** Low pulse, as a heart heard from inside. */
  heart: (r) =>
    fill(
      r,
      0.62,
      (t) =>
        (Math.sin(TAU * 47 * t) * Math.exp(-t * 15) + (t > 0.2 ? Math.sin(TAU * 41 * (t - 0.2)) * Math.exp(-(t - 0.2) * 12) * 0.75 : 0)) *
        Math.min(1, t * 200) *
        1.15,
    ),
  /** Needle leaving the ship: quiet, because it returns ten times per second. */
  shot(r) {
    const n = hiss();
    const b = band(r);
    return fill(r, 0.09, (t) => (Math.sin(TAU * (1500 * t - 5200 * t * t)) * 0.35 + b(n(), 3600, 1.2) * 0.35) * Math.exp(-t * 46));
  },
  /** Something occult gives way. */
  kill(r) {
    const n = hiss();
    const d = dull();
    return fill(
      r,
      0.6,
      (t) =>
        drive((d(n(), 0.42 * Math.exp(-t * 7) + 0.02) * 1.6 + Math.sin(TAU * (120 * t - 70 * t * t)) * 0.7) * Math.exp(-t * 8), 2) * 0.75,
    );
  },
  /** A mark takes hold. */
  mark: (r) =>
    fill(
      r,
      0.5,
      (t) => (Math.sin(TAU * D3 * 8 * t) * 0.4 + Math.sin(TAU * D3 * 12.02 * t) * 0.22) * Math.exp(-t * 12) * Math.min(1, t * 500),
    ),
  /** The right moment. */
  bell: (r) =>
    fill(r, 2.6, (t) =>
      [1, 2.004, 2.76, 4.07, 5.4].reduce(
        (s, k, i) => s + Math.sin(TAU * D3 * 4 * k * t) * Math.exp(-t * (1.5 + i * 1.4)) * (0.42 / (1 + i * 0.6)),
        0,
      ),
    ),
  /** The hull is hit. */
  hurt(r) {
    const n = hiss();
    const d = dull();
    return fill(r, 1.1, (t) =>
      drive(
        Math.sin(TAU * (84 * t - 26 * t * t)) * Math.exp(-t * 4) +
          d(n(), 0.3) * Math.exp(-t * 12) * 1.8 +
          Math.sin(TAU * 311 * t) * Math.sin(TAU * 33 * t) * Math.exp(-t * 6) * 0.35,
        3,
      ),
    );
  },
  /** Voice of the beast. */
  roar(r) {
    const n = hiss();
    const [b, c] = [band(r), band(r)];
    let p = 0;
    return fill(r, 2.1, (t) => {
      p = (p + (58 + 34 * Math.sin(Math.PI * clamp(t / 1.5)) + 7 * n()) / r) % 1;
      const x = (2 * p - 1) * 1.1 + n() * 0.35;
      return (
        drive(
          (b(x, 380 + 420 * Math.sin(Math.PI * clamp(t / 1.7)), 3) + c(x, 1250, 4) * 0.6) *
            Math.min(1, t * 9) *
            Math.min(1, (2.1 - t) * 1.7),
          2.6,
        ) * 0.85
      );
    });
  },
  /** Breakthrough. */
  dash(r) {
    const n = hiss();
    const b = band(r);
    return fill(r, 0.3, (t) => b(n(), 900 + 2600 * Math.sin(Math.PI * clamp(t / 0.22)), 1.5) * Math.sin(Math.PI * clamp(t / 0.28)) * 0.8);
  },
  /** A gaze locks on. */
  lock: (r) => fill(r, 0.5, (t) => (Math.sin(TAU * 622 * t) + Math.sin(TAU * 659 * t)) * 0.22 * Math.min(1, t * 60) * Math.exp(-t * 7)),
  /** Beam of the star. */
  beam(r) {
    const n = hiss();
    const d = dull();
    return fill(
      r,
      0.95,
      (t) =>
        drive(
          (d(n(), 0.35) * 1.2 + (2 * ((55 * t) % 1) - 1) * 0.9 + (2 * ((58.3 * t) % 1) - 1) * 0.6) *
            Math.min(1, t * 60) *
            Math.exp(-t * 3.4),
          2.6,
        ) * 0.75,
    );
  },
  /** Interface: a small bone. */
  touch: (r) => fill(r, 0.09, (t) => Math.sin(TAU * (880 * t - 1900 * t * t)) * Math.exp(-t * 60) * 0.5),
};

/**
 * Slight beating between the overtones of the metal.
 * @param {number} f
 * @param {number} t
 */
function beating(f, t) {
  return 0.6 * Math.sin(t * f * 0.021);
}
