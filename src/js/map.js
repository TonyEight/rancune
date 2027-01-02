/** Between the fights: map of the night, hull of the ship, what someone asks, what the player receives. */

import { FORMS } from "./arms.js";

import { buildOf, QUALITIES, QUALITY_MAX, SHARDS, toNext } from "./build.js";
import { answers } from "./cards.js";
import { slashes } from "./cuts.js";
import { h } from "./dom.js";
import { asks, LIFE_COST, mend, waysOut } from "./fate.js";
import { rising, VEILED, YESTERDAY } from "./links.js";
import { nightAt } from "./nights.js";

import { RITES } from "./rites.js";
import { MEMORIES } from "./losses.js";

import { VOICES } from "./story.js";

/** Names of the nights. The sixth is not one, the last has already happened. */
const COUNT = ["Première nuit", "Deuxième nuit", "Troisième nuit", "Quatrième nuit", "Cinquième nuit", "Le lendemain", "La nuit du bac"];

/**
 * Name of a night.
 * @param {number} n
 */
export const nightName = (n) => COUNT[n - 1];

/**
 * What the night is about, in one sentence that starts with the moment.
 * @param {number} n
 */
export const aimOf = (n) => {
  const { aim, day } = nightAt(n);
  return `${day ? "Aujourd'hui" : n > 6 ? "Cette fois" : "Ce soir"} : ${aim[0].toLowerCase()}${aim.slice(1)}`;
};

/**
 * A number with its word, in the plural when needed.
 * @param {number} n
 * @param {string} word
 */
const many = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;

/** What a danger is worth in words. */
const DANGERS = ["", "", "Danger élevé", "Danger extrême"];

/**
 * Creates the screens between the fights.
 * @param {{ save: object, audio: object, pose: (place: string) => void, trial: (id: string) => Promise<void> }} game
 * @param {object} panels
 * @param {object} books
 */
