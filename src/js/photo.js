/** The last picture of a fall: the sky as it was when the ship was hit, cut around the blow. */

/** Size of the picture, in pixels, and what it shows of the field, in units. */
const SHOT = { width: 480, height: 360, wide: 8.4 };

/**
 * Takes the picture that has just been drawn. Must be called in the same task as the drawing.
 * @param {HTMLCanvasElement} canvas
 * @param {{ seen: (x: number, y: number) => number[] }} stage
 * @param {{ fatal: { x: number, y: number }, me: { x: number, y: number } }} w
 * @returns {string} address of a picture, or an empty text when the browser refuses
 */
export function photo(canvas, stage, w) {
  const { width, height } = canvas;
  /** Pixel of a point of the field. */
  const at = (x, y) => {
    const [u, v] = stage.seen(x, y);
    return [u * width, (1 - v) * height];
  };
  const [hx, hy] = at(w.me.x, w.me.y);
  const unit = Math.abs(at(w.me.x + 1, w.me.y)[0] - hx) || 1;
  const [cw, ch] = [SHOT.wide * unit, (SHOT.wide * unit * SHOT.height) / SHOT.width];
  // The danger comes from above: the ship stands in the lower part of the picture.
  const left = Math.max(0, Math.min(width - cw, hx - cw / 2));
  const top = Math.max(0, Math.min(height - ch, hy - ch * 0.6));
  const out = document.createElement("canvas");
  [out.width, out.height] = [SHOT.width, SHOT.height];
  const c = out.getContext("2d");
  if (!c) return "";
  c.drawImage(canvas, left, top, cw, ch, 0, 0, SHOT.width, SHOT.height);
  const k = SHOT.width / cw;
  const [x, y] = [(at(w.fatal.x, w.fatal.y)[0] - left) * k, (at(w.fatal.x, w.fatal.y)[1] - top) * k];
  // Everything but the blow steps back.
  const shade = c.createRadialGradient(x, y, 60, x, y, 260);
  shade.addColorStop(0, "rgba(7,7,8,0)");
  shade.addColorStop(1, "rgba(7,7,8,.78)");
  c.fillStyle = shade;
  c.fillRect(0, 0, SHOT.width, SHOT.height);
  for (const [colour, line] of [
    ["#070708", 7],
    ["#f2ebd9", 3],
  ]) {
    Object.assign(c, { strokeStyle: colour, lineWidth: line });
    c.beginPath();
    c.arc(x, y, 54, 0, Math.PI * 2);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      c.moveTo(x + dx * 54, y + dy * 54);
      c.lineTo(x + dx * 72, y + dy * 72);
    }
    c.stroke();
  }
  try {
    return out.toDataURL("image/jpeg", 0.82);
  } catch {
    return "";
  }
}
