/**
 * The picture itself breaks: the last image of a sky is kept, cut into pieces, and the pieces fly away over the field.
 *
 * Nothing is simulated by the graphics card. This module chooses where the pieces are and how each one moves; the ink
 * program only looks for the piece that covers each pixel, and shows the kept image on it: see INK in shaders.js.
 * Lengths are counted in heights of the screen from its middle.
 */
import { clamp, easeOut, smooth, TAU } from "./math.js";

/** Most pieces that the ink program can follow. */
export const MOST = 12;

/** Seconds that a picture takes to break and leave, and part of them during which it is only cracked. */
export const LASTS = { life: 1.35, held: 0.16 };

/**
 * Pieces spread over the screen, in two columns or more.
 * @param {number} wide width of the screen, in heights
 * @param {(a: number, b: number) => number} any
 */
const spread = (wide, any) => {
  const across = wide > 1 ? 4 : 2;
  const down = Math.floor(MOST / across);
  return Array.from({ length: across * down }, (_, i) => [
    (((i % across) + 0.5) / across - 0.5) * wide + any(0.09, -0.09),
    (Math.floor(i / across) + 0.5) / down - 0.5 + any(0.07, -0.07),
  ]);
};

/**
 * How far a piece has gone: slow for an instant, then torn away.
 * @param {number} k
 */
const gone = (k) => k ** 2.1;

/** Direction of the cut of Nova, and of the threads of Suri. */
const [BLADE, THREAD] = [1.02, 1.36];

/**
 * How each sky breaks. cut: where the pieces are. rough: how far an edge wanders. grey: part of the colour that leaves.
 * move: shift, turn and size of a piece, k going from 0 to 1 once it has come loose.
 */
const WAYS = {
  // Blocks of stone: they come loose one after the other, and fall.
  ilan: {
    cut: spread,
    rough: 0.05,
    grey: 0.85,
    move: ([x, y], i, t, luck) => {
      const k = clamp((t - 0.22 * luck - 0.12 * (y + 0.5)) / 0.66);
      return [x * 0.15 * k, -1.9 * gone(k), (luck - 0.5) * 2.2 * k, 1 + 0.12 * k];
    },
  },
  // One cut, and two halves of the world that slide along it.
  nova: {
    cut: () => [1, -1].map((s) => [-Math.sin(BLADE) * 0.25 * s, Math.cos(BLADE) * 0.25 * s]),
    rough: 0,
    grey: 0,
    move: (_, i, t) => {
      const s = i ? -1 : 1;
      const [slide, open] = [s * (0.05 * easeOut(clamp(t * 5)) + 0.9 * gone(t)), s * (0.012 * easeOut(clamp(t * 6)) + 1.05 * gone(t))];
      return [
        Math.cos(BLADE) * slide - Math.sin(BLADE) * open,
        Math.sin(BLADE) * slide + Math.cos(BLADE) * open,
        0.35 * s * gone(t),
        1 + 0.25 * gone(t),
      ];
    },
  },
  // Strips of cloth that the threads pull up and down.
  suri: {
    cut: (wide) => {
      const n = wide > 1 ? MOST : 8;
      const span = wide * Math.sin(THREAD) + Math.cos(THREAD);
      return Array.from({ length: n }, (_, i) => {
        const at = ((i + 0.5) / n - 0.5) * span;
        return [Math.sin(THREAD) * at, -Math.cos(THREAD) * at];
      });
    },
    rough: 0.018,
    grey: 0,
    move: (_, i, t, luck) => {
      const pull = (i % 2 ? 1 : -1) * (0.05 * easeOut(clamp(t * 6)) + (1.5 + luck) * gone(t));
      return [Math.cos(THREAD) * pull, Math.sin(THREAD) * pull, 0, 1];
    },
  },
  // Panes of a lantern: they open all around the light.
  watcher: {
    cut: () => Array.from({ length: 9 }, (_, i) => [Math.cos((i / 9) * TAU + 0.2) * 0.25, Math.sin((i / 9) * TAU + 0.2) * 0.25]),
    rough: 0.008,
    grey: 0,
    move: ([x, y], i, t) => {
      const far = 0.06 * easeOut(clamp(t * 6)) + 4.6 * gone(t);
      return [x * far, y * far, (i % 2 ? 0.6 : -0.6) * gone(t), 1 + 0.7 * gone(t)];
    },
  },
  // A sky that is not ours: a window that somebody has gone through.
  glass: {
    cut: spread,
    rough: 0.02,
    grey: 0,
    move: ([x, y], i, t, luck) => {
      const k = gone(clamp(t * (0.95 + 0.4 * luck)));
      return [x * 2.6 * k, y * 0.4 * k - 1.8 * k, (luck - 0.5) * 2.6 * k, 1 + (0.6 + 1.6 * luck) * k];
    },
  },
};

/**
 * Cuts the picture.
 * @param {string} kind a pilot, or glass for the sky of a star
 * @param {number} wide width of the screen, in heights
 * @param {() => number} [chance]
 */
export function breakUp(kind, wide, chance = Math.random) {
  const way = WAYS[kind];
  const any = (a, b) => b + chance() * (a - b);
  const pieces = way.cut(wide, any).slice(0, MOST);
  return { kind, t: 0, pieces, luck: pieces.map(() => chance()) };
}

/**
 * Where everything is now, as the ink program reads it. Null once every piece has left.
 * @param {ReturnType<typeof breakUp>} ruin
 * @param {number} hue colour of the light on the edges
 */
export function stateOf(ruin, hue) {
  const at = ruin.t / LASTS.life;
  if (at >= 1) return null;
  const { rough, grey, move } = WAYS[ruin.kind];
  const t = clamp((at - LASTS.held) / (1 - LASTS.held));
  const [pieces, moves] = [new Float32Array(MOST * 4), new Float32Array(MOST * 4)];
  ruin.pieces.forEach(([x, y], i) => {
    pieces.set([x, y, 0, 0], i * 4);
    // Cracked first: each piece has barely moved, and the light already comes through.
    const loose = 0.004 * smooth(0, 0.06, at);
    const [dx, dy, turn, size] = move([x, y], i, t, ruin.luck[i]);
    moves.set([dx + loose * (ruin.luck[i] - 0.5), dy + loose * 0.5, turn + loose * 2 * (ruin.luck[i] - 0.5), size], i * 4);
  });
  return { count: ruin.pieces.length, pieces, moves, rough, grey: grey * smooth(0, 0.1, at), edge: 1 - 0.5 * t, hue };
}
