/** The music: every fight has a theme that takes more than a minute to come back, and that follows the waves. */
import test from "node:test";
import assert from "node:assert/strict";
import { FIGHTS } from "../src/js/fights.js";
import { createDesk } from "../src/js/desk.js";
import { createMusic } from "../src/js/music.js";
import { NIGHTS } from "../src/js/nights.js";
import { SCORES, THEMES, writeOut } from "../src/js/scores.js";
import { newWorld, step } from "../src/js/world.js";
import { newSave } from "../src/js/save.js";
import { RECIPES } from "../src/js/sounds.js";
import { STYLES } from "../src/js/styles.js";

/** Everything that sounds in a bar, as a text. */
const heard = (layers) => JSON.stringify(layers.map((l) => [l.sound, l.gain, l.from, l.notes]));

/** Bars played before the theme starts again, or before any four bars in a row are heard a second time. */
function fresh(name, style) {
  const { parts, tempo } = writeOut(name, style);
  const bars = parts.flatMap((p) => p.bars.map(heard));
  const met = new Set();
  for (let i = 0; i + 4 <= bars.length; i++) {
    const four = bars.slice(i, i + 4).join();
    if (met.has(four)) return (i * 240) / tempo;
    met.add(four);
  }
  return (bars.length * 240) / tempo;
}

test("each theme of a fight lasts a minute at least without repeating itself", () => {
  for (const style of Object.keys(STYLES))
    for (const name of THEMES) {
      const seconds = fresh(name, style);
      assert.ok(seconds >= 60, `${name}, ${style}: ${seconds.toFixed(0)} s`);
    }
});

