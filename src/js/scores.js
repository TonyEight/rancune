/**
 * The written music: eleven themes for the fights, two for the menus.
 *
 * Each fight theme has two melodies of eight bars, a breath, and a form of six parts that never comes back before a
 * minute. Four grooves carry them: m (first entry), d (drive), f (everything), c (calm). The five themes of the
 * places share the scale of the game; each star has its own.
 *
 * A bar is sixteen steps. A melody written with eight signs goes twice slower. Digits are degrees of the scale, five
 * per octave; z, y, x, w, v go down from the first one.
 */

import { STYLES } from "./styles.js";

/** Scale of the game, in semitones from D: dark, with two narrow steps. */
export const SCALE = [0, 1, 5, 7, 8];

/**
 * Form of the fights. end: melody that finishes the part. lift: semitones. quiet: a breath, that waves do not call.
 * @param {number} lift semitones added to the fifth part
 */
const FIGHT = (lift) => [
  { tune: "a", groove: "m" },
  { tune: "b", groove: "m" },
  { tune: "a", end: "b", groove: "d", arp: true },
  { tune: "c", groove: "c", quiet: true },
  { tune: "b", groove: "d", arp: true, lift },
  { tune: "a", groove: "f", arp: true, double: true },
];

/** Form of the menus: slower, without waves to follow. */
const REST = [
  { tune: "a", groove: "m" },
  { tune: "b", groove: "m" },
  { tune: "c", groove: "c", quiet: true },
  { tune: "a", end: "b", groove: "m", double: true },
];

