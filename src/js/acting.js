/**
 * The actors of the dialogues in front of the camera: places the faces, the light and the scenery of a shot.
 *
 * shots.js decides what is shown, faces.js how a face moves, this file where everything stands on the screen.
 */
import { createFace, LOOKS, MODEL } from "./faces.js";
import { clamp, easeBack, easeOut, mix, multiply, place } from "./math.js";
import { PIGMENTS } from "./pigments.js";
import { FX, HUE } from "./render.js";
import { drawShip } from "./ships.js";
import { BACKS, board, cast, HEARS } from "./shots.js";

/**
 * Frames. size: height of the head against the free part of the screen. x, y: where the head goes, from -1 to 1,
 * x being the side of the person. turn, nod, roll: the camera, seen from the head. push: how the frame drifts.
 */
const FRAMING = {
  medium: { size: 0.86, x: 0.16, y: 0.12, turn: 0.42, nod: 0.03, roll: 0, push: [0.03, 0.1] },
  close: { size: 1.34, x: 0.1, y: 0.02, turn: 0.3, nod: 0.02, roll: 0.02, push: [0.05, 0] },
  eyes: { size: 2.9, x: 0.02, y: 0, turn: 0.12, nod: 0, roll: 0.05, push: [0.07, 0], on: "eyes" },
  low: { size: 1.02, x: 0.12, y: 0.16, turn: 0.4, nod: -0.36, roll: -0.05, push: [0.04, 0.1] },
  high: { size: 1, x: 0.12, y: 0, turn: 0.34, nod: 0.36, roll: 0.05, push: [-0.03, 0] },
  tilt: { size: 1.14, x: 0.08, y: 0.03, turn: 0.32, nod: 0.05, roll: 0.24, push: [0.05, 0] },
  profile: { size: 1.02, x: 0.14, y: 0.06, turn: 1.3, nod: 0, roll: 0, push: [0, 0.2] },
  back: { size: 1.06, x: 0.22, y: 0.06, turn: 2.35, nod: -0.02, roll: 0, push: [0.02, 0.12] },
  wide: { size: 0.5, x: 0.42, y: -0.28, turn: 0.62, nod: 0, roll: 0, push: [0.05, 0.05] },
  duo: { size: 0.82, x: 0.36, y: 0.06, turn: 0.62, nod: 0.02, roll: 0, push: [0.02, 0.05] },
  over: { size: 0.8, x: -0.2, y: 0.14, turn: -0.34, nod: 0.02, roll: 0, push: [0.04, 0.05] },
  witness: { size: 1.12, x: 0.2, y: 0.04, turn: 0.55, nod: 0.04, roll: 0, push: [0.05, 0] },
};

/** Direction of the main light, then its strength and the one of the light sent back. The side is mirrored. */
const LAMPS = {
  front: { way: [0.42, 0.45, 0.85], key: 1, fill: 1 },
  side: { way: [0.95, 0.35, 0.22], key: 1.08, fill: 1.1 },
  window: { way: [0.72, 0.7, 0.45], key: 1.15, fill: 0.9 },
  under: { way: [0.3, -0.8, 0.55], key: 1, fill: 1.15 },
  back: { way: [0.75, 0.55, -0.42], key: 1.2, fill: 1.5 },
};

/** Where the camera flies over the city: height, tilt of the view, side step, size and place of the star. */
const VIEWS = {
  street: { height: 9, pitch: -0.1, x: 0, star: [0.36, 0.46, 0.24] },
  roofs: { height: 26, pitch: 0.06, x: 26, star: [-0.3, 0.56, 0.18] },
  plunge: { height: 84, pitch: 0.42, x: -30, star: [0.2, 1.3, 0.14] },
  far: { height: 46, pitch: -0.02, x: 52, star: [0, 0.42, 0.34] },
};

/** How the models named by the narration are held in front of the camera: size, then resting direction. */
const HOLD = {
  bell: [1.5, [0.16, 0.3, 0.1]],
  lantern: [1.3, [0.12, 0.4, 0.06]],
  buoy: [1.6, [0.2, 0.4, 0.2]],
  quill: [1.45, [0.2, 0.5, -0.5]],
  wagon: [1.7, [0.26, 0.6, 0]],
  mask: [1.7, [0.05, 0.5, 0.08]],
  weaver: [1.25, [0.1, 0.4, 0.1]],
  palm: [1.15, [0.2, 0.5, 0.25]],
  ship: [1.2, [-0.6, 0.35, 0.3]],
  soul: [1.8, [0.1, 0.4, 0.2]],
};

/** Models whose glow belongs to nobody in particular. */
const WARM = [1.9, 1.3, 0.55];

/**
 * Creates the troupe of a stage.
 * @param {ReturnType<import("./render.js").createStage>} stage
 * @param {{ calm: boolean }} taste settings of the player
 */
