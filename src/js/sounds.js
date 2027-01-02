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
 * Brings the highest peak of a sound to a chosen strength.
 * @param {Float32Array} out
 * @param {number} top
 */
function level(out, top) {
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  return out.map((v) => (v * top) / peak);
}

/** Tones of a round skin, in multiples of the lowest one, with their strength: a drum, and not a whistle. */
const MODES = [
  [1, 1],
  [1.593, 0.5],
  [2.136, 0.3],
  [2.653, 0.2],
];

/**
 * A snare drum: a stretched skin that gives way under the stick, the wires that answer from below, and the stick itself.
 * @param {number} rate
 * @param {{ life: number, note: number, ring: number, wires: number, air: number, body: number, hands?: boolean }} o
 * note: lowest tone, in multiples of D3. ring, wires: how fast each one dies. hands: a clap comes with it
 */
function skin(rate, { life, note, ring, wires, air, body, hands = false }) {
  const n = hiss();
  const [low, mid, high] = [band(rate), band(rate), band(rate)];
  let p = 0;
  return level(
    fill(rate, life, (t) => {
      // The blow stretches the skin: the note starts higher and falls at once.
      const at = D3 * note * (t + (0.2 / 75) * (1 - Math.exp(-t * 75)));
      let tone = 0;
      for (let i = 0; i < MODES.length; i++)
        tone += Math.sin(TAU * MODES[i][0] * at) * MODES[i][1] * (0.7 * Math.exp(-t * ring * (1 + i * 0.8)) + 0.5 * Math.exp(-t * 95));
      const x = n();
      const top = x - p;
      p = x;
      const burst = hands ? [0, 0.011, 0.024].reduce((s, b) => s + (t < b ? 0 : Math.exp(-(t - b) * 210)), 0) * 0.55 : 0;
      // The wires need a moment to jump, then they fall in two steps.
      const shake = (1 - Math.exp(-t * 900)) * (0.55 * Math.exp(-t * wires) + 0.6 * Math.exp(-t * wires * 3.6)) + burst;
      const wire = low(x, 1250, 0.9) * 0.45 + mid(x, 3100, 0.8) * 0.7 + high(x, 6400, 0.9) * air + top * air * 0.22;
      return drive(tone * body * 0.8 + wire * shake * 1.25 + x * Math.exp(-t * 1300) * 0.6, 1.7);
    }),
    0.92,
  );
}

/**
 * A cymbal: six squares that do not agree, and noise, without anything low.
 * @param {number} rate
 * @param {number} life
 * @param {number} fade how fast it dies
 */
