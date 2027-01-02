/**
 * The studio of the art book: runs in a page, sets the engine of the game in front of a subject, and takes a picture.
 *
 * Nothing here is drawn for the book alone: every body, face, sky and letter comes from the files of the game.
 */
import { seaOf } from "../src/js/crossing.js";
import { AIRS, airCopy, swatch } from "../src/js/airs.js";
import { cuts } from "../src/js/cuts.js";
import { GLYPHS } from "../src/js/glyphs.js";
import { LEFT, SPOILS } from "../src/js/spoils.js";
import { createDirector, TINTS } from "../src/js/director.js";
import { createFace, LOOKS, MODEL } from "../src/js/faces.js";
import { multiply, place } from "../src/js/math.js";
import { wordmark } from "../src/js/mark.js";
import { NIGHTS } from "../src/js/nights.js";
import { PIGMENTS } from "../src/js/pigments.js";
import { createStage, FX, HUE, restingLook } from "../src/js/render.js";
import { drawShip } from "../src/js/ships.js";
import { BACKS } from "../src/js/shots.js";
import { newWorld, step } from "../src/js/world.js";
import { brain, heroOf, nightOf } from "../tests/robot.mjs";

const canvas = document.createElement("canvas");
canvas.style.cssText = "position:fixed;left:-9999px;top:0;display:block";
document.body.append(canvas);
const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const stage = createStage(canvas, bytes(window.MODELS).buffer, bytes(window.PEOPLE), bytes(window.FORGE).buffer, bytes(window.TEXTURES));

/** Takes the picture that is on the canvas. */
const keep = () => canvas.toDataURL("image/png");

/** Gives the canvas its size, in pixels of the picture. */
const size = (w, h) => {
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
};

/** Light that burns in each ship. */
const SHIPS = {
  ilan: { glow: [0.45, 1.55, 2.7], rim: [0.3, 0.62, 0.95] },
  nova: { glow: [3.2, 0.3, 0.16], rim: [1.1, 0.12, 0.06] },
  suri: { glow: [2.6, 2.2, 1.5], rim: [0.6, 0.55, 0.42] },
  watcher: { glow: [1.6, 1.5, 1.3], rim: [0.5, 0.48, 0.42] },
};

