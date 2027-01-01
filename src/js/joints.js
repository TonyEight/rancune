/**
 * The bodies that move from the inside: where each one is hinged, and how wide it turns.
 *
 * Every point carries its share of the turn and its delay, written by tools/forge/joints.py under the same names.
 * The looks only: what is hit, in world.js, never changes.
 */

/**
 * For each body: the hinge (on the right, its mirror serves the left), the swing at rest, the swing of an attack that
 * gathers, both in radians, then the speed of the swing.
 * @type {Record<string, number[]>}
 */
export const JOINTS = {
  weaver: [0.25, 0.1, 0.17, 0.21, 3.4],
  eel: [0.24, 0.05, 0.09, 0.42, 3],
  pilgrim: [0.34, 0.5, 0.13, -0.31, 2],
  thief: [0.4, -0.2, 0.16, 0.38, 4.2],
  fry: [0, 0, 0.55, 0, 9],
  soul: [0, 0.4, 0.13, 0, 1.6],
  ferrier: [0, -0.4, 0.09, -0.17, 1.5],
  moored: [0.3, 0.4, 0.19, -0.42, 2.6],
};

/**
 * What the program that draws needs to bend a body. A body without a joint stays in one piece.
 * @param {string} name
 * @param {{ age: number, sway: number, coil: number }} look age of its swing, share of the swing at rest,
 *   and strength that it gathers
 * @returns {{ uJoint: number[], uBend: number[] }} hinge, then 1 if it has one; swing at rest, its place, and the turn held
 */
export function bend(name, { age, sway, coil }) {
  const j = JOINTS[name];
  if (!j) return { uJoint: [0, 0, 0], uBend: [0, 0, 0] };
  const [x, y, rest, push, speed] = j;
  // It holds its breath before it strikes: the stillness is part of the warning.
  const held = Math.min(1, Math.max(0, coil) * 1.4);
  return { uJoint: [x, y, 1], uBend: [rest * sway * (1 - held), (age * speed) % (2 * Math.PI), push * coil] };
}
