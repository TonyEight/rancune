/**
 * Player of the music: writes the bars of scores.js a little ahead of time.
 *
 * Layers come in with the heat of the fight, and the part changes with the waves and the wounds of a boss, always at
 * the start of a bar: the music follows the fight without ever cutting the beat.
 */
import { createDesk } from "./desk.js";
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
 * @param {AudioNode} hall entrance of the great hall
 */
export function createMusic(ctx, bank, out, hall) {
  let piece = null;
  /** Band that plays: see styles.js. */
  let style = "first";
  /** Seats of the theme in progress: see desk.js. */
  let bus = null;
  let [heat, next, step] = [0.5, 0, 0];
  /** Place in the form: part, then bar. turn: a wave asks for the next part. */
  let [part, bar, turn] = [0, 0, false];
  /** Part on which each theme opens next time: a second try does not hear the same bars again. */
  const opens = {};
  const desk = createDesk(ctx, out, hall);

  /**
   * Plays one note at an exact time, and cuts it when it must not overlap.
   * to: note it slides to, when: seconds before it starts to slide.
   */
  const hit = (sound, at, gain, note = 0, life = 0, to = null, when = 0, touch = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = bank[sound];
    s.playbackRate.value = 2 ** (note / 12) * touch;
    if (to !== null) {
      s.playbackRate.setValueAtTime(2 ** (note / 12), at + when);
      s.playbackRate.exponentialRampToValueAtTime(2 ** (to / 12), at + when + 0.1);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, at);
    if (life) g.gain.setTargetAtTime(0, at + life, 0.03);
    s.connect(g).connect(bus.seat(sound));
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
      // A few milliseconds, uneven strength, a skin never hit twice at the same place: the drums breathe.
      const drift = l.life ? 0 : Math.random() * 0.004 + (l.late ?? 0);
      const touch = l.drum ? 0.992 + Math.random() * 0.016 : 1;
      for (const [note, force, long, to, late = 0, when] of chord) {
        hit(l.sound, at + drift + late, l.gain * force * (0.9 + Math.random() * 0.16), note, long ?? l.life, to, when, touch);
        bus.duck(l.sound, at + drift + late, force);
      }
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
        bus.close();
        bus = null;
      }
      piece = name ? writeOut(name, style) : null;
      if (piece) {
        bus = desk.open(STYLES[style], piece.tempo);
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
        const long = 60 / piece.tempo / 4;
        // The swing: every other step comes a little late.
        write(next + (step % 2 ? long * piece.swing : 0));
        next += long;
        if (++step < 16) continue;
        step = 0;
        advance();
      }
    },
  };
}
