/**
 * What the choices weigh: conditions, consequences, hours, endings.
 *
 * Nothing here draws or speaks. Everything decided is written in the save, and read again nights later.
 */
import { goBack, photograph } from "./reopen.js";
import { buildOf, SHARDS } from "./build.js";
import { clamp } from "./math.js";
import { NIGHTS, nightAt } from "./nights.js";
import { RANK_MAX, rankCost } from "./rites.js";
import { ENDINGS, FACTS, QUESTIONS, VOICES, VOICES_NEEDED } from "./story.js";

/** Rite left by each star: when it is devoured, when it is soothed. */
export const HEIRLOOMS = {
  betelgeuse: { devour: "crown", soothe: "palm" },
  antares: { devour: "sting", soothe: "slough" },
  mira: { devour: "trail", soothe: "absence" },
  capella: { devour: "suns", soothe: "scales" },
};

/** The four stars that can be devoured or soothed. The three others have another way to end. */
const FOUR = Object.keys(HEIRLOOMS);

/** Hours that each new story adds to the nights, and the most they can add. */
const LONGER = [1, 2];

/**
 * Whether the story allows something. Conditions are words separated by spaces, all needed; "a|b" is one or
 * the other, "!a" the opposite, "suri>=2" the trust of someone, "ashes>=60" a number, "2.tower" a place seen,
 * "capella" a star devoured.
 * @param {object} save
 * @param {string | undefined} when
 */
export function holds(save, when) {
  if (!when) return true;
  const one = (word) => {
    const [, who, sign, n] = word.match(/^(\w+)(>=|<)(-?\d+)$/) || [];
    if (who) {
      const value = { ashes: save.ashes, night: save.night, voices: save.voices.length, told: save.told }[who] ?? save.trust[who];
      return sign === "<" ? value < Number(n) : value >= Number(n);
    }
    if (word.startsWith("!")) return !one(word.slice(1));
    if (word.includes(".")) return word in save.done;
    if (word === "devoured") return FOUR.every((star) => save.hero.pacts[star] === "devour");
    if (word === "roll") return save.voices.length >= VOICES_NEEDED && save.flags.includes("confessed");
    // A star that was devoured.
    if (FOUR.includes(word)) return save.hero.pacts[word] === "devour";
    // Whether Suri knows that Ilan lied: he told her, or someone else did.
    if (word === "knows") return one("early") || ["awa", "exposed", "late", "public"].some((f) => save.flags.includes(f));
    // Memories sold to Algol, even on the day when they are there again.
    if (word === "faceless") return "suri" in save.sold;
    if (word === "tuneless") return "melody" in save.sold;
    // Told on the very first evening, before anything asked for it.
    if (word === "early") return save.flags.includes("confessed") && save.done[`1.quay`] === 2;
    return save.flags.includes(word);
  };
  return when.split(" ").every((all) => all.split("|").some(one));
}

/**
 * Lines that the past allows, without their condition.
 * @param {object} save
 * @param {Array<[string | null, string, string?]>} lines
 */
export const heard = (save, lines = []) => lines.filter(([, , when]) => holds(save, when)).map(([who, text]) => [who, text]);

/**
 * What the player knows, and what remains to be understood.
 * @param {object} save
 */
export const thread = (save) => ({
  facts: FACTS.filter((f) => holds(save, f.when)).map((f) => f.text),
  questions: QUESTIONS.filter((q) => holds(save, q.when) && !holds(save, q.until)).map((q) => q.text),
});

/**
 * Hours of a night: more of them each time the story starts again.
 * @param {number} night
 * @param {number} cycle
 */
export const hoursOf = (night, cycle) => nightAt(night).hours + Math.min(LONGER[1], (cycle - 1) * LONGER[0]);

/**
 * Places of the night, with their state: open, done, closed (not enough hours) or hidden from the player.
 * @param {object} save
 */
export function placesOf(save) {
  const night = nightAt(save.night);
  const entries = Object.entries(night.places).filter(([id, p]) => holds(save, p.when) || `${save.night}.${id}` in save.done);
  const first = entries.find(([id, p]) => p.first && !(`${save.night}.${id}` in save.done));
  return entries.map(([id, p]) => {
    const cost = p.hours ?? 1;
    const done = `${save.night}.${id}` in save.done;
    const state = done
      ? "done"
      : save.lost.includes(`${save.night}.${id}`)
        ? "lost"
        : save.missed.includes(`${save.night}.${id}`)
          ? "missed"
          : first && first[0] !== id
            ? "locked"
            : cost > save.hours
              ? "closed"
              : "open";
    return { id, ...p, cost, state };
  });
}

/**
 * Gives a rite, or raises the weaker of the two places when it is already known. Returns what happened.
 * @param {object} save
 * @param {string} id
 */
