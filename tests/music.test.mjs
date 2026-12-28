/** The music: every fight has a theme that takes more than a minute to come back, and that follows the waves. */
import test from "node:test";
import assert from "node:assert/strict";
import { FIGHTS } from "../src/js/fights.js";
import { createMusic } from "../src/js/music.js";
import { NIGHTS } from "../src/js/nights.js";
import { SCORES, THEMES, writeOut } from "../src/js/scores.js";
import { RECIPES } from "../src/js/sounds.js";

/** Everything that sounds in a bar, as a text. */
const heard = (layers) => JSON.stringify(layers.map((l) => [l.sound, l.gain, l.from, l.notes]));

/** Bars played before the theme starts again, or before any four bars in a row are heard a second time. */
function fresh(name) {
  const { parts } = writeOut(name);
  const bars = parts.flatMap((p) => p.bars.map(heard));
  const met = new Set();
  for (let i = 0; i + 4 <= bars.length; i++) {
    const four = bars.slice(i, i + 4).join();
    if (met.has(four)) return i;
    met.add(four);
  }
  return bars.length;
}

test("each theme of a fight lasts a minute at least without repeating itself", () => {
  for (const name of THEMES) {
    const seconds = (fresh(name) * 240) / SCORES[name].tempo;
    assert.ok(seconds >= 60, `${name}: ${seconds.toFixed(0)} s`);
  }
});

test("each theme has two melodies of eight bars, several parts and a breath", () => {
  for (const name of THEMES) {
    const { tunes } = SCORES[name];
    assert.deepEqual([tunes.a.length, tunes.b.length], [8, 8], name);
    assert.notDeepEqual(tunes.a, tunes.b);
    const { parts } = writeOut(name);
    assert.ok(parts.length >= 5 && parts.filter((p) => p.quiet).length === 1, name);
    for (const layer of parts.flatMap((p) => p.bars.flat())) {
      assert.ok(RECIPES[layer.sound], `${name}: ${layer.sound}`);
      assert.equal(layer.notes.length, 16);
      for (const [note] of layer.notes.flat().filter(Boolean)) assert.ok(Number.isFinite(note), name);
    }
  }
});

test("each star has its own theme, and every fight has one that exists", () => {
  for (const [name, f] of Object.entries(FIGHTS)) assert.ok(THEMES.includes(f.score), `${name}: ${f.score}`);
  const stars = NIGHTS.map((n) => FIGHTS[n.star].score);
  assert.equal(new Set(stars).size, 7);
  for (const [name, f] of Object.entries(FIGHTS)) if (!f.star) assert.ok(!stars.includes(f.score), name);
  assert.equal(new Set(stars.map((n) => SCORES[n].tunes.a.join())).size, 7);
});

/** A sound card that only counts the time. */
const card = () => {
  const node = () => ({
    connect: (to) => to,
    disconnect() {},
    start() {},
    stop() {},
    gain: param(),
    frequency: param(),
    playbackRate: param(),
  });
  const param = () => ({
    value: 1,
    setValueAtTime() {},
    setTargetAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  return { currentTime: 0, createGain: node, createBiquadFilter: node, createBufferSource: node };
};

test("a wave brings in the next part at the next bar, and never the breath", () => {
  const ctx = card();
  const music = createMusic(ctx, {}, {});
  music.play("hunt", 1);
  const [quiet, bar] = [writeOut("hunt").parts.map((p) => p.quiet), 240 / SCORES.hunt.tempo];
  const pass = (seconds) => {
    for (let t = 0; t < seconds; t += 0.05) ((ctx.currentTime += 0.05), music.tick());
  };
  pass(bar * 2);
  const [from] = music.where();
  const met = new Set([from]);
  for (let i = 0; i < 12; i++) {
    const [before] = music.where();
    music.turn();
    pass(bar * 1.1);
    const [part] = music.where();
    assert.notEqual(part, before);
    assert.ok(!quiet[part], "a wave never calls the breath");
    met.add(part);
  }
  assert.equal(met.size, quiet.filter((q) => !q).length);
});
