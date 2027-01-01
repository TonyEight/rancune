/**
 * Player of the music: writes the bars of scores.js a little ahead of time.
 *
 * Layers come in with the heat of the fight, and the part changes with the waves and the wounds of a boss, always at
 * the start of a bar: the music follows the fight without ever cutting the beat.
 *
 * The gestures of the player call the rest of the band: a right strike brings everybody back on the blow, a riposte
 * the brass, a breakthrough quick notes, a rite a plucked string, a dark power the choir. Each one answers on the next
 * beat and plays its line from the next bar on. A wound leaves the drums alone for a bar, then half of the others come
 * back. Drums, bass and melody never depend on anything. Nothing in the rules reads what is played here.
 */
import { createDesk } from "./desk.js";
import { clamp } from "./math.js";
import { CALLED, SCALE, writeOut } from "./scores.js";
import { STYLES } from "./styles.js";

/** Seconds written ahead. */
const AHEAD = 0.16;

/** Bars that the whole band plays after a right strike, bars that one instrument stays, bars of the song of a star. */
const [ALL, STAY, SONG] = [4, 8, 8];

/** Force of the base alone, of each instrument that comes in, of everybody, of the song of a star. */
const FORCE = { base: 0.72, each: 0.07, all: 1.16, song: 1.28 };

