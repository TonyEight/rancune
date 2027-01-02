/**
 * The survival: waves without end, no words, and the powers that the story has already given.
 *
 * An attempt is a plain object that can be written down between two waves and taken back later. Each wave is a small
 * fight of its own, drawn from the places, the enemies and the stars that the player has already met. The story and
 * the survival never touch each other: nothing here gives experience, ashes or pages.
 */
import { EVOLVES, FORMS, PILOTS } from "./arms.js";
import { nameOf } from "./causes.js";
import { depthOf } from "./dark.js";
import { FIGHTS, leader, sent, star as sky } from "./fights.js";
import { horde } from "./horde.js";
import { GESTURES, mendAlive, newDue, WORTH } from "./interest.js";
import { FLOW, LEVELS } from "./levels.js";
import { chance, clamp, newChance } from "./math.js";
import { NIGHTS } from "./nights.js";
import { stories } from "./reopen.js";
import { isGreen } from "./save.js";
import { newWorld } from "./world.js";

/** Where each enemy is surely met: it only comes here once one of these places has been played. */
const MET = {
  mask: ["quay"],
  horned: ["quay"],
  lantern: ["quay"],
  pilgrim: ["quay"],
  fry: ["quay"],
  bearer: ["market", "clinic", "pier", "tank"],
  weaver: ["tunnel", "cranes", "register", "dam"],
  eel: ["tunnel", "cranes", "register", "dam"],
  buoy: ["cranes", "dam", "islet"],
  watcher: ["school", "ferry", "islet", "guard"],
  bell: ["school", "hush", "chapel", "islet"],
  ferrier: ["school", "ferry", "hush", "chapel", "islet"],
  thief: ["guard", "names", "viaduct"],
  moored: ["house", "water", "roof", "abyss"],
  quill: ["edge", "ledger"],
};

/** Those who can lead a wave, once met. */
const LEADERS = ["bearer", "pilgrim", "eel", "weaver", "bell", "ferrier", "watcher", "thief", "horned", "quill", "lantern"];

/** Ways of the hordes, from the first wave to the ones that come later. */
const WAYS = ["rain", "snake", "cross", "bloom", "wall"];

/** A star comes every so many waves, and a chief two waves before her. */
export const EVERY = 5;

/** Wave after which nothing heals, no veil holds, and stars add attacks instead of life. */
export const LATE = 25;
/** Wave from which the night lends one more degree of dark power. */
export const DEEPER = 15;

/** Attempts kept in the notebook. */
export const KEPT = 10;

/**
 * Degrees open in an attempt: those of the stars already beaten, and one more once the night is late.
 * @param {number} stars
 * @param {number} wave
 */
export const deepOf = (stars, wave) => Math.min(4, depthOf(stars) + (wave >= DEEPER ? 1 : 0));

/** How much faster each wave makes the shots, before and after that one. */
const QUICKER = { from: 5, step: 0.012, late: 0.05 };

/** How much harder each wave is than the one before. */
const CLIMB = { first: 0.95, step: 0.26, later: 0.01 };

/**
 * Reinforcements, chosen one in three between two waves. They last until the end of the attempt and pile up. most: how
 * many times one can be taken, when it must stop somewhere. do: what it changes, n being how many are worn. last: what the
 * third copy adds, or the last one when there are fewer. Its rule is in surges.js.
 */
