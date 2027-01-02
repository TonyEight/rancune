/**
 * Photographs of the nights, and the ways back: to a night of the finished story, or to the start of the one in progress.
 *
 * A night is photographed when it opens. Reopening it puts the story, the ship and the purse back as they were. What the
 * player has become since waits aside, and comes back whole when the other end is reached: nothing is won by it.
 *
 * Starting the night or the story again puts the story in progress on a shelf of its own, from which it can be taken back at
 * any time. Nothing here touches the survival, the records, the settings or the books.
 */

/** What a story is made of, by opposition to the settings, the records and the survival. */
const STORY = [
  "cycle", "night", "hours", "step", "place", "lives", "grip", "scars", "ashes", "done", "flags", "trust", "voices", "known",
  "trips", "oaths", "sold", "lent", "fell", "tempted", "lost", "missed", "aids", "again", "hero",
]; // prettier-ignore

/**
 * A copy that shares nothing with what it copies.
 * @param {any} v
 */
const copy = (v) => JSON.parse(JSON.stringify(v));

/**
 * The state of a story.
 * @param {object} save
 */
const state = (save) => copy(Object.fromEntries(STORY.map((k) => [k, save[k]])));

/**
 * Photographs the night that opens.
 * @param {object} save
 */
export function photograph(save) {
  save.photos ??= {};
  save.photos[save.night] = state(save);
  // A night that comes again, or another story: what followed is no longer true.
  for (const n of Object.keys(save.photos)) if (Number(n) > save.night) delete save.photos[n];
}

/**
 * Nights of the last finished story that can be reopened, or an empty list.
 * @param {object} save
 */
export const reopenable = (save) => Object.keys(save.past?.photos ?? {}).map(Number);

/**
 * Starts a night of the last finished story again, with what the player had.
 * @param {object} save
 * @param {number} night
 * @param {number} tale number of the story that begins
 */
export function reopen(save, night, tale) {
  const photo = save.past?.photos[night];
  if (!photo) return false;
  // Reopening twice never loses the real story.
  save.aside ??= { state: state(save), photos: copy(save.photos), time: save.time.story, tale: save.tale };
  const before = Object.fromEntries(Object.entries(save.past.photos).filter(([n]) => Number(n) <= night));
  Object.assign(save, copy(photo), { photos: copy(before), tale });
  save.time.story = 0;
  return true;
}

/**
 * Puts back the story that was waiting aside.
 * @param {object} save
 */
export function goBack(save) {
  const { state: kept, photos, time, tale } = save.aside;
  Object.assign(save, kept, { photos, tale, aside: null });
  save.time.story = time;
}

/** How many stories can wait. */
export const KEPT = 3;

/**
 * Whether something has been lived in the story in progress.
 * @param {object} save
 */
export const begun = (save) => save.night > 1 || Object.keys(save.done).length > 0 || save.cycle > 1;

/**
 * Puts the story in progress on the shelf of those that wait. The oldest one leaves it when there are too many.
 * @param {object} save
 */
function setAside(save) {
  if (!begun(save)) return;
  const { photos, tale, told } = save;
  save.waiting = [...save.waiting, { state: state(save), photos: copy(photos), time: save.time.story, tale, told }].slice(-KEPT);
}

/**
 * Starts the night or the whole story again. The one in progress waits, except in a reopened night, where the real one waits
 * already.
 * @param {object} save
 * @param {"night" | "story"} what
 * @param {number} tale number of the story that begins
 * @param {object} blank a save that has never been played
 */
export function restart(save, what, tale, blank) {
  const night = what === "story" ? 1 : save.night;
  if (!save.aside) setAside(save);
  const photo = save.photos[night] ?? (night === 1 ? state(blank) : null);
  if (!photo) return false;
  const before = Object.fromEntries(Object.entries(save.photos).filter(([n]) => Number(n) <= night));
  Object.assign(save, copy(photo), { photos: copy(before), tale });
  if (what === "story") {
    save.time.story = 0;
    // The beginning is told again to whoever lives it for the first time.
    if (save.cycle === 1) save.told = 0;
  }
  return true;
}

/**
 * Whether the night in progress can start again: it was photographed when it opened.
 * @param {object} save
 */
export const restartable = (save) => Boolean(save.photos[save.night]);

/**
 * Takes back a story that waits. The one in progress takes its place.
 * @param {object} save
 * @param {number} i
 */
export function takeBack(save, i) {
  const back = save.waiting[i];
  if (!back || save.aside) return false;
  save.waiting = save.waiting.filter((_, k) => k !== i);
  setAside(save);
  Object.assign(save, back.state, { photos: back.photos, tale: back.tale, told: back.told });
  save.time.story = back.time;
  return true;
}

/**
 * Every story begun and not finished: the one in progress first.
 * @param {object} save
 */
export const stories = (save) => [save, save.aside?.state, ...(save.waiting ?? []).map((w) => w.state)].filter(Boolean);

/**
 * Rites and shards found in any of these stories: the survival never loses one.
 * @param {object} save
 * @returns {{ rites: string[], owned: string[] }}
 */
export const treasures = (save) => ({
  rites: [...new Set(stories(save).flatMap((s) => Object.keys(s.hero.rites)))],
  owned: [...new Set(stories(save).flatMap((s) => s.hero.owned))],
});

/**
 * Checks the photographs of a save, with the function that checks a save.
 * @param {any} photos
 * @param {(from: any) => object} repair
 */
export const mendPhotos = (photos, repair) =>
  Object.fromEntries(
    Object.entries(photos && typeof photos === "object" ? photos : {})
      .filter(([n, p]) => /^[1-9]$/.test(n) && p && typeof p === "object" && p.night === Number(n))
      .map(([n, p]) => [n, mendState(p, repair)]),
  );

/**
 * Checks the state of a story.
 * @param {any} from
 * @param {(from: any) => object} repair
 */
export const mendState = (from, repair) =>
  state(repair({ ...Object.fromEntries(STORY.map((k) => [k, from[k]])), shape: 5, started: true }));