test("every band plays the same melodies, with its own drums, bass and voice", () => {
  /** Pitches of the voice that sings, from its first note: what the ear follows. */
  const sung = (name, style, sound) =>
    writeOut(name, style).parts.map(({ bars }) =>
      bars.map((b) => {
        const notes = b.find((l) => l.sound === sound)?.notes.map((n) => n?.[0][0] ?? null);
        return JSON.stringify(notes);
      }),
    );
  for (const name of Object.keys(SCORES)) {
    const own = SCORES[name].lead.sound;
    const shift = (rows, by) => rows.map((bars) => bars.map((b) => b && b.replace(/-?\d+/g, (n) => Number(n) - by)));
    for (const [style, band] of Object.entries(STYLES)) {
      if (!band.drums) continue;
      const loud = (rows) => rows.filter((_, i) => !writeOut(name).parts[i].quiet);
      assert.deepEqual(
        shift(loud(sung(name, style, band.lead.sound)), 12),
        shift(loud(sung(name, "first", own)), own === "bow" ? 12 : 0),
        `${name}, ${style}`,
      );
      for (const layer of writeOut(name, style).parts.flatMap((p) => p.bars.flat())) {
        assert.ok(RECIPES[layer.sound], `${name}, ${style}: ${layer.sound}`);
        for (const [note, force, , to] of layer.notes.flat().filter(Boolean))
          assert.ok(Number.isFinite(note) && force > 0 && (to === null || to === undefined || Number.isFinite(to)), `${name}, ${style}`);
      }
      assert.ok(writeOut(name, style).parts[0].bars[0].some((l) => l.sound === band.deep));
    }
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
    pan: param(),
    delayTime: param(),
    ...Object.fromEntries(["threshold", "knee", "ratio", "attack", "release"].map((k) => [k, param()])),
  });
  const param = () => ({
    value: 1,
    setValueAtTime() {},
    setTargetAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const createBuffer = (_, length) => ({ getChannelData: () => new Float32Array(length) });
  const kinds = ["Gain", "BiquadFilter", "BufferSource", "DynamicsCompressor", "Convolver", "StereoPanner", "Delay"];
  return { currentTime: 0, sampleRate: 8000, createBuffer, ...Object.fromEntries(kinds.map((k) => [`create${k}`, node])) };
};

test("a wave brings in the next part at the next bar, and never the breath", () => {
  const ctx = card();
  const music = createMusic(ctx, {}, {}, {});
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

test("changing the band keeps the theme and starts it again at once", () => {
  const ctx = card();
  const music = createMusic(ctx, {}, {}, {});
  music.band("drill");
  music.play("hunt", 1);
  music.tick();
  music.band("shatta");
  music.band("unknown");
  music.tick();
  assert.equal(music.playing(), "hunt, shatta");
});

test("each blow of the kick lowers the bass for a moment, and the bass comes back", () => {
  const moves = [];
  const ctx = card();
  const plain = ctx.createGain;
  ctx.createGain = () => {
    const g = plain();
    g.gain.setTargetAtTime = (to, at) => moves.push([to / g.gain.value, at]);
    return g;
  };
  const seats = createDesk(ctx, {}, {}).open(STYLES.shatta, 150);
  seats.duck("rim", 1, 1);
  assert.equal(moves.length, 0);
  seats.duck("boom", 1, 1);
  const [down, back] = moves;
  assert.ok(down[0] < 0.6 && down[1] < 1, `${down}`);
  assert.ok(back[0] === 1 && back[1] > 1 && back[1] < 1.1, `${back}`);
});

test("before a new part, kick and bass of a band step back for half a bar", () => {
  for (const [style, band] of Object.entries(STYLES)) {
    if (!band.drums) continue;
    for (const { bars, quiet } of writeOut("hunt", style).parts) {
      if (quiet) continue;
      const last = bars.at(-1).filter((l) => ["boom", "felt", band.deep].includes(l.sound));
      assert.ok(last.length && last.every((l) => l.notes.slice(8).every((n) => !n)), style);
    }
  }
});

/** A player whose notes are written down instead of played. */
function listened(theme, style = "first") {
  const ctx = card();
  const notes = [];
  const bank = Object.fromEntries(Object.keys(RECIPES).map((k) => [k, k]));
  const plain = ctx.createBufferSource;
  ctx.createBufferSource = () => {
    const node = plain();
    return Object.assign(node, { start: (at) => notes.push({ sound: node.buffer, at }) });
  };
  const music = createMusic(ctx, bank, {}, {});
  music.band(style);
  music.play(theme, 0);
  const bar = 240 / writeOut(theme, style).tempo;
  const pass = (bars) => {
    notes.length = 0;
    for (let t = 0; t < bars * bar; t += 0.02) ((ctx.currentTime += 0.02), music.tick());
    return new Set(notes.map((n) => n.sound));
  };
  return { music, pass, notes, bar };
}

test("a right strike brings the whole band back, a riposte the brass, a rite a string, a dark power the choir", () => {
  for (const style of Object.keys(STYLES)) {
    const { music, pass } = listened("antares", style);
    assert.ok(!pass(1).has("horn"));
    music.call("horn");
    assert.ok(pass(3).has("horn"), style);
    music.miss();
    pass(1);
    assert.ok(!pass(2).has("horn"), `${style}: a strike that is not right only starts the base again`);
    music.call("all");
    const all = pass(2);
    for (const k of ["horn", "glint", "choir"]) assert.ok(all.has(k), `${style} ${k}`);
    assert.deepEqual(music.lit(), [1, 1, 1, 1, 1]);
    pass(6);
    assert.deepEqual(music.lit(), [0, 0, 0, 0, 0]);
  }
});

test("a wound leaves the drums alone for a bar, then half of the others come back", () => {
  const { music, pass } = listened("antares");
  music.warm(0.3);
  for (const k of ["horn", "glint", "pluck", "choir"]) music.call(k);
  pass(2);
  music.wound();
  const alone = pass(0.8);
  for (const k of alone) assert.ok(["taiko", "kick"].includes(k), k);
  const back = pass(2);
  assert.ok(back.has("bass") && back.has("bow") && back.has("horn") && !back.has("choir"));
});

test("the song of a star comes out of a silence of two beats, and lasts twelve to sixteen seconds", () => {
  for (const { star } of NIGHTS) {
    const { music, pass, bar } = listened(FIGHTS[star].score);
    pass(1);
    music.climb();
    assert.ok(pass(3).has("taiko"));
    music.song();
    pass(0.4);
    assert.ok(8 * bar >= 11.9 && 8 * bar <= 16.1, `${star}: ${8 * bar} s`);
    const song = pass(4);
    assert.ok(song.has("horn") && song.has("choir"), star);
    music.finale();
    assert.equal(music.playing(), null);
    music.warm(1);
    assert.equal(pass(1).size, 0, "nothing starts again after the last note");
  }
});

test("the song plays as well when a fight starts again at the last act", () => {
  for (const { star } of NIGHTS) {
    const w = newWorld({ seed: 4, fight: star, night: 3, hero: newSave().hero, act: 2 });
    let met = false;
    for (let i = 0; i < 60 * 60 && !met && w.mode === "fight"; i++) {
      step(w, {});
      w.me.lives = 5;
      met = w.events.some((e) => e.type === "giant");
      w.events.length = 0;
    }
    assert.ok(met, star);
  }
});

test("the town without its tune keeps its rhythm", () => {
  const { music, pass } = listened("camp");
  const whole = pass(4);
  music.forget(true);
  const left = pass(4);
  assert.ok(whole.has(SCORES.camp.lead.sound) && !left.has(SCORES.camp.lead.sound) && left.size > 0);
});
