/**
 * The mark of the game: the letter "ū" of its name, turned into what the story is about.
 *
 * The letter is a hull seen from the front, the bar above it an eyelid that comes down, and between them a red
 * eye that does not close. A tear runs through the hull: it is the water that came in, and the seat that is
 * missing. The same drawing makes the title, the icon of the tab and the one of the phone.
 */

/** Drawing area: 100 by 100, the letter standing on the bottom. */
export const HULL =
  "M7 31q14 2 29-1v6l-7 3v22c0 12 8 20 21 24 13-4 21-12 21-24V39l-7-3v-6q15 3 29 1v5l-7 4v23C86 82 71 93 50 99 29 93 14 82 14 63V40l-7-4z";
/** The eyelid: a bar that sags in the middle, with a sharp end on each side. */
export const LID = "M3 7q47-7 94 0l-3 11q-22 1-30 6-14 7-28 0-8-5-30-6z";
/** The eye, partly behind the lid. */
export const EYE = "M50 26a18.5 18.5 0 0 1 18.5 18.5 18.5 18.5 0 0 1-37 0A18.5 18.5 0 0 1 50 26z";
/** The slit of the eye: closed at both ends, like a wound. */
export const SLIT = "M50 29q6 15 0 30-6-15 0-30z";
/** The tear: it leaves the eye and opens the bottom of the hull. */
export const TEAR = "M50 60q5 14 3.2 27L50 101l-3.2-14Q45 74 50 60z";
/** Ribs of the hull, cut by the burin on the side of the shadow. Too thin for a small icon. */
export const RIBS =
  "M87.0 39.4L77.0 43.9L87.8 41.7zM87.0 44.4L78.9 48.3L87.8 46.7zM87.0 49.4L76.0 54.2L87.8 51.7zM87.0 54.4L77.0 58.9L87.8 56.7zM87.0 59.4L78.9 63.3L87.8 61.7zM87.5 63.5L75.5 64.1L87.4 66.0zM87.1 68.3L76.1 67.4L86.6 70.8zM86.1 72.8L77.2 70.9L85.3 75.2zM84.5 77.0L73.3 72.4L83.3 79.2zM82.2 80.8L72.7 75.3L80.8 82.9zM79.5 84.4L72.1 79.0L77.7 86.2zM76.2 87.6L69.0 80.7L74.3 89.2zM72.5 90.5L66.4 83.6L70.4 91.9zM68.3 93.2L63.7 87.2L66.1 94.4z";

/**
 * The mark as a drawing of the page.
 * @param {string} name class of the drawing
 */
export function mark(name) {
  const make = (tag, props) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
    return el;
  };
  const svg = make("svg", { viewBox: "0 -3 100 104", class: name, "aria-hidden": "true" });
  for (const [part, d] of Object.entries({ hull: HULL, ribs: RIBS, lid: LID, eye: EYE, slit: SLIT, tear: TEAR }))
    svg.append(make("path", { class: part, d }));
  return svg;
}