function brass(rate, life, fade) {
  const n = hiss();
  let [a, b, p, q] = [0, 0, 0, 0];
  return fill(rate, life, (t) => {
    let x = n() * 2.2;
    for (const f of [205.3, 304.4, 369.6, 522.7, 540, 800]) x += (f * 2.7 * t) % 1 < 0.5 ? 0.5 : -0.5;
    // Two differences in a row take away what is under the shine.
    a = x - p;
    p = x;
    b = a - q;
    q = a;
    return b * (0.7 * Math.exp(-t * fade) + 0.4 * Math.exp(-t * 60));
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
  /** Kick of the shatta, of the drill and of the soca: a hard blow, then a short note on A that leaves the place to the bass. */
  boom(r) {
    const [n, b] = [hiss(), band(r)];
    return level(
      fill(r, 0.34, (t) => {
        const p = TAU * (55 * t + (170 / 46) * (1 - Math.exp(-t * 46)) + (900 / 420) * (1 - Math.exp(-t * 420)));
        return drive(
          Math.sin(p) * (0.85 * Math.exp(-t * 11) + 0.5 * Math.exp(-t * 40)) + b(n(), 3400, 1.2) * Math.exp(-t * 260) * 0.9,
          2.2,
        );
      }),
      0.95,
    );
  },
  /** Kick of the reggae: a pillow in the drum, all weight and no click. */
  felt(r) {
    const [n, d] = [hiss(), dull()];
    return level(
      fill(r, 0.36, (t) => {
        const p = TAU * (55 * t + (70 / 34) * (1 - Math.exp(-t * 34)));
        return drive(Math.sin(p) * Math.exp(-t * 12) + d(n(), 0.1) * Math.exp(-t * 70) * 1.6, 1.6) * Math.min(1, t * 900);
      }),
      0.92,
    );
  },
  /** Snare drum of the first band: deep skin, on G. */
  snare: (r) => skin(r, { life: 0.4, note: 1.3348, ring: 19, wires: 14, air: 0.55, body: 1 }),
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
  /** Open cymbal, cut by the foot. */
  tss: (r) => level(brass(r, 0.34, 9), 0.5),
  /** Large cymbal, for the start of a part. */
  crash: (r) => level(brass(r, 1.9, 2.4), 0.6),
  /** Seeds in a gourd: they start softly, and stop at once. */
  shake(r) {
    const [n, b] = [hiss(), band(r)];
    return level(
      fill(r, 0.1, (t) => b(n(), 6200, 1.3) * Math.min(1, t * 55) * Math.exp(-Math.max(0, t - 0.02) * 60)),
      0.5,
    );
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
      const x = saw(1) + 0.7 * saw(1.007) + 0.8 * Math.sin(TAU * f * t) + 0.7 * Math.sin(TAU * f * 2 * t) + 0.3 * saw(2.003);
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
   * Long bass of the shatta and of the drill, on D2: a clean deep note, and over it a rough one that a phone can give.
   */
  sub(r) {
    const [d, e] = [dull(), dull()];
    return level(
      fill(r, 2, (t) => {
        const p = TAU * ((D3 / 2) * t + 0.5 * (1 - Math.exp(-t * 60)));
        const deep = Math.sin(p) * (0.82 * Math.exp(-t * 0.85) + 0.3 * Math.exp(-t * 14));
        const rough = e(d(Math.tanh(Math.sin(p + 0.3 * Math.sin(p * 0.5)) * 5), 0.16), 0.2);
        return drive(deep + rough * (0.2 + 0.4 * Math.exp(-t * 4.5)) * Math.exp(-t * 0.9), 1.35) * Math.min(1, t * 450);
      }),
      0.88,
    );
  },
  /** Round bass of the reggae: a finger pulls a thick string, and the wood holds the note. */
  round(r) {
    const [d, e, n] = [dull(), dull(), hiss()];
    return level(
      fill(r, 1.9, (t) => {
        const p = TAU * (D3 / 2) * t;
        const string =
          Math.sin(p) +
          0.5 * Math.sin(2 * p + 0.5) * Math.exp(-t * 1.8) +
          0.26 * Math.sin(3 * p + 1) * Math.exp(-t * 4) +
          0.12 * Math.sin(5 * p) * Math.exp(-t * 9);
        const finger = e(n(), 0.06) * Math.exp(-t * 48) * 2.2;
        return drive((d(string, 0.5) * (0.68 * Math.exp(-t * 0.8) + 0.34 * Math.exp(-t * 9)) + finger) * Math.min(1, t * 140), 1.5);
      }),
      0.9,
    );
  },
  /** Bouncing bass of the soca: a short keyboard that opens and closes on each note. */
  bounce(r) {
    const [d, e] = [dull(), dull()];
    return level(
      fill(r, 0.8, (t) => {
        const f = D3 / 2;
        const saw = 2 * ((f * t) % 1) - 1 + (2 * ((f * 1.006 * t) % 1) - 1);
        const k = 0.03 + 0.34 * Math.exp(-t * 13);
        return drive(e(d(saw, k), k * 1.6) * 0.75 + Math.sin(TAU * f * t) * 1.05, 1.5) * Math.min(1, t * 300) * Math.exp(-t * 2.6);
      }),
      0.86,
    );
  },
  /** Snare of the shatta: small and tight, on D. */
  rim: (r) => skin(r, { life: 0.26, note: 2, ring: 34, wires: 24, air: 0.75, body: 0.9 }),
  /** Snare of the drill: a deeper skin on A, and hands on top of it. */
  crack: (r) => skin(r, { life: 0.5, note: 1.5, ring: 21, wires: 11, air: 0.7, body: 0.9, hands: true }),
  /** Snare of the reggae and of the soca: a full skin on D, longer than the one of the shatta. */
  drum: (r) => skin(r, { life: 0.42, note: 2, ring: 17, wires: 15, air: 0.5, body: 1.1 }),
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
  /** Low brass: the lips take a moment to open, and the sound gets brighter with them. */
  horn(r) {
    const [d, e] = [dull(), dull()];
    let p = 0;
    return fill(r, 2, (t) => {
      const open = Math.min(1, t * 15) * (0.62 + 0.38 * Math.exp(-t * 3));
      p += (D3 * (1 - 0.02 * Math.exp(-t * 34) + 0.003 * Math.min(1, t) * Math.sin(TAU * 5.2 * t))) / r;
      const x = 2 * (p % 1) - 1 + 0.8 * (2 * ((p * 1.004) % 1) - 1) + 0.5 * (2 * ((p * 0.5) % 1) - 1);
      return drive(e(d(x, 0.06 + 0.3 * open), 0.5) * Math.min(1, t * 40) * Math.min(1, (2 - t) * 7), 1.9) * 0.46;
    });
  },
  /** A spark of glass: one short clear note, for the quick lines. */
  glint: (r) =>
    fill(
      r,
      0.42,
      (t) =>
        (Math.sin(TAU * D3 * 2 * t + 1.6 * Math.exp(-t * 24) * Math.sin(TAU * D3 * 6 * t)) * Math.exp(-t * 11) +
          0.3 * Math.sin(TAU * D3 * 4.01 * t) * Math.exp(-t * 19)) *
        Math.min(1, t * 900) *
        0.5,
    ),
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
  /** The fall of a sky: a blow that the chest feels, a second one on its heels, then the city that comes down for a long time. */
  doom(r) {
    const n = hiss();
    const [d, e] = [dull(), dull()];
    const c = newChance(23);
    const bits = Array.from({ length: 46 }, () => [0.12 + chance(c) ** 1.5 * 2.2, 380 + chance(c) * 3200, 0.1 + chance(c) * 0.24]);
    const saw = (f, t) => 2 * ((f * t) % 1) - 1;
    return level(
      fill(r, 3.6, (t) => {
        const x = n();
        const again = t < 0.085 ? 0 : Math.exp(-(t - 0.085) * 7);
        const deep = Math.sin(TAU * (31 * t + (210 / 14) * (1 - Math.exp(-t * 14)))) * Math.exp(-t * 1.25);
        // A telephone gives nothing under ninety hertz: the weight must also be heard above.
        const growl = d(saw(55, t) + saw(58.3, t) + 0.7 * saw(110.4, t), 0.03 + 0.5 * Math.exp(-t * 5)) * Math.exp(-t * 1.7);
        const wall = e(x, 0.07 + 0.9 * Math.exp(-t * 8)) * (Math.exp(-t * 9) + again + 0.22 * Math.exp(-t * 1.3));
        const fall = bits.reduce((s, [at, f, a]) => (t < at ? s : s + Math.sin(TAU * f * (t - at)) * a * Math.exp(-(t - at) * 30)), 0);
        return drive(deep * 1.5 + growl * 0.9 + wall * 1.9 + fall * 0.5, 3);
      }),
      0.98,
    );
  },
  /** Everything goes up, faster and faster, then is cut dead. */
  riser(r) {
    const n = hiss();
    const b = band(r);
    return level(
      fill(r, 0.9, (t) => {
        const k = t / 0.9;
        const hum = Math.sin(TAU * (70 * t + 120 * t * t * t)) + 0.5 * Math.sin(TAU * (141 * t + 260 * t * t * t));
        return drive(
          (b(n(), 260 + 5200 * k * k, 1.8) * 1.5 + hum * 0.6) * k ** 2.6 * (0.75 + 0.25 * Math.sin(TAU * (9 * t + 14 * t * t))),
          1.8,
        );
      }),
      0.85,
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
