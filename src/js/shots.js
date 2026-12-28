/**
 * Shots of a dialogue: who is seen, from where, in which light and in front of what.
 *
 * A conversation is cut like a scene. Each mood has its favourite frames, the same frame never comes back
 * twice in a row, and each person keeps their side of the picture. Nothing is drawn here.
 */
/**
 * Splits the name written at the head of a line: the person, then the mood.
 * @param {string | null} who
 */
export const cast = (who) => {
  const [name, mood = "calm"] = (who || "").split(" ");
  return { name: name || null, mood };
};

/** Frames that suit each mood, from the most to the least expected. "duo" and "over" need someone to talk to. */
export const FRAMES = {
  calm: ["medium", "duo", "over", "close", "profile", "wide"],
  sad: ["close", "profile", "high", "medium", "back"],
  grief: ["close", "eyes", "high", "profile"],
  angry: ["low", "close", "duo", "eyes"],
  hard: ["low", "medium", "over", "close", "duo", "profile"],
  fear: ["high", "eyes", "close", "medium"],
  shock: ["close", "eyes", "tilt", "low"],
  smile: ["medium", "duo", "close", "wide"],
  tender: ["close", "duo", "profile", "medium", "over"],
  wry: ["medium", "over", "close", "profile", "low"],
  doubt: ["over", "medium", "tilt", "duo", "close"],
  tired: ["high", "medium", "wide", "profile", "close"],
  ask: ["over", "close", "medium", "duo", "tilt"],
  away: ["profile", "back", "wide", "close"],
};

/** Where the light comes from, for each mood. */
export const LIGHTS = {
  calm: ["front", "side"],
  sad: ["side", "window", "back"],
  grief: ["back", "window"],
  angry: ["under", "side"],
  hard: ["side", "under", "front"],
  fear: ["under", "back"],
  shock: ["front", "under"],
  smile: ["front", "window"],
  tender: ["window", "front"],
  wry: ["side", "front"],
  doubt: ["side", "window"],
  tired: ["window", "side", "back"],
  ask: ["front", "side"],
  away: ["back", "window"],
};

/** What stands behind, when it is not the city. */
export const BACKS = { city: 0, window: 1, rain: 2, lamps: 3, burst: 4, water: 5 };

/** Backgrounds that say what a face does not. */
const BEHIND = {
  grief: ["rain", "water"],
  sad: ["window", "rain", "city"],
  angry: ["burst", "city"],
  shock: ["burst"],
  fear: ["water", "city"],
  smile: ["lamps", "city"],
  tender: ["lamps", "window"],
  tired: ["window", "city"],
  away: ["water", "city", "rain"],
};

/** How someone listens to each mood. */
export const HEARS = {
  angry: "hard",
  grief: "tender",
  sad: "tender",
  shock: "doubt",
  smile: "smile",
  tender: "tender",
  fear: "doubt",
  hard: "doubt",
  away: "sad",
  tired: "sad",
};

/**
 * Things that the narration names, and the model that shows them. The palm is the grudge named "la Main", with its
 * capital letter: the hand of a person never shows it.
 */
export const THINGS = [
  [/cloche/i, "bell"],
  [/lanterne|bougie|allum|lampe/i, "lantern"],
  [/bouée|balise/i, "buoy"],
  [/registre|livre|\bpages?\b|\bencre|écri|\bliste|plume|carnet|journal/i, "quill"],
  [/voiture|wagon|convoi|route|rail/i, "wagon"],
  [/masque/i, "mask"],
  [/\bfils\b|aiguille/i, "weaver"],
  [/\bMains?\b/, "palm"],
  [/vaisseau|bac\b|coque|ailes/i, "ship"],
  [/lumière|âme|souffle|voix/i, "soul"],
];

/** Views of the city, for the narration and the open frames. */
export const VIEWS = ["street", "roofs", "plunge", "far"];

/** Ways to show Algol, who has no face: an eye in the sky, its iris, or the one she took. */
const EYES = ["star", "inside", "iris", "above"];

/**
 * A number that always comes back the same for a text: a scene seen twice is cut twice in the same way.
 * @param {string} text
 */
const hash = (text) => [...text].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);

/**
 * Cuts a conversation into shots.
 * @param {Array<[string | null, string]>} lines
 * @returns {Array<object>} one shot per line
 */
export function board(lines) {
  const people = [...new Set(lines.map(([who]) => cast(who).name))].filter((n) => n && n !== "algol");
  const sides = Object.fromEntries(people.map((name, i) => [name, i % 2 ? -1 : 1]));
  const used = {};
  const shots = [];
  /** Takes in a list what has been seen the least, and never what has just been seen. */
  const pick = (kind, list, seed) => {
    const last = shots.at(-1)?.[kind];
    const rank = (x, i) => (used[kind + x] || 0) * 2.2 + i * 0.5 + (x === last ? 50 : 0) + (seed % 7 === i ? -0.9 : 0);
    const best = list.map((x, i) => [rank(x, i), x]).sort((a, b) => a[0] - b[0])[0][1];
    used[kind + best] = (used[kind + best] || 0) + 1;
    return best;
  };
  lines.forEach(([who, text], i) => {
    const { name, mood } = cast(who);
    const seed = hash(text);
    const near = [...lines.slice(0, i).reverse(), ...lines.slice(i + 1)];
    const other = near.map(([w]) => cast(w).name).find((n) => n && n !== name && n !== "algol") ?? null;
    const shot = { who: name, mood, other, seed, text, view: pick("view", VIEWS, seed), light: "front", back: "city", side: 1 };
    if (name === "algol") shot.frame = pick("frame", EYES, seed);
    else if (name) {
      const frames = FRAMES[mood].filter((f) => other || !["duo", "over"].includes(f));
      Object.assign(shot, {
        frame: pick("frame", frames, seed),
        light: pick("light", LIGHTS[mood], seed),
        side: sides[name],
      });
      // A wide frame shows the place, a tight one what the person feels.
      const open = ["duo", "over", "wide"].includes(shot.frame);
      shot.back = open ? "city" : pick("back", BEHIND[mood] ?? ["city", "window", "lamps"], seed);
    } else {
      const thing = THINGS.find(([word]) => word.test(text))?.[1];
      const witness = i && cast(lines[i - 1][0]).name;
      const seen = shots.slice(-3).map((s) => s.thing);
      if (thing && !seen.includes(thing)) Object.assign(shot, { frame: "thing", thing });
      else if (witness && witness !== "algol" && !["face", "witness"].includes(shots.at(-1)?.frame)) {
        // What has just been said falls on the one who listened.
        const face = other && other !== witness ? other : witness;
        Object.assign(shot, { frame: "witness", face, side: sides[face], light: pick("light", LIGHTS.away, seed) });
        shot.mood = HEARS[cast(lines[i - 1][0]).mood] ?? "away";
      } else Object.assign(shot, { frame: `view-${shot.view}` });
    }
    shots.push(shot);
  });
  return shots;
}