/** Nothing but the shape. */
const BLACK = { dye: [0, 0, 0], glow: [0, 0, 0], rim: [0, 0, 0], ghost: 1 };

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
    face(who, mood, x, y, k, { turn = 0.3, nod = 0.02, roll = 0, jaw, round, wide: broad, gaze, words, at = 0, z = 0, gone = 0 } = {}) {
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
      stage.faces.push([MODEL[who] ?? who, base, { ...LOOKS[who], ...pose, uGone: gone }]);
      if ((who === "ilan" || who === "nova") && Math.abs(turn) < 1.1) {
        const [nx, ny, nz] = pose.uNeck;
        const eye = multiply(base, multiply(place([0, -0.72, -0.16], [nx, ny, nz], 1), place([0.215, 0.74, 0.7], [0, 0, 0], 1)));
        const r = k * stage.half * 0.21;
        stage.fx.add(eye[12], eye[13], eye[14] + r, r, r * 0.8, 0, 0, FX.glow, 0, who === "ilan" ? HUE.pale : HUE.red, 0.8, 0);
      }
    },
    /** A ship of the game, as the director draws it: its form, and what the player has done to it. */
    ship(who, x, y, k, rot = [0, 0, 0], { black = false, ...state } = {}) {
      drawShip(stage, who, spot(x, y), rot, k * stage.half, black ? BLACK : SHIPS[who], state);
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
  ready: stage.ready,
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
  /**
   * Five moments of a crossing: the departure, the attack that takes aim, somebody in the water, the lines that stop the
   * shots, the last stretch.
   * @param {number} w
   * @param {number} h
   */
  crossing(w, h) {
    const ids = ["talia", "mireille", "marguerite", "firmin", "jumelles", "rene", "octave", "blanche"];
    const night = (leg, n) => ({
      ...{ seed: 21, pool: 30, pilot: "ilan", level: "fair", leg, worn: ["crown", "palm"], set: [], lives: null, grip: 20, charge: 70 },
      aboard: ids.slice(0, n).map((id) => ({ id, rode: 0, told: false })),
      claim: null,
    });
    // The ship never hides the ferry.
    const beside = (world) => Math.abs(world.me.x - world.boat.x) > 1.7;
    // Without a strike, the ferry and the sky stay in sight.
    const at = (leg, n, when) =>
      window.studio.fight(
        w * 2,
        h * 2,
        "cranes",
        5,
        (world, d) => {
          Object.assign(world, { charge: 0, grip: 0 });
          world.me.lives = 4;
          return world.mode === "fight" && d.stop <= 0 && !d.busy && beside(world) && when(world);
        },
        { run: night(leg, n) },
      );
    let fenced = 0;
    const near = (world) => world.foes.filter((f) => !f.away && f.y < 8);
    return [
      ["Le départ", at(1, 4, (world) => world.t > 3)],
      ["Quelqu'un vise le bac", at(3, 5, (world) => world.t > 9 && world.boat.raid?.t > 1.6)],
      ["À l'eau", at(3, 5, (world) => world.boat.swimmers.some((s) => s.t > 0.2))],
      [
        "Tes traits arrêtent les tirs",
        at(3, 5, (world) => {
          if (!fenced && world.t > 9 && near(world).length > 4) {
            fenced = 1;
            const corners = near(world).slice(0, 4);
            world.boat.fence = { points: [...corners.map((f) => [f.x, f.y]), [world.boat.x, world.boat.y]], t: 2 };
            return false;
          }
          return fenced && ++fenced > 3;
        }),
      ],
      [
        "La cinquième rade",
        at(5, 8, (world) => world.t > 9 && near(world).length > 5 && world.boat.raid?.t > 1 && !world.foes.some((f) => f.y < 1)),
      ],
    ];
  },

  /**
   * The sky of a pilot that falls, a number of seconds after the picture has cracked.
   * @param {number} w
   * @param {number} h
   * @param {string} pilot
   * @param {number} at
   */
  fall(w, h, pilot, at) {
    let struck = false;
    const until = (world, d) => {
      const r = world.realm;
      if (r && !struck && r.t > 1.5 && !d.busy && world.mode === "fight" && world.foes.length > 1) {
        struck = true;
        Object.assign(r, { n: 44, step: 3, t: r.last });
      }
      return struck && d.ruin && !d.ruin.fresh && d.ruin.t > at;
    };
    return window.studio.fight(w, h, "market", 4, until, { pilot, dark: 4, lives: 9 });
  },

  /** One instant of a real fight, played by a robot until the condition is true. dark: degree of the power called after a while. */
  fight(w, h, fight, seed, until, { dark = 0, ...more } = {}) {
    size(w, h);
    const d = createDirector(stage, { calm: false, shake: 0.4 });
    const night = nightOf(fight);
    d.open(NIGHTS[night - 1].star, fight);
    const hero = { ...heroOf(night, true), ...more.hero };
    const world = more.run
      ? seaOf(more.run, { settings: { fine: {} } })
      : newWorld({ seed, fight, night, ...(dark && { depth: dark }), ...more, hero });
    if (more.run) d.open(NIGHTS[Number(world.crossing.place[0]) - 1].star, world.fight);
    const play = brain(world, seed, "usual");
    const draw = stage.draw;
    let quiet = true;
    stage.draw = (look) => {
      // The picture that a falling sky will break must exist.
      if (!quiet || look.keep) return draw(look);
      stage.models.length = stage.discs.length = stage.faces.length = 0;
      stage.fx.count = stage.signs.count = 0;
    };
    let n = 0;
    while (n++ < 16000) {
      const call = dark && world.t > 9 && !world.tally.dark && world.foes.length > 4;
      if (call) world.grip = 95;
      else if (dark && !world.tally.dark) world.grip = 0;
      if (d.stop <= 0 && !d.busy) (step(world, { ...play(), ...(call && { dark: true }) }), d.watch(world), (world.events.length = 0));
      const done = until(world, d);
      quiet = !done;
      d.frame(world, 1 / 60);
      if (done) break;
    }
    stage.draw = draw;
    return keep();
  },
};