export const PERKS = {
  point: {
    name: "Pointe froide",
    text: "Tous tes coups portent 22 % plus fort.",
    hue: "pale",
    last: "Tout ennemi au quart de sa vie se brise, et ses éclats blessent les autres.",
    do: (b, n) => (b.damage *= 1 + 0.22 * n),
  },
  rate: {
    name: "Cadence",
    text: "Ton arme va 14 % plus vite.",
    hue: "pale",
    most: 7,
    last: "Quinze abattus d'affilée doublent ta cadence pendant quatre secondes.",
    do: (b, n) => (b.pace /= 1 + 0.14 * n),
  },
  twins: {
    name: "Arme soeur",
    text: "Une aiguille de plus. Les autres armes grandissent.",
    hue: "pale",
    most: 8,
    last: "Un reflet de ton vaisseau vole de l'autre côté du ciel et tire avec toi.",
    do: (b, n) => (b.lanes += n),
  },
  life: {
    name: "Côte de rechange",
    text: "Une vie de plus, et tu la reçois tout de suite.",
    hue: "bone",
    last: "Une fois entre deux étoiles, tu te relèves au lieu de tomber, et le ciel est soufflé.",
    do: (b, n) => (b.lives += n),
  },
  scythe: {
    name: "Grande faux",
    text: "Les hordes éclatent en chaîne de plus loin.",
    hue: "bone",
    most: 5,
    last: "Tous les ennemis éclatent en chaîne, plus seulement les hordes.",
    do: (b, n) => (b.reap += 0.28 * n),
  },
  tide: {
    name: "Marée",
    text: "Ta réserve remonte 45 % plus vite.",
    hue: "pale",
    last: "Réserve pleine : une vague efface tous les tirs du ciel.",
    do: (b, n) => (b.regen += 0.45 * n),
  },
  voice: {
    name: "Pleine voix",
    text: "Tes rites frappent 35 % plus fort.",
    hue: "violet",
    last: "Chaque rite part une seconde fois, sans rien coûter.",
    do: (b, n) => (b.riteForce += 0.35 * n),
  },
  haste: {
    name: "Souffle court",
    text: "Tes rites reviennent 22 % plus tôt.",
    hue: "violet",
    most: 6,
    last: "Une riposte rend tes rites aussitôt, et le suivant est gratuit.",
    do: (b, n) => (b.riteWait *= 0.78 ** n),
  },
  prow: {
    name: "Proue",
    text: "Ta percée blesse 70 % plus fort et revient plus vite.",
    hue: "jade",
    last: "Ta percée laisse derrière elle une traînée de feu.",
    do: (b, n) => ((b.pierce += 0.7 * n), (b.dashWait *= 0.88 ** n)),
  },
  burst: {
    name: "Onde de choc",
    text: "Chaque riposte souffle tout autour.",
    hue: "jade",
    last: "Une riposte coupe toutes les attaques qui se préparent à l'écran.",
    do: (b, n) => (b.burst += n),
  },
  echo: {
    name: "Écho",
    text: "Tes constellations tombent une seconde fois.",
    hue: "violet",
    last: "La figure de ta constellation brûle encore quatre secondes dans le ciel.",
    do: (b, n) => (b.echo += n),
  },
  atlas: {
    name: "Grand dessin",
    text: "Deux points de plus dans une constellation, et l'instant juste s'élargit.",
    hue: "pale",
    most: 4,
    last: "À sept points, la foudre tombe sur tout le monde.",
    do: (b, n) => ((b.links += 2 * n), (b.window *= 1 + 0.12 * n)),
  },
  lead: {
    name: "Plomb",
    text: "Les tirs ennemis ralentissent de 9 %.",
    hue: "bone",
    most: 5,
    last: "Un tir qui te frôle devient une braise.",
    do: (b, n) => (b.shots *= 0.91 ** n),
  },
  thirst: {
    name: "Soif",
    text: "Une vie revient à force d'abattre.",
    hue: "red",
    most: 3,
    last: "Tous les soixante abattus, un voile se referme sur ta coque.",
    do: (b, n) => (b.leech += n),
  },
  pockets: {
    name: "Poches profondes",
    text: "L'horloge de tes dépouilles dure plus longtemps, et une blessure t'en prend moins.",
    hue: "gold",
    most: 4,
    last: "Chaque dépouille en déclenche une autre, au hasard.",
    do: (b, n) => ((b.effects += n), (b.lasts += 0.2 * n)),
  },
  brazier: {
    name: "Brasier",
    text: "Chaque ennemi lâche moitié plus de braises.",
    hue: "gold",
    most: 4,
    last: "Chaque braise ramassée repart en étincelle vers un ennemi.",
    do: (b, n) => (b.embers += 0.5 * n),
  },
  leash: {
    name: "Laisse courte",
    text: "Tes pouvoirs obscurs reviennent 20 % plus tôt et frappent 15 % plus fort.",
    hue: "red",
    most: 4,
    last: "À cent d'emprise, la bête reste plus longtemps et ne prend plus de vie.",
    do: (b, n) => ((b.darkWait *= 0.8 ** n), (b.dark += 0.15 * n)),
  },
  shell: {
    name: "Coquille",
    text: "Chaque vague commence avec un voile qui prend un coup à ta place.",
    hue: "bone",
    most: 2,
    last: "Quand le voile casse, il renvoie tous les tirs proches.",
    do: (b, n) => (b.shell += n),
  },
};

