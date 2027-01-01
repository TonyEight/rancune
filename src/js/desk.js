/**
 * Mixing desk of the music: where each instrument sits, what it sends to the rooms, and how the kick opens its way.
 *
 * Four groups meet before the general volume. The kick and the bass stay in the middle and dry. The drums play in a
 * small room. The voices, chords and melody, have the great hall and the echo. Each blow of the kick pushes the bass
 * down for a moment: the two never cover each other.
 */
import { newChance, chance } from "./math.js";

/** Group, place from left to right, then share sent to the room and to the echo, for each instrument. */
const SEATS = {
  kick: ["kick", 0, 0.05, 0],
  boom: ["kick", 0, 0.04, 0],
  felt: ["kick", 0, 0.1, 0],
  bass: ["low", 0, 0, 0],
  sub: ["low", 0, 0, 0],
  round: ["low", 0, 0, 0],
  bounce: ["low", 0, 0, 0],
  taiko: ["drums", -0.12, 0.3, 0],
  snare: ["drums", 0.04, 0.34, 0.04],
  rim: ["drums", 0.04, 0.3, 0.05],
  crack: ["drums", 0, 0.42, 0.05],
  drum: ["drums", 0.05, 0.36, 0.14],
  cross: ["drums", 0.12, 0.34, 0.2],
  clap: ["drums", -0.08, 0.4, 0.04],
  hat: ["drums", 0.3, 0.1, 0],
  tss: ["drums", 0.3, 0.16, 0],
  shake: ["drums", -0.42, 0.12, 0],
  tick: ["drums", 0.42, 0.2, 0],
  cow: ["drums", -0.34, 0.2, 0.05],
  metal: ["drums", -0.25, 0.4, 0.05],
  crash: ["drums", -0.18, 0.35, 0],
  chop: ["voice", -0.36, 0.2, 0.3],
  stab: ["voice", 0.14, 0.16, 0.12],
  wire: ["voice", 0.3, 0.12, 0.18],
  horn: ["voice", 0.2, 0.2, 0.06],
  glint: ["voice", -0.3, 0.12, 0.2],
  choir: ["voice", 0, 0.1, 0],
  keys: ["voice", -0.1, 0.16, 0.14],
  reed: ["voice", 0.08, 0.1, 0.24],
  pan: ["voice", 0.16, 0.2, 0.14],
  bow: ["voice", -0.08, 0.14, 0.1],
};

/** What an instrument without a seat gets: in front, in the voices. */
const PLAIN = ["voice", 0, 0.1, 0];

/** Settings of a band that does not say otherwise. */
const EVEN = {
  /** Brightness over 900 Hz of each group, in decibels. */
  bright: { kick: 4, low: 5, drums: 6, voice: 8 },
  /** Strength of each group. */
  level: { kick: 0.95, low: 0.74, drums: 1.5, voice: 1.4 },
  /** How far the kick pushes the bass, and how many seconds it takes to come back. */
  duck: 0.5,
  back: 0.07,
  /** Share of the great hall for the voices, and strength of each return of the echo. */
  hall: 0.3,
  echo: 0.28,
};

/**
 * Response of a small wooden room, for the drums.
 * @param {BaseAudioContext} ctx
 */
function wood(ctx) {
  const luck = newChance(17);
  const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.55), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let y = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      y += (chance(luck) * 2 - 1 - y) * (0.75 * Math.exp(-t * 5) + 0.08);
      data[i] = y * Math.exp(-t * 11);
    }
    // The first walls, a little apart on each side: the ear reads the size of the room there.
    for (const [ms, gain] of [
      [7 + c * 2.3, 0.8],
      [13.1 - c * 1.7, -0.6],
      [21.4 + c * 3.1, 0.45],
    ])
      data[Math.floor((ms / 1000) * ctx.sampleRate)] += gain;
  }
  return buffer;
}

/**
 * Opens the desk.
 * @param {BaseAudioContext} ctx
 * @param {AudioNode} out where the music goes
 * @param {AudioNode} hall entrance of the great hall
 */
