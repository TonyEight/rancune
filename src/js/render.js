/**
 * Draws one picture: sky and city, models, light effects, ink, then the signs.
 *
 * Nothing here knows the rules of the game. The director fills the lists (models, effects, signs) and
 * the settings of the picture (camera, star, ink), the stage draws them and forgets the lists.
 */
import { airCopy } from "./airs.js";
import { GLYPHS } from "./glyphs.js";
import { FACE, FACE_DEPTH } from "./faces.js";
import { loadPeople } from "./people.js";
import { batch, glyphTexture, loadModels, shadowTarget, noiseTexture, open, program, set, target, WHOLE } from "./gl.js";
import { BLUR, CITY, DISC, EFFECTS, GAZE, INK, MESH, REALM, SIGNS, SKY, WATER } from "./shaders.js";
import { loadTextures, MATTER } from "./textures.js";
import { POINT, towerFor, TOWERS } from "./towers.js";
import { bend } from "./joints.js";
import { chance, clamp, lookAt, multiply, newChance, perspective, place, project, TAU } from "./math.js";

/** Half width of the battlefield, in units of the world. */
export const FIELD_X = 4.8;

/** Half height of the battlefield. */
export const FIELD_Y = 8.5;

/** Codes of the light effects, in the order of the Effects program. */
export const FX = { spark: 0, smoke: 1, cut: 2, wave: 3, flame: 4, glow: 5, trail: 6, chip: 7, ink: 8, burst: 9, water: 10, mist: 11 };

/** Codes of the signs, in the order of the Signs program. */
export const SIGN = { orb: 0, needle: 1, sigil: 2, line: 3, ring: 4, danger: 5, zone: 6, arc: 7, glyph: 8 };

/** Colours of light: enemy, Algol, bone, ink, then the ones of the other stars. Gold is also the one of embers. */
export const HUE = { red: 0, pale: 1, bone: 2, ink: 3, gold: 4, violet: 5, jade: 6 };

/** Material of a model when the director does not say otherwise. */
const PLAIN = {
  tint: [0.8, 0.76, 0.68],
  stain: [0.42, 0.36, 0.34],
  cloth: [0.6, 0.55, 0.48],
  lacquer: [0.2, 0.18, 0.2],
  glow: [2.4, 0.3, 0.14],
  rim: [0.5, 0.06, 0.03],
  cut: [0, 0, 0, 99],
  flash: 0,
  stone: 0,
  burn: 0,
  ghost: 1,
  seed: 0,
  bump: 1,
  wave: 0,
  /** From -1 to 1: the body springs, or gathers. */
  coil: 0,
  age: 0,
  sway: 0,
  /** From 0 to 1: how much of its life the body has lost. */
  wear: 0,
  /** What the body is made of, or the skin it wears when it has one. */
  matter: MATTER.bone,
  skin: -1,
  /** Colour laid on a body that has its own picture, and how much of that picture turns grey. */
  dye: [1, 1, 1],
  bleach: 0,
  /** From 0 to 1: how far behind, lost in the mist. */
  fog: 0,
};

/** Settings of the picture at rest. The director changes them, the stage only reads them. */
export const restingLook = () => ({
  camera: { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0 },
  city: {
    x: 0,
    height: 58,
    pitch: 0.2,
    roll: 0,
    travel: 0,
    rise: 0,
    shown: 1,
    haze: 0.3,
    flash: [0, 0, 0],
    scars: [0, 0],
    band: [0, 0, 0, 0],
  },
  star: { x: 0, y: 0.62, size: 0.2, power: 1, open: 0, look: [0, 0], pupil: 0.1, reach: 1, hot: 1, tint: 0 },
  key: { way: [-0.62, 0.66, 0.3], light: [1.25, 1.14, 1.0] },
  fill: { way: [0.75, -0.35, 0.45], light: [0.6, 0.06, 0.03] },
  /** Colours of the sky, of the walls and of the lamps. */
  air: airCopy("dusk"),
  lamps: [],
  /** Fires of the fight that light the city: place on the field, reach in heights of the picture, strength and colour. */
  gleams: [],
  shocks: [],
  /** Hot air: place on the field, width and force. */
  heat: null,
  gain: 1,
  boil: 12,
  impact: 0,
  hold: 0,
  /** What the turn of the place does to the picture: see turmoil.js. */
  field: null,
  void: 0,
  /** Sky of a dark power: scenery, how far it has opened and from where. See heavens.js. */
  realm: null,
  /** 1 in full daylight: no more stars nor lit windows. */
  day: 0,
  /** 1: what is behind the bodies is out of focus. */
  focus: 0,
  /** 1: the scenery steps back behind what fights. */
  rear: 0,
  /** What stands behind a face: 0 for the city, or one of the backgrounds of the Sky program. */
  back: 0,
  /** From 0 to 1: moves the light on a wall, the lamps and the rain from one shot to the next. */
  seed: 0,
  bars: 0,
  wipe: 0,
  wipeWay: 0,
  hurt: 0,
  zoom: 0,
  fade: 1,
  speed: [0.5, 0.5, 0],
  shatter: [0.5, 0.5, 0],
  gaze: null,
  time: 0,
});

