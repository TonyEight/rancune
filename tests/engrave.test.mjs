/** The strokes of the engraver: every body that wears a relief also carries the way its strokes go. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const bytes = readFileSync(new URL("../src/models/textures.bin", import.meta.url));
const entries = JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE(0)).toString());

test("every relief has its directions, and they weigh next to nothing", () => {
  const ways = entries.filter(([, , planes]) => planes === 0);
  const key = ([stack, layer]) => `${stack} ${layer}`;
  const reliefs = entries.filter(([stack, , planes]) => planes === 3 && ["reliefs", "skins"].includes(stack));
  assert.deepEqual(ways.map(key).sort(), reliefs.map(key).sort(), "run python tools/forge/engrave.py");
  const weight = ways.reduce((sum, [, , , , size]) => sum + size, 0);
  assert.ok(weight < 60_000, `${weight} bytes of directions`);
});
