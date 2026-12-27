/** Models made small: what the page unfolds must be what the sculptor carved. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { columns, inflate, rows } from "../src/js/squeeze.js";

const file = new Uint8Array(readFileSync("src/models/models.bin"));

test("Deflate is read back to the last byte, whatever the kind of block", () => {
  const text = new TextEncoder().encode(
    "Le suivant arrive. ".repeat(900) + Array.from({ length: 4000 }, (_, i) => (i * 7919) % 251).join(""),
  );
  for (const options of [{ level: 9 }, { level: 0 }, { strategy: 4 }])
    assert.deepEqual(inflate(new Uint8Array(deflateRawSync(text, options)), text.length), text);
});

test("every triangle of every model comes back in its place", () => {
  const flat = columns(file);
  const back = new Uint8Array(rows(inflate(new Uint8Array(deflateRawSync(flat, { level: 9 })), flat.length)));
  const size = new DataView(file.buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + size)));
  /** Sum over the triangles of what their corners are: the order of the triangles may change, not the shape. */
  const print = (bytes, start, nv, nt) => {
    const view = new DataView(bytes.buffer, 4 + size + start);
    const sums = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < nt * 3; i++) {
      const v = view.getUint16(nv * 12 + i * 2, true);
      assert.ok(v < nv);
      for (let k = 0; k < 3; k++) sums[k] += view.getInt16(v * 12 + k * 2, true) / 32767;
      for (let k = 6; k < 12; k++) sums[k - 3] += view.getUint8(v * 12 + k);
    }
    return sums;
  };
  for (const [name, [, start, nv, nt]] of Object.entries(head)) {
    const [a, b] = [print(file, start, nv, nt), print(back, start, nv, nt)];
    for (let k = 0; k < 9; k++) assert.ok(Math.abs(a[k] - b[k]) < (k < 3 ? nt * 3 * 0.00013 : 0.5), `${name} ${k}`);
  }
});