export function learn(save, id) {
  const { hero } = save;
  const had = !!hero.rites[id];
  hero.rites[id] = 1;
  let slot = null;
  if (had) {
    slot = hero.slots[1] < hero.slots[0] ? 1 : 0;
    hero.slots[slot] = Math.min(RANK_MAX, hero.slots[slot] + 1);
  } else {
    const free = [0, 1].find((i) => !hero.worn[i]);
    if (free !== undefined) hero.worn[free] = id;
  }
  return { kind: "rite", id, slot, rank: had ? hero.slots[slot] : 1, known: had };
}

/**
 * Applies a consequence to the save. Returns the list of what the player receives, to show it.
 * @param {object} save
 * @param {object} what
 */
export function apply(save, what = {}) {
  const got = [];
  for (const f of what.flags || []) if (!save.flags.includes(f)) save.flags.push(f);
  for (const [who, n] of Object.entries(what.trust || {})) save.trust[who] = clamp(save.trust[who] + n, -5, 5);
  const voices = [...(what.voices || []), ...(what.voice ? [what.voice] : [])];
  const missing = Object.keys(VOICES).filter((v) => !save.voices.includes(v) && !voices.includes(v) && v !== "awa");
  voices.push(...missing.slice(0, what.more ?? 0));
  for (const id of voices)
    if (!save.voices.includes(id)) {
      save.voices.push(id);
      got.push({ kind: "voice", id });
    }
  for (let i = 0; i < (what.lose ?? 0); i++) got.push(...forget(save));
  if (what.rite) got.push(learn(save, what.rite));
  if (what.ashes) {
    save.ashes += what.ashes;
    got.push({ kind: "ashes", n: what.ashes });
  }
  if (what.shard) {
    const id = offer(save, save.night * 5 + save.hours)[0];
    if (id) {
      got.push(wear(save, id));
    }
  }
  if (what.heal) {
    save.lives = null;
    got.push({ kind: "heal" });
  }
  if (what.hours) {
    save.hours = Math.max(0, save.hours + what.hours);
    got.push({ kind: "hours", n: what.hours });
  }
  if (what.grip) {
    save.grip = clamp(save.grip + what.grip, 0, 90);
    got.push({ kind: "grip", n: what.grip });
  }
  return got;
}

/**
 * Takes a shard, and sets it when there is room for it.
 * @param {object} save
 * @param {string} id
 */
export function wear(save, id) {
  save.hero.owned.push(id);
  if (save.hero.set.length < 3) save.hero.set.push(id);
  return { kind: "shard", id };
}

/**
 * Receives what somebody lends until the morning. A life lent is there at once.
 * @param {object} save
 * @param {string} id reinforcement of survival.js
 */
export function lend(save, id) {
  save.aids.push(id);
  if (id === "life" && save.lives !== null) save.lives++;
}

/**
 * Takes one name out of the notebook: the last one found, never the one Suri holds.
 * @param {object} save
 */
function forget(save) {
  const lost = save.voices.filter((v) => v !== "awa").at(-1);
  if (!lost) return [];
  save.voices = save.voices.filter((v) => v !== lost);
  return [{ kind: "lost", id: lost }];
}

/**
 * Shards offered after a fight: three that the player does not have yet, the same after a reload.
 * @param {object} save
 * @param {number} turn
 */
export function offer(save, turn) {
  const left = Object.keys(SHARDS).filter((k) => !save.hero.owned.includes(k));
  const start = (turn * 7) % Math.max(1, left.length);
  return [...left.slice(start), ...left.slice(0, start)].slice(0, 3);
}

/**
 * Leaves a place: it is written as seen, with the answer given, and its hours are gone.
 * @param {object} save
 * @param {string} id
 * @param {number} answer
 */
export function leavePlace(save, id, answer = -1) {
  save.done[`${save.night}.${id}`] = answer;
  save.hours = Math.max(0, save.hours - (nightAt(save.night).places[id].hours ?? 1));
  save.place = null;
}

/**
 * Raises one of the two places where a rite is worn, for ashes. Returns false when it cannot be paid.
 * @param {object} save
 * @param {number} slot
 */
export function raise(save, slot) {
  const rank = save.hero.slots[slot];
  const cost = rankCost(rank);
  if (!rank || rank >= RANK_MAX || save.ashes < cost) return false;
  save.ashes -= cost;
  save.hero.slots[slot]++;
  return true;
}

/** Share of the towers that can wear a mark, then of the roofs that can be open: the city must stay a city. */
const [SEAMS, ROOFS] = [0.6, 0.35];

/** Night from which the marks are shown: the first two already have enough to tell. */
const MARKED = 3;

/**
 * Marks left on the city by the victories of this story: cracks mended in gold for the fights, open roofs for the stars.
 * A place lost leaves nothing.
 * @param {object} save
 * @returns {[number, number]} share of the towers, share of the roofs
 */