/** Drums. in: grooves that play the line. from: heat of the fight at which it comes in. */
const DRUMS = {
  chase: [
    {
      sound: "taiko",
      gain: 0.72,
      from: 0,
      in: "mdf",
      bars: ["X..x..X. ..x.X...", "X..x..X. x.x.X.x.", "X..x..X. ..x.X...", "X.x.X.x. X.XxX.XX"],
    },
    { sound: "taiko", gain: 0.6, from: 0, in: "c", bars: ["X....... ........", "........ ....x.x."] },
    { sound: "kick", gain: 0.6, from: 0.3, in: "df", bars: ["X..X..X. X..X..X."] },
    {
      sound: "snare",
      gain: 0.5,
      from: 0.4,
      in: "df",
      bars: ["....X..x .x..X...", "....X..x .x..X.xx", "....X..x .x..X...", "....X.xx .xXxXxXX"],
    },
    { sound: "hat", gain: 0.3, from: 0.2, in: "md", bars: ["x.X.x.X. x.X.x.Xx"] },
    { sound: "hat", gain: 0.3, from: 0.2, in: "f", bars: ["X.xxX.xx X.xxX.xx"] },
    {
      sound: "metal",
      gain: 0.2,
      from: 0.5,
      in: "f",
      note: -5,
      bars: ["X....... ........", "........ ........", "......X. ........", "........ ........"],
    },
  ],
  march: [
    { sound: "taiko", gain: 0.85, from: 0, in: "mdf", bars: ["X.....X. ....X...", "X.....X. ..X.X.XX"] },
    { sound: "taiko", gain: 0.4, from: 0.2, in: "df", note: 7, bars: ["..x.x... x.x...x.", "..x.x.x. x.x.x.xx"] },
    { sound: "taiko", gain: 0.55, from: 0, in: "c", bars: ["X....... ........", "........ X......."] },
    { sound: "kick", gain: 0.6, from: 0.35, in: "df", bars: ["X...X... X...X..."] },
    {
      sound: "snare",
      gain: 0.55,
      from: 0.4,
      in: "mdf",
      bars: ["........ X.......", "........ X....x.x", "........ X.......", "....x... X.xxX.xx"],
    },
    { sound: "tick", gain: 0.4, from: 0.25, in: "mdf", bars: ["x.xxx.xx x.xxx.xx"] },
    { sound: "metal", gain: 0.26, from: 0.4, in: "fc", note: -12, bars: ["X....... ........", "........ ........"] },
  ],
  knell: [
    { sound: "taiko", gain: 0.7, from: 0, in: "mdf", bars: ["X....... x.......", "X....... ....x.x."] },
    {
      sound: "bell",
      gain: 0.2,
      from: 0,
      in: "mdfc",
      note: -12,
      bars: ["X....... ........", "........ ........", "........ X.......", "........ ........"],
    },
    { sound: "kick", gain: 0.55, from: 0.35, in: "df", bars: ["X....X.. X....X.."] },
    { sound: "tick", gain: 0.34, from: 0.2, in: "mdf", bars: ["..x...x. ..x...xx"] },
    { sound: "snare", gain: 0.45, from: 0.5, in: "f", bars: ["........ X.......", "........ X..x...."] },
    { sound: "hat", gain: 0.24, from: 0.4, in: "f", bars: ["x.x.x.x. x.x.x.x."] },
  ],
  blade: [
    {
      sound: "kick",
      gain: 0.76,
      from: 0,
      in: "mdf",
      bars: ["X.X..... ..X.....", "X.X..... ..XX....", "X.X..... ..X.....", "X.X...X. ..X...X."],
    },
    {
      sound: "snare",
      gain: 0.6,
      from: 0,
      in: "df",
      bars: ["....X..x .x..X..x", "....X..x .x..X..x", "....X..x .x....X.", ".x..X..x .xx.XxXx"],
    },
    { sound: "snare", gain: 0.5, from: 0, in: "m", bars: ["....X... ....X...", "....X... ....X..x"] },
    { sound: "hat", gain: 0.32, from: 0.1, in: "mdf", bars: ["X.x.X.x. X.x.X.x."] },
    { sound: "taiko", gain: 0.7, from: 0.3, in: "fc", bars: ["X....... ........", "........ ....X.X."] },
    { sound: "tick", gain: 0.3, from: 0, in: "c", bars: ["x...x... x...x..."] },
    {
      sound: "metal",
      gain: 0.2,
      from: 0.4,
      in: "df",
      bars: ["X....... ........", "........ ........", "........ ........", "....X... ........"],
    },
  ],
  // A clock that nobody stops, under a giant.
  giant: [
    { sound: "taiko", gain: 0.9, from: 0, in: "mdf", bars: ["X....... X.....X.", "X....... X..X.X.."] },
    { sound: "tick", gain: 0.42, from: 0, in: "mdfc", bars: ["X...x... X...x..."] },
    { sound: "kick", gain: 0.66, from: 0.2, in: "df", bars: ["X..X.... X..X...."] },
    { sound: "snare", gain: 0.55, from: 0.4, in: "df", bars: ["........ X.......", "........ X..x..xx"] },
    { sound: "hat", gain: 0.26, from: 0.4, in: "f", bars: ["x.xxx.xx x.xxx.xx"] },
    {
      sound: "metal",
      gain: 0.28,
      from: 0.3,
      in: "fc",
      note: -12,
      bars: ["X....... ........", "........ ........", "........ ....X...", "........ ........"],
    },
  ],
  // Three, three, two: a crowd that pushes.
  shove: [
    { sound: "taiko", gain: 0.86, from: 0, in: "mdf", bars: ["X..X..X. X..X..X.", "X..X..X. X..X.XXX"] },
    { sound: "taiko", gain: 0.5, from: 0, in: "c", bars: ["x..x..x. ........"] },
    { sound: "kick", gain: 0.7, from: 0.2, in: "df", bars: ["X..X..X. X..X.X.."] },
    { sound: "snare", gain: 0.58, from: 0.35, in: "df", bars: ["....X... ....X..x", "....X..x .x..X.xx"] },
    { sound: "hat", gain: 0.28, from: 0.3, in: "mdf", bars: ["X.xxX.xx X.xxX.xx"] },
    { sound: "metal", gain: 0.24, from: 0.4, in: "f", note: 2, bars: ["......X. ........", "........ ......X."] },
  ],
  still: [
    {
      sound: "taiko",
      gain: 0.42,
      from: 0,
      in: "m",
      bars: ["X....... ........", "........ ..x.X...", "X....... ........", "....x... ....x.x."],
    },
    { sound: "taiko", gain: 0.3, from: 0, in: "c", bars: ["X....... ........", "........ ........"] },
    {
      sound: "metal",
      gain: 0.09,
      from: 0,
      in: "m",
      note: -12,
      bars: ["........ ........", "........ ........", "....X... ........", "........ ........"],
    },
  ],
};

