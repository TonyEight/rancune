/**
 * The ships and what they carry, put together from the parts built in Blender.
 *
 * Each pilot flies what they have lost. The ship of Ilan also remembers: a piece of each star he devoured, a
 * golden seam for each one he soothed, a crack for each wound of the night.
 */
import { clamp, multiply, place, TAU } from "./math.js";
import { HUE } from "./render.js";
import { MATTER, SKIN } from "./textures.js";

/** Matter and light of the limb of each star. The same ones serve on her body and on the hull that takes it. */
export const FLESH = {
  betelgeuse: { matter: MATTER.bone, tint: [0.86, 0.72, 0.6], stain: [0.4, 0.14, 0.1], glow: [2.6, 0.7, 0.2] },
  antares: { matter: MATTER.copper, tint: [0.72, 0.36, 0.2], stain: [0.16, 0.42, 0.34], glow: [0.5, 2.2, 1.2] },
  mira: { matter: MATTER.porcelain, tint: [0.86, 0.9, 0.98], stain: [0.3, 0.36, 0.5], lacquer: [0.1, 0.16, 0.26], glow: [0.9, 1.5, 2.4] },
  capella: { matter: MATTER.metal, tint: [1.05, 0.74, 0.3], stain: [0.42, 0.24, 0.1], glow: [2.6, 1.6, 0.4] },
  algol: { matter: MATTER.glass, tint: [0.3, 0.36, 0.46], stain: [0.1, 0.1, 0.16], lacquer: [0.05, 0.07, 0.13], glow: [0.7, 1.7, 2.8] },
  sol: { matter: MATTER.metal, tint: [1.1, 0.78, 0.28], stain: [0.5, 0.1, 0.06], glow: [2.8, 1.7, 0.5] },
  vesper: { matter: MATTER.metal, tint: [0.8, 0.8, 0.92], stain: [0.3, 0.22, 0.46], glow: [1.6, 0.8, 2.8] },
};

/** Gold of the mended bowls. */
const GOLD = { matter: MATTER.metal, tint: [1.3, 0.86, 0.26], stain: [1.1, 0.6, 0.16], glow: [2.2, 1.3, 0.3], rim: [0.5, 0.3, 0.06] };

/** Where the hull keeps what each star left: a piece on one side, a seam on the deck. */
const KEPT = {
  betelgeuse: { piece: [-0.4, -0.38, 0.12, 2.0], seam: [-0.36, 0.05, 0.17, 0.1] },
  antares: { piece: [0.4, -0.38, 0.12, -2.0], seam: [0.36, 0.05, 0.17, -0.1] },
  mira: { piece: [-0.3, -0.92, 0.14, 2.55], seam: [-0.24, 0.62, 0.17, -0.25] },
  capella: { piece: [0.3, -0.92, 0.14, -2.55], seam: [0.24, 0.62, 0.17, 0.25] },
};

/** Where the engines are: side, place behind, width. */
const ENGINES = {
  ilan: [
    [-0.2, -1.32, 1],
    [0.2, -1.32, 1],
  ],
  nova: [
    [0.05, -1.4, 1.25],
    [0.72, -0.84, 0.75],
    [-0.24, -1.12, 0.5],
  ],
  suri: [
    [-0.56, -0.33, 0.5],
    [0.56, -0.33, 0.5],
  ],
  watcher: [
    [-0.17, -1.03, 0.75],
    [0.17, -1.03, 0.75],
  ],
};

/** Colour of the fire of each ship. */
export const FIRE = { ilan: HUE.pale, nova: HUE.red, suri: HUE.bone, watcher: HUE.gold };

/**
 * Paints that the feats open, worn in survival only. swatch: its colour in the menu, look: what is laid on the light and
 * the skin of the ship.
 */
export const COATS = {
  ash: { name: "Cendre", swatch: "#5d5d62", look: { dye: [0.42, 0.42, 0.45] } },
  chalk: { name: "Craie", swatch: "#f3f0e8", look: { dye: [2.3, 2.3, 2.35], glow: [1.5, 1.9, 2.4], rim: [1.1, 1.2, 1.4] } },
  gilt: { name: "Or brossé", swatch: "#c99b3c", look: { dye: [1.75, 1.2, 0.45], glow: [2.6, 1.6, 0.4] } },
  verdigris: { name: "Vert-de-gris", swatch: "#4f9f88", look: { dye: [0.5, 1.15, 0.95], glow: [0.5, 2.4, 1.6] } },
  night: { name: "Nuit d'encre", swatch: "#23263f", look: { dye: [0.14, 0.15, 0.22], glow: [0.8, 1.4, 3.2], rim: [0.45, 0.7, 1.5] } },
  plum: { name: "Prune", swatch: "#8d5cc4", look: { dye: [0.95, 0.55, 1.35], glow: [1.7, 0.8, 3] } },
  copper: { name: "Cuivre", swatch: "#c0713d", look: { dye: [1.5, 0.78, 0.42], glow: [2.5, 1.3, 0.5] } },
  bone: { name: "Os gravé", swatch: "#d9c9a4", look: { dye: [1.6, 1.42, 1.1], glow: [2, 1.8, 1.4], rim: [0.9, 0.85, 0.7] } },
};

