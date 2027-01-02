/**
 * The plates of the book: each night becomes a page of manga, drawn from the real instants of the player.
 *
 * While a night is played, the best strike, the star at her greatest, a face and the city are photographed without the
 * words of the screen. At dawn they are turned into ink, dots and blood, cut into panels, and kept in the browser.
 * Without storage the book simply stays a book of prose.
 */
import { h } from "./dom.js";
import { shelve, shelved, unshelve } from "./vault.js";

/** Size of a plate in pixels, and the margins around and between its panels. */
const PAGE = { width: 900, height: 1270, border: 7 };

/** Colours of a plate: the ones of the title. */
const TONE = { paper: [236, 228, 213], ink: [7, 7, 8], blood: [190, 22, 20] };

/** Panels of a page, by number of pictures: the corners of each frame, in the order they are read. */
const PANELS = {
  1: [
    [
      [30, 30],
      [870, 30],
      [870, 1240],
      [30, 1240],
    ],
  ],
  2: [
    [
      [30, 30],
      [870, 30],
      [870, 640],
      [30, 740],
    ],
    [
      [30, 768],
      [870, 668],
      [870, 1240],
      [30, 1240],
    ],
  ],
  3: [
    [
      [30, 30],
      [870, 30],
      [870, 700],
      [30, 790],
    ],
    [
      [30, 816],
      [560, 760],
      [500, 1240],
      [30, 1240],
    ],
    [
      [586, 757],
      [870, 727],
      [870, 1240],
      [526, 1240],
    ],
  ],
  4: [
    [
      [30, 30],
      [870, 30],
      [870, 470],
      [30, 560],
    ],
    [
      [30, 586],
      [870, 496],
      [870, 716],
      [30, 790],
    ],
    [
      [30, 816],
      [560, 770],
      [500, 1240],
      [30, 1240],
    ],
    [
      [586, 768],
      [870, 742],
      [870, 1240],
      [526, 1240],
    ],
  ],
};

/** What a page shows, in the order it is read: what you did, who answered, the star, the city. */
const ORDER = ["fall", "strike", "face", "star", "city"];

/** Widest side of a photograph, in pixels: enough for a whole row of a plate. */
const SHOT = 860;

/**
 * Photographs a part of the picture, in the same task as its drawing.
 * @param {HTMLCanvasElement} canvas
 * @param {[number, number]} at centre of the picture, from 0 to 1, from the top left corner
 * @param {number} wide part of the width of the screen that it covers
 * @param {number} shape width divided by height
 * @returns {string} address of the picture, or an empty text when the browser refuses
 */
export function snap(canvas, [u, v], wide, shape) {
  let [w, tall] = [canvas.width * wide, (canvas.width * wide) / shape];
  if (tall > canvas.height) [w, tall] = [canvas.height * shape, canvas.height];
  const left = Math.max(0, Math.min(canvas.width - w, u * canvas.width - w / 2));
  const top = Math.max(0, Math.min(canvas.height - tall, v * canvas.height - tall / 2));
  const out = document.createElement("canvas");
  out.width = Math.round(Math.min(SHOT, w));
  out.height = Math.round(out.width / shape);
  const c = out.getContext("2d");
  if (!c) return "";
  c.drawImage(canvas, left, top, w, tall, 0, 0, out.width, out.height);
  try {
    return out.toDataURL("image/jpeg", 0.85);
  } catch {
    return "";
  }
}

/**
 * Turns a picture in colours into ink: black, paper, dots in between, and nothing but the red keeps its colour.
 * @param {ImageData} picture changed in place
 * @param {number} [light] brightness given to the whole picture before the ink
 */
export function ink({ data, width, height }, light = 1) {
  // The middle grey of each picture is its own: a dark night and a bright sky both give black and paper.
  const count = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 16) count[Math.round(0.3 * data[i] + 0.55 * data[i + 1] + 0.15 * data[i + 2])]++;
  const level = (share) => {
    let [n, i] = [(data.length / 16) * share, 0];
    while (i < 255 && (n -= count[i]) > 0) i++;
    return i;
  };
  const [low, high] = [level(0.3), Math.max(level(0.3) + 40, level(0.93))];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const v = ((0.3 * r + 0.55 * g + 0.15 * b - low) / (high - low)) * light;
      // Dots of a screen laid at forty-five degrees, larger where it is darker.
      const dot = 0.5 + 0.25 * (Math.cos((x + y) * 1.05) + Math.cos((x - y) * 1.05));
      const lit = v > 0.72 ? 1 : v < 0.1 ? 0 : Math.max(0, Math.min(1, (v * 1.15 - dot) * 3.2 + 0.5));
      const red = r > 110 && r > 1.9 * g && r > 1.9 * b;
      const over = red ? TONE.blood : TONE.paper;
      const shown = red ? Math.max(0.35, lit) : lit;
      for (let k = 0; k < 3; k++) data[i + k] = TONE.ink[k] + (over[k] - TONE.ink[k]) * shown;
    }
}

