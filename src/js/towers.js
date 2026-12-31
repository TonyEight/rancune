/**
 * Buildings of the drowned city: eight silhouettes made of a few solids. Their walls and roofs are the pictures that
 * tools/forge/city.py takes of real façades built in Blender.
 *
 * One building serves many times, narrow or wide, low or tall. A point is therefore a share of the building plus a
 * length that never stretches: a water tank keeps its shape on a tower three times taller.
 */
import { WALL } from "./textures.js";

/** What a face is made of: the wall of its building, plain matters, or a lamp. */
const [FACE, METAL, PLAIN, LAMP] = [0, 1, 2, 3];

/**
 * A place along one axis: a share of the building, then a length.
 * @typedef {[number, number]} Place
 */

/** Gathers the triangles of one building. */
function builder() {
  const out = [];
  /**
   * A triangle of three points, each one [x, y, z] of places.
   * @param {Place[][]} points
   * @param {number} matter
   */
  const triangle = (points, matter) => {
    for (const [x, y, z] of points) out.push(x[0], y[0], z[0], x[1], y[1], z[1], matter);
  };
  /**
   * @param {Place[][]} p four corners, in order
   * @param {number} matter
   */
  const square = (p, matter) => (triangle([p[0], p[1], p[2]], matter), triangle([p[0], p[2], p[3]], matter));
  return {
    out,
    triangle,
    square,
    /**
     * A block between two places on each axis, without its floor. lean: how much its top is narrower, as a length.
     * @param {Place[]} x
     * @param {Place[]} y
     * @param {Place[]} z
     * @param {number} matter
     * @param {number} top matter of its top
     * @param {number} lean
     */
    block(x, y, z, matter = FACE, top = matter, lean = 0) {
      /**
       * One corner of the box.
       * @param {number} i
       * @param {number} j
       * @param {number} k
       */
      const at = (i, j, k) => [[x[i][0], x[i][1] + (j ? (i ? -lean : lean) : 0)], y[j], [z[k][0], z[k][1] + (j ? (k ? -lean : lean) : 0)]];
      square([at(0, 0, 1), at(1, 0, 1), at(1, 1, 1), at(0, 1, 1)], matter);
      square([at(1, 0, 0), at(0, 0, 0), at(0, 1, 0), at(1, 1, 0)], matter);
      square([at(1, 0, 1), at(1, 0, 0), at(1, 1, 0), at(1, 1, 1)], matter);
      square([at(0, 0, 0), at(0, 0, 1), at(0, 1, 1), at(0, 1, 0)], matter);
      square([at(0, 1, 1), at(1, 1, 1), at(1, 1, 0), at(0, 1, 0)], top);
    },
    /**
     * A turned piece: tank, chimney, dome. outline: [height, radius] from bottom to top, as lengths.
     * @param {Place} x
     * @param {Place} y
     * @param {Place} z
     * @param {number[][]} outline
     * @param {number} sides
     * @param {number} matter
     */
    turned(x, y, z, outline, sides = 8, matter = METAL) {
      /**
       * One point of the turned shape.
       * @param {number[]} spot height and radius
       * @param {number} k number of the side
       */
      const at = ([h, r], k) => {
        const a = ((k + 0.5) / sides) * 2 * Math.PI;
        return [
          [x[0], x[1] + Math.cos(a) * r],
          [y[0], y[1] + h],
          [z[0], z[1] + Math.sin(a) * r],
        ];
      };
      for (let j = 0; j + 1 < outline.length; j++)
        for (let k = 0; k < sides; k++)
          square([at(outline[j], k), at(outline[j], k + 1), at(outline[j + 1], k + 1), at(outline[j + 1], k)], matter);
    },
    /**
     * A beam between two points, as thick as it is wide.
     * @param {Place[]} a
     * @param {Place[]} b
     * @param {number} r
     * @param {number} matter
     */
    beam(a, b, r = 0.03, matter = METAL) {
      const side = (p, u, v) => [
        [p[0][0], p[0][1] + u],
        [p[1][0], p[1][1]],
        [p[2][0], p[2][1] + v],
      ];
      square([side(a, -r, -r), side(a, r, r), side(b, r, r), side(b, -r, -r)], matter);
      square([side(a, -r, r), side(a, r, -r), side(b, r, -r), side(b, -r, r)], matter);
    },
  };
}