export function createMap({ save, audio, director, pose, trial }, panels, books) {
  const { button, hide, keep, main, redraw, show } = panels;
  const strong = (text) => h("strong", { text });
  const built = () => buildOf(save.hero, save.settings.level, save.settings.fine);

  const map = {
    /**
     * Opens a night, or a game left for a long time: chapter, aim, what happened the night before, who the star is.
     */
    chapter: () =>
      new Promise((done) => {
        const { title, day, star } = nightAt(save.night);
        const before = YESTERDAY[save.night - 1];
        const sky = rising(star);
        show(
          "chapter",
          // The day has not been cut yet.
          !day && slashes(save.night * 3 + 2),
          h(
            "div.panel",
            {},
            h("p.kicker", { text: nightName(save.night) }),
            h("h1.small", { text: title }),
            h("p.aim", { text: aimOf(save.night) }),
            // The day pretends that nothing happened before it.
            before && [h("h2", { text: save.night > 1 && save.night < 7 ? "Hier" : "Jusqu'ici" }), h("p", { text: before })],
            sky && [h("h2", { text: VEILED[star] ? sky.rank : `${sky.rank} : ${nightAt(save.night).name}` }), h("p", { text: sky.text })],
            main("Continuer", () => (hide(), done())),
          ),
        );
      }),

    /** The hull: qualities, shards, lives. Resolves when the player goes back to the map. */
    hull: () =>
      new Promise((done) => {
        const { hero } = save;
        const body = h("div.panel");
        const back = () => {
          hide();
          pose("map");
          done();
        };
        const draw = (focus) => {
          const b = built();
          const lives = Math.min(save.lives ?? b.lives, b.lives);
          const rows = Object.entries(QUALITIES).map(([k, q]) => {
            const v = hero.qualities[k];
            const can = hero.points > 0 && v < QUALITY_MAX;
            return h(
              "div.quality",
              {},
              h("div", {}, strong(q.name), h("small", { text: q.text })),
              h(
                "span.pips",
                { "aria-hidden": "true" },
                Array.from({ length: QUALITY_MAX }, (_, i) => h(i < v ? "i.on" : "i")),
              ),
              h(
                "button.plus",
                {
                  type: "button",
                  "data-key": k,
                  "aria-label": `${q.name}, ${v} sur ${QUALITY_MAX}. ${can ? "Ajouter un point" : hero.points ? "Au maximum" : "Aucun point à placer"}`,
                  "aria-disabled": can ? null : "true",
                  onclick: () => {
                    if (!can) return;
                    hero.qualities[k]++;
                    hero.points--;
                    audio.cue("seal");
                    keep();
                    draw(k);
                  },
                },
                can ? "+" : v,
              ),
            );
          });
          redraw(
            body,
            focus,
            h("h1.small", { text: "La coque" }),
            h(
              "div.level",
              {},
              h("span", { text: `Niveau ${hero.level}` }),
              h("span.xp", {
                "--v": hero.xp / toNext(hero.level),
                role: "img",
                "aria-label": `${hero.xp} points d'expérience sur ${toNext(hero.level)}`,
              }),
              h("span", { text: hero.points ? `${many(hero.points, "point")} à placer` : many(save.ashes, "cendre") }),
            ),
            h("div.qualities", {}, rows),
            h(
              "div.slots",
              { role: "group", "aria-label": "Éclats sertis sur la coque" },
              [0, 1, 2].map((i) => {
                const k = hero.set[i];
                return h(
                  "button.slot",
                  {
                    type: "button",
                    class: k ? "slot full" : "slot",
                    "data-key": `slot${i}`,
                    onclick: async () => (await map.shards(), draw(`slot${i}`)),
                  },
                  k ? SHARDS[k].name : hero.owned.length > hero.set.length ? "Sertir un éclat" : "Vide",
                );
              }),
            ),
            lives < b.lives &&
              button(
                `Recoudre une vie pour ${LIFE_COST} cendres (${lives} sur ${b.lives})`,
                () => {
                  if (!mend(save)) return;
                  audio.cue("level");
                  keep();
                  draw("mend");
                },
                { class: "raise", "data-key": "mend", disabled: save.ashes < LIFE_COST },
              ),
            // The forms already opened can be changed: trying the other one is half of the pleasure.
            FORMS.needles.map(
              (two, i) =>
                hero.forms[i] &&
                h(
                  "fieldset.kit",
                  {},
                  h("legend", { text: i ? "Aiguilles, deuxième forme" : "Aiguilles, première forme" }),
                  Object.entries(two).map(([k, f]) =>
                    h(
                      "button.chip",
                      {
                        type: "button",
                        "data-key": k,
                        "data-hue": "pale",
                        "aria-pressed": String(hero.forms[i] === k),
                        onclick: () => (audio.cue("seal"), (hero.forms[i] = k), keep(), draw(k)),
                      },
                      strong(f.name),
                      h("small", { text: f.text }),
                    ),
                  ),
                ),
            ),
            main("Revenir à la carte", back, { "data-back": true }),
          );
        };
        pose("hull");
        draw();
        show("camp", body);
      }),

    /** Chooses the shards set on the hull, three at most. */
    shards() {
      const { hero } = save;
      const list = h("div.list");
      const hint = h("p.note", { role: "status" });
      const draw = (focus) =>
        redraw(
          list,
          focus,
          hero.owned.length
            ? hero.owned.map((k) => {
                const on = hero.set.includes(k);
                return h(
                  "button.shard",
                  {
                    type: "button",
                    "data-key": k,
                    "aria-pressed": String(on),
                    onclick: () => {
                      if (on) hero.set = hero.set.filter((x) => x !== k);
                      else if (hero.set.length < 3) hero.set.push(k);
                      else return void (hint.textContent = "La coque porte trois éclats. Retires-en un d'abord.");
                      hint.textContent = "";
                      audio.cue("seal");
                      keep();
                      draw(k);
                    },
                  },
                  strong(SHARDS[k].name),
                  answers("shard", k),
                );
              })
            : h("p", { text: "Tu n'as encore aucun éclat. Ils se trouvent sur les restes des combats." }),
        );
      draw();
      return panels.dialog(
        "Éclats d'étoile",
        h("p", { text: "Trois éclats au plus agissent en même temps. Touche pour sertir ou retirer." }),
        hint,
        list,
      );
    },

    /**
     * What has just been received or lost.
     * @param {object[]} got
     */
    gains: (got) =>
      new Promise((done) => {
        const words = {
          rite: ({ id, slot, rank, known }) => [
            RITES[id].name,
            known ? `Rite déjà connu : ton ${slot ? "second" : "premier"} emplacement passe au rang ${rank}.` : answers("rite", id),
            known ? "Emplacement élevé" : "Rite",
            RITES[id].hue,
          ],
          voice: ({ id }) => [...VOICES[id], "Un nom", "bone"],
          lost: ({ id }) => ["Un nom s'efface", `${VOICES[id][0].split(",")[0]}. Tu l'avais écrit. La page est blanche.`, "Perdu", "red"],
          back: ({ id }) => [MEMORIES[id].name, MEMORIES[id].back, "Rendu", "bone"],
          shard: ({ id }) => [SHARDS[id].name, answers("shard", id), "Éclat", "pale"],
          ashes: ({ n }) => [many(n, "cendre"), "Pour élever un rite ou recoudre une vie.", "Cendres", "gold"],
          heal: () => ["Coque réparée", "Toutes tes vies sont revenues.", "Repos", "pale"],
          hours: ({ n }) => [
            n > 0 ? "Une heure de plus" : n < -1 ? `${-n} heures de moins` : "Une heure de moins",
            "La nuit s'en souvient.",
            "Temps",
            "bone",
          ],
          grip: ({ n }) => [
            n > 0 ? "L'emprise monte" : "L'emprise recule",
            n > 0 ? "Algol s'est nourrie de ce que tu viens de faire." : "Algol te tient un peu moins.",
            "Algol",
            n > 0 ? "red" : "pale",
          ],
        };
        const fresh = got.find((g) => g.kind === "rite" && !g.known);
        setTimeout(() => audio.cue(got.some((g) => g.kind === "lost") ? "fall" : "level"), 250);
        show(
          "gains",
          h(
            "div.panel",
            {},
            got.map((g) => {
              const [name, text, kind, hue] = words[g.kind](g);
              return h("div.gain", { "data-hue": hue }, h("small", { text: kind }), strong(name), h("p", {}, text));
            }),
            // A new rite is tried at once, as many times as wanted. Going on stays one touch away.
            fresh && main("L'essayer, dix secondes", () => trial(fresh.id), { cue: "launch" }),
            (fresh ? button : main)("Continuer", () => (hide(), done())),
          ),
        );
      }),

    /** The last choice of the story. Resolves with the name of an ending. */
    ending: () =>
      new Promise((done) =>
        show(
          "choice",
          h("h1.ask", { text: "Que fais-tu de la nuit ?" }),
          h(
            "div.answers",
            {},
            waysOut(save).map((e) =>
              h(
                "button.answer",
                {
                  type: "button",
                  class: e.open ? (e.need ? "answer earned" : "answer") : "answer closed",
                  "aria-disabled": e.open ? null : "true",
                  onclick: () => e.open && (audio.cue("fall"), hide(), done(e.id)),
                },
                strong(e.name),
                h("small", { text: e.open ? e.text : e.lack }),
              ),
            ),
          ),
        ),
      ),
  };
  return map;
}