/**
 * Draws a ship.
 * @param {object} stage
 * @param {string} who
 * @param {number[]} at
 * @param {number[]} turn
 * @param {number} size
 * @param {object} look flash, wear, ghost... dye: colour laid on the skin
 * @param {{ form?: number, beat?: number, time?: number, pacts?: Record<string, string>, scars?: number,
 *   graft?: { star: string, t: number } | null, rush?: number }} [state] form: from 1 to 3, how much of the ship the star has opened
 */
export function drawShip(stage, who, at, turn, size, look, state = {}) {
  const { form = 1, beat = 0, time = 0, pacts, scars = 0, graft, rush = 0 } = state;
  const base = place(at, turn, size);
  const own = { ...look, tint: look.dye ?? [1, 1, 1], skin: SKIN[who], wear: Math.max(look.wear ?? 0, Math.min(0.55, scars * 0.17)) };
  // The deck shakes with the engines: two thousandths of a ship, enough for the light to move on it.
  const part = (name, p, r = [0, 0, 0], k = 1, l = own) => stage.model(name, multiply(base, place(p, r, k)), l);
  part(`${who}.hull`, [0, 0, 0]);
  if (who === "ilan") {
    // Even asleep, a line of light leaks between the lids.
    const [open, second] = [clamp(0.13 + (form - 1) / 1.35), clamp(form - 2)];
    for (const k of [1, -1]) {
      // The blades fold for speed, and open when the ship brakes or when she takes hold of it.
      part(
        "ilan.wing",
        [0.36 * k, 0.1 - 0.12 * rush, 0],
        [0, -0.16 * k * beat, k * (-0.2 * open - 0.05 * beat + 0.3 * rush)],
        [1.2 * k, 1.2, 1.1],
      );
      if (second > 0.02)
        part("ilan.wing", [0.3 * k, -0.62, -0.08], [0, 0.25 * k, k * (-1.05 - 0.18 * beat)], [0.62 * k * second, 0.62 * second, 0.7]);
      // Thirty seats on each side: the deck lifts like an eyelid.
      part("ilan.lid", [0.31 * k, 0, 0.225 + 0.05 * open], [0, k * 2.15 * open * (0.94 + 0.06 * Math.sin(time * 5)), 0], [k, 1, 1]);
    }
    if (open > 0.03) {
      const roll = [Math.sin(time * 1.7) * 0.05, Math.sin(time * 0.9) * 0.07];
      part("ilan.eye", [roll[0], -0.1 + roll[1], 0.2], [0, 0, Math.sin(time * 0.7) * 0.08], 1.08, {
        ...own,
        wear: 0,
        glow: (look.glow ?? [0.45, 1.55, 2.7]).map((v) => v * (0.75 + open)),
      });
    }
    if (pacts)
      for (const [star, { piece, seam }] of Object.entries(KEPT)) {
        if (pacts[star] === "devour")
          part(`limb.${star}`, piece.slice(0, 3), [0, 0, piece[3] + 0.05 * Math.sin(time * 2 + piece[0] * 9)], 0.36, {
            ...look,
            ...FLESH[star],
          });
        if (pacts[star] === "soothe") part("seam", seam.slice(0, 3), [0, 0, seam[3]], [1, 0.8, 1], { ...look, ...GOLD });
      }
    if (graft) {
      // It does not belong there: it is held by the hull, and still moves by itself.
      const grown = clamp(graft.t * 3);
      const sway = Math.sin(time * 3.1) * 0.12;
      const l = { ...look, ...FLESH[graft.star], glow: FLESH[graft.star].glow.map((v) => v * (1 + 1.6 * (graft.pulse ?? 0))) };
      for (const k of [1, -1])
        part(
          `limb.${graft.star}`,
          [0.42 * k, 0.05, 0.16],
          [0, 0.2 * k, k * (-0.62 + sway - 0.5 * (graft.pulse ?? 0))],
          [0.62 * k * grown, 0.62 * grown, 0.62],
          l,
        );
    }
  } else if (who === "nova") part("nova.harpoon", [0, 0.16 * rush - 0.06 * beat, 0]);
  else if (who === "suri") for (const k of [1, -1]) part("suri.blade", [0.56 * k, 0.38, 0.3], [0, time * 23 * k, 0], 1);
}

/**
 * Places of the engines of a ship in the world, with the way they push.
 * @param {string} who
 * @param {number[]} at
 * @param {number} turn
 * @param {number} size
 * @param {number} [bank]
 */
export function engines(who, at, turn, size, bank = 0) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return ENGINES[who].map(([x, y, wide]) => {
    const flat = x * Math.cos(bank);
    return [at[0] + (flat * c - y * s) * size, at[1] + (flat * s + y * c) * size, wide * size];
  });
}

/** Half a turn, for ships that come from above. */
export const DOWN = TAU / 2;