/**
 * Shorter name for the places used most: a share of the building, then a length.
 * @param {number} share
 * @param {number} [length]
 */
const at = (share, length = 0) => /** @type {Place} */ ([share, length]);
const [L, R, MID, TOP, FOOT] = [at(-0.5), at(0.5), at(0), at(1), at(0)];

/**
 * A wall as high as a railing around a roof.
 * @param {ReturnType<typeof builder>} b
 * @param {Place[]} x
 * @param {Place} y
 * @param {Place[]} z
 * @param {number} h
 */
function rim(b, x, y, z, h = 0.16) {
  const up = [y, [y[0], y[1] + h]];
  const t = 0.09;
  b.block(x, up, [z[0], [z[0][0], z[0][1] + t]], PLAIN);
  b.block(x, up, [[z[1][0], z[1][1] - t], z[1]], PLAIN);
  b.block([x[0], [x[0][0], x[0][1] + t]], up, z, PLAIN);
  b.block([[x[1][0], x[1][1] - t], x[1]], up, z, PLAIN);
}

/**
 * A water tank on its legs, with its pointed lid.
 * @param {ReturnType<typeof builder>} b
 * @param {Place} x
 * @param {Place} z
 * @param {number} k size
 */
function tank(b, x, z, k = 1) {
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    b.beam(
      [[x[0], x[1] + u * 0.32 * k], TOP, [z[0], z[1] + v * 0.32 * k]],
      [[x[0], x[1] + u * 0.24 * k], at(1, 0.55 * k), [z[0], z[1] + v * 0.24 * k]],
      0.035,
    );
  const shape = [
    [0.52, 0.01],
    [0.52, 0.42],
    [0.78, 0.44],
    [0.8, 0.46],
    [1.22, 0.43],
    [1.22, 0.5],
    [1.55, 0.02],
  ];
  b.turned(
    x,
    TOP,
    z,
    shape.map(([h, r]) => [h * k, r * k]),
    9,
    PLAIN,
  );
}

/**
 * A mast held by its arms.
 * @param {ReturnType<typeof builder>} b
 * @param {Place} x
 * @param {Place} y
 * @param {Place} z
 * @param {number} h
 */
function mast(b, x, y, z, h = 1.8) {
  b.beam([x, y, z], [x, [y[0], y[1] + h], z], 0.03);
  for (const [s, w] of [
    [0.45, 0.24],
    [0.62, 0.18],
    [0.8, 0.12],
  ])
    b.beam([[x[0], x[1] - w], [y[0], y[1] + h * s], z], [[x[0], x[1] + w], [y[0], y[1] + h * s + 0.02], z], 0.02);
  b.block(
    [
      [x[0], x[1] - 0.04],
      [x[0], x[1] + 0.04],
    ],
    [
      [y[0], y[1] + h],
      [y[0], y[1] + h + 0.08],
    ],
    [
      [z[0], z[1] - 0.04],
      [z[0], z[1] + 0.04],
    ],
    LAMP,
  );
}

/**
 * Each building: its walls, how tall it is, then its solids. What comes before `far()` is enough for a distant tower.
 * @type {Record<string, {wall: number, low: number, high: number, make: (b: ReturnType<typeof builder>, far: () => void) => void}>}
 */
