/** The picture of the challenge of the day, made to be sent to someone. Drawn here, sent only if the player does it. */
import { FORMS } from "./arms.js";
import { LENGTH, readable } from "./daily.js";
import { spaced } from "./interest.js";
import { LETTERS, NAME } from "./lettering.js";
import { EYE, HULL, LID, SLIT } from "./mark.js";

/** Size of the picture, in pixels. */
const SIZE = [1080, 1350];

/**
 * Draws the picture.
 * @param {{ day: string, held: number, kills: number, perfect: number, counters: number, hurt: number, peak: number, forms: (string | null)[] }} run
 * @param {number} score
 * @param {string} [picture] address of the picture of the fall
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function scoreCard(run, score, picture) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = SIZE;
  const c = canvas.getContext("2d");
  const [W, H] = SIZE;
  const [INK, BONE, BLOOD, ASH] = ["#0b0b0d", "#f2ebd9", "#d3131a", "#a59f93"];
  await document.fonts?.ready;
  Object.assign(c, { fillStyle: INK });
  c.fillRect(0, 0, W, H);
  if (picture) {
    const img = new Image();
    img.src = picture;
    await img.decode().then(
      () => c.drawImage(img, 0, 150, W, (W * 3) / 4),
      () => 0,
    );
  } else {
    // Ten waves held: no fall to show, the star stays black and whole.
    const glow = c.createRadialGradient(W / 2, 540, 180, W / 2, 540, 420);
    glow.addColorStop(0, "#7e0b0e");
    glow.addColorStop(1, INK);
    c.fillStyle = glow;
    c.fillRect(0, 150, W, 810);
    c.fillStyle = "#000";
    c.beginPath();
    c.arc(W / 2, 540, 220, 0, Math.PI * 2);
    c.fill();
    Object.assign(c, { strokeStyle: BLOOD, lineWidth: 6 });
    c.stroke();
  }
  const veil = c.createLinearGradient(0, 640, 0, 980);
  veil.addColorStop(0, "rgba(11,11,13,0)");
  veil.addColorStop(1, INK);
  c.fillStyle = veil;
  c.fillRect(0, 640, W, 340);
  c.fillStyle = INK;
  c.fillRect(0, 0, W, 160);
  // The name, cut like on the title.
  c.save();
  c.translate(56, 34);
  const k = 440 / NAME.wide;
  c.scale(k, k);
  const letter = (d, colour) => {
    c.fillStyle = colour;
    c.fill(new Path2D(d));
  };
  letter(LETTERS, BONE);
  c.translate(NAME.mark, 0);
  letter(EYE, BLOOD);
  letter(SLIT, INK);
  letter(HULL + LID, BONE);
  c.restore();
  const write = (text, x, y, font, colour = BONE, align = "left") => {
    Object.assign(c, { font, fillStyle: colour, textAlign: align });
    c.fillText(text, x, y);
  };
  write("Défi du jour", W - 56, 78, "600 34px Barlow, sans-serif", ASH, "right");
  write(readable(run.day), W - 56, 122, "600 38px Barlow, sans-serif", BONE, "right");
  write(spaced(score), 56, 1020, "800 200px Lame, Shippori, serif");
  write(`points, jusqu'à ×${run.peak}`, 62, 1068, "600 38px Barlow, sans-serif", ASH);
  // Ten marks: the waves held are full.
  for (let i = 0; i < LENGTH; i++) {
    const x = 56 + i * ((W - 112 + 14) / LENGTH);
    const w = (W - 112 + 14) / LENGTH - 14;
    c.fillStyle = i < run.held ? BLOOD : "#2c2b2e";
    c.fillRect(x, 1104, w, 26);
  }
  const forms = run.forms
    .map((f, i) => f && FORMS.needles[i][f]?.name)
    .filter(Boolean)
    .join(", ");
  write(`${run.held} ${run.held > 1 ? "vagues tenues" : "vague tenue"} sur ${LENGTH}`, 56, 1186, "600 42px Barlow, sans-serif");
  write(
    `${run.kills} abattus - ${run.perfect} frappes justes - ${run.counters} ripostes - ${run.hurt} ${run.hurt > 1 ? "blessures" : "blessure"}`,
    56,
    1244,
    "500 34px Barlow, sans-serif",
    ASH,
  );
  if (forms) write(`Aiguilles : ${forms}`, 56, 1296, "500 34px Barlow, sans-serif", ASH);
  return canvas;
}
