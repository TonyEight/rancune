/**
 * Music: drums, bass, strings and choir written as patterns, played a little ahead of time.
 *
 * Each piece is sixteen steps per bar over a cycle of bars. Layers come in with the heat of the fight,
 * so that a wave grows without ever cutting the beat.
 */
import { clamp } from "./math.js";

/**
 * Reads a drum pattern: "X" strong, "x" light, "." nothing. Spaces are only for reading.
 * @param {string} line
 */
const read = (line) => [...line.replaceAll(" ", "")].map((c) => (c === "X" ? 1 : c === "x" ? 0.5 : 0));

/**
 * Reads a melody: a digit is a degree of the scale, "." nothing, a letter the same degree one octave up.
 * @param {string} line
 */
const notes = (line) => [...line.replaceAll(" ", "")].map((c) => (c === "." ? null : c >= "a" ? c.charCodeAt(0) - 97 + 5 : Number(c)));

/**
 * Pieces. from: heat at which a layer comes in.
 * Drums and melodies are lists of bars, repeated one after the other.
 */
const PIECES = {
  title: {
    tempo: 66,
    drums: [
      { sound: "taiko", gain: 0.5, from: 0, bars: ["X....... ........", "........ ..x.X...", "X....... ........", "....x... ....x.x."] },
      {
        sound: "metal",
        gain: 0.1,
        from: 0,
        note: -12,
        bars: ["........ ........", "........ ........", "....X... ........", "........ ........"],
      },
    ],
    bass: { gain: 0.3, from: 0, roots: [0, 0, 1, 0], bars: ["0....... ........"] },
    wire: { gain: 0.26, from: 0, bars: ["0..2..4. ..3.....", "a....4.. 3...2...", "1..3..a. ..4.....", "3...2... 0......."] },
    choir: {
      gain: 0.3,
      from: 0,
      chords: [
        [0, 7],
        [0, 8],
        [1, 8],
        [0, 7],
      ],
    },
  },
  camp: {
    tempo: 58,
    drums: [{ sound: "taiko", gain: 0.28, from: 0, bars: ["X....... ........", "........ ........"] }],
    wire: { gain: 0.3, from: 0, bars: ["0...3... 2.......", "..4...3. ........", "1...3... 4.......", "..2...0. ........"] },
    choir: {
      gain: 0.2,
      from: 0,
      chords: [
        [0, 7],
        [0, 5],
        [1, 8],
        [0, 7],
      ],
    },
  },
  hunt: {
    tempo: 138,
    drums: [
      { sound: "taiko", gain: 0.72, from: 0, bars: ["X..x..X. ..x.X...", "X..x..X. x.x.X.x."] },
      { sound: "kick", gain: 0.62, from: 0.3, bars: ["X..X..X. X..X..X."] },
      { sound: "snare", gain: 0.5, from: 0.45, bars: ["....X..x .x..X...", "....X..x .x..X.xx"] },
      { sound: "hat", gain: 0.3, from: 0.25, bars: ["x.X.x.X. x.X.x.Xx"] },
      {
        sound: "metal",
        gain: 0.2,
        from: 0.6,
        note: -5,
        bars: ["X....... ........", "........ ........", "......X. ........", "........ ........"],
      },
    ],
    bass: { gain: 0.5, from: 0.15, roots: [0, 0, 1, 0, 0, 0, 5, 1], bars: ["0..0..0. 0..0..0.", "0..0..0. 0.0.0.1."] },
    string: { gain: 0.34, from: 0.5, bars: ["0.2.3.2. 0.2.3.4.", "a.4.3.2. 3.2.1.0."] },
    choir: {
      gain: 0.26,
      from: 0.7,
      chords: [
        [0, 7],
        [0, 8],
        [1, 8],
        [0, 7],
      ],
    },
  },
  procession: {
    tempo: 124,
    drums: [
      { sound: "taiko", gain: 0.85, from: 0, bars: ["X.....X. ....X...", "X.....X. ..X.X.XX"] },
      { sound: "taiko", gain: 0.4, from: 0.2, note: 7, bars: ["..x.x... x.x...x."] },
      { sound: "kick", gain: 0.6, from: 0.4, bars: ["X...X... X...X..."] },
      { sound: "snare", gain: 0.55, from: 0.5, bars: ["........ X.......", "........ X....x.x"] },
      { sound: "tick", gain: 0.4, from: 0.3, bars: ["x.xxx.xx x.xxx.xx"] },
      { sound: "metal", gain: 0.26, from: 0.45, note: -12, bars: ["X....... ........", "........ ........"] },
    ],
    bass: { gain: 0.52, from: 0.1, roots: [0, 1, 0, 8, 0, 1, 5, 1], bars: ["0.....0. 0...0...", "0.....0. 0.0.1.0."] },
    string: { gain: 0.32, from: 0.55, bars: ["0..1..0. 3..2..1.", "0..1..3. 4..3..1."] },
    choir: {
      gain: 0.36,
      from: 0.35,
      chords: [
        [0, 7],
        [1, 8],
        [0, 8],
        [-4, 8],
      ],
    },
  },
  // For the places of the dead: a bell, slow drums, a melody that never quite ends.
  toll: {
    tempo: 104,
    drums: [
      { sound: "taiko", gain: 0.7, from: 0, bars: ["X....... x.......", "X....... ....x.x."] },
      {
        sound: "bell",
        gain: 0.2,
        from: 0,
        note: -12,
        bars: ["X....... ........", "........ ........", "........ X.......", "........ ........"],
      },
      { sound: "kick", gain: 0.55, from: 0.4, bars: ["X....X.. X....X.."] },
      { sound: "tick", gain: 0.34, from: 0.3, bars: ["..x...x. ..x...xx"] },
      { sound: "snare", gain: 0.45, from: 0.6, bars: ["........ X.......", "........ X..x...."] },
    ],
    bass: { gain: 0.5, from: 0.1, roots: [0, 0, 1, 1, 8, 8, 1, 0], bars: ["0....... 0.....0.", "0....... ..0..1.."] },
    wire: { gain: 0.26, from: 0, bars: ["0..2..3. ....2...", "4....3.. 2.......", "1..3..4. ....a...", "3...2... 1......."] },
    string: { gain: 0.28, from: 0.55, bars: ["0...2... 3...2...", "4...3... 1...0..."] },
    choir: {
      gain: 0.36,
      from: 0.2,
      chords: [
        [0, 7],
        [1, 8],
        [-4, 8],
        [0, 5],
      ],
    },
  },
  duel: {
    tempo: 172,
    drums: [
      { sound: "kick", gain: 0.78, from: 0, bars: ["X.X..... ..X.....", "X.X..... ..XX....", "X.X..... ..X.....", "X.X...X. ..X...X."] },
      { sound: "snare", gain: 0.62, from: 0, bars: ["....X..x .x..X..x", "....X..x .x..X..x", "....X..x .x....X.", ".x..X..x .xx.XxXx"] },
      { sound: "hat", gain: 0.32, from: 0.1, bars: ["X.x.X.x. X.x.X.x."] },
      { sound: "taiko", gain: 0.7, from: 0.35, bars: ["X....... ........", "........ ....X.X."] },
      { sound: "metal", gain: 0.2, from: 0.5, bars: ["X....... ........", "........ ........", "........ ........", "....X... ........"] },
    ],
    bass: { gain: 0.6, from: 0, roots: [0, 0, 8, 1], bars: ["0..0...0 ..0.0...", "0..0...0 ..0.1.0."] },
    string: { gain: 0.36, from: 0.3, bars: ["0123a321 0123a321", "a4321.0. 1234a..."] },
    choir: {
      gain: 0.3,
      from: 0.55,
      chords: [
        [0, 7],
        [0, 8],
        [-4, 8],
        [1, 8],
      ],
    },
  },
  star: {
    tempo: 148,
    drums: [
      { sound: "taiko", gain: 0.9, from: 0, bars: ["X..X..X. X..X.X..", "X..X..X. X.X.X.XX"] },
      { sound: "kick", gain: 0.7, from: 0.2, bars: ["X..X..X. X..X.X.."] },
      { sound: "snare", gain: 0.58, from: 0.4, bars: ["....X... ....X..x", "....X..x .x..X.xx"] },
      { sound: "hat", gain: 0.28, from: 0.4, bars: ["X.xxX.xx X.xxX.xx"] },
      {
        sound: "metal",
        gain: 0.3,
        from: 0.3,
        note: -12,
        bars: ["X....... ........", "........ ........", "........ ....X...", "........ ........"],
      },
    ],
    bass: { gain: 0.6, from: 0, roots: [0, 1, 0, -4, 0, 1, 5, 8], bars: ["0..0..0. 0..0.0.."] },
    string: { gain: 0.38, from: 0.45, bars: ["0.0.3.0. 4.0.3.2.", "1.1.4.1. a.4.3.1."] },
    choir: {
      gain: 0.5,
      from: 0,
      chords: [
        [0, 7],
        [1, 8],
        [0, 12],
        [-4, 8],
      ],
    },
  },
};