/** Corners of a square, for the copies of effects and signs. */
const SQUARE = [-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0];

/** From this distance, a tower is drawn without its railings, its chimneys and its masts. */
const DISTANT = 105;

/** Beyond this distance the mist hides what the water shows. */
const MIRRORED = 200;

/** Side of the picture of the shadows of one face, in points. */
const SHADE = 1024;

/** A light that sees nothing: the third face of a picture has no shadow of its own. */
const FAR = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 9, 9, 1]);

/**
 * What the light sees of a bust, without perspective.
 * @param {Float32Array} at where the bust stands
 * @param {number[]} way direction of the light, of length one
 */
function sunView(at, way) {
  const size = Math.hypot(at[0], at[1], at[2]);
  const c = [0, 1, 2].map((k) => at[12 + k] - 0.15 * at[4 + k]);
  const l = Math.hypot(way[0], way[2]) || 1;
  const x = [way[2] / l, 0, -way[0] / l];
  const y = [way[1] * x[2] - way[2] * x[1], way[2] * x[0] - way[0] * x[2], way[0] * x[1] - way[1] * x[0]];
  const m = new Float32Array(16);
  [x, y, way].forEach((axis, i) => {
    const k = (i < 2 ? 1 / 1.35 : -1 / 2.4) / size;
    axis.forEach((v, j) => (m[j * 4 + i] = v * k));
    m[12 + i] = -(axis[0] * c[0] + axis[1] * c[1] + axis[2] * c[2]) * k;
  });
  m[15] = 1;
  return m;
}

/**
 * Prepares the stage on a canvas. Returns null when the device has no WebGL 2.
 * @param {HTMLCanvasElement} canvas
 * @param {ArrayBuffer} modelData
 * @param {Uint8Array} peopleData
 * @param {ArrayBuffer} forgeData ships and limbs built in Blender
 * @param {Uint8Array} textureData
 */