/** Bass lines of each groove, in degrees above the root of the bar. */
const BASS = {
  chase: { m: ["0..0..0. 0..0..0.", "0..0..0. 0.0.0.1."], d: ["0.00.00. 0.00.00.", "0.00.00. 0.0.1.1."], c: ["0....... ........"] },
  march: { m: ["0.....0. 0...0...", "0.....0. 0.0.1.0."], d: ["0..00.0. 0..00.0.", "0..00.0. 0.0.1.0."], c: ["0....... 0......."] },
  knell: { m: ["0....... 0.....0.", "0....... ..0..1.."], d: ["0..0..0. 0..0..0.", "0..0..0. ..0..1.."], c: ["0....... ........"] },
  blade: { m: ["0..0...0 ..0.0...", "0..0...0 ..0.1.0."], d: ["0.00.0.0 0.00.0.1"], c: ["0....... ........", "0....... ......1."] },
  giant: { m: ["0....... 0.....0.", "0....... 0..0.1.."], d: ["0..0..0. 0..0..0.", "0..0..0. 0..0.1.."], c: ["0....... ........"] },
  shove: { m: ["0..0..0. 0..0..0."], d: ["0..0..0. 0..0.0..", "0..0..0. 0.0.1.1."], c: ["0....... ....0..."] },
  still: { m: ["0....... ........"], c: ["0....... ........"] },
};

/** Fast notes under the melody, in degrees above the root. */
const ARPS = {
  chase: ["0.2.3.2. 5.3.2.3."],
  march: ["0..0.2.. 0..0.3.."],
  knell: ["0...3... 2...3..."],
  blade: ["0232 5323 0232 5653"],
  giant: ["0.0.3.0. 2.0.3.0."],
  shove: ["0.32 0.32 0.35 3.2."],
};

/**
 * Every theme. beat: drums, bass and fast notes. lead: sound of the melody. tunes: a and b, the two melodies, c the
 * breath. roots: notes of the bass under each of them, one per bar, in semitones.
 */
