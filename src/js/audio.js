/** Plays the sounds, places them in space and lets the music follow the fight. */
import { createMusic } from "./music.js";
import { chance, clamp, newChance } from "./math.js";
import { RITES } from "./rites.js";
import { SCALE } from "./scores.js";
import { D3, RECIPES } from "./sounds.js";

/** Sounds of the gestures that have a pitch: they take the scale of the theme. */
const PITCHED = new Set(["bell", "wire", "choir", "mark", "lock"]);

/** Strength of the music before the last compressor. */
const SCORE = 0.62;

/**
 * Everything the sounds go through before the ear: echo, compressor, general volume.
 * @param {BaseAudioContext} ctx
 * @param {{ music: number, sound: number }} levels
 */
export function wire(ctx, levels) {
  const press = ctx.createDynamicsCompressor();
  Object.entries({ threshold: -14, knee: 10, ratio: 5, attack: 0.004, release: 0.16 }).forEach(([k, v]) => (press[k].value = v));
  const node = (value, to) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  // Low enough for the loudest bar of every theme to stay under the limit of the loudspeaker.
  press.connect(node(0.68, ctx.destination));
  const out = { press, sound: node(levels.sound, press), music: node(levels.music, press) };
  // The music passes through a door that closes when time stops.
  out.door = ctx.createBiquadFilter();
  Object.assign(out.door, { type: "lowpass" });
  out.door.frequency.value = 18000;
  out.score = node(SCORE, out.door);
  out.door.connect(out.music);
  out.hall = ctx.createConvolver();
  out.hall.buffer = hall(ctx);
  out.hall.connect(out.press);
  out.wet = node(0.5, out.hall);
  // Entrance of the hall for the music, that stops with it.
  out.hush = node(levels.music * SCORE, out.hall);
  return out;
}

/**
 * One sound of the bank, computed from its recipe.
 * @param {BaseAudioContext} ctx
 * @param {(rate: number) => Float32Array} recipe
 */
