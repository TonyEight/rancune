/**
 * The way back: the button or the gesture of the phone and the escape key do what the screen offers to go back.
 *
 * Without it, the gesture of the phone left the game in the middle of a fight. One entry kept in the history of the
 * browser receives it. The home screen has nothing behind it: there, the gesture leaves the game as anywhere else.
 */
import { $ } from "./dom.js";

/** Milliseconds during which a second gesture leaves the game from a screen without a way back. */
const TWICE = 3000;

/**
 * Goes back by one step.
 * @param {() => boolean} halt pauses the fight in progress, false when there is none
 * @returns {boolean} false when the screen offers no way back
 */
export function stepBack(halt) {
  const box = [...document.querySelectorAll("dialog[open]")].at(-1);
  if (box) return (box.close(), true);
  if (halt()) return true;
  const way = $("#screen:not([hidden]) [data-back]");
  way?.click();
  return Boolean(way);
}

/**
 * Listens to the button of the phone and to the escape key.
 * @param {() => boolean} halt pauses the fight in progress, false when there is none
 * @param {(text: string) => void} notice
 */
export function createBack(halt, notice) {
  let kept = false;
  let asked = -TWICE;
  // A browser ignores an entry made before the first touch, and a page inside another one may refuse it.
  const keep = () => {
    if (kept) return;
    try {
      history.pushState({ back: true }, "");
      kept = true;
    } catch {
      removeEventListener("click", keep, true);
    }
  };
  addEventListener("click", keep, true);
  addEventListener("popstate", () => {
    if (!kept) return;
    kept = false;
    if (stepBack(halt)) return keep();
    // A dialogue or a result has no way back: one gesture made by mistake must not close the game.
    if ($("#screen").className === "title" || performance.now() - asked < TWICE) return history.back();
    asked = performance.now();
    notice("Reviens en arrière encore une fois pour quitter le jeu.");
    keep();
  });
  addEventListener("keydown", (e) => {
    // An open dialog already closes by itself with this key.
    if (e.code !== "Escape" || e.repeat || e.defaultPrevented || $("dialog[open]")) return;
    if (stepBack(halt)) e.preventDefault();
  });
}
