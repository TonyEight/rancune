/**
 * Other bands for the same melodies: Shatta Bouyon, Drill, Reggae and Soca.
 *
 * A band keeps the tunes, the roots and the form of scores.js. It brings its tempo, its drums, its bass and the voice
 * that sings. Grooves are those of the fights (m, d, f, c), plus s for the menus.
 *
 * Signs of the drums: X strong, x light, r two quick hits, R three. In a bass, ^ makes the note before it slide up an
 * octave, and _ makes it slide down
 * a fifth.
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
 * menus. double: second voice of the last part. chop: chords struck short, by groove. deep: sound of the bass. held: longest bass note, in steps. first: the band of scores.js.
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
    deep: "sub",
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
        sound: "crack",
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
        sound: "drum",
        gain: 0.42,
        from: 0.35,
        in: "f",
        bars: ["........ X.......", "........ ....X...", "........ X.......", "........ ..x.XrRR"],
      },
      { sound: "crack", gain: 0.34, from: 0, in: "s", bars: ["....X... ......X."] },
      { sound: "crack", gain: 0.3, from: 0, in: "c", bars: ["........ ........", "........ ....X..."] },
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
    deep: "sub",
    bass: {
      m: ["0....... ...0..0.", "..0..... 0.....^.", "0.....0. ...0....", "..0..^.. 0....._."],
      d: ["0.....0. ...0..0^", "..0..... 0...0.^.", "0..0..0. ...0..^.", "..0..^.. 0..0.._."],
      c: ["0....... ........", "0....... ....^..."],
      s: ["0.....0. ..0.....", "0....... ..0...^."],
    },
    held: 7,
    arp: { sound: "keys", gain: 0.14, bars: ["0..3..5. ..3..2..", "0..3..5. 3..2..3."] },
  },
  /** One drop: two bars make one of the ear, and the drum falls on the third beat, where the others start. */
  reggae: {
    name: "Reggae",
    text: "Basse ronde, guitare à contretemps et mélodica.",
    tempo: (own) => (own < 100 ? 74 : near(own, 148, 0.14)),
    low: -1,
    high: 6,
    lead: { sound: "reed", gain: 0.34, rest: 0.2 },
    double: { sound: "pan", gain: 0.2 },
    drums: [
      // The menus are written at their real speed: the third beat is in the middle of each bar.
      { sound: "kick", gain: 0.6, from: 0, in: "s", bars: ["........ X......."] },
      { sound: "cross", gain: 0.4, from: 0, in: "s", bars: ["........ X.......", "........ X....x.."] },
      { sound: "hat", gain: 0.34, from: 0, in: "s", bars: ["x.x.x.x. x.x.x.xx"] },
      { sound: "kick", gain: 0.72, from: 0, in: "md", bars: ["........ ........", "X....... ........"] },
      { sound: "kick", gain: 0.72, from: 0, in: "f", bars: ["X....... X......."] },
      {
        sound: "cross",
        gain: 0.5,
        from: 0,
        in: "md",
        bars: ["........ ........", "X....... ........", "........ ....x...", "X....... ....x..x"],
      },
      {
        sound: "drum",
        gain: 0.55,
        from: 0.3,
        in: "df",
        bars: ["........ ........", "X....... ........", "........ ........", "X....... ..x.X.Xr"],
      },
      { sound: "cross", gain: 0.3, from: 0, in: "c", bars: ["........ ........", "X....... ........"] },
      { sound: "hat", gain: 0.62, from: 0, in: "mdf", bars: ["x...X..x x...X...", "x...X..x x...X.x."] },
      { sound: "hat", gain: 0.3, from: 0, in: "c", bars: ["..x...x. ..x...x."] },
      { sound: "tick", gain: 0.4, from: 0.3, in: "df", bars: ["x..xx.x. x..xx.x."] },
      { sound: "taiko", gain: 0.42, from: 0.3, in: "f", note: 7, bars: ["....x..x ........", "........ x..x..X."] },
    ],
    chop: {
      sound: "chop",
      gain: 0.36,
      bars: {
        m: ["....X... ....X..."],
        d: ["....X... ....X..x"],
        f: ["....X..x ....X..x"],
        c: ["....x... ....x..."],
        s: ["..x...x. ..x...x."],
      },
    },
    deep: "round",
    bass: {
      m: ["0...0... 2...3...", "....0... 0......."],
      d: ["0...0.2. 3...2...", "....0... 0.2.0..."],
      c: ["0....... ....3...", "....0... ........"],
      s: ["0..0..2. 3...2...", "....0.0. 0......."],
    },
    held: 6,
    arp: { sound: "chop", gain: 0.13, bars: ["..0...0. ..0...0."] },
  },
  /** Carnival of Trinidad: a beat that jumps, irons that never stop, and the steel pan in front. */
  soca: {
    name: "Soca",
    text: "Steel pan, cuivres et rythme de carnaval.",
    tempo: (own) => (own < 100 ? 96 : near(own, 158, 0.16)),
    low: -1,
    high: 6,
    lead: { sound: "pan", gain: 0.6, rest: 0.38 },
    double: { sound: "stab", gain: 0.2 },
    drums: [
      { sound: "kick", gain: 0.74, from: 0, in: "mdfs", bars: ["X...X... X...X..."] },
      { sound: "drum", gain: 0.44, from: 0, in: "m", bars: ["...x..X. ...x..X.", "...x..X. ...x.xX."] },
      {
        sound: "drum",
        gain: 0.5,
        from: 0,
        in: "df",
        bars: ["...X..X. ...X..X.", "...X..X. ...X.xXx", "...X..X. ...X..X.", "...X..Xx X.xXrrRR"],
      },
      { sound: "drum", gain: 0.2, from: 0, in: "cs", bars: ["...x..x. ...x..x."] },
      { sound: "cow", gain: 0.2, from: 0, in: "m", note: 5, bars: ["X.xxX.xx X.xxX.xx"] },
      { sound: "cow", gain: 0.24, from: 0, in: "df", note: 5, bars: ["XxxXx.Xx XxxXx.Xx"] },
      { sound: "hat", gain: 0.6, from: 0, in: "mdf", bars: ["..X...X. ..X...X."] },
      { sound: "hat", gain: 0.28, from: 0, in: "sc", bars: ["..x...x. ..x...x."] },
      {
        sound: "taiko",
        gain: 0.46,
        from: 0.3,
        in: "df",
        note: 12,
        bars: ["x..x..X. ........", "........ x.xx.xX.", "x..x..X. ........", "x.xxX.xx X......."],
      },
      { sound: "clap", gain: 0.36, from: 0.4, in: "f", bars: ["....X... ....X..."] },
    ],
    chop: {
      sound: "stab",
      gain: 0.12,
      bars: { d: ["........ ........", "X..X..X. ........"], f: ["X..X.... ........", "X..X..X. ...X.X.."] },
    },
    deep: "bounce",
    bass: {
      m: ["0.0...0. 0.0...3.", "0.0...0. 2.3...0."],
      d: ["0.00..0. 0.0..3.0", "0.00..0. 3.2..0.0"],
      c: ["0....... ....0..."],
      s: ["0.....0. ..0.....", "0.....0. 3.....2."],
    },
    held: 3,
    arp: { sound: "chop", gain: 0.13, bars: ["..0..0.. ..0..0.."] },
  },
};