export function createDesk(ctx, out, hall) {
  const gain = (value, to) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const filter = (type, frequency, value, to) => {
    const f = ctx.createBiquadFilter();
    Object.assign(f, { type });
    f.frequency.value = frequency;
    f.gain.value = value;
    f.connect(to);
    return f;
  };
  // A slow hand on the whole band: it holds the group together without crushing the blows.
  const glue = ctx.createDynamicsCompressor();
  Object.entries({ threshold: -20, knee: 14, ratio: 2, attack: 0.02, release: 0.18 }).forEach(([k, v]) => (glue[k].value = v));
  // After the slow hand, which would level everything: this is where a full band is louder than its base.
  const swell = gain(1, out);
  glue.connect(swell);
  const room = ctx.createConvolver();
  room.buffer = wood(ctx);
  room.connect(gain(2.6, glue));
  // Nothing low enters the rooms: it would only be fog.
  const toRoom = filter("highpass", 220, 0, room);
  const toHall = filter("highpass", 260, 0, hall);

  return {
    /**
     * Raises or lowers the whole band.
     * @param {number} force
     * @param {number} [pace] seconds
     */
    swell: (force, pace = 0.12) => swell.gain.setTargetAtTime(force, ctx.currentTime, pace),
    /**
     * Prepares the seats for a theme.
     * @param {object} band entry of styles.js
     * @param {number} tempo
     */
    open(band, tempo) {
      const set = { ...EVEN, ...band.desk };
      const main = gain(1, glue);
      const groups = {};
      for (const k of Object.keys(EVEN.bright)) {
        const level = gain(set.level[k] ?? 1, main);
        const bright = filter("highshelf", 900, set.bright[k] ?? 0, level);
        const cut = { kick: 34, low: 34, drums: 70, voice: 150 }[k];
        groups[k] = { level, enter: filter("highpass", cut, 0, k === "low" ? filter("lowshelf", 110, band.low ?? 0, bright) : bright) };
      }
      const far = gain(set.hall * 2, toHall);
      groups.voice.level.connect(far);
      groups.drums.level.connect(gain(set.hall * 0.4, toHall));
      // The echo falls on the beat, three steps later, darker at each return.
      const wait = ctx.createDelay(1);
      wait.delayTime.value = Math.min(0.9, (60 / tempo / 4) * (tempo < 100 ? 2 : 3));
      const dark = filter("lowpass", 2600, 0, wait);
      const enter = filter("highpass", 320, 0, dark);
      wait.connect(gain(set.echo, dark));
      wait.connect(gain(0.8, main));
      wait.connect(far);
      const seats = {};
      return {
        /**
         * Seat of an instrument: where its notes are plugged.
         * @param {string} sound
         */
        seat(sound) {
          if (seats[sound]) return seats[sound];
          const [group, side, wood, late] = SEATS[sound] ?? PLAIN;
          const own = gain(1, groups[group].enter);
          let last = own;
          if (side && ctx.createStereoPanner) {
            own.disconnect();
            last = ctx.createStereoPanner();
            last.pan.value = side;
            own.connect(last).connect(groups[group].enter);
          }
          if (wood) last.connect(gain(wood, toRoom));
          if (late) last.connect(gain(late, enter));
          return (seats[sound] = own);
        },
        /**
         * Makes way for a blow of the kick.
         * @param {string} sound
         * @param {number} at
         * @param {number} force
         */
        duck(sound, at, force) {
          if (SEATS[sound]?.[0] !== "kick") return;
          for (const [k, share] of [
            ["low", 1],
            ["voice", 0.22],
          ]) {
            const { gain: g } = groups[k].level;
            const rest = set.level[k] ?? 1;
            g.setTargetAtTime(rest * (1 - set.duck * share * Math.min(1, force)), Math.max(0, at - 0.004), 0.004);
            g.setTargetAtTime(rest, at + 0.045, set.back);
          }
        },
        /**
         * Keeps the whole band quiet for a moment: a silence is what makes the next blow large.
         * @param {number} at
         * @param {number} long in seconds
         */
        hush(at, long) {
          for (const g of [main.gain, far.gain]) {
            const rest = g === main.gain ? 1 : set.hall * 2;
            g.setTargetAtTime(0, at, 0.02);
            g.setTargetAtTime(rest, at + Math.max(0.05, long - 0.03), 0.004);
          }
        },
        /** Fades the theme out, then unplugs it. */
        close() {
          main.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
          far.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
          setTimeout(() => (main.disconnect(), far.disconnect()), 2500);
        },
      };
    },
  };
}