/**
 * How many copies complete a reinforcement.
 * @param {string} id
 */
export const fullAt = (id) => Math.min(3, PERKS[id].most ?? 3);

/** Fights in which Nova is met. */
const RIVAL = ["ferry"];

/**
 * Pilots that the player can choose: Ilan, and those already met in the story.
 * @param {object} save
 */
export function pilotsOf(save) {
  const { places, kinds } = met(save);
  const ids = places.map((k) => k.split(".")[1]);
  const seen = { ilan: true, suri: ids.length > 0, nova: RIVAL.some((k) => ids.includes(k)), watcher: kinds.includes("watcher") };
  return Object.keys(PILOTS).filter((k) => seen[k]);
}

/**
 * Evolution that waits for a choice, 0 or 1, or null.
 * @param {{ wave: number, forms: (string | null)[] }} run
 */
export const evolving = (run) => {
  const i = EVOLVES.findIndex((wave, i) => run.wave >= wave && !run.forms[i]);
  return i < 0 ? null : i;
};

/** Stars that must have fallen for the needles of Ilan to evolve in the story. */
const RIPENS = [1, 3];

/**
 * Evolution of the needles that waits for a choice in the story, 0 or 1, or null.
 * @param {object} save
 */
export function ripe(save) {
  // A story started again has its own stars to beat; the next ones begin with all of them.
  const fallen = save.cycle > 1 ? met(save).stars.length : save.night - 1;
  const i = RIPENS.findIndex((n, i) => fallen >= n && !save.hero.forms[i]);
  return i < 0 ? null : i;
}

/**
 * Chooses the next form of the weapon.
 * @param {object} run
 * @param {string} id
 */
export function evolve(run, id) {
  const i = evolving(run);
  if (i === null || !Object.hasOwn(FORMS[PILOTS[run.pilot].arm][i], id)) return false;
  run.forms[i] = id;
  return true;
}

/**
 * What the player has already lived, whatever the story in progress: places, enemies and stars.
 * @param {object} save
 */
export function met(save) {
  const places = new Set();
  for (const story of [...stories(save), ...save.shelf]) for (const k of Object.keys(story.done)) places.add(k);
  const fights = [...places].filter((k) => {
    const [n, id] = k.split(".");
    return NIGHTS[n - 1].places[id]?.fight;
  });
  const ids = fights.map((k) => k.split(".")[1]);
  // A night that has begun means that the star of the one before has fallen.
  const stars = NIGHTS.filter((n, i) => i + 1 < save.best.night || save.shelf.some((b) => b.night > i + 1)).map((n) => n.star);
  if (save.shelf.some((b) => b.night === NIGHTS.length)) stars.push(NIGHTS.at(-1).star);
  return {
    places: fights,
    // The guest of the challenge of the day only knows what nobody can have missed.
    kinds: save.kinds ?? Object.keys(MET).filter((k) => MET[k].some((p) => ids.includes(p))),
    stars: [...new Set(stars)],
  };
}

/**
 * Enemies that wait in a place of the story: the ones the player knows, and how many are still to be met.
 * @param {object} save
 * @param {string} id
 */
export function waiting(save, id) {
  const here = Object.keys(MET).filter((k) => MET[k].includes(id));
  const { kinds } = met(save);
  return { known: here.filter((k) => kinds.includes(k)), fresh: here.filter((k) => !kinds.includes(k)).length };
}

/**
 * Whether the survival is open: one star has fallen.
 * @param {object} save
 */
export const open = (save) => met(save).stars.length > 0;

/**
 * A new attempt.
 * @param {number} seed
 * @param {string} level
 * @param {{ worn: (string | null)[], set: string[], pilot?: string }} kit
 */