/**
 * Loads a picture kept as an address.
 * @param {string} src
 * @returns {Promise<HTMLImageElement | null>}
 */
const loaded = (src) =>
  new Promise((done) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });

/**
 * Follows the corners of a frame.
 * @param {CanvasRenderingContext2D} c
 * @param {number[][]} corners
 */
function trace(c, corners) {
  c.beginPath();
  corners.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

/**
 * Cuts a text into lines that fit.
 * @param {CanvasRenderingContext2D} c
 * @param {string} text
 * @param {number} most width of a line, in pixels
 */
function wrap(c, text, most) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (c.measureText(longer).width > most && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

/**
 * Writes in a box: dark for whoever tells, light for whoever speaks.
 * @param {CanvasRenderingContext2D} c
 * @param {string} text
 * @param {{ x: number, y: number, most: number, size: number, right?: boolean, said?: boolean }} where
 */
function box(c, text, { x, y, most, size, right = false, said = false }) {
  c.font = said ? `600 ${size}px Barlow, sans-serif` : `800 ${size}px Lame, Shippori, serif`;
  const lines = wrap(c, text, most);
  const wide = Math.max(...lines.map((l) => c.measureText(l).width)) + size * 1.3;
  const tall = lines.length * size * 1.25 + size * 0.9;
  const left = right ? x - wide : x;
  c.fillStyle = `rgb(${(said ? TONE.paper : TONE.ink).join()})`;
  c.strokeStyle = `rgb(${TONE.ink.join()})`;
  c.lineWidth = 5;
  c.beginPath();
  if (said) c.roundRect(left, y, wide, tall, size * 0.9);
  else c.rect(left, y, wide, tall);
  c.fill();
  c.stroke();
  c.fillStyle = `rgb(${(said ? TONE.ink : TONE.paper).join()})`;
  c.textBaseline = "top";
  lines.forEach((l, i) => c.fillText(l, left + size * 0.65, y + size * 0.5 + i * size * 1.25));
}

/**
 * Draws a plate.
 * @param {{ strike?: string, face?: string, star?: string, city?: string, fall?: string }} shots pictures of the night, by panel
 * @param {{ over: string, title: string, said?: string, last?: string }} words over and title: the night, said: what the
 *   player answered, last: the last word of the page
 * @returns {Promise<string>} address of the plate, or an empty text
 */
export async function plate(shots, { over, title, said, last }) {
  const page = document.createElement("canvas");
  [page.width, page.height] = [PAGE.width, PAGE.height];
  const c = page.getContext("2d");
  if (!c) return "";
  const ids = ORDER.filter((id) => shots[id]);
  if (!ids.length) return "";
  const frames = PANELS[ids.length].map((corners, i) => [ids[i], corners]);
  c.fillStyle = `rgb(${TONE.paper.join()})`;
  c.fillRect(0, 0, page.width, page.height);
  let drawn = 0;
  for (const [id, corners] of frames) {
    const image = shots[id] && (await loaded(shots[id]));
    const [xs, ys] = [corners.map((p) => p[0]), corners.map((p) => p[1])];
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    const [w, tall] = [Math.max(...xs) - x, Math.max(...ys) - y];
    const part = document.createElement("canvas");
    [part.width, part.height] = [w, tall];
    const p = part.getContext("2d", { willReadFrequently: true });
    p.fillRect(0, 0, w, tall);
    if (image) {
      const k = Math.max(w / image.width, tall / image.height);
      p.drawImage(image, (w - image.width * k) / 2, (tall - image.height * k) / 2, image.width * k, image.height * k);
      const data = p.getImageData(0, 0, w, tall);
      ink(data, id === "fall" ? 0.7 : 1);
      p.putImageData(data, 0, 0);
      drawn++;
    }
    c.save();
    trace(c, corners);
    c.clip();
    c.drawImage(part, x, y);
    c.restore();
    trace(c, corners);
    c.lineWidth = PAGE.border;
    c.strokeStyle = `rgb(${TONE.ink.join()})`;
    c.stroke();
  }
  if (!drawn) return "";
  box(c, over, { x: 30, y: 30, most: 400, size: 24 });
  box(c, title, { x: 30, y: 82, most: 520, size: 40 });
  if (said) box(c, said, { x: 842, y: ids.length === 4 ? 628 : 560, most: 400, size: 30, right: true, said: true });
  if (last) box(c, last, { x: 870, y: 1150, most: 420, size: 28, right: true });
  try {
    return page.toDataURL("image/jpeg", 0.82);
  } catch {
    return "";
  }
}

/** Places of the pictures in the storage: those of the night in progress, then one for each plate. */
const DRAFT = "draft";
/**
 * Where a plate is kept.
 * @param {number} tale
 * @param {number | string} key
 */
const named = (tale, key) => `plate/${tale}/${key}`;

/**
 * Creates the album of the night in progress. Every writing may fail without a word: the game never waits for it.
 * @param {() => { tale: number, night: number }} now story and night in progress
 */
export function createAlbum(now) {
  let draft = { tale: 0, night: 0, best: 0, shots: {} };
  const fresh = () => {
    const { tale, night } = now();
    if (draft.tale !== tale || draft.night !== night) draft = { tale, night, best: 0, shots: {} };
    return draft;
  };
  const album = {
    /** Finds the pictures of the night again, after the page was closed. */
    async open() {
      const kept = await shelved(DRAFT);
      const { tale, night } = now();
      if (kept?.tale === tale && kept.night === night && !Object.keys(draft.shots).length) draft = kept;
    },
    /**
     * Whether a picture would be better than the one kept.
     * @param {"strike" | "face" | "star" | "city"} id
     * @param {number} [worth] only the strikes are compared
     */
    wants: (id, worth = 1) => (id === "strike" ? worth > fresh().best : !fresh().shots[id]),
    /**
     * Keeps a picture of the night.
     * @param {"strike" | "face" | "star" | "city"} id
     * @param {string} src
     * @param {number} [worth]
     */
    keep(id, src, worth = 1) {
      if (!src) return;
      const d = fresh();
      d.shots[id] = src;
      if (id === "strike") d.best = worth;
      shelve(DRAFT, d);
    },
    /**
     * Draws the plate of the night, and starts a new draft.
     * @param {{ over: string, title: string, said?: string, last?: string }} words
     */
    async close(words) {
      const { tale, night, shots } = fresh();
      draft = { tale: 0, night: 0, best: 0, shots: {} };
      const src = await plate(shots, words);
      if (src) await shelve(named(tale, night), { src, alt: `${words.over}, ${words.title}.` });
    },
    /**
     * Draws the page of a place where the night ended without the player.
     * @param {string} key
     * @param {string} fall last picture of the fight
     * @param {{ over: string, title: string, last?: string }} words
     */
    async mourn(key, fall, words) {
      const { tale } = now();
      const src = fall && (await plate({ fall }, words));
      if (src) await shelve(named(tale, key), { src, alt: `${words.title}, un lieu perdu.` });
    },
    /**
     * The plate of a night or of a lost place, or nothing.
     * @param {number} tale
     * @param {number | string} key
     */
    find: (tale, key) => (tale ? shelved(named(tale, key)) : Promise.resolve(undefined)),
    /**
     * Gives to a story reopened at a night the plates of the nights before it.
     * @param {number} from
     * @param {number} to
     * @param {number} night
     */
    async inherit(from, to, night) {
      for (let n = 1; n < night; n++) {
        const kept = await shelved(named(from, n));
        if (kept) await shelve(named(to, n), kept);
      }
    },
    /**
     * Forgets the plates of the stories that are no longer kept.
     * @param {number[]} tales
     */
    sweep: (tales) => unshelve((key) => key.startsWith("plate/") && !tales.includes(Number(key.split("/")[1]))),
  };
  return album;
}

/**
 * A plate as an element of the book.
 * @param {{ src: string, alt: string }} kept
 */
export const figure = ({ src, alt }) =>
  h("figure.plate", {}, h("img", { src, alt: `Planche : ${alt}`, width: PAGE.width, height: PAGE.height }));