/** Who may remain while the drums are alone. */
const SKINS = new Set(["taiko", "kick", "boom", "felt"]);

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
  /** Whether the melody of Port-Sel was sold. */
  let tuneless = false;
  /** Place in the form: part, then bar. turn: a wave asks for the next part. */
  let [part, bar, turn] = [0, 0, false];
  /** Part on which each theme opens next time: a second try does not hear the same bars again. */
  const opens = {};
  const desk = createDesk(ctx, out, hall);
  /** Bars left to each instrument that was called, and those that wait for the next bar to start their line. */
  let [left, late] = [{}, new Set()];
  /** Steps of silence, steps of drums alone, bars of the song of a star, steps of the climb since it began. */
  let [mute, alone, song, climb] = [0, 0, 0, 0];
  /** Who answers on the next beat. */
  let answer = [];
  const forget = () => {
    [left, late, answer] = [{}, new Set(), []];
    [mute, alone, song, climb] = [0, 0, 0, 0];
  };
  const last = () => piece.parts.length - 1;
  /** Force of the band, by what the player has called: the ear must hear it grow, on a phone too. */
  const swell = (pace) => {
    const n = CALLED.filter((k) => left[k]).length;
    const quiet = piece.tempo < 100;
    desk.swell(quiet ? 1 : song ? FORCE.song : left.all ? FORCE.all : alone ? FORCE.base : FORCE.base + n * FORCE.each, pace);
  };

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
    late.clear();
    for (const k in left) if (--left[k] <= 0) delete left[k];
    // While the song lasts, a wave waits for its end.
    if (song && --song) return void (bar = (bar + 1) % piece.parts[part].bars.length);
    if (turn) [part, bar, turn] = [loud(part + 1), 0, false];
    else if (++bar >= piece.parts[part].bars.length) [part, bar] = [(part + 1) % piece.parts.length, 0];
  };

  /** Everything that sounds on a step. */
  const write = (at) => {
    if (mute) return void mute--;
    const { bars, replies } = piece.parts[part];
    const all = song || left.all;
    const layers = [...bars[bar]];
    const called = (k) => song || (left[k] && !late.has(k));
    if (!alone) {
      if (all) layers.push(...replies[bar].all);
      for (const k of CALLED) if (called(k) || (all && k !== "pluck")) layers.push(...replies[bar][k]);
    }
    // Before the star fills the sky, the skins roll, louder at each step.
    if (climb) {
      const near = Math.min(1, climb++ / 64);
      if (climb % (climb > 48 && climb < 65 ? 1 : 2) === 0) hit("taiko", at, 0.12 + 0.4 * near * near, 3 * near);
    }
    if (step % 4 === 0 && answer.length) {
      for (const k of answer) {
        const [l] = replies[bar][k];
        for (const [note] of l.notes[0] ?? []) hit(l.sound, at, l.gain * 1.25, note, l.life);
      }
      answer = [];
    }
    for (const l of layers) {
      const chord = (all || heat >= l.from) && l.notes[step];
      if (!chord || (alone && !SKINS.has(l.sound)) || (tuneless && l.voice && piece.name === "camp")) continue;
      // A few milliseconds, uneven strength, a skin never hit twice at the same place: the drums breathe.
      const drift = l.life ? 0 : Math.random() * 0.004 + (l.late ?? 0);
      const touch = l.drum ? 0.992 + Math.random() * 0.016 : 1;
      for (const [note, force, long, to, late = 0, when] of chord) {
        hit(l.sound, at + drift + late, l.gain * force * (0.9 + Math.random() * 0.16), note, long ?? l.life, to, when, touch);
        bus.duck(l.sound, at + drift + late, force);
      }
    }
    if (alone) alone--;
  };

  /** Starts a bar at once: nothing was heard just before, so nothing is cut. */
  const restart = (wait) => ([step, next] = [0, ctx.currentTime + wait]);

  return {
    /**
     * An instrument that a gesture calls.
     * @param {"all" | "horn" | "glint" | "pluck" | "choir"} who
     */
    call(who) {
      if (!piece || song) return;
      if (who === "all") {
        // Time was stopped and the music behind a door: the whole band falls on the blow.
        left.all = ALL;
        alone = 0;
        swell(0.01);
        hit("crash", ctx.currentTime + 0.02, 0.42);
        return void restart(0.02);
      }
      if (!left[who]) (late.add(who), answer.push(who));
      left[who] = STAY + 1;
    },
    /** A strike that was not right: only the base starts again. */
    miss() {
      if (piece && !song) (([left, answer] = [{}, []]), swell());
    },
    /** A wound: a bar of drums alone, then half of the instruments. */
    wound() {
      if (!piece || song) return;
      alone = 16;
      const list = Object.keys(left);
      for (const k of list.slice(Math.floor(list.length / 2))) delete left[k];
      swell();
    },
    /** The horde before the last act: the skins climb for four bars. */
    climb: () => piece && (climb = 1),
    /**
     * The song of a star: two beats of silence, then her melody with the whole band.
     * @param {number} [bars]
     * @param {number} [hush] steps of silence before it
     */
    song(bars = SONG, hush = 8) {
      if (!piece) return;
      [mute, climb, alone, song, turn] = [hush, 0, 0, bars, false];
      [part, bar] = [last(), 0];
      bus.hush(ctx.currentTime, hush * (60 / piece.tempo / 4));
      swell();
      restart(0.03);
    },
    /** The last blow: everybody on the last note, then nothing. */
    finale() {
      if (!piece) return;
      const at = ctx.currentTime + 0.05;
      const { replies } = piece.parts[0];
      hit("crash", at, 0.6);
      hit("taiko", at, 0.9);
      for (const k of ["horn", "choir"]) for (const [note] of replies[0][k][0].notes[0]) hit(k, at, 0.5, note, 1.8);
      hit("bow", at, 0.5, 12, 2.2);
      hit("bell", at, 0.3, 0);
      piece = null;
    },
    /** Takes the melody away from the theme heard between two places, or gives it back. */
    forget: (on) => (tuneless = on),
    /** Scale and key of what is being played: the sounds of the gestures follow them. */
    scale: () => (piece ? [piece.scale, piece.parts[part].lift] : [SCALE, 0]),
    /** How much each called instrument plays, from 0 to 1, then the whole band: what the windows of the city show. */
    lit: () => [...CALLED.map((k) => Number(Boolean(song || left.all || left[k]))), Number(Boolean(song || left.all))],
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
      forget();
      if (piece) swell();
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
    /**
     * Changes the heat alone.
     * @param {number} warm
     */
    warm: (warm) => (heat = clamp(warm)),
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
        swell();
      }
    },
  };
}