export const newRun = (seed, level, kit) => ({
  seed,
  level,
  worn: [...kit.worn],
  set: [...kit.set],
  pilot: kit.pilot ?? "ilan",
  /** The two evolutions of the weapon, once chosen. */
  forms: [null, null],
  /** Slowest speed of the game since the start. */
  flow: 1,
  /** Star after which the ship has stood up for the last time. */
  risen: -1,
  wave: 1,
  lives: null,
  grip: 0,
  charge: 100,
  fervor: 0,
  graft: null,
  perks: {},
  /** Reinforcements offered and not chosen yet. */
  offer: null,
  kills: 0,
  strikes: 0,
  perfect: 0,
  counters: 0,
  hurt: 0,
  /** Dark powers called, and the deepest degree among them. */
  dark: 0,
  deepest: 0,
  /** Waves won. */
  held: 0,
  longest: 0,
  /** Points of the waves won, gestures that multiply the next ones, and the highest multiplier reached. */
  points: 0,
  alive: {},
  peak: 1,
  time: 0,
  /** Wave whose star has been beaten last, for the end of the attempt. */
  stars: 0,
  /** The star of the last wave has fallen and the player has not chosen yet: go home, or stay. */
  rising: false,
  /** Whether the day has risen: what comes after is played for more, and kept only when a star falls. */
  dawn: false,
  /** Points earned since the last star, in the daylight. */
  purse: 0,
});

/**
 * Chance of one wave of an attempt, always the same for the same seed.
 * @param {object} run
 * @param {number} salt
 */
const luckOf = (run, salt) => newChance(run.seed * 7919 + run.wave * 104729 + salt);

/**
 * One of a list.
 * @param {object} luck
 * @param {any[]} list
 */
const pick = (luck, list) => list[Math.min(list.length - 1, Math.floor(chance(luck) * list.length))];

/**
 * Hardness of a wave. It never stops growing, and grows faster and faster.
 * @param {number} wave
 * @param {string} level
 */
export const hardOf = (wave, level) => (CLIMB.first + CLIMB.step * (wave - 1) + CLIMB.later * (wave - 1) ** 2) * LEVELS[level].hard;

/**
 * What a wave is: its place, its star when it has one, and what comes in it.
 * @param {object} run
 * @param {{ places: string[], kinds: string[], stars: string[] }} seen
 */
export function waveOf(run, seen) {
  const { wave } = run;
  const luck = luckOf(run, 1);
  // Two waves in a row are never in the same place.
  const last = run.wave > 1 ? pick(newChance(run.seed * 7919 + (run.wave - 1) * 104729 + 1), seen.places) : null;
  const first = pick(luck, seen.places);
  const place = first === last && seen.places.length > 1 ? seen.places[(seen.places.indexOf(first) + 1) % seen.places.length] : first;
  const id = place.split(".")[1];
  if (wave % EVERY === 0) {
    const star = seen.stars[(wave / EVERY - 1 + (run.seed % seen.stars.length)) % seen.stars.length];
    return { place, star, script: { score: star, star: true, brief: true, beats: [{ calm: 0.6, go: sky(star), act: 0 }] } };
  }
  const ways = WAYS.slice(0, Math.min(WAYS.length, 2 + Math.floor(wave / 2)));
  const flood = () => {
    const way = pick(luck, ways);
    const n = Math.min(64, Math.round((way === "wall" || way === "bloom" ? 18 : 16) + wave * 1.7));
    return { go: horde(way, n), left: Math.min(6, n >> 2), horde: true, act: 1 };
  };
  const crowd = (n) => {
    const kinds = Array.from({ length: 3 }, () => pick(luck, seen.kinds));
    const clad = wave > 3 && chance(luck) < 0.55 ? 1 : 0;
    return { go: sent(kinds, n, { clad, sworn: 1 + Math.floor(wave / 6) }), left: 1, act: 1 };
  };
  const hold = (seconds) => ({
    go: () => {},
    siege: { last: seconds, at: Math.min(10, 4 + Math.floor(wave / 4)), kinds: Array.from({ length: 4 }, () => pick(luck, seen.kinds)) },
    left: 2,
    act: 1,
  });
  const n = Math.min(9, 4 + Math.floor(wave / 3));
  const leaders = LEADERS.filter((k) => seen.kinds.includes(k));
  const shapes = [
    () => [crowd(n), flood()],
    () => [hold(9 + Math.min(8, wave * 0.4)), flood()],
    () => [flood(), crowd(n), flood()],
    () => [crowd(n), hold(7 + Math.min(8, wave * 0.4))],
  ];
  const beats =
    wave % EVERY === 3 && leaders.length
      ? [flood(), { calm: 1, go: leader(pick(luck, leaders)), still: true, act: 1 }]
      : pick(luck, shapes)();
  beats[0].calm = 0.8;
  // One wave in two, the place turns over from the start.
  const turn = wave > 1 && wave % 2 === 0 ? id : null;
  return { place, star: null, script: { score: FIGHTS[id].score, turn, beats, chased: true } };
}

