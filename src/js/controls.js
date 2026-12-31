/**
 * Thumb, mouse or keyboard, turned into the few gestures the rules know.
 *
 * Thumb: it stays down to fly, it lifts to stop time, it comes back at the right moment. The rules decide what the
 * return does: a strike with a constellation, a breakthrough without one. Flying into an enemy about to attack is
 * enough to pierce it: that gesture belongs to the rules, and is the same for every hand.
 * A thumb put back on a rite or on the eye calls it and flies from there: it neither strikes nor pierces.
 * Mouse: the ship follows it, the button held stops time, letting go strikes or pierces. Keyboard: same with space.
 * The dark power has its own button, the wheel of the mouse and the F key.
 * The right button and shift break through at once, whatever the marks: a hand is free for them there.
 */
import { clamp, mix } from "./math.js";
import { STEP } from "./world.js";

/** How much further than the thumb the ship goes. */
const REACH = 1.35;

/** Mouse: share of the distance made at each step, and longest step. */
const FOLLOW = { share: 0.62, most: 1.1 };

/** Keyboard: speed of a short press, of a long one, in units per second, and seconds to go from one to the other. */
export const PACE = { short: 4.5, long: 14, rise: 0.32 };

/**
 * Thumb on a button while time is frozen: seconds before it flies again, and pixels that say it at once.
 * A shorter touch only mixes the rite with the strike: thumb raised, time stays frozen.
 */
export const REST = { wait: 0.25, slide: 10 };

/**
 * Seconds during which a thumb that lifts still flies and fires. Raising it is an order, and going to a button is not:
 * this is the time to get there. Put back on the sky sooner, it strikes or pierces at once, as if it had waited.
 */
export const GRACE = 0.3;

/** Keys of the two rites. */
const RITE_KEYS = { Digit1: 0, Numpad1: 0, KeyE: 0, Digit2: 1, Numpad2: 1, KeyR: 1 };

/** Keys of the dark power. */
const DARK_KEYS = new Set(["KeyF", "Digit3", "Numpad3"]);

/** Keys of the breakthrough. */
const PIERCE_KEYS = new Set(["ShiftLeft", "ShiftRight"]);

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
 * @param {{ touch: number, mouse: number, keys: number }} reach sensitivity chosen for each way to play
 */
