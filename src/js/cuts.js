/**
 * Red cuts across a picture: beams that come from outside the frame, turn at a right angle, and stop.
 * Only for screens where nothing can be shot at: in a fight, red means danger.
 */

/** A number between 0 and 1 for a rank, always the same. @param {number} n */
const draw = (n) => {
  const v = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Shapes of the cuts on a square of 100.
 * @param {number} seed changes the whole composition
 * @param {number} [n] how many
 * @returns {{ wide: boolean, d: string }[]}
 */
export function cuts(seed, n = 15) {
  return Array.from({ length: n }, (_, i) => {
    const r = (k) => draw(seed * 31 + i * 7 + k);
    const wide = i % 4 === 0;
    // Two families, almost at a right angle: the eye reads a blade that came twice.
    const a = (i % 3 ? -0.62 : 0.98) + (r(1) - 0.5) * 0.34;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let [x, y] = [r(2) * 110 - 5 - c * 40, r(3) * 110 - 5 - s * 40];
    const w = wide ? 1.1 + r(4) * 1.6 : 0.09 + r(4) * 0.16;
    const long = wide ? 60 + r(5) * 60 : 16 + r(5) * 46;
    const at = (px, py) => `${px.toFixed(1)} ${py.toFixed(1)}`;
    const beam = (x, y, c, s, l, a, b) =>
      `M${at(x - s * a, y + c * a)}L${at(x + c * l - s * b, y + s * l + c * b)}L${at(x + c * l + s * b, y + s * l - c * b)}L${at(x + s * a, y - c * a)}z`;
    let d = beam(x, y, c, s, long, w * 0.2, w);
    [x, y] = [x + c * long, y + s * long];
    if (!wide) d += beam(x, y, -s, c, 3 + r(6) * 7, w, w) + (r(7) > 0.5 ? beam(x - s * 4, y + c * 4, c, s, 5 + r(8) * 14, w, 0.02) : "");
    return { wide, d };
  });
}

/**
 * The cuts as a drawing laid over the whole screen.
 * @param {number} seed
 */
export function slashes(seed) {
  const make = (tag, props) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
    return el;
  };
  const svg = make("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "xMidYMid slice", class: "slashes", "aria-hidden": "true" });
  for (const { wide, d } of cuts(seed)) svg.append(make("path", { class: wide ? "beam" : "cut", d }));
  return svg;
}