export function cook(ctx, recipe) {
  const samples = recipe(ctx.sampleRate);
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

/**
 * Creates the sound of the game. Nothing exists before wake(), which browsers only allow on a gesture.
 * @param {{ music: number, sound: number, band?: string }} levels from 0 to 1, and the band that plays
 */
export function createAudio(levels) {
  let [ctx, bank, out] = [null, null, null];
  let music = null;

  /**
   * The nearest note of the theme being played, in its key.
   * @param {number} n semitones from D
   */
  const inTune = (n) => {
    const [scale, lift] = music?.scale() ?? [SCALE, 0];
    const at = ((n % 12) + 12) % 12;
    const [near] = [...scale, 12].sort((a, b) => Math.abs(a - at) - Math.abs(b - at));
    return n - at + near + lift;
  };
  const last = {};

  const audio = {
    ready: false,

    /** Opens the sound card, then prepares the sounds in small slices to keep the picture fluid. */
    async wake() {
      if (ctx) return void ctx.resume?.().catch(() => {});
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ctx = new Context({ latencyHint: "interactive" });
      out = wire(ctx, levels);
      bank = {};
      for (const [name, recipe] of Object.entries(RECIPES)) {
        bank[name] = cook(ctx, recipe);
        await new Promise((done) => setTimeout(done));
      }
      music = createMusic(ctx, bank, out.score, out.hush);
      music.band(levels.band);
      music.forget(!!audio.sold);
      audio.ready = true;
      if (audio.wanted) music.play(...audio.wanted);
    },

    /** Takes the settings of the player into account. */
    mix() {
      if (!ctx) return;
      out.sound.gain.setTargetAtTime(levels.sound, ctx.currentTime, 0.05);
      out.music.gain.setTargetAtTime(levels.music, ctx.currentTime, 0.05);
      out.hush.gain.setTargetAtTime(levels.music * SCORE, ctx.currentTime, 0.05);
      music?.band(levels.band);
    },

    /** What the band is playing, for the windows of the city. */
    lit: () => music?.lit() ?? null,

    /**
     * Takes the melody of the town away, or gives it back.
     * @param {boolean} sold
     */
    forget(sold) {
      audio.sold = sold;
      music?.forget(sold);
    },

    /** Silences everything while the game is out of sight. */
    sleep: () => ctx?.suspend?.().catch(() => {}),

    /**
     * Plays a sound.
     * @param {string} name
     * @param {{ gain?: number, note?: number, rate?: number, pan?: number, wait?: number, wet?: number, every?: number }} how
     */
    play(name, { gain = 1, note = 0, rate = 1, pan = 0, wait = 0, wet = 0.25, every = 0 } = {}) {
      if (!audio.ready || ctx.state !== "running") return;
      const now = ctx.currentTime + wait;
      if (every && now - (last[name] ?? -9) < every) return;
      last[name] = now;
      const s = ctx.createBufferSource();
      s.buffer = bank[name];
      s.playbackRate.value = rate * 2 ** ((PITCHED.has(name) ? inTune(note) : note) / 12);
      const g = ctx.createGain();
      g.gain.value = gain;
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
      if (p.pan) p.pan.value = clamp(pan, -0.8, 0.8);
      s.connect(g).connect(p);
      p.connect(out.sound);
      if (wet) {
        const w = ctx.createGain();
        w.gain.value = wet * levels.sound;
        p.connect(w).connect(out.wet);
      }
      s.start(now);
    },

    /**
     * Chooses the piece of music.
     * @param {string | null} piece
     * @param {number} heat from 0 to 1, how many layers play
     */
    score(piece, heat = 0.5) {
      audio.wanted = [piece, heat];
      music?.play(piece, heat);
    },

    /**
     * Changes the heat alone: a theme that has played its last note does not start again.
     * @param {number} heat
     */
    warm(heat) {
      audio.wanted = [audio.wanted?.[0] ?? null, heat];
      music?.warm(heat);
    },

    /**
     * Follows the state of the fight at each picture: silence when time stops, muffled on the last life.
     * @param {object | null} w
     * @param {boolean} [hushed] a scene is being played: the music steps back
     */
    follow(w, hushed = false) {
      if (!audio.ready) return;
      if (ctx.state === "running") music.tick();
      const held = w?.mode === "held";
      const deep = w && (w.mode === "strike" ? w.strike.blow === "medusa" && w.strike.done : false);
      const cut = hushed ? 191 : held ? 190 : deep ? 420 : w?.domain > 0 ? 1500 : w && w.flow < 0.5 ? 900 : 18000;
      if (cut !== audio.cut) {
        audio.cut = cut;
        const now = ctx.currentTime;
        out.door.frequency.cancelScheduledValues(now);
        out.door.frequency.setTargetAtTime(cut, now, held ? 0.02 : 0.09);
        out.score.gain.cancelScheduledValues(now);
        out.score.gain.setTargetAtTime(hushed ? 0.05 : held ? 0.1 : deep ? 0.25 : SCORE, now, held ? 0.02 : 0.08);
        out.hush.gain.cancelScheduledValues(now);
        out.hush.gain.setTargetAtTime((hushed ? 0.08 : held ? 0.16 : deep ? 0.4 : 1) * levels.music * SCORE, now, held ? 0.02 : 0.08);
      }
      if (held || (w && w.mode === "fight" && w.me.lives === 1))
        audio.play("heart", { gain: held ? 0.95 : 0.5, wet: 0, every: held ? 0.66 : 1.05 });
      // Under a sky of one's own, a drum drives the hand, faster with each step of the fury.
      const fury = !hushed && w?.realm;
      if (fury && !held) audio.play("drum", { gain: 0.5 + 0.1 * fury.step, rate: 0.62, wet: 0.25, every: 0.44 - 0.09 * fury.step });
    },

    /**
     * Sounds of what has just happened.
     * @param {object} w
     */
    watch(w) {
      if (!audio.ready) return;
      // A new wave, or a boss that breaks: the music goes on to its next part.
      if (
        w.events.some(
          (e) =>
            ["act", "breath"].includes(e.type) ||
            (e.type === "spree" && e.step > 1) ||
            (e.type === "phase" && e.phase < 3) ||
            (e.type === "rage" && e.boss),
        )
      )
        music.turn();
      for (const e of w.events) {
        answers[e.type]?.(e, w);
        heard[e.type]?.(e, w);
      }
    },
  };

  const side = (e) => (e.x || 0) / 6;
  const { play } = audio;
  const note = (n) => {
    const [scale] = music?.scale() ?? [SCALE];
    return scale[n % scale.length] + 12 * Math.floor(n / scale.length);
  };

  /** What the band does of the gestures: see music.js. */
  const answers = {
    release: (e) => (e.perfect ? music.call("all") : music.miss()),
    counter: () => music.call("horn"),
    pierce: () => music.call("glint"),
    rite: () => music.call("pluck"),
    dark: () => music.call("choir"),
    hurt: () => music.wound(),
    sinking: () => music.finale(),
    // Four bars of her song when a star comes in, the whole of it when she fills the sky.
    boss: (e) => e.star && music.song(4, 0),
    phase: (e, w) => e.phase === 3 && !w.script.brief && music.climb(),
    giant: () => music.song(),
    kill: (e) => e.boss && !e.chief && music.finale(),
  };

  /** What each event sounds like. */
  const heard = {
    // Each weapon has its voice: dry for the needles, a breath of steel, a string that is plucked, a light that climbs.
    fire: (e) =>
      e.arm === "thread"
        ? play("wire", { gain: 0.1, note: 12, pan: side(e) * 0.5, wet: 0.1, every: 0.25 })
        : (play("shot", { gain: 0.12, pan: side(e) * 0.5, wet: 0, rate: 0.96 + Math.random() * 0.08 }),
          play("tick", { gain: 0.06, pan: side(e) * 0.5, wet: 0, rate: 0.55, every: 0.09 })),
    swing: (e) => (
      play("slash", { gain: 0.34, rate: 1.25 + 0.16 * (e.count % 3), pan: side(e) * 0.6, wet: 0.15 }),
      play("breath", { gain: 0.16, rate: 2, pan: side(e) * 0.6, wet: 0 })
    ),
    hook: (e) => (
      play("wire", { gain: 0.42, note: note(2), pan: side(e), wet: 0.4, every: 0.1 }),
      play("lock", { gain: 0.16, rate: 1.5, pan: side(e), wet: 0.1, every: 0.1 })
    ),
    // Three notes that climb, then the blow: the player can place the ship without looking at it.
    climb: (e) => play("bell", { gain: 0.16 + 0.05 * e.i, note: note(e.i) - 5, pan: side(e) * 0.5, wet: 0.3 }),
    beam: (e) => (
      play("beam", { gain: 0.62, rate: 0.72, pan: side(e) * 0.5, wet: 0.35 }),
      play("impact", { gain: 0.42, rate: 1.1, pan: side(e) * 0.5, wet: 0.3 }),
      play("choir", { gain: 0.22, note: note(3) - 12, wet: 0.7 })
    ),
    // What a complete reinforcement adds: a clear note, larger when the whole sky feels it.
    surge: (e) => {
      const big = ["atlas", "tide", "life", "shell"].includes(e.id);
      play("bell", { gain: big ? 0.55 : 0.2, note: note(4), pan: side(e), wet: 0.8, every: 0.12 });
      if (big) (play("impact", { gain: 0.8, rate: 0.75, wet: 0.7 }), play("choir", { gain: 0.5, wet: 1 }));
    },
    touch: (e) =>
      e.arm === "blade"
        ? play(e.shut ? "metal" : "slash", { gain: 0.3, rate: 0.8, pan: side(e), wet: 0.1, every: 0.05 })
        : e.arm === "beam"
          ? play("break", { gain: 0.12, rate: 1.6, pan: side(e), wet: 0.1, every: 0.09 })
          : play(e.shut ? "tick" : "hat", { gain: 0.16, pan: side(e), wet: 0, every: e.arm === "thread" ? 0.1 : 0.05 }),
    // Each new mark climbs the scale: the ear counts for the player.
    mark: (e) => play("mark", { gain: 0.34, note: note(e.n - 1), pan: side(e), wet: 0.5 }),
    graze: (e) => play("tick", { gain: 0.3 + 0.08 * e.n, pan: side(e), rate: 1.4 + 0.18 * e.n, every: 0.04 }),
    // The ferry: a bell that tolls while somebody takes aim, the water, then whoever is back.
    raid: (e) => (play("bell", { gain: 0.34, note: note(0) - 12, pan: side(e), wet: 0.7 }), play("bell", { gain: 0.24, note: note(0) - 12, pan: side(e), wait: 0.35, wet: 0.7 })), // prettier-ignore
    raidCut: (e) => play("metal", { gain: 0.4, note: 5, pan: side(e), wet: 0.5 }),
    fenced: (e) => play("wire", { gain: 0.26, note: note(3), pan: side(e), wet: 0.4, every: 0.06 }),
    boatHit: (e) => (play("impact", { gain: 0.8, rate: 0.7, pan: side(e), wet: 0.5 }), play("breath", { gain: 0.7, rate: 0.7, pan: side(e), wet: 0.6 })), // prettier-ignore
    aboard: (e) => [0, 2].forEach((n, i) => play("wire", { gain: 0.5, note: note(n), wait: i * 0.09, pan: side(e), wet: 0.6 })),
    drowned: (e) => (play("breath", { gain: 0.8, rate: 0.5, pan: side(e), wet: 0.9 }), play("bell", { gain: 0.3, note: -17, wet: 0.9 })), // prettier-ignore
    claims: () => (play("choir", { gain: 0.5, note: -12, wet: 1 }), play("bell", { gain: 0.4, note: -12, wait: 0.3, wet: 0.9 })),
    rejoined: () => [0, 2, 4, 7].forEach((n, i) => play("bell", { gain: 0.45, note: note(n), wait: i * 0.1, wet: 0.9 })),
    lent: (e) => play("wire", { gain: 0.16, note: note(4), pan: side(e), wet: 0.5, every: 0.2 }),
    reined: (e) => (play("bell", { gain: 0.6, note: 5, pan: side(e), wet: 0.8 }), play("breath", { gain: 0.6, rate: 0.6, wet: 0.8 })),
    pierce: (e) => (
      play("dash", { gain: 0.6, pan: side(e) }),
      e.close && (play("bell", { gain: 0.3, note: 7, wet: 0.6 }), play("kick", { gain: 0.7 }))
    ),
    // An attack cut short: the metal of the blade, then the breath that was missing.
    counter: (e) => (
      play("metal", { gain: 0.6, note: 7, pan: side(e), wet: 0.6 }),
      // A bell that a breakthrough alone never rings.
      play("bell", { gain: 0.42, note: 12, pan: side(e), wet: 0.7 }),
      play("slash", { gain: 0.7, rate: 1.25, pan: side(e), wet: 0.3 }),
      play("impact", { gain: e.boss ? 0.9 : 0.5, rate: 1.35, wet: 0.4 })
    ),
    rage: (e) => play("roar", { gain: e.boss ? 0.7 : 0.22, rate: e.boss ? 0.8 : 1.7, pan: side(e), wet: 0.5, every: 0.15 }),
    kill: (e) => (
      play("kill", { gain: e.boss ? 1 : 0.55, pan: side(e), rate: 0.85 + Math.random() * 0.3, every: 0.03 }),
      e.stone && play("break", { gain: 0.35, pan: side(e), rate: 1.2, every: 0.08 })
    ),
    hold: () => (play("impact", { gain: 0.4, rate: 1.6, wet: 0.7 }), play("lock", { gain: 0.25, note: -12, wet: 0.8 })),
    release: (e) => {
      if (e.perfect)
        (play("bell", { gain: 0.75, wet: 0.9 }),
          play("bell", { gain: 0.4, note: note(2 + e.chain), wait: 0.05, wet: 0.9 }),
          play("metal", { gain: 0.5, note: -5, wet: 0.5 }));
      play("breath", { gain: 0.8, wet: 0.3 });
    },
    slash: (e) => (
      play("slash", { gain: 0.8, pan: side(e), rate: 0.9 + e.i * 0.07 }),
      play("kick", { gain: 0.65, rate: 1 + e.i * 0.05, wet: 0.1 })
    ),
    blow: (e) => {
      if (e.blow === "medusa") {
        play("choir", { gain: 0.9, wet: 0.9 });
        play("choir", { gain: 0.7, note: 1, wet: 0.9 });
        play("impact", { gain: 0.7, rate: 0.7, wet: 0.7 });
        play("breath", { gain: 0.9, wait: 0.85, wet: 0.5 });
      } else {
        play("impact", { gain: 1, wet: 0.6, rate: e.blow === "eclipse" ? 0.62 : 1 });
        play("slash", { gain: 0.8, rate: 0.7, wet: 0.5 });
        play("metal", { gain: 0.45, note: -12, wet: 0.6 });
        if (e.blow === "eclipse") for (const n of [0, 7, 13]) play("choir", { gain: 0.75, note: n - 12, wet: 0.9 });
      }
    },
    hurt: () => (play("hurt", { gain: 1, wet: 0.4 }), play("impact", { gain: 0.6, rate: 1.3 })),
    veil: (e) => play(e.broken ? "break" : "bell", { gain: 0.5, note: 5, wet: 0.5 }),
    heal: () => [0, 2, 4].forEach((n, i) => play("wire", { gain: 0.5, note: note(n), wait: i * 0.08, wet: 0.6 })),
    seized: () => (
      play("roar", { gain: 1, wet: 0.6 }),
      play("roar", { gain: 0.8, rate: 0.7, wait: 0.9, wet: 0.7 }),
      play("impact", { gain: 1, wait: 0.95, wet: 0.6 })
    ),
    visit: () => play("dash", { gain: 0.9, rate: 0.7, wet: 0.7 }),
    visited: () => play("impact", { gain: 0.5, wet: 0.7 }),
    shatter: () => (play("impact", { gain: 1, rate: 0.7, wet: 0.8 }), play("break", { gain: 0.8, rate: 0.8, wet: 0.6 })),
    sinking: () => (play("hurt", { gain: 0.8, wet: 0.6 }), play("breath", { gain: 0.9, rate: 0.5, wait: 0.1, wet: 0.9 })),
    stood: () => (
      play("roar", { gain: 0.6, rate: 0.5, wet: 0.9 }),
      [0, 2, 4, 7].forEach((n, i) => play("wire", { gain: 0.5, note: note(n), wait: 0.15 + i * 0.1, wet: 0.7 }))
    ),
    freed: () => play("roar", { gain: 0.5, rate: 0.55, wet: 0.8 }),
    claw: (e) => play("slash", { gain: 0.5, pan: side(e), rate: 1.2 + Math.random() * 0.3, every: 0.05 }),
    crown: () => play("beam", { gain: 0.28, rate: 1.6, wet: 0.3 }),
    lock: (e) => play("lock", { gain: 0.55, pan: side(e), wet: 0.5 }),
    rush: (e) => play("dash", { gain: 0.7, rate: 0.7, pan: side(e) }),
    slam: () => (play("impact", { gain: 1, rate: 0.75, wet: 0.7 }), play("taiko", { gain: 1, rate: 0.7, wet: 0.5 })),
    zone: ({ zone: z }) => {
      if (z.crust) (play("impact", { gain: 1, rate: 0.7, wet: 0.5 }), play("break", { gain: 0.8, rate: 0.7, wet: 0.4 }));
      else if (z.beam) play("beam", { gain: 0.8, wet: 0.4, every: 0.06 });
      else if (z.slash) (play("slash", { gain: 0.9, rate: 0.75, wet: 0.4 }), play("metal", { gain: 0.3, note: -7 }));
      else if (z.claw) (play("impact", { gain: 0.6, rate: 1.4 }), play("break", { gain: 0.3 }));
      else if (z.mast) (play("impact", { gain: 1, rate: 0.55, wet: 0.8 }), play("metal", { gain: 0.6, note: -15, wet: 0.7 }));
      else if (z.water) play("breath", { gain: 0.6, rate: 0.8, wet: 0.4, every: 0.1 });
      else if (z.tile) play("lock", { gain: 0.3, note: -5, wet: 0.4, every: 0.06 });
      else if (z.blot) return;
      else if (z.points) (play("slash", { gain: 0.8, wet: 0.4 }), play("impact", { gain: 0.45, rate: 1.4 }));
    },
    // She comes down: the floor of the sky gives way, then one enormous breath.
    giant: () => (
      play("impact", { gain: 1, rate: 0.5, wet: 0.9 }),
      play("roar", { gain: 1, rate: 0.38, wet: 0.9 }),
      play("taiko", { gain: 1, rate: 0.55, wait: 0.12, wet: 0.7 })
    ),
    ways: (e) => play("breath", { gain: 0.45, rate: 0.55, pan: 0.5 * e.side, wet: 0.7 }),
    closing: (e) => (
      play("break", { gain: 0.5, rate: 0.5, pan: 0.5 * e.side, wet: 0.5 }),
      play("taiko", { gain: 0.6, rate: 1.1, pan: 0.5 * e.side, wet: 0.3 })
    ),
    jammed: (e) => (play("metal", { gain: 0.7, note: 7, pan: side(e), wet: 0.6 }), play("bell", { gain: 0.5, note: 12, wet: 0.7 })),
    floor: () => (play("impact", { gain: 0.9, rate: 0.62, wet: 0.8 }), play("break", { gain: 0.6, rate: 0.7, wet: 0.6 })),
    boss: (e) => (
      play("choir", { gain: 0.8, note: -12, wet: 0.9 }),
      play("roar", { gain: 0.6, rate: e.kind === "nova" ? 1.25 : 0.6, wait: 1.1, wet: 0.8 }),
      play("impact", { gain: 1, wait: e.star ? 0.4 : 1.2, wet: 0.7 })
    ),
    split: () => (play("roar", { gain: 0.7, rate: 1.4, wet: 0.7 }), play("break", { gain: 0.6, wet: 0.5 })),
    phase: () => (
      play("impact", { gain: 1, rate: 0.8, wet: 0.8 }),
      play("roar", { gain: 0.9, rate: 0.5, wet: 0.8 }),
      play("break", { gain: 0.7, wait: 0.1 })
    ),
    vanish: () => play("dash", { gain: 0.8, rate: 1.3, wet: 0.5 }),
    moons: () => [0, 1, 2, 3, 4, 5, 6].forEach((i) => play("mark", { gain: 0.2, note: note(i) - 12, wait: i * 0.05, wet: 0.7 })),
    collapse: () => play("breath", { gain: 1, rate: 0.32, wet: 0.6 }),
    burst: () => (play("impact", { gain: 1, rate: 0.6, wet: 0.8 }), play("beam", { gain: 0.8, rate: 0.7 })),
    sever: (e) => (
      play("break", { gain: 0.8, rate: 0.8, pan: side(e), wet: 0.6 }),
      play("slash", { gain: 0.8, rate: 0.6, wet: 0.5 }),
      play("choir", { gain: 0.45, note: -9, wet: 0.9 })
    ),
    graft: () => (
      play("roar", { gain: 0.5, rate: 1.1, wet: 0.6 }),
      play("wire", { gain: 0.5, note: -7, wet: 0.8 }),
      play("lock", { gain: 0.5, wait: 0.12 })
    ),
    dark: (e) => (
      play("breath", { gain: 0.8, rate: 0.7, wet: 0.8 }),
      play("choir", { gain: 0.35, note: -12 + e.degree * 2, wet: 0.9 }),
      play("slash", { gain: 0.5, rate: 0.7, wet: 0.5 })
    ),
    // A sky: the breath held, one stroke of a drum, then the choir of the place.
    realm: (e) => (
      play("breath", { gain: 1, rate: 0.5, wet: 0.9 }),
      play("taiko", { gain: 0.9, rate: 0.6, wet: 0.6 }),
      play("bell", { gain: 0.6, note: e.degree === 4 ? -12 : -5, wait: 0.05, wet: 1 }),
      play("choir", { gain: 0.7, note: -12, wait: 0.1, wet: 1 })
    ),
    // Each one climbs the scale: the hand hears how far the fury has gone.
    fury: (e) => (
      play("taiko", { gain: 0.55 + 0.1 * e.step, rate: 1.15 + 0.02 * Math.min(30, e.n), pan: side(e), wet: 0.3, every: 0.04 }),
      play("wire", { gain: 0.34, note: note(Math.min(15, Math.floor(e.n / 2))), pan: side(e), wet: 0.5, every: 0.04 }),
      play("slash", { gain: 0.3, rate: 1.2, pan: side(e), every: 0.06 })
    ),
    furyStep: (e) => (
      play("impact", { gain: 1, rate: 0.8 + 0.1 * e.step, wet: 0.6 }),
      play("roar", { gain: 0.6, rate: 0.8 + 0.2 * e.step, wet: 0.7 }),
      play("crash", { gain: 0.8, wet: 0.6 }),
      [0, 2, 4, 7].slice(0, e.step + 1).forEach((n, i) => play("choir", { gain: 0.5, note: note(n) - 12, wait: i * 0.03, wet: 0.9 }))
    ),
    toll: (e) => (
      play("taiko", { gain: 0.8 + 0.1 * e.step, rate: 0.55, wet: 0.5 }),
      play("impact", { gain: 0.4 + 0.15 * e.step, rate: 0.7, wet: 0.4 })
    ),
    bounty: (e) => (
      [0, 2, 4, 7, 9].slice(0, 2 + e.step).forEach((n, i) => play("bell", { gain: 0.45, note: note(n), wait: 0.5 + i * 0.09, wet: 0.9 })),
      play("taiko", { gain: 0.9, wait: 0.5, wet: 0.5 })
    ),
    sky: () => (
      play("roar", { gain: 0.6, rate: 0.5, wet: 0.9 }),
      play("taiko", { gain: 1, rate: 0.5, wait: 0.75, wet: 0.7 }),
      play("choir", { gain: 0.7, note: -15, wait: 0.85, wet: 1 })
    ),
    skyBreak: () => (play("impact", { gain: 1, rate: 0.6, wet: 0.7 }), play("bell", { gain: 0.7, note: 7, wait: 0.1, wet: 1 })),
    beatSky: () => play("taiko", { gain: 0.6, rate: 0.6, wet: 0.5 }),
    recite: () => play("bell", { gain: 0.5, note: -7, wet: 1 }),
    darkCut: (e) => play("slash", { gain: 0.3, rate: 1.3, pan: side(e), every: 0.09 }),
    warded: (e) => play("lock", { gain: 0.25, rate: 1.4, pan: side(e), every: 0.06 }),
    torn: () => play("break", { gain: 0.6, rate: 1.2, wet: 0.4 }),
    wield: (e) => play(e.star === "sol" || e.star === "algol" ? "beam" : "impact", { gain: 0.3, rate: 1.5, wet: 0.4 }),
    prick: (e) => play("slash", { gain: 0.16, rate: 1.9, pan: side(e), every: 0.2 }),
    lend: (e) =>
      e.who === "nova"
        ? play("slash", { gain: 0.9, rate: 0.6, wet: 0.5 })
        : [0, 2, 4].forEach((n, i) => play("bell", { gain: 0.35, note: note(n), wait: i * 0.05, wet: 0.8 })),
    // Each rite has its own voice: a note of the scale, and the matter it is made of.
    rite: (e) => {
      const n = Object.keys(RITES).indexOf(e.id);
      const matter = { pale: "wire", bone: "metal", red: "roar", violet: "choir", gold: "bell", jade: "beam" }[RITES[e.id].hue];
      play(matter, { gain: 0.6, note: note(n % 5) - (matter === "choir" ? 5 : 0), wet: 0.7 });
      play("bell", { gain: 0.32, note: note(2 + (n % 4)), wait: 0.04, wet: 0.8 });
      play("impact", { gain: e.set ? 0.95 : 0.6, rate: e.set ? 0.8 : 1.15, wet: 0.5 });
      if (e.set) play("taiko", { gain: 0.9, rate: 0.75, wait: 0.06, wet: 0.5 });
    },
    riteHit: (e) => (play("slash", { gain: 0.85, rate: 0.7, pan: side(e), wet: 0.5 }), play("impact", { gain: 0.8, rate: 0.9 })),
    set: (e) => play(e.on ? "lock" : "tick", { gain: 0.5, note: e.on ? 7 : 0, wet: 0.6 }),
    credit: () => play("roar", { gain: 0.4, rate: 0.8, wet: 0.6 }),
    // Embers climb the scale while they come in a row.
    ember: (e) => play("tick", { gain: 0.16, rate: 1.5 + 0.1 * Math.min(6, e.n), pan: side(e), wet: 0.1, every: 0.05 }),
    tier: (e) => (
      [0, 2, 4].slice(0, e.tier).forEach((n, i) => play("wire", { gain: 0.45, note: note(n + e.tier), wait: i * 0.05, wet: 0.6 })),
      play("taiko", { gain: 0.6 + 0.12 * e.tier, wet: 0.4 })
    ),
    // One more gesture in the account: a short string, higher each time.
    raise: (e) => play("wire", { gain: 0.26, note: note(e.times + 3), pan: 0.4, wet: 0.5, every: 0.08 }),
    cool: () => play("breath", { gain: 0.35, rate: 1.4, wet: 0.4 }),
    spoil: (e) => (
      play("metal", { gain: 0.3, note: 5, wet: 0.6 }),
      // One more bell for each step: what has grown is heard.
      Array.from({ length: e.n }, (_, i) => play("bell", { gain: 0.42, note: [7, 12, 19][i], pan: side(e), wait: i * 0.07, wet: 0.8 })),
      play("impact", { gain: 0.3 + 0.15 * e.n, rate: 1.1, wet: 0.5 })
    ),
    powder: (e) => play("impact", { gain: 0.8, rate: 0.7, pan: side(e), wet: 0.7, every: 0.2 }),
    rewind: () => play("wire", { gain: 0.3, note: 12, wet: 0.6 }),
    spill: (e) => (play("break", { gain: 0.5, rate: 1.3, wet: 0.5 }), play("metal", { gain: 0.3, note: -2 * e.lost.length, wet: 0.6 })),
    lapsed: () => play("breath", { gain: 0.4, rate: 0.8, wet: 0.7 }),
    whole: () => (
      play("taiko", { gain: 1, wet: 0.5 }),
      [0, 4, 7, 12].forEach((n, i) => play("bell", { gain: 0.5, note: 7 + n, wait: i * 0.06, wet: 0.9 })),
      play("metal", { gain: 0.5, note: -5, wet: 0.8 })
    ),
    left: (e) => play("wire", { gain: 0.3, note: e.strong ? 7 : 0, pan: side(e), wet: 0.8 }),
    clang: (e) => play("metal", { gain: 0.14, note: 4, pan: side(e), wet: 0.2, every: 0.09 }),
    gate: (e) => (play("impact", { gain: 0.7, rate: 0.7, pan: side(e), wet: 0.5 }), play("metal", { gain: 0.45, note: -12, wet: 0.7 })),
    breach: (e) => (
      play("break", { gain: 0.9, rate: 0.7, pan: side(e), wet: 0.6 }),
      play("metal", { gain: 0.7, note: -9, pan: side(e), wet: 0.7 }),
      play("impact", { gain: 0.8, rate: 0.8, wet: 0.4 })
    ),
    first: () => play("breath", { gain: 0.4, rate: 0.6, wet: 0.8 }),
    pry: (e) => (play("metal", { gain: 0.5, note: -5, pan: side(e), wet: 0.6 }), play("slash", { gain: 0.5, rate: 0.9 })),
    steal: (e) => play("tick", { gain: 0.18, rate: 0.7, pan: side(e), wet: 0.1, every: 0.05 }),
    stolen: () => play("breath", { gain: 0.5, rate: 1.5, wet: 0.5 }),
    call: (e) => play("bell", { gain: 0.5, note: -8, pan: side(e), wet: 1 }),
    raised: (e) => (play("choir", { gain: 0.5, note: -10, pan: side(e), wet: 1 }), play("breath", { gain: 0.5, rate: 0.7, wet: 0.7 })),
    // The hordes are dry and light: hundreds of them must not cover the needles.
    reap: (e) => play("break", { gain: 0.1, pan: side(e), rate: 1.5 + Math.random() * 0.7, wet: 0.1, every: 0.03 }),
    horde: () => (play("breath", { gain: 0.6, rate: 0.7, wet: 0.7 }), play("taiko", { gain: 0.7, rate: 1.2, wait: 0.1, wet: 0.5 })),
    rally: (e) => play("roar", { gain: 0.6, rate: 0.9, pan: side(e), wet: 0.7 }),
    turn: () => (
      play("impact", { gain: 1, rate: 0.6, wet: 0.9 }),
      play("choir", { gain: 0.6, note: -14, wait: 0.05, wet: 1 }),
      [0, 0.16, 0.3].forEach((wait) => play("taiko", { gain: 0.8, rate: 0.8, wait: 0.25 + wait, wet: 0.5 }))
    ),
    breath: () => (play("breath", { gain: 0.8, rate: 0.5, wet: 0.9 }), play("bell", { gain: 0.3, note: 0, wait: 0.2, wet: 1 })),
    act: (e) => play("taiko", { gain: 0.9, rate: 0.9 + 0.1 * e.act, wet: 0.5 }),
    gift: () => [0, 2, 4, 5].forEach((n, i) => play("bell", { gain: 0.35, note: note(n) + 5, wait: i * 0.06, wet: 0.9 })),
    // Two powers that answer each other: a chord, one more note when it is perfect.
    accord: (e) => (
      [0, 2, 4, 7].slice(0, e.perfect ? 4 : 3).forEach((n) => play("bell", { gain: 0.38, note: note(n), pan: side(e), wet: 0.9 })),
      play("choir", { gain: e.perfect ? 0.8 : 0.45, note: -3, wet: 1 }),
      play("impact", { gain: e.perfect ? 1 : 0.6, rate: 0.9, wet: 0.5 })
    ),
    spree: (e) => (
      [0, 1, 2, 3].slice(0, e.step + 1).forEach((n) => play("taiko", { gain: 0.9, rate: 1 + 0.12 * n, wait: n * 0.07, wet: 0.4 })),
      play("roar", { gain: 0.35 + 0.15 * e.step, rate: 1.3, wet: 0.6 })
    ),
    echo: () => (play("slash", { gain: 0.6, rate: 0.7, wet: 0.9 }), play("wire", { gain: 0.4, note: 7, wet: 0.9 })),
    bared: (e) => (play("break", { gain: 0.9, rate: 0.9, pan: side(e), wet: 0.5 }), play("metal", { gain: 0.6, note: -3, wet: 0.7 })),
    naked: () => (play("roar", { gain: 1, rate: 0.45, wet: 0.9 }), play("break", { gain: 0.8, wait: 0.1, wet: 0.6 })),
    mute: (e) => play("breath", { gain: 0.6, rate: e.on ? 0.4 : 1.2, wet: 0.9 }),
    stutter: (e) => play("breath", { gain: 0.7, rate: e.slow ? 0.45 : 1.6, wet: 0.8 }),
    crane: () => play("metal", { gain: 0.7, note: -19, wet: 0.9 }),
    lurk: (e) => play("roar", { gain: 0.35, rate: 0.55, pan: side(e), wet: 0.8 }),
    ash: (e) => play("tick", { gain: 0.2, rate: 0.5, pan: side(e), wet: 0.3, every: 0.05 }),
    light: (e) => play("bell", { gain: 0.3, note: 7, pan: side(e), wet: 0.7 }),
    learned: (e) => [0, 2, 4].forEach((n, i) => play("wire", { gain: 0.45, note: note(n + e.i), wait: i * 0.06, wet: 0.7 })),
    missed: () => play("tick", { gain: 0.3, rate: 0.6, wet: 0.4 }),
    saved: (e) => play("wire", { gain: 0.5, note: 12, pan: side(e), wet: 0.9 }),
    lost: (e) => play("choir", { gain: 0.3, note: -13, pan: side(e), wet: 0.9 }),
    tollFoe: (e) => play("bell", { gain: 0.7, note: -17, pan: side(e), wet: 0.9 }),
    thread: (e) => play("wire", { gain: 0.32, note: -5, pan: side(e), wet: 0.3 }),
    still: () => (play("breath", { gain: 0.9, rate: 0.6, wet: 0.8 }), play("bell", { gain: 0.35, note: -10, wet: 1 })),
    mirror: () => (play("choir", { gain: 0.7, note: -8, wet: 1 }), play("wire", { gain: 0.5, note: -12, wet: 0.8 })),
    cage: () => play("lock", { gain: 0.6, note: -7, wet: 0.7 }),
    scale: () => play("metal", { gain: 0.5, note: -14, wet: 0.8 }),
    regard: () => (play("choir", { gain: 0.8, note: -11, wet: 1 }), play("breath", { gain: 0.8, rate: 0.5, wet: 0.7 })),
    domainEnd: () => play("break", { gain: 0.8, wet: 0.6 }),
    over: () => (play("impact", { gain: 1, rate: 0.55, wet: 1 }), play("choir", { gain: 0.6, note: -13, wait: 0.3, wet: 1 })),
  };

  /** Sounds of the scenes before a power, then of the blow that each enemy takes. */
  const CUES = {
    heart: () => (play("heart", { gain: 1, wet: 0.3 }), play("breath", { gain: 0.5, rate: 0.4, wet: 0.9 })),
    // An eyelid that nothing can hold down any more.
    gaze: () => (
      play("choir", { gain: 0.7, note: -12, wet: 1 }),
      play("breath", { gain: 0.9, rate: 0.45, wet: 0.8 }),
      play("impact", { gain: 1, rate: 0.55, wait: 0.34, wet: 0.8 })
    ),
    wake: () => (
      play("roar", { gain: 0.9, rate: 0.45, wet: 0.9 }),
      play("choir", { gain: 0.6, note: -17, wet: 1 }),
      play("impact", { gain: 1, rate: 0.5, wait: 0.3, wet: 0.8 })
    ),
    lock: () => (play("lock", { gain: 0.7, note: -5, wet: 0.6 }), play("taiko", { gain: 0.9, rate: 0.9, wet: 0.4 })),
    rise: () => (
      play("breath", { gain: 0.9, rate: 0.6, wet: 0.7 }),
      [0, 0.15, 0.27, 0.36, 0.43].forEach((wait, i) => play("taiko", { gain: 0.5 + 0.1 * i, rate: 0.8 + 0.1 * i, wait, wet: 0.3 })),
      play("roar", { gain: 0.6, rate: 0.7, wait: 0.38, wet: 0.7 })
    ),
    // The last second of a sky, then its fall.
    hold: () => (play("riser", { gain: 0.9, rate: 1.7, wet: 0.5 }), play("heart", { gain: 1, wet: 0.3 })),
    doom: () =>
      // The blow itself, above everything else of the fight, then the long rumble.
      (
        play("impact", { gain: 1.9, rate: 0.55, wet: 0.8 }),
        play("taiko", { gain: 1.8, rate: 0.55, wet: 0.5 }),
        play("slash", { gain: 1, rate: 0.5, wet: 0.5 }),
        play("doom", { gain: 1.5, wet: 0.7 }),
        play("crash", { gain: 0.9, rate: 0.7, wet: 0.7 }),
        play("break", { gain: 0.9, rate: 0.6, wait: 0.05, wet: 0.6 }),
        [0, 7, 12].forEach((n) => play("choir", { gain: 0.6, note: n - 17, wait: 0.12, wet: 1 })),
        play("break", { gain: 0.6, rate: 0.45, wait: 0.5, wet: 0.8 })
      ),
    open: () => (play("beam", { gain: 0.7, rate: 0.6, wet: 0.5 }), play("dash", { gain: 0.7, rate: 0.6, wet: 0.5 })),
    slam: () => (
      play("impact", { gain: 1, rate: 0.6, wet: 0.8 }),
      play("taiko", { gain: 1, rate: 0.6, wet: 0.6 }),
      play("metal", { gain: 0.6, note: -12, wet: 0.8 })
    ),
    stone: () => play("break", { gain: 0.6, rate: 0.75, wet: 0.4, every: 0.04 }),
    blade: () => (
      play("slash", { gain: 0.8, rate: 1.05, wet: 0.3, every: 0.04 }),
      play("metal", { gain: 0.25, note: 2, wet: 0.5, every: 0.08 })
    ),
    stitch: () => play("wire", { gain: 0.6, note: note(Math.floor(Math.random() * 5)), wet: 0.5, every: 0.04 }),
    beam: () => play("beam", { gain: 0.6, rate: 1.2, wet: 0.4, every: 0.06 }),
    // The energy of a rite leaves the button, then lights the ship.
    comet: () => play("dash", { gain: 0.5, rate: 1.5, wet: 0.2 }),
  };

  /**
   * Sounds asked by the staging or the interface rather than by the rules.
   * @param {string} name
   */
  audio.cue = (name) => {
    if (name === "break") (play("break", { gain: 1, wet: 0.5 }), play("impact", { gain: 0.9, wet: 0.5 }));
    else if (name === "crack") (play("break", { gain: 0.7, rate: 0.8, wet: 0.6 }), play("taiko", { gain: 0.9 }));
    else if (name === "fall") (play("impact", { gain: 1, rate: 0.5, wet: 1 }), play("roar", { gain: 0.6, rate: 0.45, wet: 1 }));
    else if (name === "launch")
      (play("beam", { gain: 0.6, rate: 0.6, wait: 0.35, wet: 0.5 }),
        play("impact", { gain: 0.8, wait: 0.5, wet: 0.5 }),
        play("breath", { gain: 0.8 }));
    else if (name === "line") play("wire", { gain: 0.16, note: note(Math.floor(Math.random() * 5)) - 12, wet: 0.6 });
    else if (name === "level")
      ([0, 2, 3, 5].forEach((n, i) => play("wire", { gain: 0.5, note: note(n), wait: i * 0.07, wet: 0.7 })), play("taiko", { gain: 0.6 }));
    else if (name === "seal") (play("metal", { gain: 0.5, wet: 0.7 }), play("taiko", { gain: 0.9, wet: 0.4 }));
    else if (CUES[name]) CUES[name]();
    else play("touch", { gain: 0.5 });
  };
  return audio;
}

/**
 * Echo of a very large empty place.
 * @param {AudioContext} ctx
 */
function hall(ctx) {
  const [life, luck] = [2.6, newChance(5)];
  const buffer = ctx.createBuffer(2, Math.floor(ctx.sampleRate * life), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let y = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / data.length;
      y += (chance(luck) * 2 - 1 - y) * (0.65 - 0.5 * t);
      data[i] = y * (1 - t) ** 3.2 * Math.min(1, i / 300);
    }
  }
  return buffer;
}

export { D3, SCALE };
