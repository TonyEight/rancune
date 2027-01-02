/** What the phone lets the hand feel. Events of a fight become short vibrations, never two at once. */

/**
 * Milliseconds on and off for each event, the strongest first: one step of the rules only plays one.
 * A plain shot stays silent, the ship fires ten of them per second.
 */
const PULSES = [
  ["over", [160, 60, 260]],
  ["fall", [20, 400, 300, 40, 120]],
  ["hurt", [110]],
  ["furyStep", [30, 30, 90]],
  ["giant", [60, 50, 220]],
  ["sky", [40, 60, 40, 60, 180]],
  ["realm", [30, 40, 160]],
  ["skyBreak", [20, 20, 20, 20, 140]],
  ["dark", [26, 30, 60]],
  ["beatSky", [34]],
  ["counter", [18, 28, 46]],
  ["accord", [24, 20, 60]],
  ["spree", [20, 20, 20, 20, 80]],
  ["seized", [60, 40, 60, 40, 120]],
  ["blow", [55]],
  ["turn", [90]],
  ["beam", [26]],
  ["toll", [24]],
  ["slash", [16]],
  ["pierce", [10]],
  ["swing", [7]],
];

/**
 * Vibration for what has just happened, or null.
 * @param {Array<{ type: string }>} events
 */
export function pulse(events) {
  if (!events.length) return null;
  return PULSES.find(([type]) => events.some((e) => e.type === type)) ?? null;
}

/**
 * Creates the vibrations of the game.
 * @param {{ buzz: boolean }} settings of the player, read each time
 * @param {(pattern: number[]) => unknown} [shake] what makes the device vibrate
 * @param {() => number} [now] clock, in milliseconds
 */
export function createBuzz(settings, shake = (pattern) => navigator.vibrate?.(pattern), now = () => performance.now()) {
  let [until, rank] = [0, Infinity];
  return {
    /**
     * Feels what has just happened. A weaker vibration waits for the end of a stronger one.
     * @param {{ events: Array<{ type: string }> }} w
     */
    watch(w) {
      if (!settings.buzz) return;
      const found = pulse(w.events);
      if (!found) return;
      const mine = PULSES.indexOf(found);
      if (now() < until && mine >= rank) return;
      [until, rank] = [now() + found[1].reduce((s, v) => s + v, 0) + 30, mine];
      shake(found[1]);
    },
  };
}
