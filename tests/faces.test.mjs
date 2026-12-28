/** Dialogues as a film: every line is shown, every person has a face, and nothing repeats itself. */
import test from "node:test";
import assert from "node:assert/strict";
import { AIRS, airOfHour, airOfPlace, FIGHT_AIR, STAR_AIR } from "../src/js/airs.js";
import { createFace, LOOKS, MODEL, MOODS, MUSCLES } from "../src/js/faces.js";
import { FIGHTS } from "../src/js/fights.js";
import { NIGHTS } from "../src/js/nights.js";
import { BACKS, board, cast, FRAMES, HEARS, LIGHTS } from "../src/js/shots.js";
import { ENDINGS, NAMES, PROLOGUE, STARS_SAY } from "../src/js/story.js";

/** Whether a value is a list of lines. */
const isTalk = (v) =>
  Array.isArray(v) &&
  v.length > 0 &&
  v.every((l) => Array.isArray(l) && typeof l[1] === "string" && (l[0] === null || typeof l[0] === "string"));

/** Every conversation of the game. */
const TALKS = [];
const visit = (v) => {
  if (isTalk(v)) TALKS.push(v);
  else if (v && typeof v === "object") Object.values(v).forEach(visit);
};
[PROLOGUE, NIGHTS, STARS_SAY, ENDINGS].forEach(visit);

test("every mood that is written can be played", () => {
  assert.ok(TALKS.length > 100);
  for (const [who] of TALKS.flat()) {
    const { name, mood } = cast(who);
    if (!name) continue;
    assert.ok(NAMES[name] && MOODS[mood], who);
    if (name !== "algol") assert.ok(LOOKS[name], name);
  }
  for (const mood of Object.keys(MOODS)) assert.ok(FRAMES[mood] && LIGHTS[mood], mood);
  for (const [mood, heard] of Object.entries(HEARS)) assert.ok(MOODS[mood] && MOODS[heard], mood);
});

test("two lines in a row are never shown in the same way", () => {
  for (const lines of TALKS) {
    const shots = board(lines);
    assert.equal(shots.length, lines.length);
    shots.forEach((s, i) => {
      assert.ok(BACKS[s.back] !== undefined && s.frame, s.text);
      const before = shots[i - 1];
      if (before)
        assert.notDeepEqual(
          [s.who, s.face, s.frame, s.thing, s.view],
          [before.who, before.face, before.frame, before.thing, before.view],
          s.text,
        );
      if (s.frame === "duo" || s.frame === "over") assert.ok(s.other && s.other !== s.who, s.text);
    });
  }
});

test("the prologue uses at least six frames, and the first night at least six airs", () => {
  assert.ok(new Set(PROLOGUE.flatMap((p) => board(p.lines)).map((s) => s.frame)).size >= 6);
  const { star, hours, places } = NIGHTS[0];
  const airs = Object.entries(places).map(([id, p]) => airOfPlace(star, id, p.fight));
  for (let h = 0; h <= hours; h++) airs.push(airOfHour(star, h, hours));
  assert.ok(new Set(airs).size >= 6, [...new Set(airs)].join(" "));
});

test("every fight has its air, and no air can hide a red shot", () => {
  for (const name of Object.keys(FIGHTS)) assert.ok(AIRS[FIGHT_AIR[name] ?? STAR_AIR[name]] || !NIGHTS.some((n) => n.star === name), name);
  for (const [name, air] of Object.entries(AIRS))
    for (const k of ["top", "low", "cloud", "wall"]) {
      const [r, g, b] = air[k];
      assert.ok(r < 0.75 || Math.min(g, b) > r * 0.35, `${name} ${k}`);
    }
});

test("lips move while a line is said, close at the end, and stay closed for whoever listens", () => {
  const face = createFace();
  const jaws = [];
  face.say("suri", "calm", "Il ne manque personne. Si ?");
  for (let i = 0; i < 240; i++) (face.live(1 / 60, i / 60), jaws.push(face.pose().uMuscle[0]));
  assert.ok(Math.max(...jaws) > 0.1, "open");
  assert.ok(!face.speaking() && jaws.at(-1) < 0.01, "closed");
  face.say("suri", "sad", "");
  for (let i = 0; i < 60; i++) face.live(1 / 60, i / 60);
  assert.ok(face.pose().uMuscle[0] < 0.01);
  assert.ok(face.pose().uMuscle[MUSCLES.indexOf("frown")] > 0.35, "the corners of a sad mouth fall");
  assert.equal(MODEL.child, "lou");
});

test("a hand or a coat of a person never shows a monster", () => {
  const thing = (text) => board([[null, text]], "dusk")[0].thing;
  assert.equal(thing("La Main s'ouvre."), "palm");
  assert.notEqual(thing("Une petite main lâche la tienne."), "palm");
  assert.notEqual(thing("Une dame en manteau bleu, une boîte à couture sous le bras."), "weaver");
});