export function createActing(stage, taste) {
  const troupe = {};
  /** forgotten: whose face was sold to Algol. taken: line from which a star owns an eye of Ilan and Nova. Never in the dream, at the end of the prologue. */
  const a = { shot: null, t: 0, taken: 0, owned: true, forgotten: null };
  let [lines, shots] = [null, []];

  const face = (name) => (troupe[name] ??= createFace());

  /**
   * Shows a line of a conversation, or leaves the stage with null.
   * @param {Array<[string | null, string]> | null} said
   * @param {number} i
   */
  a.play = (said, i = 0) => {
    if (!said) return void Object.assign(a, { shot: null });
    if (said !== lines) [lines, shots] = [said, board(said)];
    const shot = shots[i];
    Object.assign(a, { shot, t: 0, owned: i >= a.taken });
    if (shot.who && shot.who !== "algol") {
      face(shot.who).say(shot.who, shot.mood, said[i][1]);
      if (shot.other) face(shot.other).say(shot.other, HEARS[shot.mood] ?? "calm", "");
    } else if (shot.face) face(shot.face).say(shot.face, shot.mood, "");
    else if (shot.frame === "inside") face("ilan").say("ilan", cast(said[i - 1]?.[0]).mood === "angry" ? "hard" : "fear", "");
  };

  /**
   * One person in the picture.
   * @param {string} who
   * @param {object} f frame
   * @param {number} side
   * @param {object} free part of the screen that the words leave
   */
  const stand = (who, f, side, free, z = 0) => {
    const { t } = a;
    const still = taste.calm ? 0 : 1;
    const unit = Math.min(free.high / 0.92, free.wide / 0.74) * f.size;
    const drift = 1 + f.push[0] * still * (1 - Math.exp(-t * 0.35));
    const size = unit * drift;
    // The head, and not the shoulders, is what a frame places.
    const eyes = f.on === "eyes";
    // Seen from behind, a head leaves the middle of the picture to the other one.
    const aside = f.edge ? f.edge + (0.6 * size) / free.wide : f.x;
    const x = -side * aside * free.wide + side * f.push[1] * still * (Math.exp(-t * 0.4) - 0.5) * free.wide * 0.25;
    const head = free.y + f.y * free.high - (eyes ? 0.03 : -0.02) * size;
    // A bust ends at the chest: its cut always stays under the words.
    // Whoever speaks keeps their mouth in the picture, even when the head is too large to fit: the hair leaves first.
    const y = Math.min(eyes ? head : Math.max(head, free.low + 0.76 * size), free.low + 1.42 * size);
    const base = place([x, y, z], [f.nod, side * f.turn, side * f.roll], size);
    const actor = face(who);
    const pose = actor.pose();
    // Someone looks at whom they talk to, whatever the side of the camera.
    const toward = f.turn > 0 && f.turn < 1 ? side * -0.12 : 0;
    pose.uGaze[0] = pose.uGaze[0] * -side + toward;
    pose.uNeck[1] *= -side;
    pose.uNeck[2] *= side;
    const [, ...rest] = LOOKS[who].uMarks;
    stage.faces.push([
      MODEL[who] ?? who,
      base,
      { ...LOOKS[who], ...pose, ...(a.owned ? {} : { uMarks: [0, ...rest] }), uGone: who === a.forgotten ? 1 : 0 },
    ]);
    // The eye taken by a star keeps burning.
    if (a.owned && (who === "ilan" || who === "nova") && Math.abs(f.turn) < 1.1) {
      const [nx, ny] = pose.uNeck;
      const v = [0.215, 0.74, 0.7];
      const head3 = multiply(base, multiply(place([0, -0.72, -0.16], [nx, ny, pose.uNeck[2]], 1), place(v, [0, 0, 0], 1)));
      const hue = who === "ilan" ? HUE.pale : HUE.red;
      const r = size * (0.2 + 0.02 * Math.sin(a.t * 5));
      stage.fx.add(head3[12], head3[13], head3[14] + size * 0.3, r, r * 0.8, 0, 0, FX.glow, 0, hue, 0.75, 0);
    }
  };

  /**
   * Draws the shot and sets the picture around it.
   * @param {object} look
   * @param {number} dt
   * @param {number} time
   */
  a.frame = (look, dt, time) => {
    const s = a.shot;
    if (!s) return;
    a.t += dt;
    for (const f of Object.values(troupe)) f.live(dt, time);
    const { half, aspect } = stage;
    // What the sheet of words leaves free: the top of the screen.
    const cut = a.sheet ?? 0.42;
    const free = { wide: half * aspect, high: half * (1 - cut), low: half * (2 * cut - 1), y: half * cut };
    if (aspect > 1) free.wide = Math.min(free.wide, free.high * 1.5);
    const { t } = a;
    const inside = s.frame === "inside";
    const lamp = LAMPS[s.light];
    const side = s.side || 1;
    const f = FRAMING[inside ? "eyes" : s.frame];
    const air = look.air;

    if (s.who && s.who !== "algol") {
      if (s.frame === "duo") {
        const tall = aspect < 1 ? 0.8 : 1;
        stand(s.who, { ...f, size: f.size * tall }, side, free);
        stand(s.other, { ...f, size: 0.62 * tall, x: 0.56, y: -0.06, turn: 0.78 }, -side, free, -5);
      } else if (s.frame === "over") {
        stand(s.who, f, -side, free);
        stand(s.other, { ...f, size: 1.12, edge: 0.5, y: -0.2, turn: 2.7, push: [0.02, 0] }, side, free, 4);
      } else stand(s.who, f, side, free);
    } else if (s.frame === "witness") stand(s.face, f, side, free);
    else if (inside) stand("ilan", { ...f, size: 2.4 }, 1, free);
    else if (s.who === "algol") {
      const iris = s.frame === "iris";
      const blink = (t + 1) % 4.4 < 0.2 ? Math.abs(((t + 1) % 4.4) - 0.1) / 0.1 : 1;
      const size =
        Math.min(free.high, free.wide) * { star: 0.62, iris: 1.75, above: 0.36 }[s.frame] * (1 + 0.012 * Math.sin(t * 1.3) + 0.01 * t);
      stage.discs.push({
        x: s.frame === "above" ? free.wide * 0.4 : 0,
        y: free.y + (s.frame === "above" ? free.high * 0.42 : 0),
        size,
        look: {
          uTint: 1,
          uOpen: blink * easeBack(clamp((t - 0.05) / 0.4)),
          uPupil: 0.09 + 0.03 * Math.sin(t * 0.9),
          uReach: 1.3,
          uHot: 1.1,
          uFade: clamp(t * 5),
          uLook: [Math.sin(t * 0.4) * 0.3, s.frame === "above" ? -0.6 : -0.25],
        },
      });
    } else if (s.frame === "thing") {
      const [k, rest] = HOLD[s.thing];
      const unit = Math.min(free.high, free.wide) * 0.3 * k;
      const pigment = PIGMENTS[s.thing] ?? {};
      const spot = [
        [free.wide * 0.05 * Math.sin(t * 0.3), free.y + Math.sin(t * 0.8) * 0.1, 0],
        [rest[0], rest[1] + t * 0.16, rest[2] + Math.sin(t * 0.5) * 0.05],
        unit * (0.96 + 0.04 * easeOut(t)),
      ];
      if (s.thing === "ship") drawShip(stage, "ilan", ...spot, { glow: [0.45, 1.55, 2.7], rim: [0.3, 0.62, 0.95] }, { time: t });
      else
        stage.model(s.thing, place(...spot), {
          glow: WARM,
          rim: air.rim.map((v) => v * 0.7),
          seed: 0.4,
          ...pigment,
          // A soul is light all through: seen from so near, it would leave a white hole.
          ...(s.thing === "soul" ? { glow: [0.16, 0.2, 0.26] } : {}),
        });
    }

    // Light: the air of the place, seen from the side that the frame asks for.
    const person = f && (s.who || s.face || inside);
    if (person) {
      const under = (inside ? "ilan" : (s.face ?? s.who)) && s.frame === "over" ? -side : side;
      look.key.way = [lamp.way[0] * -under, lamp.way[1], lamp.way[2]];
      look.fill.way = [0.7 * under, -0.2, 0.55];
      // The daylight of a face never falls below what the eye needs to read it.
      look.key.light = air.key.map((v) => v * lamp.key * 1.06);
      look.fill.light = air.fill.map((v) => v * lamp.fill + 0.1);
      if (inside) look.fill.light = [0.35, 0.65, 1];
    } else look.key.way = [-0.55, 0.6, 0.55];
    look.focus = person || s.frame === "thing" ? 1 : 0;
    look.back = BACKS[taste.calm && s.back === "burst" ? "window" : s.back] ?? 0;
    look.seed = (s.seed % 97) / 97;
    look.city.shown = look.back || (person && ["eyes"].includes(f.on)) ? 0 : 1;
    const view = VIEWS[s.view];
    const settle = taste.calm ? 0 : Math.min(t, 14);
    Object.assign(look.city, {
      height: view.height + settle * (s.view === "street" ? 0.35 : -0.3),
      pitch: view.pitch + settle * 0.002,
      x: view.x + settle * 0.5 * side,
      roll: 0,
    });
    const [sx, sy, sr] = view.star;
    const beside = person ? side : 1;
    Object.assign(look.star, {
      x: sx * beside * Math.min(aspect, 1.3),
      y: mix(sy, 0.62, person ? 0.4 : 0),
      size: sr,
      power: look.back || s.who === "algol" ? 0 : 1,
    });
  };

  return a;
}