/**
 * The world of a wave: what the attempt carries comes in, reinforcements included.
 * @param {object} run
 * @param {object} save
 * @param {{ x: number, y: number } | null} [from] place of the ship at the end of the previous wave
 */
export function worldOf(run, save, from = null) {
  const seen = met(save);
  const { place, star, script } = waveOf(run, seen);
  const [night, id] = place.split(".");
  const w = newWorld({
    seed: run.seed + run.wave * 31,
    fight: star ?? id,
    night: Number(night),
    hero: { ...save.hero, worn: run.worn, set: run.set, pacts: {} },
    lives: run.lives ?? undefined,
    grip: run.grip,
    level: run.level,
    fine: save.settings.fine,
    script,
    // After a while a star stops growing: she learns new attacks instead.
    hard: hardOf(star ? Math.min(LATE, run.wave) : run.wave, run.level),
    pilot: run.pilot,
    forms: run.forms,
    depth: deepOf(seen.stars.length, run.wave),
    coat: run.day ? null : save.survival.kit?.coat,
    // The challenge of the day is the same for everyone.
    green: !run.day && isGreen(save),
    boost: (b) => boost(b, run.perks),
  });
  w.survival = {
    wave: run.wave,
    points: run.points,
    purse: run.purse,
    dawn: run.dawn,
    place,
    star,
    daily: !!run.day,
    late: star ? Math.max(0, (run.wave - LATE) / EVERY) : 0,
  };
  w.dry = run.wave > LATE;
  w.risen = w.dry || run.risen >= run.stars;
  w.pace *= 1 + QUICKER.step * Math.max(0, run.wave - QUICKER.from) + QUICKER.late * Math.max(0, run.wave - LATE);
  Object.assign(w, { charge: run.charge, fervor: 0, combo: run.combo ?? 0, comboTime: 6 });
  if (run.fervor) [w.fervor, w.tier] = [run.fervor, run.tier ?? 0];
  if (run.graft) w.graft = { star: run.graft, t: 0, wait: 1, pulse: 0, wake: [] };
  w.due = newDue(run.alive);
  w.me.veil = w.build.shell;
  w.before = run.kills;
  if (from) Object.assign(w.me, { x: from.x, y: from.y });
  return w;
}

/**
 * Applies the reinforcements worn to what the ship is made of.
 * @param {object} build
 * @param {Record<string, number>} perks
 */
export function boost(build, perks) {
  for (const [id, n] of Object.entries(perks)) {
    PERKS[id].do(build, n);
    if (n >= fullAt(id)) build.surge.add(id);
  }
}

/**
 * Three reinforcements to choose from: never one that is full, never twice the same.
 * @param {object} run
 */
export function offers(run) {
  const luck = luckOf(run, 2);
  const list = Object.keys(PERKS).filter(
    (k) =>
      (run.perks[k] ?? 0) < (PERKS[k].most ?? 99) &&
      (run.worn.some(Boolean) || !["voice", "haste"].includes(k)) &&
      // Once nothing heals nor protects any more, neither a life nor a veil is offered.
      (run.wave < LATE || !["life", "thirst", "shell"].includes(k)),
  );
  const out = [];
  while (out.length < 3 && list.length) out.push(...list.splice(Math.floor(chance(luck) * list.length), 1));
  return out;
}

/**
 * Takes a wave that was won into the attempt: what the ship carries, then three reinforcements to choose from.
 * @param {object} run
 * @param {object} w
 */
export function pass(run, w) {
  count(run, w);
  if (w.risen && run.risen < run.stars) run.risen = run.stars;
  if (w.survival.star) run.stars++;
  run.held = run.wave;
  earnPoints(run, WORTH.wave);
  if (w.survival.star) {
    [run.points, run.purse] = [run.points + run.purse, 0];
    if (run.wave === LATE && !run.day) run.rising = true;
  }
  // Only a star gives a life back.
  const healed = w.survival.star && !w.dry ? 1 : 0;
  Object.assign(run, {
    lives: Math.min(w.me.max, w.me.lives + healed),
    grip: Math.round(w.grip),
    charge: Math.max(50, Math.round(w.charge)),
    fervor: w.fervor,
    tier: w.tier,
    combo: w.combo,
    alive: { ...w.due.alive },
    graft: w.graft?.star ?? null,
  });
  run.offer = offers(run);
}

