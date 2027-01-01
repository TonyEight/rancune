/**
 * Photographs of the nights, and the way back to one of them once the story is finished.
 *
 * A night is photographed when it opens. Reopening it puts the story, the ship and the purse back as they were. What the
 * player has become since waits aside, and comes back whole when the other end is reached: nothing is won by it.
 */

/** What a story is made of, by opposition to the settings, the records and the survival. */
const STORY = [
  "cycle", "night", "hours", "step", "place", "lives", "grip", "scars", "ashes", "done", "flags", "trust", "voices", "known",
  "trips", "oaths", "sold", "lent", "fell", "tempted", "lost", "again", "hero",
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
