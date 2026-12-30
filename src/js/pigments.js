/**
 * Paint of the bodies: what each one is made of, and the colour that burns inside it.
 *
 * The enemies carry their own picture, engraved in Blender: tint, stain and matter are for their pieces, their sparks
 * and the bodies without a picture. tint is the colour of the matter, stain what time did to it (rust, moss, salt), glow the light of its cracks and
 * rim the one that draws its edge. The matter itself, its relief and its wear come from Blender. Everything that can hurt the player is a shot, and shots stay red.
 */
import { HUE } from "./render.js";
import { MATTER } from "./textures.js";

/** Light of the cracks and of the edges for each colour. */
export const FIRES = {
  [HUE.red]: { glow: [2.4, 0.42, 0.16], rim: [0.55, 0.1, 0.05] },
  [HUE.gold]: { glow: [2.3, 1.25, 0.22], rim: [0.6, 0.34, 0.08] },
  [HUE.violet]: { glow: [1.35, 0.4, 2.5], rim: [0.36, 0.12, 0.66] },
  [HUE.jade]: { glow: [0.25, 2.1, 1.3], rim: [0.08, 0.55, 0.36] },
  [HUE.bone]: { glow: [2.1, 1.95, 1.7], rim: [0.4, 0.38, 0.33] },
};

/**
 * One paint.
 * @param {number} hue
 * @param {number[]} tint
 * @param {number[]} stain
 * @param {number} matter
 * @param {number[]} dye colour laid over the picture of an enemy
 * @param {number} bleach how much of that picture turns grey, from 0 to 1
 */
const paint = (hue, tint, stain, matter, dye = [1, 1, 1], bleach = 0) => ({ hue, tint, stain, matter, dye, bleach, ...FIRES[hue] });

/** Paint of each body, whatever the star of the night. */
export const PIGMENTS = {
  // Porcelain and its violet lacquer.
  mask: paint(HUE.violet, [0.86, 0.8, 0.76], [0.3, 0.2, 0.42], MATTER.porcelain),
  // What is left of a mask once nobody wears it: pale, and it breaks at once.
  husk: paint(HUE.bone, [0.42, 0.42, 0.45], [0.2, 0.26, 0.34], MATTER.porcelain, [0.7, 0.74, 0.84], 0.9),
  moon: paint(HUE.violet, [0.7, 0.68, 0.82], [0.26, 0.2, 0.44], MATTER.porcelain, [0.86, 0.84, 1.1], 0.3),
  // Old ivory, mossy joints.
  vertebra: paint(HUE.jade, [0.82, 0.76, 0.58], [0.24, 0.38, 0.27], MATTER.bone),
  sting: paint(HUE.jade, [0.66, 0.72, 0.5], [0.16, 0.34, 0.26], MATTER.bone),
  // Burnt horn.
  horned: paint(HUE.gold, [0.6, 0.36, 0.25], [0.22, 0.13, 0.14], MATTER.bone),
  // Wet cloth of a blue that lost its name.
  pilgrim: paint(HUE.gold, [0.3, 0.42, 0.6], [0.5, 0.4, 0.3], MATTER.cloth),
  palm: paint(HUE.red, [0.74, 0.6, 0.55], [0.36, 0.2, 0.24], MATTER.bone),
  phalanx: paint(HUE.red, [0.8, 0.68, 0.62], [0.36, 0.2, 0.24], MATTER.bone),
  claw: paint(HUE.red, [0.42, 0.34, 0.4], [0.2, 0.12, 0.18], MATTER.porcelain),
  // Painted metal, eaten by salt.
  buoy: paint(HUE.jade, [0.86, 0.46, 0.14], [0.36, 0.2, 0.13], MATTER.rust),
  wagon: paint(HUE.gold, [0.22, 0.46, 0.48], [0.44, 0.22, 0.11], MATTER.metal),
  bell: paint(HUE.jade, [0.7, 0.48, 0.2], [0.2, 0.44, 0.36], MATTER.copper),
  lantern: paint(HUE.gold, [0.34, 0.3, 0.32], [0.46, 0.26, 0.14], MATTER.metal),
  mistress: paint(HUE.violet, [0.36, 0.34, 0.48], [0.62, 0.55, 0.48], MATTER.porcelain),
  quill: paint(HUE.violet, [0.88, 0.85, 0.78], [0.13, 0.14, 0.3], MATTER.porcelain),
  weaver: paint(HUE.jade, [0.54, 0.24, 0.42], [0.78, 0.66, 0.5], MATTER.cloth),
  // A ship's plate, its orange primer showing through the grey.
  bearer: paint(HUE.gold, [0.36, 0.44, 0.5], [0.56, 0.27, 0.1], MATTER.rust),
  // Wet shell, and a net the colour of old brass.
  thief: paint(HUE.gold, [0.72, 0.42, 0.34], [0.2, 0.26, 0.3], MATTER.porcelain),
  // Tarred wood and a cloth washed white.
  ferrier: paint(HUE.jade, [0.6, 0.63, 0.6], [0.16, 0.2, 0.2], MATTER.cloth),
  // Bone polished by the current.
  fry: paint(HUE.jade, [0.86, 0.84, 0.72], [0.3, 0.42, 0.42], MATTER.bone),
  // Oiled skin, yellow under the green.
  eel: paint(HUE.jade, [0.36, 0.44, 0.24], [0.62, 0.5, 0.2], MATTER.porcelain),
  // Hemp and drowned skin.
  moored: paint(HUE.violet, [0.62, 0.54, 0.42], [0.3, 0.34, 0.42], MATTER.cloth),
  soul: paint(HUE.bone, [0.9, 0.87, 0.8], [0.6, 0.7, 0.8], MATTER.cloth),
};
PIGMENTS.hand = PIGMENTS.palm;