/**
 * Writes down where a wave stands when the player steps away: it will start over, but its wounds stay.
 * @param {object} run
 * @param {object} w
 */
export function suspend(run, w) {
  run.lives = Math.max(1, Math.min(run.lives ?? Infinity, w.me.lives));
  run.grip = Math.min(95, Math.max(run.grip, Math.round(w.grip)));
  run.flow = Math.min(run.flow, w.slowest);
}

/**
 * Chooses a reinforcement, and goes on to the next wave.
 * @param {object} run
 * @param {string} id
 */
export function choose(run, id) {
  if (!run.offer?.includes(id)) return false;
  run.perks[id] = (run.perks[id] ?? 0) + 1;
  if (id === "life") run.lives++;
  run.offer = null;
  run.wave++;
  return true;
}

/** What the points are multiplied by once the day has risen. */
export const DAYLIGHT = 2;

/**
 * Points of a wave. In the daylight they count twice, but a star must fall before they are kept.
 * @param {object} run
 * @param {number} n
 */
function earnPoints(run, n) {
  if (run.dawn) run.purse += n * DAYLIGHT;
  else run.points += n;
}

/**
 * The player stays after the dawn: the attempt is won, and goes on for more.
 * @param {object} run
 */
export function stay(run) {
  run.dawn = true;
  run.rising = false;
}

/**
 * Adds what happened in a wave to the attempt.
 * @param {object} run
 * @param {object} w
 */
export function count(run, w) {
  run.kills += w.tally.kills;
  for (const k of ["strikes", "perfect", "counters", "hurt", "dark"]) run[k] += w.tally[k];
  run.deepest = Math.max(run.deepest, w.tally.deepest);
  run.longest = Math.max(run.longest, w.tally.longest);
  earnPoints(run, w.due.points);
  run.peak = Math.max(run.peak, w.due.peak);
  run.time += Math.round(w.t);
  run.flow = Math.min(run.flow, w.slowest);
}

/**
 * Speed of a record, in words. Nothing at full speed.
 * @param {number} [flow]
 */
export const flowed = (flow = 1) => (flow < 1 ? ` (jeu à ${Math.round(flow * 100)} %)` : "");

/** Records of a level that nobody has played. */
export const noBest = () => ({ wave: 0, points: 0, kills: 0, longest: 0, time: 0 });

/**
 * Ends an attempt. Returns the records beaten.
 * @param {object} save
 * @param {object} run
 * @param {object | null} w the wave in progress, or null when the player gives up between two waves
 * @param {string | null} [day] date written in the notebook
 */
export function finishRun(save, run, w, day = null) {
  if (w) count(run, w);
  const best = (save.survival.best[run.level] ??= noBest());
  const beaten = Object.keys(noBest()).filter((k) => run[k] > best[k]);
  for (const k of beaten) best[k] = run[k];
  if (beaten.includes("wave")) best.flow = run.flow;
  save.survival.runs++;
  const { pilot, level, wave, points, time, kills, counters, dark, deepest, perks } = run;
  const dawn = run.dawn || !!run.rising;
  if (dawn) save.survival.dawns++;
  const by = w?.fatal ? nameOf(w.fatal)[0] : null;
  save.survival.log.unshift({ day, pilot, level, wave, points, time, kills, counters, dark, deepest, perks: { ...perks }, by, dawn });
  save.survival.log.length = Math.min(KEPT, save.survival.log.length);
  save.survival.run = null;
  return beaten;
}

/**
 * Kit of the player, or the one worn in the story the first time.
 * @param {object} save
 */
export function kitOf(save) {
  const { kit } = save.survival;
  if (kit) return { pilot: "ilan", coat: null, ...kit };
  return { worn: [...save.hero.worn], set: [...save.hero.set], pilot: "ilan", coat: null };
}

/**
 * Reinforcements read from a saved game.
 * @param {any} from
 */
function mendPerks(from) {
  const perks = {};
  for (const [k, v] of Object.entries(from && typeof from === "object" ? from : {}))
    if (Object.hasOwn(PERKS, k) && Number.isFinite(v) && v >= 1) perks[k] = Math.min(Math.round(v), PERKS[k].most ?? 99);
  return perks;
}