export const SCORES = {
  title: {
    tempo: 66,
    beat: "still",
    lead: { sound: "wire", gain: 0.26 },
    form: REST,
    tunes: {
      a: ["0..2..4. ..3.....", "5....4.. 3...2...", "1..3..5. ..4.....", "3...2... 0......."],
      b: ["5....6.. 5...3...", "4..3..2. ..1.....", "3....5.. 4...2...", "1...z... 0......."],
      c: ["0....... ....2...", "3....... ........", "1....... ....0...", "z....... ........"],
    },
    roots: { a: [0, 0, 1, 0], b: [0, -4, 5, 1], c: [0, 0, 1, -4] },
  },
  camp: {
    tempo: 58,
    beat: "still",
    lead: { sound: "wire", gain: 0.3 },
    form: REST,
    tunes: {
      a: ["0...3... 2.......", "..4...3. ........", "1...3... 4.......", "..2...0. ........"],
      b: ["5...3... 4.......", "..3...2. ........", "3...1... 2.......", "..0...z. ........"],
      c: ["0....... ......2.", "........ 3.......", "1....... ......0.", "........ ........"],
    },
    roots: { a: [0, 0, 1, 0], b: [0, 5, 1, -4], c: [0, 0, 1, 0] },
  },
  hunt: {
    tempo: 138,
    beat: "chase",
    lead: { sound: "bow", gain: 0.34 },
    form: FIGHT(5),
    tunes: {
      a: ["0..2..3.", "2...0...", "0..2..4.", "3.......", "5..4..3.", "4..3..2.", "1..2..3.", "0......."],
      b: ["5.5.6.5.", "4...3...", "5.5.7.6.", "5.......", "7..6..5.", "6..5..4.", "3.4.3.2.", "1......."],
      c: ["0.......", "..3.2...", "1.......", "..2.0...", "z.......", "..0.2...", "3.......", "4...3..."],
    },
    roots: { a: [0, 0, 1, 0, 0, -4, 5, 1], b: [0, -4, 0, 5, 1, 1, -4, 1], c: [0, 0, 1, 1, -4, -4, 5, 1] },
  },
  procession: {
    tempo: 124,
    beat: "march",
    lead: { sound: "bow", gain: 0.34 },
    form: FIGHT(-4),
    tunes: {
      a: ["0...1...", "0.......", "3...4...", "3.......", "5...4...", "3...1...", "0..1..0.", "z......."],
      b: ["3..3.4.3", "1.......", "3..3.5.4", "3.......", "6..5..4.", "5..4..3.", "1..3..1.", "0......."],
      c: ["0.......", "1.......", "3.......", "1.......", "0.......", "z.......", "y.......", "z...0..."],
    },
    roots: { a: [0, 0, 5, 5, -4, 1, 0, -4], b: [0, 1, 0, 5, 1, -4, 1, 0], c: [0, 1, 0, 1, 0, -4, -5, -4] },
  },
  toll: {
    tempo: 104,
    beat: "knell",
    lead: { sound: "wire", gain: 0.5 },
    form: FIGHT(5),
    tunes: {
      a: ["0..2..3.", "....2...", "4....3..", "2.......", "1..3..4.", "....5...", "3...2...", "1......."],
      b: ["5....4..", "3..2....", "4....3..", "2..1....", "3..5..6.", "....5...", "4..3..1.", "0......."],
      c: ["0.......", "....2...", "1.......", "....0...", "z.......", "....1...", "0.......", "......z."],
    },
    roots: { a: [0, 0, -4, 5, 1, 1, 5, 1], b: [0, 5, -4, 1, 0, 0, 1, 0], c: [0, 0, 1, 0, -4, 1, 0, 0] },
  },
  duel: {
    tempo: 172,
    beat: "blade",
    lead: { sound: "bow", gain: 0.34 },
    form: FIGHT(-4),
    tunes: {
      a: [
        "0.2.3.5. 3.2.0...",
        "0.2.3.5. 6.5.3...",
        "7.6.5.3. 5.3.2...",
        "1...2... 3.......",
        "5.3.2.0. 2.3.5...",
        "6.5.3.2. 3.5.6...",
        "7..6..5. 6..5..3.",
        "1.1.2.1. 0.......",
      ],
      b: [
        "5...5.6. 5...3...",
        "5...5.7. 6.......",
        "8...7.6. 5...6...",
        "5...3... 2.......",
        "3...3.4. 3...2...",
        "3...5.4. 3.......",
        "6.5.4.3. 5.4.3.1.",
        "0....... ........",
      ],
      c: ["0.......", "........", "1.......", "....0...", "3.......", "........", "2.......", "1...z..."],
    },
    roots: { a: [0, 0, 5, 1, 0, -4, 5, 1], b: [0, 1, 5, 5, 0, -4, 1, 0], c: [0, 0, 1, 1, -4, -4, 5, 1] },
  },
  betelgeuse: {
    tempo: 132,
    beat: "giant",
    lead: { sound: "bow", gain: 0.38 },
    form: FIGHT(5),
    tunes: {
      a: ["0.......", "1...0...", "0.......", "3...1...", "5.......", "4...3...", "1.......", "0......."],
      b: ["5..5..6.", "5.......", "3..3..5.", "4.......", "7..6..5.", "6.......", "5..4..3.", "1......."],
      c: ["3.......", "..2.....", "1.......", "..0.....", "3.......", "..5.....", "4.......", "3......."],
    },
    roots: { a: [0, 1, 0, 5, 0, -4, 1, 0], b: [0, 0, 5, -4, 5, 1, -4, 1], c: [0, 5, 1, 0, 0, 0, -4, 5] },
  },
  antares: {
    tempo: 152,
    scale: [0, 1, 4, 7, 8],
    beat: "shove",
    lead: { sound: "bow", gain: 0.3 },
    form: FIGHT(1),
    tunes: {
      a: ["0..0..1.", "2..1..0.", "0..0..1.", "3..2..1.", "5..4..3.", "4..3..2.", "3..2..1.", "0..0...."],
      b: ["3.4.5...", "5.4.3...", "3.4.6...", "6.5.4...", "7..6..5.", "6..5..4.", "5..4..3.", "2..1...."],
      c: ["0.......", "2...1...", "0.......", "3...2...", "1.......", "4...3...", "2.......", "1......."],
    },
    roots: { a: [0, 0, 1, 1, 0, 1, 0, 0], b: [0, 0, 1, 1, -4, 1, 0, 1], c: [0, 0, 0, 0, 1, 1, 0, 1] },
  },
  mira: {
    tempo: 120,
    scale: [0, 2, 3, 7, 8],
    beat: "knell",
    lead: { sound: "wire", gain: 0.52 },
    form: FIGHT(3),
    tunes: {
      a: ["3...5...", "7...6...", "5.......", "3...2...", "3...5...", "8...7...", "6.......", "5......."],
      b: ["7.6.5.3.", "5.......", "6.5.3.2.", "3.......", "8.7.6.5.", "7.......", "5.3.2.1.", "0......."],
      c: ["5.......", "......3.", "2.......", "......1.", "0.......", "......2.", "3.......", "4...3..."],
    },
    roots: { a: [0, -4, 0, 3, 0, 5, -5, 0], b: [-4, 0, -5, 0, 5, -4, -5, 0], c: [0, 0, 3, -5, 0, 3, -5, -4] },
  },
  capella: {
    tempo: 140,
    scale: [0, 2, 5, 7, 10],
    beat: "march",
    lead: { sound: "bow", gain: 0.35 },
    form: FIGHT(5),
    tunes: {
      a: ["0.0.2...", "3...2...", "0.0.2...", "4...3...", "5.5.7...", "6...5...", "4.3.2...", "0......."],
      b: ["5..3..2.", "3.......", "6..5..3.", "5.......", "7..6..5.", "8..7..5.", "6..5..3.", "2......."],
      c: ["0.......", "2.......", "3.......", "5.......", "4.......", "3.......", "2.......", "2...0..."],
    },
    roots: { a: [0, 0, -2, -5, 0, -2, 5, 0], b: [0, -5, -2, 0, 5, 5, -2, -5], c: [0, 5, 0, -2, -2, -5, 5, 0] },
  },
  algol: {
    tempo: 160,
    scale: [0, 1, 5, 6, 10],
    beat: "blade",
    lead: { sound: "bow", gain: 0.35 },
    form: FIGHT(6),
    tunes: {
      a: ["0.0.1.0.", "3...2...", "0.0.1.0.", "4...3...", "5.5.6.5.", "4...3...", "2.3.2.1.", "0......."],
      b: ["5...6...", "8..7..6.", "5...6...", "9..8..6.", "7.6.5.4.", "6.5.4.3.", "5.4.3.2.", "1...0..."],
      c: ["0.......", "1.......", "0.......", "3.......", "2.......", "1.......", "z.......", "0......."],
    },
    roots: { a: [0, -1, 0, -2, 0, -2, 1, 0], b: [0, 1, 0, -1, 5, 1, -2, 1], c: [0, 1, 0, -1, 5, 1, -2, 0] },
  },
  // Bright, polite, and a little too regular.
  sol: {
    tempo: 126,
    scale: [0, 2, 4, 7, 9],
    beat: "giant",
    lead: { sound: "bell", gain: 0.2 },
    form: FIGHT(2),
    tunes: {
      a: ["0...2...", "3...2...", "4...3...", "2.......", "5...4...", "3...4...", "3..2..1.", "0......."],
      b: ["5.4.3.4.", "5.......", "6.5.4.3.", "4.......", "7...6...", "5...4...", "3.2.1.2.", "3......."],
      c: ["0.......", "3.......", "2.......", "1.......", "4.......", "3.......", "1.......", "0......."],
    },
    roots: { a: [0, 0, -3, -3, 5, 5, -5, 0], b: [0, 0, -3, -3, 5, 5, -5, -5], c: [0, 0, -3, -5, 5, 0, -5, 0] },
  },
  // The melody of the title, at last played in full.
  vesper: {
    tempo: 144,
    beat: "shove",
    lead: { sound: "bow", gain: 0.33 },
    form: FIGHT(5),
    tunes: {
      a: ["0..2..4.", "..3.....", "5....4..", "3...2...", "1..3..5.", "..4.....", "3...2...", "0......."],
      b: ["5..6..5.", "4...3...", "5..7..6.", "5.......", "8..7..6.", "7..6..5.", "6..5..3.", "1......."],
      c: ["0.......", "2.......", "4.......", "3.......", "5.......", "4.......", "3.......", "2...0..."],
    },
    roots: { a: [0, 0, 0, 0, 1, 1, 5, 0], b: [0, -4, 5, 0, 5, 5, 1, 1], c: [0, 5, -4, 0, 0, -4, 5, 0] },
  },
};

