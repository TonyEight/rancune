/**
 * Other bands for the same melodies: Shatta Bouyon and Drill.
 *
 * A band keeps the tunes, the roots and the form of scores.js. It brings its tempo, its drums, its bass and the voice
 * that sings. Grooves are those of the fights (m, d, f, c), plus s for the menus.
 *
 * Signs of the drums: X strong, x light, r two quick hits, R three. In a bass, ^ makes the note before it slide up an
 * octave, and _ makes it slide down.
 */

/**
 * Tempo of a theme in a band: what made it fast or slow is kept, closer to the tempo of the band.
 * @param {number} own tempo of the first version
 * @param {number} beat tempo of the band
 * @param {number} keep part of the difference that stays
 */
const near = (own, beat, keep) => Math.round(beat + (own - 138) * keep);

/**
 * The bands. low, high: decibels under 130 Hz and over 900 Hz. lead: voice of the melody, rest: its strength in the
 * menus. double: second voice of the last part. held: longest bass note, in steps. first: the band of scores.js.
 */
export const STYLES = {
  first: { name: "Originale", text: "Tambours, cordes et choeur." },
  /** The drop of the shatta, then the race of the bouyon: three, three, two over a kick on every beat. */
  shatta: {
    name: "Shatta Bouyon",
    text: "Basse qui glisse, caisse claire qui danse, cloche et cuivres.",
    tempo: (own) => (own < 100 ? 98 : near(own, 150, 0.2)),
    low: -2,
    high: 8,
    lead: { sound: "stab", gain: 0.46, rest: 0.26 },
    double: { sound: "wire", gain: 0.42 },
    drums: [
      {
        sound: "kick",
        gain: 0.76,
        from: 0,
        in: "m",
        bars: ["X.....x. X.......", "X.....x. X...x...", "X.....x. X.......", "X.....x. ........"],
      },
      {
        sound: "kick",
        gain: 0.74,
        from: 0,
        in: "df",
        bars: ["X...X... X...X...", "X...X... X...X...", "X...X... X...X...", "X...X... X..X..X."],
      },
      { sound: "kick", gain: 0.6, from: 0, in: "s", bars: ["X.....x. X......."] },
      {
        sound: "rim",
        gain: 0.62,
        from: 0,
        in: "m",
        bars: ["...x..X. ...x..X.", "...x..X. ...x..X.", "...x..X. ...x..X.", "...x..X. ..x.X.rX"],
      },
      {
        sound: "rim",
        gain: 0.72,
        from: 0,
        in: "df",
        bars: ["...X..X. ...X..X.", "...X..X. ...X..Xx", "...X..X. ...X..X.", "...X..X. X.XxXrRR"],
      },
      { sound: "rim", gain: 0.34, from: 0, in: "cs", bars: ["...x..X. ...x..X."] },
      { sound: "clap", gain: 0.42, from: 0.35, in: "f", bars: ["....X... ....X..."] },
      { sound: "cow", gain: 0.26, from: 0.2, in: "d", bars: ["X..x..x. X..x..x."] },
      { sound: "cow", gain: 0.3, from: 0.2, in: "f", bars: ["X.xXx.Xx x.XxX.xx", "X.xXx.Xx x.XxXxXx"] },
      { sound: "cow", gain: 0.12, from: 0, in: "s", note: -5, bars: ["........ ........", "....x..x ..x....."] },
      { sound: "hat", gain: 0.34, from: 0.1, in: "mdf", bars: ["..X...X. ..X...X.", "..X...X. ..X...Xr"] },
      {
        sound: "taiko",
        gain: 0.5,
        from: 0.4,
        in: "f",
        note: 9,
        bars: ["........ ........", "........ ..x.xxX.", "........ ........", "X.x.xXx. ........"],
      },
    ],
    bass: {
      m: ["0.....0. ........", "0.....0. ..0.^...", "0.....0. ........", "0.....0. 0..^...."],
      d: ["0..0..0. 0..0..0.", "0..0..0. 0..0.0^.", "0..0..0. 0..0..0.", "0..0..0. 0^......"],
      c: ["0....... ........", "0.....^. ........"],
      s: ["0.....0. ........", "0....... ..0.^..."],
    },
    held: 5,
    arp: { sound: "stab", gain: 0.09, bars: ["..0...3. ..0...3.", "..0...3. ..5...3."] },
  },
  /** Half as slow as it looks: the snare waits for the third beat, then arrives late in the next bar. */
  drill: {
    name: "Drill",
    text: "Piano sombre, basse lourde qui glisse, cymbales nerveuses.",
    tempo: (own) => (own < 100 ? 70 : near(own, 142, 0.16)),
    low: -2,
    high: 8,
    lead: { sound: "keys", gain: 0.66, rest: 0.36 },
    double: { sound: "bow", gain: 0.24 },
    drums: [
      {
        sound: "kick",
        gain: 0.74,
        from: 0,
        in: "mdf",
        bars: ["X....... ...X..X.", "..X..... X.......", "X.....X. ...X....", "..X..X.. X......."],
      },
      { sound: "kick", gain: 0.55, from: 0, in: "s", bars: ["X.....x. ..X....."] },
      {
        sound: "clap",
        gain: 0.72,
        from: 0,
        in: "mdf",
        bars: ["........ X.......", "........ ....X...", "........ X.......", "........ ....X..x"],
      },
      {
        sound: "rim",
        gain: 0.3,
        from: 0.15,
        in: "mdf",
        bars: ["...x.... ......x.", "......x. .x......", "...x..x. ......x.", "......x. ...x...."],
      },
      {
        sound: "snare",
        gain: 0.42,
        from: 0.35,
        in: "f",
        bars: ["........ X.......", "........ ....X...", "........ X.......", "........ ..x.XrRR"],
      },
      { sound: "clap", gain: 0.34, from: 0, in: "s", bars: ["....X... ......X."] },
      { sound: "clap", gain: 0.3, from: 0, in: "c", bars: ["........ ........", "........ ....X..."] },
      {
        sound: "hat",
        gain: 0.7,
        from: 0,
        in: "mdf",
        bars: ["X..x..x. X..x..x.", "X..x..x. X..R..x.", "X..x..x. X..x..xr", "X..x..R. X..x.Rr."],
      },
      { sound: "hat", gain: 0.34, from: 0, in: "sc", bars: ["x..x..x. x..x..x.", "x..x..x. x..r..x."] },
      { sound: "metal", gain: 0.16, from: 0.4, in: "f", note: -12, bars: ["X....... ........", "........ ........"] },
    ],
    bass: {
      m: ["0....... ...0..0.", "..0..... 0.....^.", "0.....0. ...0....", "..0..^.. 0....._."],
      d: ["0.....0. ...0..0^", "..0..... 0...0.^.", "0..0..0. ...0..^.", "..0..^.. 0..0.._."],
      c: ["0....... ........", "0....... ....^..."],
      s: ["0.....0. ..0.....", "0....... ..0...^."],
    },
    held: 7,
    arp: { sound: "keys", gain: 0.14, bars: ["0..3..5. ..3..2..", "0..3..5. 3..2..3."] },
  },
};