/**
 * The last attempts, checked one by one. What cannot be read is dropped.
 * @param {any} from
 */
export const mendLog = (from) =>
  (Array.isArray(from) ? from : [])
    .filter(
      (l) => l && typeof l === "object" && Object.hasOwn(PILOTS, l.pilot ?? "") && Object.hasOwn(LEVELS, l.level ?? "") && l.wave >= 1,
    )
    .slice(0, KEPT)
    .map((l) => ({
      day: /^\d{4}-\d\d-\d\d$/.test(l.day) ? l.day : null,
      pilot: l.pilot,
      level: l.level,
      ...Object.fromEntries(
        ["wave", "points", "time", "kills", "counters", "dark", "deepest"].map((k) => [
          k,
          Number.isFinite(l[k]) ? Math.round(clamp(l[k], 0, 1e8)) : 0,
        ]),
      ),
      deepest: Number.isFinite(l.deepest) ? Math.round(clamp(l.deepest, 0, 4)) : 0,
      perks: mendPerks(l.perks),
      by: typeof l.by === "string" ? l.by.slice(0, 80) : null,
      dawn: l.dawn === true,
    }));

/**
 * What is kept of an attempt that comes from a file: anything wrong ends it.
 * @param {any} from
 * @param {{ rites: string[], shards: string[], pilots?: string[] }} owned powers and pilots that the player really has
 */
export function mendRun(from, { rites, shards, pilots = ["ilan"] }) {
  if (!from || typeof from !== "object" || !Object.hasOwn(LEVELS, from.level ?? "")) return null;
  const n = (k, low, high) => (Number.isFinite(from[k]) ? clamp(from[k], low, high) : low);
  const perks = mendPerks(from.perks);
  const run = {
    ...newRun(Math.round(n("seed", 1, 1e9)), from.level, {
      worn: [0, 1].map((i) => (rites.includes(from.worn?.[i]) ? from.worn[i] : null)),
      set: (Array.isArray(from.set) ? from.set : []).filter((k) => shards.includes(k)).slice(0, 3),
      pilot: pilots.includes(from.pilot) ? from.pilot : "ilan",
    }),
    wave: Math.round(n("wave", 1, 9999)),
    lives: Number.isFinite(from.lives) ? Math.round(clamp(from.lives, 1, 99)) : null,
    grip: n("grip", 0, 95),
    charge: n("charge", 0, 100),
    fervor: n("fervor", 0, 58),
    tier: Math.round(n("tier", 0, 3)),
    combo: Math.round(n("combo", 0, 1e5)),
    graft: typeof from.graft === "string" ? from.graft : null,
    perks,
  };
  run.forms = FORMS[PILOTS[run.pilot].arm].map((two, i) => (Object.hasOwn(two, from.forms?.[i] ?? "") ? from.forms[i] : null));
  run.risen = Math.round(n("risen", -1, 1e6));
  run.flow = Number.isFinite(from.flow) ? clamp(from.flow, FLOW.low, FLOW.high) : 1;
  for (const k of ["kills", "strikes", "perfect", "counters", "hurt", "dark", "deepest", "held", "longest", "time", "stars"])
    run[k] = Math.round(n(k, 0, 1e8));
  // An attempt begun before the multiplier keeps what it had earned, each thing counted once.
  const { held, kills, perfect, counters } = run;
  run.points = Number.isFinite(from.points)
    ? Math.round(n("points", 0, 1e9))
    : WORTH.wave * held + WORTH.foe * kills + WORTH.perfect * perfect + WORTH.counter * counters;
  // An attempt already past the twenty-fifth wave before the dawn existed has seen the day.
  run.dawn = from.dawn === true || (run.wave > LATE && !from.rising);
  run.rising = from.rising === true && !run.dawn;
  run.purse = Math.round(n("purse", 0, 1e9));
  run.alive = mendAlive(from.alive);
  run.peak = Math.round(n("peak", 1, 1 + Object.keys(GESTURES).length));
  const offer = Array.isArray(from.offer) ? [...new Set(from.offer)].filter((k) => Object.hasOwn(PERKS, k)) : [];
  run.offer = offer.length === 3 ? offer : null;
  return run;
}
