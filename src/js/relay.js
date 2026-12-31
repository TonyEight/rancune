/**
 * Hands what has just happened in a fight to those who show it.
 *
 * A listener that breaks must cost one sound or one picture, never the fight: the events used to stay in the list when
 * it did, and the same blow was then shown again and again, for ever.
 */

/**
 * Lets each listener follow the events of one step, then forgets them, whatever happens.
 * @param {object} w the fight
 * @param {Array<(w: object) => void>} listeners
 * @returns {{ type: string } | undefined} the event that ends the fight, if there is one
 */
export function relay(w, listeners) {
  const over = w.events.find((e) => e.type === "won" || e.type === "over");
  for (const listen of listeners)
    try {
      listen(w);
    } catch (error) {
      console.error(error);
    }
  w.events.length = 0;
  return over;
}