export function scarsOf(save) {
  if (save.night < MARKED) return [0, 0];
  const won = Object.keys(save.done).filter((k) => {
    const [n, id] = k.split(".");
    return NIGHTS[n - 1]?.places[id]?.fight && !save.lost.includes(k);
  }).length;
  return [Math.min(SEAMS, won * 0.06), Math.min(ROOFS, (save.night - 1) * 0.08)];
}

/** Ashes asked for one life. */
export const LIFE_COST = 15;

/**
 * Buys one life back, for ashes.
 * @param {object} save
 */
export function mend(save) {
  const most = buildOf(save.hero, save.settings.level, save.settings.fine).lives;
  if (save.lives === null || save.lives >= most || save.ashes < LIFE_COST) return false;
  save.ashes -= LIFE_COST;
  save.lives++;
  return true;
}

/**
 * Leaves a beaten star and opens the next night. Only the first four stars ask for a choice.
 * @param {object} save
 * @param {"devour" | "soothe" | null} choice
 * @param {string | null} [back] memory taken back from Algol instead of the rite of the star
 */
export function decide(save, choice, back = null) {
  const { star } = nightAt(save.night);
  const got = [];
  if (choice) {
    save.hero.pacts[star] = choice;
    if (back) {
      delete save.sold[back];
      got.push({ kind: "back", id: back });
    } else got.push(learn(save, HEIRLOOMS[star][choice]));
    // Devouring also swallows a name.
    if (choice === "devour") got.push(...forget(save));
  }
  save.night++;
  openNight(save);
  return got;
}

/**
 * Whether a star can be devoured or soothed.
 * @param {string} star
 */
export const asks = (star) => star in HEIRLOOMS;

/**
 * Prepares the night written in the save.
 * @param {object} save
 */
export function openNight(save) {
  Object.assign(save, { hours: hoursOf(save.night, save.cycle), lives: null, grip: 0, scars: 0, step: "opening", place: null, aids: [] });
  save.best.night = Math.max(save.best.night, save.night);
  photograph(save);
}

/**
 * Ways out that the last night offers, with those that stay closed and why. One end is not among them: it
 * happens a night earlier, at a table.
 * @param {object} save
 */
export const waysOut = (save) =>
  Object.entries(ENDINGS)
    .filter(([id]) => id !== "stay")
    .map(([id, e]) => ({ id, ...e, open: holds(save, e.need) }))
    .sort((a, b) => b.open - a.open);

/** Finished stories kept on the shelf. Beyond that, the oldest one leaves. */
export const SHELF = 12;

/**
 * Writes an ending, puts the story on the shelf, then starts again harder, with everything the hero has become.
 * @param {object} save
 * @param {string} id
 */
export function finish(save, id) {
  if (!save.endings.includes(id)) save.endings.push(id);
  save.shelf.push({
    end: id,
    cycle: save.cycle,
    night: save.night,
    done: save.done,
    trips: save.trips,
    lost: save.lost,
    missed: save.missed,
    pacts: { ...save.hero.pacts },
    known: save.known,
    level: save.settings.level,
    time: save.time.story,
    tale: save.tale,
  });
  save.shelf = save.shelf.slice(-SHELF);
  // A reopened night leaves a book and an ending, and nothing else: the real story comes back as it was.
  if (save.aside) return goBack(save);
  save.past = { photos: save.photos, tale: save.tale };
  save.photos = {};
  save.time.story = 0;
  Object.assign(save, {
    cycle: save.cycle + 1,
    trips: {},
    night: 1,
    done: {},
    sold: {},
    lent: 0,
    fell: 0,
    tempted: 0,
    lost: [],
    missed: [],
    flags: [],
    trust: { suri: 0, nova: 0, dorn: 0 },
    // Giving the names away to the day means having to find them again.
    voices: id === "dawn" ? [] : save.voices,
  });
  save.known = [...save.voices];
  save.hero.pacts = {};
  openNight(save);
}

/** Number of nights in the story. */
export const LAST_NIGHT = NIGHTS.length;

/**
 * What the evening brings by itself before the map opens: words, then the event that the past calls for.
 * @param {object} save
 */
export function dusk(save) {
  const night = nightAt(save.night);
  const event = night.events?.find((e) => holds(save, e.when));
  // Only an opening heard alone can be summed up: what an event adds must be read.
  return { lines: [...heard(save, night.opening), ...heard(save, event?.lines)], event: event?.do, recap: event ? undefined : night.recap };
}

/**
 * What a place says and asks, once its fight is won or when there is none.
 * @param {object} save
 * @param {string} id
 */
export function encounter(save, id) {
  const p = nightAt(save.night).places[id];
  return {
    lines: heard(save, p.after),
    gives: p.gives,
    ask: p.ask,
    answers: (p.answers || []).map((a, i) => ({ ...a, i })).filter((a) => holds(save, a.need)),
  };
}

/**
 * Lives that the hours kept are worth when the star is called early.
 * @param {object} save
 */
export function rest(save) {
  if (save.lives !== null) save.lives += save.hours;
  save.hours = 0;
}