/**
 * Creates the player of the pieces.
 * @param {AudioContext} ctx
 * @param {Record<string, AudioBuffer>} bank
 * @param {AudioNode} out
 * @param {number[]} scale
 */
export function createMusic(ctx, bank, out, scale) {
  let piece = null;
  let [heat, step, next] = [0.5, 0, 0];
  let bus = null;
  // Less rumble, more edge: the melody must survive the speaker of a phone.
  const [low, high] = [
    ["lowshelf", 130, -7],
    ["highshelf", 900, 9],
  ].map(([type, frequency, gain]) => {
    const f = ctx.createBiquadFilter();
    Object.assign(f, { type });
    f.frequency.value = frequency;
    f.gain.value = gain;
    return f;
  });
  low.connect(high).connect(out);

  const tone = (n) => scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

  /** Plays one note at an exact time, and cuts it when it must not overlap. */
  const hit = (sound, at, gain, note = 0, life = 0) => {
    const s = ctx.createBufferSource();
    s.buffer = bank[sound];
    s.playbackRate.value = 2 ** (note / 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    if (life) g.gain.setTargetAtTime(0, at + life, 0.03);
    s.connect(g).connect(bus);
    s.start(at);
    if (life) s.stop(at + life + 0.2);
  };

  /** Everything that sounds on a step. */
  const write = (at) => {
    const p = piece;
    const [bar, i] = [Math.floor(step / 16), step % 16];
    const long = 60 / p.tempo / 4;
    // Swing of a few milliseconds and uneven strength: the drums breathe.
    const human = () => 0.88 + Math.random() * 0.2;
    for (const d of p.drums) {
      if (heat < d.from) continue;
      const v = d.bars[bar % d.bars.length][i];
      if (v) hit(d.sound, at + Math.random() * 0.004, d.gain * v * human(), d.note || 0);
    }
    const root = p.bass ? p.bass.roots[bar % p.bass.roots.length] : 0;
    if (p.bass && heat >= p.bass.from) {
      const n = p.bass.bars[bar % p.bass.bars.length][i];
      if (n !== null && n !== undefined) hit("bass", at, p.bass.gain, root + tone(n), p.tempo > 100 ? long * 2.2 : long * 12);
    }
    for (const sound of ["string", "wire"]) {
      const m = p[sound];
      if (!m || heat < m.from) continue;
      const n = m.bars[bar % m.bars.length][i];
      if (n !== null && n !== undefined) hit(sound, at, m.gain * human(), tone(n) + (sound === "string" ? 12 : 0));
    }
    if (p.choir && heat >= p.choir.from && i === 0 && (p.tempo < 100 || bar % 2 === 0))
      for (const n of p.choir.chords[(p.tempo < 100 ? bar : bar / 2) % p.choir.chords.length])
        hit("choir", at, p.choir.gain, n, (p.tempo < 100 ? 16 : 30) * long);
  };

  return {
    /**
     * Changes the piece, or only its heat.
     * @param {string | null} name
     * @param {number} warm
     */
    play(name, warm) {
      heat = clamp(warm);
      if ((piece?.name ?? null) === name) return;
      if (bus) {
        const old = bus;
        old.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
        setTimeout(() => old.disconnect(), 2500);
      }
      piece = name ? prepare(name) : null;
      bus = ctx.createGain();
      bus.connect(low);
      [step, next] = [0, ctx.currentTime + 0.12];
    },
    /** Writes what sounds in the next tenth of a second. Called at each picture. */
    tick() {
      if (!piece || ctx.state !== "running") return;
      // After a pause of the page, the beat starts again from now instead of catching up.
      if (next < ctx.currentTime - 0.2) next = ctx.currentTime + 0.05;
      while (next < ctx.currentTime + 0.16) {
        write(next);
        next += 60 / piece.tempo / 4;
        step++;
      }
    },
  };
}

/**
 * Turns the written patterns of a piece into numbers.
 * @param {string} name
 */
function prepare(name) {
  const p = PIECES[name];
  const melody = (m) => m && { ...m, bars: m.bars.map(notes) };
  return {
    name,
    ...p,
    drums: p.drums.map((d) => ({ ...d, bars: d.bars.map(read) })),
    bass: melody(p.bass),
    string: melody(p.string),
    wire: melody(p.wire),
  };
}
