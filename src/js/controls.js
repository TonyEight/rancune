/**
 * Thumb, mouse or keyboard, turned into the few gestures the rules know.
 *
 * Thumb: it stays down to fly, it lifts to stop time, it comes back at the right moment.
 * Mouse: the ship follows it, the button held stops time, letting go strikes. Keyboard: same with space.
 */
import { clamp } from "./math.js";
import { STEP } from "./world.js";

/** How much further than the thumb the ship goes. */
const REACH = 1.35;

/** Speed of a gesture, in units of the field per second, above which it is a dodge. */
const FLICK = 58;

/** Keys of the two rites. */
const RITE_KEYS = { Digit1: 0, Numpad1: 0, KeyE: 0, Digit2: 1, Numpad2: 1, KeyR: 1 };

/** Physical keys, so that arrows, WASD and ZQSD all work. */
const KEYS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, 1],
  KeyS: [0, -1],
};

/**
 * Listens to the player.
 * @param {HTMLElement} surface
 * @param {() => { half: number, aspect: number }} lens what the camera shows, in units of the field
 */
export function createControls(surface, lens) {
  const c = {
    /** "touch", "mouse" or "keys": the last one used. */
    mode: matchMedia("(pointer: coarse)").matches ? "touch" : "mouse",
    down: false,
    ready: false,
    press: false,
    flick: null,
    /** Slot of the rite asked for, or null. */
    rite: null,
    drag: [0, 0],
    aim: null,
    keys: new Set(),
  };
  let finger = null;
  let trail = [];
  const unit = () => (2 * lens().half) / surface.clientHeight;

  surface.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      c.mode = "mouse";
      if (e.button === 2) return void (c.flick = way());
      if (e.button === 1) return (e.preventDefault(), void (c.rite = 0));
      if (e.button) return;
    } else {
      if (finger !== null) return;
      c.mode = "touch";
      c.press = true;
      finger = e.pointerId;
      trail = [[e.timeStamp, e.clientX, e.clientY]];
    }
    c.down = true;
    c.ready = true;
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener("pointermove", (e) => {
    const k = unit();
    if (e.pointerType === "mouse") {
      const box = surface.getBoundingClientRect();
      const { half, aspect } = lens();
      c.last = c.aim;
      c.aim = [((e.clientX - box.left) / box.width - 0.5) * 2 * half * aspect, (0.5 - (e.clientY - box.top) / box.height) * 2 * half];
      if (c.mode === "keys" && c.last && Math.hypot(c.aim[0] - c.last[0], c.aim[1] - c.last[1]) > 0.3) c.mode = "mouse";
      return;
    }
    if (e.pointerId !== finger) return;
    const [, x, y] = trail.at(-1);
    c.drag[0] += (e.clientX - x) * k * REACH;
    c.drag[1] -= (e.clientY - y) * k * REACH;
    trail.push([e.timeStamp, e.clientX, e.clientY]);
    while (trail.length > 2 && e.timeStamp - trail[0][0] > 65) trail.shift();
    const [t0, x0, y0] = trail[0];
    const [dx, dy] = [(e.clientX - x0) * k, (y0 - e.clientY) * k];
    const far = Math.hypot(dx, dy);
    if (far > 1.5 && far / Math.max(0.016, (e.timeStamp - t0) / 1000) > FLICK) {
      c.flick = [dx, dy];
      trail = [trail.at(-1)];
    }
  });
  const lift = (e) => {
    if (e.pointerType === "mouse") {
      if (e.button) return;
      c.press = c.down;
    } else if (e.pointerId !== finger) return;
    finger = null;
    c.down = false;
  };
  surface.addEventListener("pointerup", lift);
  surface.addEventListener("pointercancel", lift);
  surface.addEventListener("contextmenu", (e) => e.preventDefault());

  addEventListener("keydown", (e) => {
    if (!c.live || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code in RITE_KEYS) return void (c.rite = RITE_KEYS[e.code]);
    if (!KEYS[e.code] && e.code !== "Space" && !e.code.startsWith("Shift")) return;
    e.preventDefault();
    c.mode = "keys";
    c.ready = true;
    c.keys.add(e.code);
    if (e.code.startsWith("Shift")) c.flick = way();
  });
  addEventListener("keyup", (e) => {
    if (e.code === "Space" && c.keys.has("Space")) c.press = true;
    c.keys.delete(e.code);
  });
  addEventListener("blur", () => c.keys.clear());

  /** Direction asked by the keys, length one at most. */
  const arrows = () => {
    let [x, y] = [0, 0];
    for (const k of c.keys) if (KEYS[k]) [x, y] = [x + KEYS[k][0], y + KEYS[k][1]];
    const l = Math.max(1, Math.hypot(x, y));
    return [x / l, y / l];
  };

  /** Direction of a dodge asked by a button: the one of the movement, or sideways. */
  const way = () => {
    if (c.mode === "keys") {
      const a = arrows();
      return a[0] || a[1] ? a : [1, 0];
    }
    const d = c.aim && c.last ? [c.aim[0] - c.last[0], c.aim[1] - c.last[1]] : [0, 0];
    return Math.hypot(...d) > 0.02 ? d : [(c.aim?.[0] ?? 1) > 0 ? -1 : 1, 0];
  };

  /** Forgets what was in progress, when a fight starts or resumes. */
  c.reset = () => {
    Object.assign(c, { press: false, flick: null, rite: null, drag: [0, 0], ready: c.mode !== "touch" || c.down });
  };

  /**
   * Gestures for one step of the rules.
   * @param {object} w
   */
  c.read = (w) => {
    const input = { dx: 0, dy: 0, hold: true, press: false, flick: null, rite: c.rite };
    c.rite = null;
    if (c.mode === "touch") {
      input.hold = c.down;
      [input.dx, input.dy] = c.drag;
    } else if (c.mode === "mouse") {
      input.hold = !c.down;
      if (c.aim) [input.dx, input.dy] = [c.aim[0] - w.me.x, c.aim[1] - w.me.y].map((v) => clamp(v * 0.42, -0.62, 0.62));
    } else {
      input.hold = !c.keys.has("Space");
      [input.dx, input.dy] = arrows().map((v) => v * 10.5 * STEP);
    }
    c.drag = [0, 0];
    if (w.mode === "held") {
      // A gesture made a little too early waits for the circle to exist.
      if (c.press && w.held.t > 0.1) [input.press, c.press] = [true, false];
    } else c.press = false;
    if (w.mode === "fight") input.flick = c.flick;
    c.flick = null;
    return input;
  };
  return c;
}
