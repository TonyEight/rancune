/**
 * Player of the music: writes the bars of scores.js a little ahead of time.
 *
 * Layers come in with the heat of the fight, and the part changes with the waves and the wounds of a boss, always at
 * the start of a bar: the music follows the fight without ever cutting the beat.
 */
import { clamp } from "./math.js";
import { writeOut } from "./scores.js";
import { STYLES } from "./styles.js";

/** Seconds written ahead. */
const AHEAD = 0.16;

/**
 * Creates the player of the themes.
 * @param {BaseAudioContext} ctx
 * @param {Record<string, AudioBuffer>} bank
 * @param {AudioNode} out
 */
export function createMusic(ctx, bank, out) {
  let piece = null;
  /** Band that plays: see styles.js. */
  let style = "first";
  let bus = null;
  let [heat, next, step] = [0.5, 0, 0];
  /** Place in the form: part, then bar. turn: a wave asks for the next part. */
  let [part, bar, turn] = [0, 0, false];
  /** Part on which each theme opens next time: a second try does not hear the same bars again. */
  const opens = {};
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

  /**
   * Plays one note at an exact time, and cuts it when it must not overlap.
   * to: note it slides to, when: seconds before it starts to slide.
   */
  const hit = (sound, at, gain, note = 0, life = 0, to = null, when = 0) => {
    const s = ctx.createBufferSource();
    s.buffer = bank[sound];
    s.playbackRate.value = 2 ** (note / 12);
    if (to !== null) {
      s.playbackRate.setValueAtTime(2 ** (note / 12), at + when);
      s.playbackRate.exponentialRampToValueAtTime(2 ** (to / 12), at + when + 0.13);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    if (life) g.gain.setTargetAtTime(0, at + life, 0.03);
    s.connect(g).connect(bus);
    s.start(at);
    if (life) s.stop(at + life + 0.2);
  };

  /** Goes to a part that is not a breath, starting from this one. */
  const loud = (i) => {
    const n = piece.parts.length;
    while (piece.parts[i % n].quiet) i++;
    return i % n;
  };

  /** Goes to the next bar: the one after, or the next part when a wave has asked for it. */
  const advance = () => {
    if (turn) [part, bar, turn] = [loud(part + 1), 0, false];
    else if (++bar >= piece.parts[part].bars.length) [part, bar] = [(part + 1) % piece.parts.length, 0];
  };

  /** Everything that sounds on a step. */
  const write = (at) => {
    for (const l of piece.parts[part].bars[bar]) {
      const chord = heat >= l.from && l.notes[step];
      if (!chord) continue;
      // A few milliseconds and uneven strength: the drums breathe.
      const drift = l.life ? 0 : Math.random() * 0.004;
      for (const [note, force, long, to, late = 0, when] of chord)
        hit(l.sound, at + drift + late, l.gain * force * (0.9 + Math.random() * 0.16), note, long ?? l.life, to, when);
    }
  };

  return {
    /**
     * Changes the theme, or only its heat.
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
      piece = name ? writeOut(name, style) : null;
      // The deep notes are the whole point of the other bands.
      low.gain.value = STYLES[style].low ?? -7;
      high.gain.value = STYLES[style].high ?? 9;
      bus = ctx.createGain();
      bus.connect(low);
      if (piece) {
        part = loud(opens[name] ?? 0);
        opens[name] = part + 1;
      }
      [bar, step, turn, next] = [0, 0, false, ctx.currentTime + 0.12];
    },
    /**
     * Changes the band. The theme in progress starts again with it.
     * @param {string} name
     */
    band(name) {
      if (name === style || !STYLES[name]) return;
      style = name;
      if (!piece) return;
      const theme = piece.name;
      opens[theme] = part;
      piece = null;
      this.play(theme, heat);
    },
    /** Asks for the next part: it comes in with the next bar. */
    turn: () => (turn = true),
    /** Theme and band being played, for the tests. */
    playing: () => piece && `${piece.name}, ${piece.style}`,
    /** Part and bar being played, for the tests. */
    where: () => [part, bar],
    /**
     * Writes what sounds in the next moments. Called at each picture.
     * @param {number} [ahead] seconds written at once
     */
    tick(ahead = AHEAD) {
      if (!piece) return;
      // After a pause of the page, the beat starts again from now instead of catching up.
      if (next < ctx.currentTime - 0.2) next = ctx.currentTime + 0.05;
      while (next < ctx.currentTime + ahead) {
        write(next);
        next += 60 / piece.tempo / 4;
        if (++step < 16) continue;
        step = 0;
        advance();
      }
    },
  };
}