export function createControls(surface, lens, reach = { touch: 1, mouse: 1, keys: 1 }) {
  const c = {
    /** "touch", "mouse" or "keys": the last one used. */
    mode: matchMedia("(pointer: coarse)").matches ? "touch" : "mouse",
    down: false,
    /** The thumb that flies was put on a button. */
    lent: false,
    ready: false,
    press: false,
    /** A breakthrough asked for by itself. */
    pierce: false,
    /** Slot of the rite asked for, or null. */
    rite: null,
    /** The dark power asked for. Kept until time flows again: a thumb must lift to touch its button. */
    dark: false,
    drag: [0, 0],
    /** Speed of the fight, from 0.7 to 1: the keys and the mouse make up for it. */
    flow: 1,
    aim: null,
    keys: new Set(),
  };
  let finger = null;
  let trail = [];
  /** The thumb that flies was put on a button: which rite (null for the eye), since when, how far it slid. */
  let rest = null;
  /** Seconds left before a raised thumb is an order, and whether it came back to the sky before that. */
  let [late, quick] = [0, false];
  /** Buttons of the mouse that are down: the second one pressed only says so in a movement. */
  let buttons = 0;
  /** Seconds since the arrows have been held. */
  let held = 0;
  const unit = () => (2 * lens().half) / surface.clientHeight;

  /** Left: holds time. Middle: first rite. Right: breaks through. */
  const click = (e) => {
    // One bit per button, whoever was pressed first: 1, 2 and 4.
    const down = (mask, bit) => Math.floor(mask / bit) % 2 === 1;
    const [now, was] = [e.buttons, buttons];
    buttons = now;
    if (down(now, 2) && !down(was, 2)) c.pierce = true;
    if (down(now, 4) && !down(was, 4)) c.rite = 0;
    if (down(now, 1) && !down(was, 1)) [c.down, c.ready] = [true, true];
    if (down(was, 1) && !down(now, 1)) [c.press, c.down] = [c.down, false];
  };

  surface.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      c.mode = "mouse";
      if (e.button === 1) e.preventDefault();
      click(e);
      return void surface.setPointerCapture(e.pointerId);
    }
    // A thumb still on a button leaves the ship to the one that lands on the sky.
    if (finger !== null && !c.lent) return;
    // The first touch of a fight only takes the controls. Neither does a thumb strike when another one was flying.
    c.press = c.ready && (finger === null || !!rest);
    quick = c.press && late > 0;
    take(e);
  });
  /** The thumb that flies from now on. */
  const take = (e, lent = false) => {
    Object.assign(c, { mode: "touch", down: true, ready: true, lent });
    [finger, trail, rest, late] = [e.pointerId, [e.clientX, e.clientY], null, 0];
    surface.setPointerCapture(e.pointerId);
  };
  /**
   * A button of the fight is pressed. The thumb that does it flies from there, unless another one already flies.
   * @param {PointerEvent} e
   * @param {number | null} slot the rite, or null for the dark power
   */
  c.call = (e, slot) => {
    if (slot === null) c.dark = true;
    else c.rite = slot;
    if (e.pointerType === "mouse" || finger !== null) return;
    c.press = false;
    take(e, true);
    rest = { slot, t: 0, slid: 0 };
  };
  surface.addEventListener("pointermove", (e) => {
    const k = unit();
    if (e.pointerType === "mouse") {
      if (e.buttons !== buttons) click(e);
      const box = surface.getBoundingClientRect();
      const { half, aspect } = lens();
      c.last = c.aim;
      c.aim = [((e.clientX - box.left) / box.width - 0.5) * 2 * half * aspect, (0.5 - (e.clientY - box.top) / box.height) * 2 * half];
      if (c.mode === "keys" && c.last && Math.hypot(c.aim[0] - c.last[0], c.aim[1] - c.last[1]) > 0.3) c.mode = "mouse";
      return;
    }
    if (e.pointerId !== finger) return;
    const [x, y] = trail;
    c.drag[0] += (e.clientX - x) * k * REACH * reach.touch;
    c.drag[1] -= (e.clientY - y) * k * REACH * reach.touch;
    if (rest) rest.slid += Math.hypot(e.clientX - x, e.clientY - y);
    trail = [e.clientX, e.clientY];
  });
  const lift = (e) => {
    if (e.pointerType === "mouse") return click(e);
    if (e.pointerId !== finger) return;
    [finger, rest, late] = [null, null, GRACE];
    Object.assign(c, { down: false, lent: false });
  };
  surface.addEventListener("pointerup", lift);
  surface.addEventListener("pointercancel", (e) => {
    if (e.pointerType === "mouse") [buttons, c.down] = [0, false];
    else lift(e);
  });
  surface.addEventListener("wheel", (e) => (e.preventDefault(), (c.dark = true)), { passive: false });
  surface.addEventListener("contextmenu", (e) => e.preventDefault());

  addEventListener("keydown", (e) => {
    if (!c.live || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code in RITE_KEYS) return void (c.rite = RITE_KEYS[e.code]);
    if (DARK_KEYS.has(e.code)) return void (c.dark = true);
    if (PIERCE_KEYS.has(e.code)) return void (c.pierce = true);
    if (!KEYS[e.code] && e.code !== "Space") return;
    e.preventDefault();
    c.mode = "keys";
    c.ready = true;
    c.keys.add(e.code);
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

  /** Forgets what was in progress, when a fight starts or resumes. */
  c.reset = () => {
    [rest, late, quick] = [null, 0, false];
    Object.assign(c, { press: false, pierce: false, rite: null, dark: false, drag: [0, 0], ready: c.mode !== "touch" || c.down });
  };

  /** Forgets what the hand did while nobody could see the ship. The thumb that is down still flies. */
  c.settle = () => {
    [late, quick] = [0, false];
    Object.assign(c, { press: false, pierce: false, rite: null, dark: false, drag: [0, 0] });
  };

  /**
   * Gestures for one step of the rules.
   * @param {object} w
   */
  c.read = (w) => {
    // A thumb that stays on a button gives time back, and what it touched leaves alone.
    let resume = false;
    if (rest && w.mode === "held") {
      rest.t += STEP / c.flow;
      resume = rest.t >= REST.wait || rest.slid > REST.slide;
      if (resume) c.rite = rest.slot;
    }
    if (resume || w.mode !== "held") rest = null;
    const input = {
      dx: 0,
      dy: 0,
      hold: true,
      press: false,
      resume,
      pierce: c.pierce && w.mode !== "strike",
      rite: c.rite,
      dark: c.dark && (resume || w.mode === "fight"),
    };
    [c.rite, c.pierce] = [null, false];
    if (input.dark) c.dark = false;
    // During a breakthrough, the hand moves the place where the ship comes back.
    const [x, y] = w.me.leap?.home ?? [w.me.x, w.me.y];
    if (c.mode === "touch") {
      late = Math.max(0, late - STEP / c.flow);
      input.hold = !quick && (c.down || late > 0);
      [input.dx, input.dy] = c.drag;
    } else if (c.mode === "mouse") {
      input.hold = !c.down;
      // Fewer steps per second when the fight is slowed down: each one goes further, and the hand feels no difference.
      const share = 1 - (1 - Math.min(0.95, FOLLOW.share * reach.mouse)) ** (1 / c.flow);
      const most = (FOLLOW.most * reach.mouse) / c.flow;
      if (c.aim) [input.dx, input.dy] = [c.aim[0] - x, c.aim[1] - y].map((v) => clamp(v * share, -most, most));
    } else {
      input.hold = !c.keys.has("Space");
      // A short press adjusts, a long one crosses the sky.
      const way = arrows();
      held = way[0] || way[1] ? held + STEP / c.flow : 0;
      const speed = mix(PACE.short, PACE.long, clamp(held / PACE.rise)) * (reach.keys / c.flow);
      [input.dx, input.dy] = way.map((v) => v * speed * STEP);
    }
    c.drag = [0, 0];
    // Time stops first, when there are marks for it: the gesture is read at the next step.
    if (quick) return ((quick = false), input);
    // A gesture made a little too early waits for the circle to exist. During a strike it is forgotten.
    if (w.mode === "held" ? w.held.t > 0.1 : true) [input.press, c.press] = [c.press && w.mode !== "strike", false];
    return input;
  };
  return c;
}