/** Themes heard in the fights. */
export const THEMES = Object.keys(SCORES).filter((name) => SCORES[name].form !== REST);

/**
 * Signs of a line, spread over the sixteen steps of a bar.
 * @param {string} line
 */
const steps = (line) => {
  const signs = [...line.replaceAll(" ", "")];
  const long = 16 / signs.length;
  return Array.from({ length: 16 }, (_, i) => (i % long ? "." : signs[i / long]));
};

/**
 * Degree written by a sign, or null.
 * @param {string} c
 */
const degree = (c) => (c === "." ? null : c >= "a" ? c.charCodeAt(0) - 123 : Number(c));

/** The instruments that the gestures of the player call, in the order of the lit floors of the city. */
export const CALLED = ["horn", "glint", "pluck", "choir"];

/** What each of them plays over two bars, in tones of the chord: 0 its root, 1 and 2 above, then an octave higher. */
const REPLIES = {
  horn: ["0..0..1. 2.......", "3..3..2. 1...2..."],
  glint: ["0123 4323 0123 5432", "5432 3454 5432 1234"],
  pluck: ["0...2... 3...2...", "0...2... 4.3.2.1."],
};

/** Hits of a drum inside one step, by sign: how many, and how strong. */
const HITS = { X: [1, 1], x: [1, 0.5], o: [1, 0.2], r: [2, 0.5], R: [3, 0.6] };