const PLANS = {
  /** A block of flats: two stairwells, a tank, laundry and antennas. */
  block: {
    wall: WALL.flats,
    low: 6,
    high: 30,
    make(b, far) {
      b.block([L, R], [FOOT, TOP], [L, R]);
      b.block([at(-0.32), at(-0.06)], [TOP, at(1, 0.75)], [at(-0.3), at(0.06)], PLAIN);
      far();
      rim(b, [L, R], TOP, [L, R]);
      b.block([at(-0.35), at(-0.03)], [at(1, 0.75), at(1, 0.82)], [at(-0.33), at(0.09)], PLAIN);
      tank(b, at(0.26), at(-0.2), 1.05);
      mast(b, at(-0.2), at(1, 0.8), at(-0.12), 1.7);
      for (const x of [0.05, 0.4]) b.beam([at(x), TOP, at(0.34)], [at(x), at(1, 0.5), at(0.34)], 0.025);
      b.beam([at(0.05), at(1, 0.48), at(0.34)], [at(0.4), at(1, 0.48), at(0.34)], 0.012);
      for (let i = 0; i < 4; i++) {
        const x = 0.08 + i * 0.08;
        b.square(
          [
            [at(x), at(1, 0.47), at(0.34)],
            [at(x + 0.055), at(1, 0.47), at(0.34)],
            [at(x + 0.055), at(1, 0.14 + 0.05 * (i % 2)), at(0.35)],
            [at(x), at(1, 0.16), at(0.35)],
          ],
          PLAIN,
        );
      }
      // The shaft of the lift runs along the back.
      b.block([at(-0.12), at(0.12)], [FOOT, at(1, 0.4)], [at(-0.5, -0.32), at(-0.5, 0.1)], PLAIN);
    },
  },
  /** Offices in three steps, a spire, a sign that nobody reads any more. */
  spire: {
    wall: WALL.offices,
    low: 13,
    high: 30,
    make(b, far) {
      b.block([L, R], [FOOT, at(0.62)], [L, R]);
      b.block([at(-0.37), at(0.37)], [at(0.62), at(0.86)], [at(-0.37), at(0.37)]);
      b.block([at(-0.24), at(0.24)], [at(0.86), TOP], [at(-0.24), at(0.24)]);
      b.turned(MID, TOP, MID, [[0, 0.62], [0.5, 0.34], [0.7, 0.12], [3.1, 0.015]], 4, PLAIN); // prettier-ignore
      far();
      rim(b, [L, R], at(0.62), [L, R], 0.2);
      rim(b, [at(-0.37), at(0.37)], at(0.86), [at(-0.37), at(0.37)], 0.18);
      rim(b, [at(-0.24), at(0.24)], TOP, [at(-0.24), at(0.24)], 0.14);
      for (const [x, z] of [
        [-0.5, 0.5],
        [0.5, 0.5],
        [0.5, -0.5],
        [-0.5, -0.5],
      ])
        b.block([at(x, -0.13), at(x, 0.13)], [FOOT, at(0.62, 0.55)], [at(z, -0.13), at(z, 0.13)], PLAIN, PLAIN, 0.02);
      for (const x of [-0.18, 0.18]) b.beam([at(x), at(0.86), at(0.37, 0.1)], [at(x), at(0.86, 1.3), at(0.37, 0.1)], 0.03);
      b.block([at(-0.26), at(0.26)], [at(0.86, 0.3), at(0.86, 1.25)], [at(0.37, 0.08), at(0.37, 0.16)], LAMP);
      b.block([MID, at(0, 0.05)], [at(1, 3.1), at(1, 3.18)], [MID, at(0, 0.05)], LAMP);
    },
  },
  /** Brick houses around a court, chimneys and a tank. */
  houses: {
    wall: WALL.tenement,
    low: 2,
    high: 12,
    make(b, far) {
      b.block([L, R], [FOOT, TOP], [at(-0.5), at(-0.08)]);
      b.block([L, at(-0.12)], [FOOT, at(0.82)], [at(-0.08), R]);
      b.block([at(0.14), R], [FOOT, at(0.9)], [at(-0.08), at(0.42)]);
      far();
      b.block([at(-0.5, -0.1), at(0.5, 0.1)], [at(1, -0.12), at(1, 0.1)], [at(-0.5, -0.1), at(-0.08, 0.1)], PLAIN);
      b.block([at(-0.5, -0.1), at(-0.12, 0.1)], [at(0.82, -0.12), at(0.82, 0.08)], [at(-0.08), at(0.5, 0.1)], PLAIN);
      b.block([at(0.14, -0.1), at(0.5, 0.1)], [at(0.9, -0.12), at(0.9, 0.08)], [at(-0.08), at(0.42, 0.1)], PLAIN);
      for (const x of [-0.42, -0.02, 0.4]) {
        b.block([at(x, -0.16), at(x, 0.16)], [TOP, at(1, 0.75)], [at(-0.46), at(-0.46, 0.5)], PLAIN);
        for (const k of [0.12, 0.36]) b.turned(at(x), at(1, 0.75), at(-0.46, k), [[0, 0.07], [0.24, 0.06]], 5, METAL); // prettier-ignore
      }
      tank(b, at(0.2), at(-0.26), 0.95);
      b.square([[at(-0.36), at(0.82, 0.09), at(0.1)], [at(-0.24), at(0.82, 0.09), at(0.1)], [at(-0.24), at(0.82, 0.6), at(0.24)], [at(-0.36), at(0.82, 0.6), at(0.24)]], LAMP); // prettier-ignore
      b.block([at(-0.36), at(-0.24)], [at(0.82), at(0.82, 0.55)], [at(0.24), at(0.34)], PLAIN);
      mast(b, at(0.4), at(0.9, 0.08), at(0.2), 1.1);
    },
  },
  /** A works: a roof like a saw, two chimneys, a pipe that leaves for the next one. */
  works: {
    wall: WALL.works,
    low: 2,
    high: 11,
    make(b, far) {
      b.block([L, R], [FOOT, TOP], [L, R]);
      const teeth = 4;
      for (let i = 0; i < teeth; i++) {
        const [a, c] = [-0.5 + i / teeth, -0.5 + (i + 1) / teeth];
        const p = (x, h, z) => [at(x), at(1, h), at(z)];
        b.square([p(a, 0, -0.4), p(a, 0, 0.3), p(a, 0.85, 0.3), p(a, 0.85, -0.4)], LAMP);
        b.square([p(a, 0.85, -0.4), p(a, 0.85, 0.3), p(c, 0, 0.3), p(c, 0, -0.4)], METAL);
        b.triangle([p(a, 0, 0.3), p(c, 0, 0.3), p(a, 0.85, 0.3)], PLAIN);
        b.triangle([p(a, 0, -0.4), p(c, 0, -0.4), p(a, 0.85, -0.4)], PLAIN);
      }
      b.turned(at(0.34), FOOT, at(0.62), [[0, 0.52], [6, 0.38]], 8, PLAIN); // prettier-ignore
      far();
      for (const [x, h] of [
        [0.34, 13],
        [0.06, 10.5],
      ]) {
        const [r, z] = [x > 0.2 ? 0.46 : 0.36, at(0.62)];
        b.turned(at(x), FOOT, z, [[0, r], [h * 0.9, r * 0.62], [h * 0.9, r * 0.8], [h * 0.93, r * 0.8], [h, r * 0.66], [h, r * 0.5], [h - 0.6, r * 0.4]], 9, PLAIN); // prettier-ignore
        for (const k of [0.3, 0.55, 0.78]) b.turned(at(x), FOOT, z, [[h * k, r * (1.02 - 0.42 * k)], [h * k + 0.07, r * (1.12 - 0.42 * k)], [h * k + 0.16, r * (1.0 - 0.42 * k)]], 9, METAL); // prettier-ignore
      }
      for (const k of [0.35, 0.62]) b.turned(at(0.5, 0.34), at(k), at(-0.3), [[-0.1, 0.34], [0.05, 0.36], [2.4, 0.36], [2.62, 0.2], [2.7, 0.02]], 9, METAL); // prettier-ignore
      b.beam([at(0.5, 0.34), at(0.5), at(-0.3)], [at(0.5, 0.34), at(0.5), at(0.3)], 0.12);
      b.block([at(-0.5, -0.5), L], [at(0.45), at(0.45, 0.14)], [at(-0.3), at(0.3)], METAL);
    },
  },
  /** A church with its tower and its buttresses. */
  church: {
    wall: WALL.stone,
    low: 4,
    high: 15,
    make(b, far) {
      const p = (x, y, z) => [x, y, z];
      b.block([at(-0.34), at(0.34)], [FOOT, at(0.44)], [L, at(0.28)]);
      const ridge = at(0.44, 1.9);
      b.square([p(at(-0.34, -0.12), at(0.44, -0.05), at(-0.5, -0.1)), p(at(-0.34, -0.12), at(0.44, -0.05), at(0.28)), p(MID, ridge, at(0.28)), p(MID, ridge, at(-0.5, -0.1))], PLAIN); // prettier-ignore
      b.square([p(at(0.34, 0.12), at(0.44, -0.05), at(-0.5, -0.1)), p(at(0.34, 0.12), at(0.44, -0.05), at(0.28)), p(MID, ridge, at(0.28)), p(MID, ridge, at(-0.5, -0.1))], PLAIN); // prettier-ignore
      b.triangle([p(at(-0.34), at(0.44), at(-0.5)), p(at(0.34), at(0.44), at(-0.5)), p(MID, ridge, at(-0.5))], PLAIN);
      b.block([at(-0.2), at(0.2)], [FOOT, at(0.72)], [at(0.18), at(0.18, 1.9)]);
      b.turned(MID, at(0.72), at(0.18, 0.95), [[0, 1.0], [0.2, 1.06], [0.28, 0.86], [4.4, 0.02]], 8, PLAIN); // prettier-ignore
      far();
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
          const z = -0.42 + i * 0.18;
          b.block([at(s * 0.44, -0.12), at(s * 0.44, 0.12)], [FOOT, at(0.34, 0.2)], [at(z), at(z, 0.24)], PLAIN, PLAIN, 0.05);
          b.square([p(at(s * 0.44), at(0.32), at(z, 0.04)), p(at(s * 0.44), at(0.32), at(z, 0.2)), p(at(s * 0.34), at(0.42), at(z, 0.2)), p(at(s * 0.34), at(0.42), at(z, 0.04))], PLAIN); // prettier-ignore
          b.turned(at(s * 0.44), at(0.34, 0.2), at(z, 0.12), [[0, 0.1], [0.62, 0.01]], 4, PLAIN); // prettier-ignore
        }
      for (const [x, z] of [
        [-0.2, 0],
        [0.2, 0],
        [-0.2, 1.9],
        [0.2, 1.9],
      ])
        b.turned(at(x), at(0.72), at(0.18, z), [[-0.6, 0.16], [0.35, 0.16], [0.42, 0.22], [1.5, 0.01]], 5, PLAIN); // prettier-ignore
      b.beam([MID, at(0.72, 4.3), at(0.18, 0.95)], [MID, at(0.72, 5.1), at(0.18, 0.95)], 0.035);
      b.beam([at(0, -0.22), at(0.72, 4.8), at(0.18, 0.95)], [at(0, 0.22), at(0.72, 4.82), at(0.18, 0.95)], 0.035);
      b.turned(MID, at(0.5), at(0.18, 1.93), [[0, 0.5], [0.02, 0.5]], 12, METAL); // prettier-ignore
    },
  },
  /** A tower that the fights have opened: floors in the wind and iron bars. */
  ruin: {
    wall: WALL.flats,
    low: 7,
    high: 26,
    make(b, far) {
      b.block([L, R], [FOOT, at(0.55)], [L, R]);
      const cuts = [
        [0.94, 0.86, 0.62],
        [0.99, 0.7, 0.58],
        [0.82, 0.64, 0.6],
      ];
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          b.block([at(-0.5 + i / 3), at(-0.5 + (i + 1) / 3)], [at(0.55), at(cuts[j][i])], [at(-0.5 + j / 3), at(-0.5 + (j + 1) / 3)]);
      far();
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const [x, z, y] = [-0.5 + i / 3, -0.5 + j / 3, cuts[j][i]];
          // Slabs that hang over the void, one floor after the other, and the bars of the pillars.
          for (let k = 1; k < 4; k++) {
            const out = 0.24 - 0.07 * k;
            b.block(
              [at(x), at(x + 0.3333, out)],
              [at(y, k * 0.7 - 0.06), at(y, k * 0.7)],
              [at(z), at(z + 0.33, out * ((i + j) % 2))],
              PLAIN,
            );
            if ((i * 2 + j + k) % 3 === 0) break;
            b.block([at(x, 0.05), at(x, 0.2)], [at(y, k * 0.7 - 0.7), at(y, k * 0.7)], [at(z, 0.05), at(z, 0.2)], PLAIN);
          }
          for (const u of [0.1, 0.24])
            b.beam([at(x + u), at(y), at(z + 0.3)], [at(x + u, 0.18 - u), at(y, 0.8 + 2 * u), at(z + 0.3, 0.12)], 0.016);
        }
    },
  },
  /** A gas holder: its drum, its columns, its rings. */
  holder: {
    wall: WALL.works,
    low: 2,
    high: 9,
    make(b, far) {
      const r = 1.95;
      b.turned(MID, FOOT, MID, [[0, r], [3.4, r]], 14, FACE); // prettier-ignore
      b.turned(MID, FOOT, MID, [[3.4, r], [3.9, r * 0.7], [4.1, 0.05]], 14, METAL); // prettier-ignore
      far();
      const n = 10;
      const p = (k, h) => {
        const a = (k / n) * 2 * Math.PI;
        return [at(0, Math.cos(a) * (r + 0.28)), at(0, h), at(0, Math.sin(a) * (r + 0.28))];
      };
      for (let k = 0; k < n; k++) {
        b.beam(p(k, 0), p(k, 6.2), 0.055);
        for (const h of [2.2, 4.2, 6.1]) b.beam(p(k, h), p(k + 1, h), 0.04);
        b.beam(p(k, 4.2), p(k + 1, 6.1), 0.02);
        b.beam(p(k + 1, 4.2), p(k, 6.1), 0.02);
      }
    },
  },
  /** Two towers and the bridge between them. */
  twins: {
    wall: WALL.offices,
    low: 13,
    high: 30,
    make(b, far) {
      b.block([L, at(-0.1)], [FOOT, TOP], [at(-0.42), at(0.24)]);
      b.block([at(0.12), R], [FOOT, at(0.86)], [at(-0.24), at(0.42)]);
      b.block([at(-0.1), at(0.12)], [at(0.6), at(0.6, 1.3)], [at(-0.16), at(0.14)]);
      far();
      rim(b, [L, at(-0.1)], TOP, [at(-0.42), at(0.24)], 0.22);
      rim(b, [at(0.12), R], at(0.86), [at(-0.24), at(0.42)], 0.22);
      b.block([at(-0.1), at(0.12)], [at(0.34), at(0.34, 0.8)], [at(-0.12), at(0.1)]);
      mast(b, at(-0.3), TOP, at(-0.1), 2.6);
      b.turned(at(0.31), at(0.86), at(0.08), [[0, 0.62], [0.3, 0.62], [0.36, 0.7], [0.44, 0.7], [0.44, 0.02]], 10, PLAIN); // prettier-ignore
      b.block([at(-0.42), at(-0.2)], [TOP, at(1, 0.6)], [at(-0.36), at(-0.2)], METAL);
      b.block([at(-0.4), at(-0.2)], [at(0.7), at(0.94)], [at(0.24), at(0.24, 0.1)], LAMP);
    },
  },
};

/** How many numbers describe a point: a share on each axis, a length on each axis, its matter. */
export const POINT = [3, 3, 1];

/** Buildings ready for the graphics card: their points, and how many of them are enough from far away. */
export const TOWERS = Object.values(PLANS).map(({ wall, low, high, make }) => {
  const b = builder();
  let far = 0;
  make(b, () => (far = b.out.length));
  return { wall, low, high, points: b.out, far: b.out.slice(0, far) };
});

/**
 * Which building stands on a piece of land.
 * @param {number} h its height
 * @param {number} luck from 0 to 1
 */
export function towerFor(h, luck) {
  const fit = TOWERS.map((t, i) => i).filter((i) => h >= TOWERS[i].low && h < TOWERS[i].high);
  return fit[Math.floor(luck * fit.length)] ?? 0;
}