export function createStage(canvas, modelData, peopleData, forgeData, textureData) {
  const gl = open(canvas);
  if (!gl) return null;
  const luck = newChance(7);
  const noise = { unit: 0, texture: noiseTexture(gl, () => chance(luck)) };
  const models = { ...loadModels(gl, modelData), ...loadModels(gl, forgeData) };
  const { skins, matters, books, hides, reliefs, walls, ready } = loadTextures(gl, textureData);
  const people = loadPeople(gl, peopleData);
  people.fasten(models.josue, "josue");
  const glyphs = { unit: 6, texture: glyphTexture(gl, Object.values(GLYPHS)) };
  const shade = { unit: 5, ...shadowTarget(gl, SHADE * 2, SHADE) };
  const make = (s) => program(gl, s.vertex, s.fragment, s.attributes);
  const [mesh, sky, city, water, disc, effects, signs, blur, ink, gaze, face, realm] = [
    MESH,
    SKY,
    CITY,
    WATER,
    DISC,
    EFFECTS,
    SIGNS,
    BLUR,
    INK,
    GAZE,
    FACE,
    REALM,
  ].map(make);
  const faceDepth = make(FACE_DEPTH);
  const empty = gl.createVertexArray();

  const towers = TOWERS.map(({ points, far }) => ({
    near: batch(gl, points, [4, 4], 160, gl.TRIANGLES, POINT),
    far: batch(gl, far, [4, 4], 400, gl.TRIANGLES, POINT),
    /** The same ones, upside down in the water. */
    mirror: batch(gl, far, [4, 4], 400, gl.TRIANGLES, POINT),
  }));
  const plan = Array.from({ length: 400 }, (_, i) => {
    const [row, col] = [Math.floor(i / 16), i % 16];
    const h = 2.5 + chance(luck) ** 2.4 * 21;
    return {
      kind: towerFor(h, chance(luck)),
      x: (col - 7.5) * 9.5 + (chance(luck) - 0.5) * 3 + (row % 2) * 3,
      z: row * 10.5 + (chance(luck) - 0.5) * 3,
      w: 3.4 + chance(luck) * 3.6,
      d: 3.4 + chance(luck) * 3.6,
      h,
      seed: chance(luck) * 0.999,
      /** Windows blown out by the fight, from 0 to 7, and the lap where it happened. */
      blown: 0,
      lap: 0,
    };
  });

  const stage = {
    gl,
    /** Effects and signs asked for the next picture. */
    fx: batch(gl, SQUARE, [3, 4, 4, 1], 3600),
    signs: batch(gl, SQUARE, [3, 4, 4, 1], 1400),
    models: [],
    /** Faces asked for the next picture: [model, matrix, look]. */
    faces: [],
    discs: [],
    quality: 1,
    /** Resolves when the pictures of Blender are on the graphics card. */
    ready,
    /** Explosions that reach the towers: [x, y, force] on the field. */
    smashes: [],
    width: 0,
    height: 0,
    aspect: 1,
    view: null,
    /** Units of the world visible from the centre to the top of the screen. */
    half: FIELD_Y,
  };

  let targets = [];
  /** The last picture that was asked to stay, for a sky that breaks: see ruin.js. */
  let kept = null;

  /** Keeps what is on the screen. */
  const keep = () => {
    gl.activeTexture(gl.TEXTURE5);
    if (!kept) {
      kept = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, kept);
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
      for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D, kept);
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, stage.width, stage.height, 0);
  };

  /** Rebuilds the drawing surfaces when the window or the quality changes. */
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(2, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(2, Math.round(canvas.clientHeight * ratio));
    // The ink is drawn at the size of the screen, up to a limit; the light can be coarser.
    const top = Math.min(1, Math.sqrt((3.4e6 * Math.min(1, stage.quality * 1.25)) / (w * h)));
    const [W, H] = [Math.round(w * top), Math.round(h * top)];
    const inner = Math.min(1, Math.sqrt(((stage.quality < 0.9 ? 1.25e6 : 1.7e6) * stage.quality) / (W * H)));
    const [sw, sh] = [Math.max(2, Math.round(W * inner)), Math.max(2, Math.round(H * inner))];
    if (W === stage.width && H === stage.height && targets[0]?.w === sw) return;
    [canvas.width, canvas.height] = [W, H];
    targets.forEach((t) => t.drop());
    targets = [target(gl, sw, sh, true, true, stage.quality < 0.7 ? 0 : 4)];
    for (const k of [4, 4, 16, 16]) targets.push(target(gl, Math.max(2, Math.ceil(sw / k)), Math.max(2, Math.ceil(sh / k))));
    Object.assign(stage, { width: W, height: H, aspect: W / H, pitch: clamp(Math.min(W / 120, H / 190), 3.6, 11) });
  }

  /** Draws the whole screen with the program in use. */
  const whole = () => {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /**
   * Softens one surface into another.
   * @param {object} from
   * @param {object} to
   * @param {number} x
   * @param {number} y
   */
  const soften = (from, to, x, y) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
    gl.viewport(0, 0, to.w, to.h);
    set(gl, blur.u, { uFrom: { unit: 1, texture: from.texture }, uStep: [x / to.w, y / to.h] });
    whole();
  };

  /**
   * Camera of the battlefield: the whole field always fits, whatever the screen.
   * @param {ReturnType<typeof restingLook>["camera"]} c
   */
  stage.aim = (c) => {
    resize();
    const fov = 0.5;
    stage.half = Math.max(FIELD_Y + 0.4, (FIELD_X + 0.1) / stage.aspect);
    const far = stage.half / Math.tan(fov / 2) / c.zoom;
    const eye = [c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * far, c.y - Math.sin(c.pitch) * far, Math.cos(c.yaw) * Math.cos(c.pitch) * far];
    stage.eye = eye;
    stage.view = multiply(perspective(fov, stage.aspect, 1, 400), lookAt(eye, [c.x, c.y, 0], c.roll));
  };

  /**
   * Point of the screen, from 0 to 1, where a point of the battlefield is seen.
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  stage.seen = (x, y, z = 0) => {
    const [a, b] = project(stage.view, x, y, z);
    return [a * 0.5 + 0.5, b * 0.5 + 0.5];
  };

  /**
   * Asks for a model in the next picture.
   * @param {string} name
   * @param {Float32Array} matrix
   * @param {Partial<typeof PLAIN>} look
   */
  stage.model = (name, matrix, look = {}) => {
    for (const piece of WHOLE[name] ?? [name]) stage.models.push([piece, matrix, look]);
  };

  /**
   * Draws a head, then what the person wears.
   * @param {object} p program
   * @param {[string, Float32Array, object]} asked
   * @param {object} more
   */
  const bust = (p, [name, matrix, pose], more) => {
    const [head, worn] = [people.heads[name], models[name]];
    set(gl, p.u, {
      uMuscles: { unit: 4, texture: people.muscles },
      uTotal: people.total,
      uModel: matrix,
      ...pose,
      ...more,
      uHead: 1,
      uScale: 1,
    });
    gl.bindVertexArray(head.vao);
    gl.drawElements(gl.TRIANGLES, head.count, gl.UNSIGNED_INT, 0);
    set(gl, p.u, { uHead: 0, uScale: worn.scale });
    gl.bindVertexArray(worn.vao);
    gl.drawElements(gl.TRIANGLES, worn.count, gl.UNSIGNED_SHORT, 0);
  };

  /**
   * The first two faces as the light sees them, side by side on one surface. Returns the point of view for each.
   * @param {number[]} way direction of the light
   */
  const cast = (way) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shade.frame);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(faceDepth.p);
    return stage.faces.slice(0, 2).map((asked, i) => {
      const uSun = sunView(asked[1], way);
      gl.viewport(i * SHADE, 0, SHADE, SHADE);
      bust(faceDepth, asked, { uView: uSun, uSun });
      return uSun;
    });
  };

  /**
   * Draws the picture and empties the lists.
   * @param {ReturnType<typeof restingLook>} look
   */
  stage.draw = (look) => {
    const { time } = look;
    const beat = Math.floor(time * look.boil);
    // A device that slows down gets the same picture with fewer readings: see adapt in main.js.
    const lite = stage.quality < 0.7 ? 1 : 0;
    const shocks = new Float32Array(12);
    look.shocks.slice(-3).forEach((s, i) => shocks.set([...stage.seen(s.x, s.y), s.radius, s.force], i * 4));
    const [main, near, near2, wide, wide2] = targets;
    const span = [stage.aspect, 1];
    const suns = stage.faces.length ? cast(unit(look.key.way)) : [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.frame);
    gl.viewport(0, 0, main.w, main.h);
    gl.depthMask(true);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    const { star, city: town, air } = look;
    const cityFov = 0.9;
    const horizon = Math.tan(town.pitch) / Math.tan(cityFov / 2);
    gl.useProgram(sky.p);
    set(gl, sky.u, {
      uNoise: noise,
      uSpan: span,
      uStar: [star.x, star.y, star.size, star.power],
      uTime: time,
      uOpen: star.open,
      uHot: star.hot,
      uLook: star.look,
      uPupil: star.pupil,
      uTint: star.tint,
      uHaze: town.haze,
      uVoid: Math.min(look.void, 1),
      uReach: star.reach,
      uHorizon: horizon,
      uTop: air.top,
      uLow: air.low,
      uCloud: air.cloud,
      uDay: look.day,
      uDrift: town.x * 0.02,
      uBack: look.back,
      uSeed: look.seed,
      uWall: air.wall,
      uLamp: air.lamp,
      uNeon: air.neon,
    });
    whole();

    gl.enable(gl.DEPTH_TEST);
    // Under the sky of a power, once it has opened, the city is not there any more.
    if (town.shown > 0.01 && look.void < 1 && !(look.realm?.open >= 1)) {
      const view = multiply(
        perspective(cityFov, stage.aspect, 1, 500),
        lookAt([town.x, town.height, 0], [town.x, town.height - Math.tan(town.pitch) * 10, -10], town.roll),
      );
      const depth = 25 * 10.5;
      gl.useProgram(city.p);
      set(gl, city.u, {
        uNoise: noise,
        uView: view,
        uTime: time,
        uHaze: town.haze,
        uTint: star.tint,
        uFar: 170,
        uHot: star.hot,
        uRise: town.rise,
        uFlash: town.flash,
        uScars: town.scars,
        uBand: town.band,
        uTop: air.top,
        uLow: air.low,
        uCloud: air.cloud,
        uWall: air.wall,
        uLamp: air.lamp,
        uNeon: air.neon,
        uKey: air.key,
        uFill: air.fill,
        uDay: look.day,
        uWalls: walls,
        uLite: lite,
        uMirror: 0,
      });
      const gleams = new Float32Array(16);
      const gleamLight = new Float32Array(12);
      // A weak machine does without.
      (lite ? [] : look.gleams.slice(0, 4)).forEach((g, i) => {
        const [gx, gy] = stage.seen(g.x, g.y);
        gleams.set([gx * stage.aspect, gy, g.reach, g.power], i * 4);
        gleamLight.set(g.light, i * 3);
      });
      gl.uniform2f(city.u.uPicture, main.w, main.h);
      const zones = new Float32Array(32);
      zones.set(town.zones ?? []);
      gl.uniform4fv(city.u.uZones, zones);
      gl.uniform4fv(city.u.uGleam, gleams);
      gl.uniform3fv(city.u.uGleamLight, gleamLight);
      const blows = stage.smashes.map(([x, y, force]) => [...stage.seen(x, y), force]);
      for (const t of plan) {
        const lap = Math.floor((t.z - town.travel) / depth);
        const z = t.z - town.travel - lap * depth;
        // Once it has gone by, a tower comes back whole: it is another one.
        if (lap !== t.lap) [t.lap, t.blown] = [lap, 0];
        for (const [bx, by, force] of blows) {
          const [a, b] = project(view, t.x, t.h * 0.7, 14 - z);
          const near = 1 - Math.hypot((a * 0.5 + 0.5 - bx) * stage.aspect, b * 0.5 + 0.5 - by) / (0.1 + 0.05 * force);
          if (near > 0 && z > 20) t.blown = Math.min(7, t.blown + Math.ceil(near * 2.5 * force));
        }
        // What stands outside the picture is not sent, and a distant tower keeps its great lines only.
        if (Math.abs(t.x - town.x) > (z + 40) * stage.aspect * 0.55 + 14) continue;
        const copy = [t.x, 0, 14 - z, t.seed + t.blown, t.w, t.h, t.d, TOWERS[t.kind].wall];
        towers[t.kind][z < DISTANT ? "near" : "far"].add(...copy);
        // A weak machine keeps a black water, without the towers in it.
        if (!lite && z < MIRRORED) towers[t.kind].mirror.add(...copy);
      }
      for (const { near, far } of towers) (near.draw(), far.draw());
      gl.uniform1f(city.u.uMirror, 1);
      for (const { mirror } of towers) mirror.draw();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(water.p);
      set(gl, water.u, {
        uNoise: noise,
        uView: view,
        uBox: [town.x, -150, 190, 170],
        uFrom: [town.x, town.height, 0],
        uTime: time,
        uTravel: town.travel,
        uLite: lite,
        uTint: star.tint,
        uHaze: town.haze,
        uFar: 170,
        uDay: look.day,
        uTop: air.top,
        uLow: air.low,
        uCloud: air.cloud,
        uLamp: air.lamp,
        uNeon: air.neon,
        uFlash: town.flash,
        uPicture: [main.w, main.h],
      });
      gl.uniform4fv(water.u.uShock, shocks);
      gl.uniform4fv(water.u.uGleam, gleams);
      gl.uniform3fv(water.u.uGleamLight, gleamLight);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (look.realm) {
      const r = look.realm;
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(realm.p);
      set(gl, realm.u, {
        uNoise: noise,
        uSpan: span,
        uAt: stage.seen(...r.at),
        uKind: r.kind,
        uDeep: r.deep,
        uOpen: r.open,
        uTime: time,
        uBeat: r.beat,
        uHue: r.hue,
      });
      whole();
      gl.enable(gl.DEPTH_TEST);
    }
    for (const d of stage.discs) {
      gl.depthMask(false);
      gl.useProgram(disc.p);
      set(gl, disc.u, {
        uNoise: noise,
        uView: stage.view,
        uTime: time,
        uBox: [d.x, d.y, d.size, 3.9],
        uReach: 1,
        uHot: 1,
        uOpen: 1,
        uLook: [0, 0],
        uPupil: 0.1,
        uTint: 0,
        uFade: 1,
        uCrack: 0,
        uBurn: 0,
        uMatters: matters,
        uCrust: MATTER.rust,
        uCrusted: 0,
        uSkinTone: [0.2, 0.17, 0.16],
        ...d.look,
      });
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
    }

    if (stage.faces.length) {
      // The mask of the skin is under one: with blending, the back of the head would show through it.
      gl.disable(gl.BLEND);
      // Depths first, then the paint of what is in front only.
      gl.useProgram(faceDepth.p);
      gl.colorMask(false, false, false, false);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(0, 8);
      for (const asked of stage.faces) bust(faceDepth, asked, { uView: stage.view, uSun: FAR });
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.colorMask(true, true, true, true);
      // Without writing depths, the card can drop a hidden point before painting it, even in a program that cuts.
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.useProgram(face.p);
      set(gl, face.u, {
        uNoise: noise,
        uMatters: matters,
        uView: stage.view,
        uTime: time,
        uEye: stage.eye,
        uKeyWay: unit(look.key.way),
        uKeyLight: look.key.light,
        uFillWay: unit(look.fill.way),
        uFillLight: look.fill.light,
        uRimLight: air.rim,
      });
      stage.faces.forEach((asked, i) => bust(face, asked, { uShade: shade, uSlot: i, uSun: suns[i] ?? FAR }));
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.enable(gl.BLEND);
    }

    // The bodies also write their shape, on the second surface.
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.useProgram(mesh.p);
    const lamps = new Float32Array(16);
    const lampLight = new Float32Array(12);
    look.lamps.slice(0, 4).forEach((l, i) => {
      lamps.set([l.x, l.y, l.z ?? 1.2, l.power], i * 4);
      lampLight.set(l.light, i * 3);
    });
    set(gl, mesh.u, {
      uNoise: noise,
      uView: stage.view,
      uTime: time,
      uEye: stage.eye,
      uKeyWay: unit(look.key.way),
      uKeyLight: look.key.light,
      uFillWay: unit(look.fill.way),
      uFillLight: look.fill.light,
      uSky: air.fill,
      uTop: air.top,
      uLow: air.low,
      uCloud: air.cloud,
      uSkins: skins,
      uHides: hides,
      uReliefs: reliefs,
      uMatters: matters,
      uLite: lite,
    });
    gl.uniform4fv(mesh.u.uLamp, lamps);
    gl.uniform3fv(mesh.u.uLampLight, lampLight);
    // Solid models first, ghosts after: they let what is behind them show through.
    for (const ghosts of [false, true]) {
      gl.depthMask(!ghosts);
      if (ghosts) {
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
        gl.blendFunc(gl.ONE, gl.ONE);
      }
      for (const [name, matrix, asked] of stage.models) {
        const m = { ...PLAIN, ...asked };
        if (m.ghost < 1 !== ghosts) continue;
        set(gl, mesh.u, {
          uModel: matrix,
          uScale: models[name].scale,
          uTint: models[name].hide < 0 ? m.tint : m.dye,
          uHide: models[name].hide,
          uBleach: m.bleach,
          uMatter: m.matter,
          uSkin: m.skin,
          uFog: m.fog,
          uStain: m.stain,
          uCloth: m.cloth,
          uLacquer: m.lacquer,
          uGlow: m.glow,
          uRim: m.rim,
          uCut: m.cut,
          uFlash: m.flash,
          uStone: m.stone,
          uBurn: m.burn,
          uGhost: m.ghost,
          uSeed: m.seed,
          uBump: m.bump,
          uWave: m.wave,
          uCoil: m.coil,
          ...bend(name, m),
          uWear: m.wear,
        });
        gl.bindVertexArray(models[name].vao);
        gl.drawElements(gl.TRIANGLES, models[name].count, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Flames lit behind a body stay behind it; sparks and cuts pass in front.
    gl.depthMask(false);
    gl.useProgram(effects.p);
    set(gl, effects.u, { uNoise: noise, uView: stage.view, uTime: time, uBeat: beat, uBooks: books, uLite: lite, uSoot: soot(air) });
    stage.fx.draw();
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    main.settle();
    gl.useProgram(blur.p);
    soften(main, near2, 1, 0);
    soften(near2, near, 0, 1);
    soften(near, wide2, 1, 0);
    soften(wide2, wide, 0, 1);
    soften(wide, wide2, 1.6, 0);
    soften(wide2, wide, 0, 1.6);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, stage.width, stage.height);
    gl.useProgram(ink.p);
    const size = [stage.width, stage.height];
    set(gl, ink.u, {
      uNoise: noise,
      uScene: { unit: 1, texture: main.texture },
      uNear: { unit: 2, texture: near.texture },
      uWide: { unit: 3, texture: wide.texture },
      uForm: { unit: 4, texture: main.form },
      uSize: size,
      uTime: time,
      uBoil: beat % 997,
      uPitch: stage.pitch,
      uGain: look.gain,
      uImpact: look.impact,
      uVoid: look.void,
      uFocus: look.focus,
      uRear: look.rear,
      uBars: look.bars,
      uWipe: look.wipe,
      uWipeWay: look.wipeWay,
      uHurt: look.hurt,
      uHold: look.hold,
      uZoom: look.zoom,
      uAspect: stage.aspect,
      uFade: look.fade,
      uSpeed: look.speed,
      uShatter: look.shatter,
    });
    gl.uniform4fv(ink.u.uShock, shocks);
    const ruin = look.ruin && kept ? look.ruin : null;
    set(gl, ink.u, { uKept: { unit: 5, texture: kept ?? noise.texture } });
    gl.uniform4f(ink.u.uRuin, ...(ruin ? [ruin.count, ruin.rough, ruin.grey, ruin.edge] : [0, 0, 0, 0]));
    if (ruin) {
      gl.uniform4fv(ink.u.uPiece, ruin.pieces);
      gl.uniform4fv(ink.u.uMove, ruin.moves);
    }
    const { field } = look;
    set(gl, ink.u, { uWalls: field?.walls ?? 0, uFlood: field?.flood ?? 0, uDark: field?.dark ?? 0 });
    if (field) {
      // The field is flat: three of its points are enough to know which one is under each pixel.
      const [[ox, oy], [ax, ay], [bx, by]] = [stage.seen(0, 0), stage.seen(1, 0), stage.seen(0, 1)];
      const [a, b, c, e] = [ax - ox, ay - oy, bx - ox, by - oy];
      const det = a * e - b * c || 1;
      gl.uniform4f(ink.u.uField, e / det, -b / det, -c / det, a / det);
      gl.uniform2f(ink.u.uFieldAt, ox, oy);
      gl.uniform4f(ink.u.uEdge, ...field.edge);
      const lights = new Float32Array(12);
      field.lights.slice(0, 3).forEach((l, i) => lights.set(l, i * 4));
      gl.uniform4fv(ink.u.uLight, lights);
    }
    const heat = look.heat && !lite ? look.heat : null;
    gl.uniform4f(ink.u.uHeat, ...(heat ? [...stage.seen(heat.x, heat.y), heat.size, heat.power] : [0, 0, 1, 0]));
    whole();

    gl.enable(gl.BLEND);
    gl.useProgram(signs.p);
    set(gl, signs.u, { uNoise: noise, uGlyphs: glyphs, uView: stage.view, uTime: time, uBeat: beat, uDay: look.day });
    stage.signs.draw();
    if (look.gaze) {
      gl.useProgram(gaze.p);
      set(gl, gaze.u, {
        uNoise: noise,
        uSize: size,
        uAspect: stage.aspect,
        uTime: time,
        uBoil: beat % 997,
        uPitch: stage.pitch,
        uOpen: 1,
        uBand: 0.17,
        uSlide: 0,
        uEyeHue: 1,
        uPossessed: 0,
        uSkin: 0.7,
        uBrow: 1,
        uTilt: 0.16,
        uPupil: 0.09,
        uScar: 0,
        uAge: 0,
        uLift: 0,
        uFlesh: [0.74, 0.5, 0.375],
        uFill: air.fill,
        ...look.gaze,
      });
      whole();
    }
    gl.disable(gl.BLEND);
    if (look.keep) keep();
    stage.models.length = 0;
    stage.faces.length = 0;
    stage.discs.length = 0;
    stage.smashes.length = 0;
    stage.pixels?.(gl);
  };

  return stage;
}

/**
 * Colour of the smoke: the light of the place, held back by the soot.
 * @param {Record<string, number[]>} air
 */
const soot = (air) => [0, 1, 2].map((k) => 0.08 + 0.3 * air.key[k] * 0.5 + 0.22 * air.cloud[k] + 0.12 * air.fill[k]);

/**
 * Same direction, length one.
 * @param {number[]} v
 */
function unit(v) {
  const l = Math.hypot(...v) || 1;
  return v.map((k) => k / l);
}

export { place, TAU };
