/**
 * The name of the game and its mark: the letter "ū", turned into what the story is about.
 *
 * The letter is a hull seen from the front, the bar above it an eyelid that comes down, and between them a red
 * eye that does not close. The letters go from ink to blood, as a blade that has been put away too early. The same
 * drawing makes the title, the icon of the tab and the one of the phone.
 */
import { CUTS, HULL, LETTERS, LID, NAME } from "./lettering.js";

export { HULL, LID };
/** The eye, partly behind the lid. */
export const EYE = "M37.5 21C50 27 57 38 57 50S50 74 37.5 82C25 74 18 62 18 50S25 27 37.5 21z";
/** The slit of the eye: closed at both ends, like a wound. */
export const SLIT = "M37.5 25q7.5 25 0 53-7.5-28 0-53z";
/** Fibres of the iris, cut one by one. */
export const FIBRES = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2 + 0.14;
  const at = (r, t) => `${(37.5 + Math.cos(t) * r).toFixed(1)} ${(50 + Math.sin(t) * r * 1.2).toFixed(1)}`;
  return `M${at(18 + (i % 3) * 1.5, a - 0.05)}L${at(9 + (i % 4) * 1.6, a)}L${at(18 + (i % 3) * 1.5, a + 0.05)}z`;
}).join("");
/** The light the eye catches. */
export const SPARK = "M29 37l5-4-1 7-5 3z";

/**
 * The parts of the mark, from the back to the front.
 * @returns {[string, string][]} class and shape of each
 */
export const parts = () => [
  ["eye", EYE],
  ["fibres", FIBRES],
  ["slit", SLIT],
  ["spark", SPARK],
  ["letter", HULL + LID],
];

/**
 * An element of a drawing.
 * @param {string} tag
 * @param {Record<string, string | number>} props
 * @param {...Node} inside
 */
const make = (tag, props, ...inside) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...inside);
  return el;
};

/**
 * The mark as the button of the dark power: the same eye, under an eyelid of ink that the page raises with the hold.
 * What moves is named: "lid" comes down over the eye, "shut" is the ink behind it, "iris" lights when a power answers.
 */
export function awake() {
  const shown = make("clipPath", { id: "socket" }, make("path", { d: EYE }));
  // A little larger than in the title: on a button, the eye is what has to be seen.
  const eye = make("g", { "clip-path": "url(#socket)", transform: "translate(37.5 50) scale(1.32) translate(-37.5 -50)" });
  eye.append(
    ...parts()
      .slice(0, -1)
      .map(([part, d]) => make("path", { class: part, d })),
  );
  // Longer than the eye: its lower edge is the one of the lid.
  eye.append(make("path", { class: "rim", d: EYE }), make("path", { class: "shut", d: "M10-70H65V18C54 25 47 28 37.5 28S21 25 10 18z" }));
  return make(
    "svg",
    { viewBox: "-6 -22 94 134", "aria-hidden": "true" },
    make("defs", {}, shown),
    make("path", { class: "hull", d: HULL }),
    eye,
    make("path", { class: "lid", d: LID }),
  );
}

/**
 * The whole name as a drawing of the page. Every letter wears two borders, bone then ink, and bleeds downwards. Short cuts
 * light its head, a hard shadow of blood stands behind it, and the eye is larger than its hull.
 * @param {string} name class of the drawing
 */
export function wordmark(name) {
  const letters = (kind) => [
    make("path", { class: kind, d: LETTERS }),
    make("path", { class: kind, d: HULL + LID, transform: `translate(${NAME.mark} 0)` }),
  ];
  const blood = make(
    "linearGradient",
    { id: "blood", gradientUnits: "userSpaceOnUse", x1: 0, y1: 18, x2: 0, y2: 118 },
    make("stop", { offset: 0, class: "ink" }),
    make("stop", { offset: 0.42, class: "dark" }),
    make("stop", { offset: 1, class: "red" }),
  );
  const eye = make("g", { transform: `translate(${NAME.mark + 37.5} 50) scale(1.16) translate(-37.5 -50)` });
  for (const [part, d] of parts().slice(0, -1)) eye.append(make("path", { class: part, d }));
  return make(
    "svg",
    { viewBox: `-22 -50 ${NAME.wide + 42} 220`, class: name, "aria-hidden": "true" },
    make("defs", {}, blood),
    make("g", { class: "echo", transform: "translate(7 8)" }, ...letters("far")),
    ...letters("far"),
    eye,
    ...letters("near"),
    ...letters("face"),
    make("path", { class: "cuts", d: CUTS }),
  );
}
