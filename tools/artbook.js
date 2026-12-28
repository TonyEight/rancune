/**
 * The studio of the art book: runs in a page, sets the engine of the game in front of a subject, and takes a picture.
 *
 * Nothing here is drawn for the book alone: every body, face, sky and letter comes from the files of the game.
 */
import { AIRS, airCopy, swatch } from "../src/js/airs.js";
import { cuts } from "../src/js/cuts.js";
import { GLYPHS } from "../src/js/glyphs.js";
import { LEFT, SPOILS } from "../src/js/spoils.js";
import { createDirector, TINTS } from "../src/js/director.js";
import { createFace, LOOKS, MODEL } from "../src/js/faces.js";
import { multiply, place } from "../src/js/math.js";
import { wordmark } from "../src/js/mark.js";
import { NIGHTS } from "../src/js/nights.js";
import { HULLS, PIGMENTS } from "../src/js/pigments.js";
import { createStage, FX, HUE, restingLook } from "../src/js/render.js";
import { BACKS } from "../src/js/shots.js";
import { newWorld, step } from "../src/js/world.js";
import { brain, heroOf, nightOf } from "../tests/robot.mjs";

const canvas = document.createElement("canvas");
canvas.style.cssText = "position:fixed;left:-9999px;top:0;display:block";
document.body.append(canvas);
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const stage = createStage(canvas, bytes(window.MODELS).buffer, bytes(window.PEOPLE));

/** Takes the picture that is on the canvas. */
const keep = () => canvas.toDataURL("image/png");

/** Gives the canvas its size, in pixels of the picture. */
const size = (w, h) => {
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
};

/** Paint of the ships, with the light that burns in them. */
const SHIPS = {
  ours: { ...HULLS.ours, glow: [0.45, 1.55, 2.7], rim: [0.3, 0.62, 0.95] },
  hers: { ...HULLS.hers, glow: [3.2, 0.3, 0.16], rim: [1.1, 0.12, 0.06] },
  black: { tint: [0, 0, 0], stain: [0, 0, 0], lacquer: [0, 0, 0], cloth: [0, 0, 0], glow: [0, 0, 0], rim: [0, 0, 0] },
};