/** Sounds recorded an octave under the melodies. */
const DEEP = new Set(["bow", "stab", "keys", "reed", "pan"]);

/** Drums that a foot plays: they leave before a new part. */
const FEET = new Set(["boom", "felt"]);

/** Longest note of the voices that can hold one, in steps. */
const HELD = { bow: 8, stab: 3, reed: 8 };

/**
 * Same note, in the octave where a small speaker still gives the bass: 49 to 92 Hz.
 * @param {number} n semitones from D
 */
const warm = (n) => ((((n + 7) % 12) + 12) % 12) - 7;

/**
 * Third of the chord on a root: the one that the scale holds, or the minor one.
 * @param {number} root
 * @param {number[]} scale
 */
const third = (root, scale) => (scale.includes((((root + 4) % 12) + 12) % 12) ? 4 : 3);

/**
 * Writes a theme out in full: parts, bars, then layers. Each layer is a sound with, for each of the sixteen steps,
 * nothing or a list of [semitones, strength, seconds held when it is a bowed note, semitones it slides to, delay].
 * @param {string} name
 * @param {string} [style] band that plays it: see styles.js
 */
export function writeOut(name, style = "first") {
  const p = SCORES[name];
  const band = STYLES[style]?.drums ? STYLES[style] : null;
  const tempo = band ? band.tempo(p.tempo) : p.tempo;
  const scale = p.scale ?? SCALE;
  const tone = (n) => scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
  const slow = p.tempo < 100;
  const long = 60 / tempo / 4;
  const parts = p.form.map(({ tune, end, groove, arp, double, quiet = false, lift = 0 }) => {
    const size = p.tunes[tune].length;
    // A part can finish as the other melody does: the same words, another conclusion.
    const pick = (from, i) => (end && i >= size / 2 ? from[end][i] : from[tune][i]);
    /** The end of a part of a band: kick and bass step back for half a bar, and the next one falls harder. */
    const falls = (i, k) => !!band && !slow && !quiet && i === size - 1 && k >= 8;
    const bars = Array.from({ length: size }, (_, i) => {
      const root = pick(p.roots, i) + lift;
      const layers = [];
      /** Adds a melodic line. */
      const sing = (sound, gain, from, line, shift, life = 0) => {
        const signs = steps(line);
        /** A bowed note lasts until the next one, eight steps at most. */
        const hold = (k) => {
          const after = signs.findIndex((c, j) => j > k && c !== ".");
          return Math.min(HELD[sound], (after < 0 ? 16 : after) - k) * long * 0.94;
        };
        layers.push({
          sound,
          gain,
          from,
          life,
          notes: signs.map((c, k) => (degree(c) === null ? null : [[tone(degree(c)) + shift, 1, ...(HELD[sound] ? [hold(k)] : [])]])),
        });
      };
      /** The bass of a band: long, and it slides. */
      const slide = (line) => {
        const signs = steps(line);
        layers.push({
          sound: band.deep,
          gain: slow || quiet ? 0.36 : 0.5,
          from: 0,
          life: 0,
          notes: signs.map((c, k) => {
            if (degree(c) === null || Number.isNaN(degree(c)) || falls(i, k)) return null;
            const next = signs.findIndex((s, j) => j > k && degree(s) !== null);
            const to = { "^": 12, _: -7 }[signs[next]] ?? null;
            const after = signs.findIndex((s, j) => j > k && s !== "." && s !== "^" && s !== "_");
            const span = Math.min(to ? 12 : band.held, (after < 0 ? 16 : after) - k) * long * 0.96;
            const from = tone(degree(c)) + warm(root);
            return [[from, 1, span, to && from + to, 0, to && (next - k) * long]];
          }),
        });
      };
      for (const d of band?.drums ?? DRUMS[p.beat]) {
        if (!d.in.includes(band && slow && !quiet ? "s" : groove)) continue;
        const hits = steps(d.bars[i % d.bars.length]);
        layers.push({
          sound: d.sound,
          gain: d.gain,
          from: d.from,
          life: 0,
          drum: true,
          late: d.late ?? 0,
          notes: hits.map((c, k) => {
            if (c === "." || (FEET.has(d.sound) && falls(i, k))) return null;
            const [n, force] = HITS[c];
            return Array.from({ length: n }, (_, j) => [d.note ?? 0, force, 0, null, (j * long) / n]);
          }),
        });
      }
      // A part opens on a crash.
      if (band && !slow && !quiet && i === 0)
        layers.push({ sound: "crash", gain: 0.3, from: 0.15, life: 0, notes: steps("0.......").map((c) => (c === "." ? null : [[0, 1]])) });
      const struck = band?.chop?.bars[slow && !quiet ? "s" : groove];
      if (struck)
        layers.push({
          sound: band.chop.sound,
          gain: band.chop.gain,
          from: 0,
          life: 0,
          notes: steps(struck[i % struck.length]).map((c) => {
            if (c === ".") return null;
            const base = warm(root) + 12;
            return [base, base + third(root, scale), base + 7].map((n) => [n, c === "X" ? 1 : 0.5, long * 1.6]);
          }),
        });
      const lines = band ? band.bass : BASS[p.beat];
      const low = (band && slow && !quiet && lines.s) || (lines[groove] ?? lines.d);
      if (band) slide(low[i % low.length]);
      else sing("bass", slow ? 0.3 : quiet ? 0.42 : 0.54, 0, low[i % low.length], root, slow || quiet ? long * 12 : long * 2.2);
      const { sound, gain } = band ? { ...band.lead, gain: slow ? band.lead.rest : band.lead.gain } : p.lead;
      const high = DEEP.has(sound) ? 12 : 0;
      // The breath leaves the melody to a plucked string, whatever carries it elsewhere.
      if (quiet) sing("wire", 0.3, 0, pick(p.tunes, i), lift);
      else sing(sound, gain, slow ? 0 : 0.15, pick(p.tunes, i), high + lift);
      layers.at(-1).voice = true;
      const voices = layers.length;
      if (double && band)
        sing(band.double.sound, band.double.gain * (slow ? 0.6 : 1), 0, pick(p.tunes, i), lift + (DEEP.has(band.double.sound) ? 12 : 0));
      else if (double) sing(sound === "wire" ? "bow" : "wire", sound === "wire" ? 0.2 : 0.3, 0, pick(p.tunes, i), lift);
      if (layers.length > voices) layers.at(-1).voice = true;
      if (arp && band) sing(band.arp.sound, band.arp.gain, 0.3, band.arp.bars[i % band.arp.bars.length], root + 12);
      else if (arp) sing("wire", 0.13, 0.4, ARPS[p.beat][i % ARPS[p.beat].length], root + 12);
      const span = slow ? 1 : 2;
      if (i % span === 0) {
        const chord = [root, root + 7, ...(groove === "f" ? [root + 12] : [])];
        layers.push({
          sound: "choir",
          gain: quiet ? 0.2 : slow ? 0.2 : 0.13,
          from: quiet || slow ? 0 : 0.4,
          life: 16 * span * long * 0.94,
          notes: steps("0.......").map((c) => (c === "." ? null : chord.map((n) => [n, 1]))),
        });
      }
      return layers;
    });
    const replies = bars.map((_, i) => {
      const root = pick(p.roots, i) + lift;
      const base = warm(root);
      const chord = [base, base + third(root - lift, scale), base + 7];
      const rung = (n) => chord[n % 3] + 12 * Math.floor(n / 3);
      const say = (sound, gain, line, up, life) => ({
        sound,
        gain,
        from: 0,
        life: long * life,
        notes: steps(line).map((c) => (degree(c) === null ? null : [[rung(degree(c)) + up, 1]])),
      });
      const { sound } = band ? band.lead : p.lead;
      return {
        // The melody an octave higher, and the cymbal that opens the part.
        all: [
          {
            sound: sound === "bell" ? "wire" : sound,
            gain: 0.26,
            from: 0,
            life: long * 7,
            notes: steps(pick(p.tunes, i)).map((c) =>
              degree(c) === null ? null : [[tone(degree(c)) + 12 + lift + (DEEP.has(sound) ? 12 : 0), 1]],
            ),
          },
        ],
        horn: [say("horn", 0.34, REPLIES.horn[i % 2], 0, 3.4)],
        glint: [say("glint", 0.24, REPLIES.glint[i % 2], 12, 0.9)],
        pluck: [say("wire", 0.46, REPLIES.pluck[i % 2], 0, 5)],
        choir: [
          {
            sound: "choir",
            gain: 0.3,
            from: 0,
            life: long * 15,
            notes: steps("0.......").map((c) => (c === "." ? null : [...chord, base + 12].map((n) => [n, 1]))),
          },
        ],
      };
    });
    return { quiet, bars, replies, lift };
  });
  return { name, style, tempo, swing: band?.swing ?? 0, parts, scale };
}
