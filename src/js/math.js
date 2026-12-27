/** Small mathematics shared by the rules and the drawing: curves, repeatable chance, 4x4 matrices. */

/** Full turn, in radians. */
export const TAU = Math.PI * 2;

/**
 * Keeps a value between two bounds.
 * @param {number} x
 * @param {number} a
 * @param {number} b
 */
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/**
 * Goes from a to b as t goes from 0 to 1.
 * @param {number} a
 * @param {number} b
 * @param {number} t
 */
export const mix = (a, b, t) => a + (b - a) * t;

/**
 * Soft step between two bounds.
 * @param {number} a
 * @param {number} b
 * @param {number} x
 */
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Fast start, long landing: the timing of a blow.
 * @param {number} t
 */
export const easeOut = (t) => 1 - (1 - clamp(t)) ** 4;

/**
 * Slow start, violent end: the timing of a wind-up.
 * @param {number} t
 */
export const easeIn = (t) => clamp(t) ** 3;

/**
 * Goes past the target, then settles.
 * @param {number} t
 */
export const easeBack = (t) => {
  const x = clamp(t) - 1;
  return 1 + 2.7 * x ** 3 + 1.7 * x ** 2;
};

/**
 * Gets closer to a target at a pace that does not depend on the frame rate.
 * @param {number} x
 * @param {number} target
 * @param {number} speed
 * @param {number} dt
 */
export const chase = (x, target, speed, dt) => target + (x - target) * Math.exp(-speed * dt);

/**
 * Repeatable chance: the state is a plain array of four integers, saved with the game.
 * @param {number} seed
 * @returns {number[]}
 */
export function newChance(seed) {
  const state = [0x9e3779b9, 0x243f6a88, 0xb7e15162, seed | 0];
  for (let i = 0; i < 12; i++) chance(state);
  return state;
}

/**
 * Next number of a state, from 0 to 1 (sfc32).
 * @param {number[]} s
 */
export function chance(s) {
  const t = (((s[0] + s[1]) | 0) + s[3]) | 0;
  s[3] = (s[3] + 1) | 0;
  s[0] = s[1] ^ (s[1] >>> 9);
  s[1] = (s[2] + (s[2] << 3)) | 0;
  s[2] = (((s[2] << 21) | (s[2] >>> 11)) + t) | 0;
  return (t >>> 0) / 4294967296;
}

/** A matrix that changes nothing, stored by columns as WebGL reads it. */
export const identity = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/**
 * Product of two matrices.
 * @param {Float32Array} a
 * @param {Float32Array} b
 * @param {Float32Array} out
 */
export function multiply(a, b, out = new Float32Array(16)) {
  for (let c = 0; c < 16; c += 4)
    for (let r = 0; r < 4; r++) out[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3];
  return out;
}

/**
 * Perspective of a lens.
 * @param {number} fov vertical angle, in radians
 * @param {number} aspect
 * @param {number} near
 * @param {number} far
 */
export function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([
    f / aspect,
    0,
    0,
    0,
    0,
    f,
    0,
    0,
    0,
    0,
    (far + near) / (near - far),
    -1,
    0,
    0,
    (2 * far * near) / (near - far),
    0,
  ]);
}

/**
 * Places an object: size, then turn around x, y and z, then position.
 * @param {number[]} at
 * @param {number[]} turn
 * @param {number | number[]} size
 */
export function place([x, y, z = 0], [a, b, c] = [0, 0, 0], size = 1) {
  const [sx, sy, sz] = typeof size === "number" ? [size, size, size] : size;
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  // Columns of Rz * Ry * Rx.
  return new Float32Array([
    cc * cb * sx,
    sc * cb * sx,
    -sb * sx,
    0,
    (cc * sb * sa - sc * ca) * sy,
    (sc * sb * sa + cc * ca) * sy,
    cb * sa * sy,
    0,
    (cc * sb * ca + sc * sa) * sz,
    (sc * sb * ca - cc * sa) * sz,
    cb * ca * sz,
    0,
    x,
    y,
    z,
    1,
  ]);
}

/**
 * View of a camera that looks at a point.
 * @param {number[]} eye
 * @param {number[]} target
 * @param {number} roll
 */
export function lookAt(eye, target, roll = 0) {
  const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((k) => k / l);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = norm(eye.map((e, i) => e - target[i]));
  const x = norm(cross([Math.sin(roll), Math.cos(roll), 0], z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

/**
 * Where a point lands on the screen, from -1 to 1, and its depth.
 * @param {Float32Array} m
 * @param {number} x
 * @param {number} y
 * @param {number} z
 */
export function project(m, x, y, z = 0) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w];
}

/**
 * Lays a model that points up along a segment, as a bone between two joints.
 * @param {number[]} a
 * @param {number[]} b
 * @param {number} thick
 */
export function along(a, b, thick) {
  const y = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...y) || 1;
  const n = y.map((v) => v / l);
  // The side is taken in the plane of the screen, so that the model keeps facing the player.
  const s = Math.hypot(n[0], n[1]) || 1;
  const x = [n[1] / s, -n[0] / s, 0];
  const z = [x[1] * n[2] - x[2] * n[1], x[2] * n[0] - x[0] * n[2], x[0] * n[1] - x[1] * n[0]];
  return new Float32Array([
    x[0] * thick,
    x[1] * thick,
    x[2] * thick,
    0,
    y[0],
    y[1],
    y[2],
    0,
    z[0] * thick,
    z[1] * thick,
    z[2] * thick,
    0,
    ...a,
    1,
  ]);
}