/** Tools given to the person who composes a picture. Places go from -1 to 1 on both axes. */
const tools = (look) => {
  const wide = stage.half * stage.aspect;
  const spot = (x, y, z = 0) => [x * wide, y * stage.half, z];
  const t = {
    look,
    half: stage.half,
    /** Light, sky, walls: the whole place at once. */
    air(name, { way = [-0.62, 0.66, 0.5], key = 1.06, fill = 1 } = {}) {
      look.air = airCopy(name);
      look.key = { way, light: AIRS[name].key.map((v) => v * key) };
      look.fill = { way: [-way[0], -0.2, 0.55], light: AIRS[name].fill.map((v) => v * fill + 0.1) };
    },
    back(name, seed = 0.3) {
      Object.assign(look, { back: BACKS[name], seed, focus: name === "city" ? 0 : 1 });
      if (name !== "city") ((look.city.shown = 0), (look.star.power = 0));
    },
    face(who, mood, x, y, k, { turn = 0.3, nod = 0.02, roll = 0, jaw, round, wide: broad, gaze, words, at = 0, z = 0 } = {}) {
      const f = createFace();
      f.say(who, mood, words ?? "");
      f.settle();
      f.blink = 3;
      f.next = 9;
      for (let i = 0; i < at; i++) (f.live(1 / 60, i / 60), (f.blink = 3));
      f.live(1e-3, 1);
      f.dart = gaze ?? [0, 0];
      if (jaw !== undefined) f.jaw = jaw;
      if (round !== undefined) f.round = round;
      if (broad !== undefined) f.wide = broad;
      const base = place(spot(x, y, z), [nod, turn, roll], k * stage.half);
      const pose = f.pose();
      stage.faces.push([MODEL[who] ?? who, base, { ...LOOKS[who], ...pose }]);
      if ((who === "ilan" || who === "nova") && Math.abs(turn) < 1.1) {
        const [nx, ny, nz] = pose.uNeck;
        const eye = multiply(base, multiply(place([0, -0.72, -0.16], [nx, ny, nz], 1), place([0.215, 0.74, 0.7], [0, 0, 0], 1)));
        const r = k * stage.half * 0.21;
        stage.fx.add(eye[12], eye[13], eye[14] + r, r, r * 0.8, 0, 0, FX.glow, 0, who === "ilan" ? HUE.pale : HUE.red, 0.8, 0);
      }
    },
    /** A ship of the game: same parts, same joints as in the director. */
    ship(paint, x, y, k, rot = [0, 0, 0], open = 0, horns = 0) {
      const base = place(spot(x, y), rot, k * stage.half);
      const own = SHIPS[paint];
      stage.model("hull", base, own);
      for (const e of [1, -1]) {
        for (const [px, py, lean, long] of [
          [0.78, -1.12, 0.16, 0.86],
          [0.56, 1.02, -0.1, 0.62],
        ])
          stage.model("splinter", multiply(base, place([(px + 0.12 * open) * e, py, 0.04], [0, 0, e * lean], [e * long, long, 1])), own);
        if (open) stage.model("scythe", multiply(base, place([0.13 * e, 0.25, -0.05], [0, 0, 0], [e * 0.9 * open, 0.9 * open, 0.9])), own);
        if (horns) {
          stage.model("horn", multiply(base, place([0.12 * e, 0.75, 0], [0, 0, 0], [e * 0.9, 0.9, 0.9])), own);
          stage.model("scythe", multiply(base, place([0.1 * e, -0.5, -0.1], [0, 0, -0.4 * e], [0.75 * e, 0.85, 0.8])), own);
        }
      }
    },
    body(kind, x, y, k, rot = [0.12, 0.3, 0], more = {}) {
      stage.model(kind, place(spot(x, y), rot, k * stage.half), { rim: look.air.rim, ...PIGMENTS[kind], ...more });
    },
    star(tint, x, y, k, open = 1, more = {}) {
      stage.discs.push({
        x: x * wide,
        y: y * stage.half,
        size: k * stage.half,
        look: { uTint: TINTS[tint], uOpen: open, uPupil: 0.08, uReach: 1.5, uHot: 1.25, uFade: 1, uLook: [0, -0.2], ...more },
      });
    },
  };
  return t;
};

window.studio = {
  airs: Object.fromEntries(Object.entries(AIRS).map(([k, v]) => [k, { ...v, swatch: swatch(k) }])),
  looks: LOOKS,
  pigments: PIGMENTS,
  /** What an enemy leaves: name, effect, colour and drawing. */
  spoil: (foe) => ({ ...SPOILS[LEFT[foe]], glyph: GLYPHS[LEFT[foe]] }),
  cuts,
  wordmark: () => wordmark("wordmark").outerHTML,
  /** One picture. compose receives the tools. */
  shoot(w, h, compose) {
    size(w, h);
    const look = restingLook();
    look.time = 3;
    look.city.shown = 0;
    look.star.power = 0;
    stage.aim(look.camera);
    const t = tools(look);
    compose(t);
    stage.aim(look.camera);
    stage.draw(look);
    return keep();
  },
  /** One instant of a real fight, played by a robot until the condition is true. */
  fight(w, h, fight, seed, until, more = {}) {
    size(w, h);
    const d = createDirector(stage, { calm: false, shake: 0.4 });
    const night = nightOf(fight);
    d.open(NIGHTS[night - 1].star, fight);
    const hero = { ...heroOf(night, true), ...more.hero };
    const world = newWorld({ seed, fight, night, ...more, hero });
    const play = brain(world, seed, "usual");
    const draw = stage.draw;
    let quiet = true;
    stage.draw = (look) => {
      if (!quiet) return draw(look);
      stage.models.length = stage.discs.length = stage.faces.length = 0;
      stage.fx.count = stage.signs.count = 0;
    };
    let n = 0;
    while (n++ < 9000) {
      if (d.stop <= 0) (step(world, play()), d.watch(world), (world.events.length = 0));
      const done = until(world, d);
      quiet = !done;
      d.frame(world, 1 / 60);
      if (done) break;
    }
    stage.draw = draw;
    return keep();
  },
};
