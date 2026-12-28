/** Screens of the survival: what the ship wears, one reinforcement in three between two waves, the end of an attempt. */
import { SHARDS } from "./build.js";
import { BRIEF } from "./cards.js";
import { h } from "./dom.js";
import { lasted } from "./keeper.js";
import { LEVELS } from "./levels.js";
import { RITES } from "./rites.js";
import { EVERY, kitOf, noBest, PERKS } from "./survival.js";

/** Rites worn at once, as in the story. */
const WORN = 2;

/** Shards set at once, as in the story. */
const SET = 3;

/** The four records, in the order of the page. */
const RECORDS = {
  wave: ["Vague", (v) => v],
  kills: ["Abattus", (v) => v],
  longest: ["Meilleure suite", (v) => v],
  time: ["Durée", (v) => lasted(v)],
};

/**
 * Creates the screens of the survival.
 * @param {{ save: object, audio: object }} game
 * @param {object} panels
 */
export function createArena({ save, audio }, panels) {
  const { button, hide, keep, main, redraw, show } = panels;
  const strong = (text) => h("strong", { text });

  /** Reinforcements worn, the most taken first. */
  const worn = (perks) =>
    h(
      "ul.perks",
      { "aria-label": "Tes renforts" },
      Object.entries(perks)
        .sort(([, a], [, b]) => b - a)
        .map(([k, n]) => h("li", { "data-hue": PERKS[k].hue }, PERKS[k].name, n > 1 && h("b", { text: ` ×${n}` }))),
    );

  return {
    /** What the ship wears. Resolves with "new", "resume" or "home". */
    arena: () =>
      new Promise((done) => {
        const { hero, survival } = save;
        const kit = kitOf(save);
        survival.level ??= save.settings.level;
        // A power can have been lost with a page brought from elsewhere: only what is owned is worn.
        kit.worn = kit.worn.map((k) => (hero.rites[k] ? k : null));
        kit.set = kit.set.filter((k) => hero.owned.includes(k));
        survival.kit = kit;
        const go = (what) => () => (keep(), hide(), done(what));
        const body = h("div.panel");
        const toggle = (list, k, most) => {
          const rest = list.filter((x) => x && x !== k);
          // Full: the oldest one leaves, so that one touch is always enough.
          return list.includes(k) ? rest : [...rest, k].slice(-most);
        };
        const row = (name, most, all, on, words, pick) =>
          all.length > 0 &&
          h(
            "fieldset.kit",
            {},
            h("legend", { text: `${name}, ${on.filter(Boolean).length} sur ${most}` }),
            all.map((k) =>
              h(
                "button.chip",
                {
                  type: "button",
                  "data-key": k,
                  "data-hue": words(k)[2],
                  "aria-pressed": String(on.includes(k)),
                  onclick: () => (audio.cue("seal"), pick(k), keep(), draw(k)),
                },
                strong(words(k)[0]),
                h("small", { text: words(k)[1] }),
              ),
            ),
          );
        const draw = (focus) => {
          const best = survival.best[survival.level] ?? noBest();
          const { run } = survival;
          redraw(
            body,
            focus,
            h("h1.small", { text: "Survie" }),
            h("p", { text: `Des vagues sans fin. Une étoile déjà vaincue revient toutes les ${EVERY} vagues.` }),
            run &&
              h(
                "div.choices.wide",
                {},
                main(`Continuer à la vague ${run.wave}`, go("resume"), { cue: "launch" }),
                h("p.note", { text: `Niveau ${LEVELS[run.level].name}. Une nouvelle tentative efface celle-ci.` }),
              ),
            h(
              "div.steps",
              { role: "group", "aria-label": "Difficulté" },
              Object.entries(LEVELS).map(([k, l]) =>
                h(
                  "button.chip",
                  {
                    type: "button",
                    "data-key": k,
                    "aria-pressed": String(survival.level === k),
                    onclick: () => (audio.cue("touch"), (survival.level = k), keep(), draw(k)),
                  },
                  strong(l.name),
                ),
              ),
            ),
            h("p.record", {
              text: best.wave
                ? `Record : vague ${best.wave}, ${best.kills} abattus, ${best.longest} à la suite.`
                : "Aucun record à ce niveau.",
            }),
            row(
              "Rites",
              WORN,
              Object.keys(hero.rites),
              kit.worn,
              (k) => [RITES[k].name, BRIEF[k], RITES[k].hue],
              (k) => {
                const list = toggle(kit.worn, k, WORN);
                kit.worn = [list[0] ?? null, list[1] ?? null];
              },
            ),
            row(
              "Éclats",
              SET,
              hero.owned,
              kit.set,
              (k) => [SHARDS[k].name, SHARDS[k].text, SHARDS[k].hue],
              (k) => (kit.set = toggle(kit.set, k, SET)),
            ),
            h(
              "div.choices.wide.stay",
              {},
              (run ? button : main)(run ? "Nouvelle tentative" : "Se lancer", go("new"), { cue: "launch" }),
              button("Revenir à l'accueil", go("home")),
            ),
          );
        };
        draw();
        show("arena", body);
      }),

    /**
     * One reinforcement in three. Resolves with the one chosen, or null to stop there for now.
     * @param {object} run
     */
    perk: (run) =>
      new Promise((done) => {
        const go = (k) => () => (hide(), done(k));
        const take = (k) => () => (audio.cue("level"), go(k)());
        show(
          "perk",
          h("p.kicker", { text: `Vague ${run.wave} tenue` }),
          h("h1.ask", { text: "Prends un renfort" }),
          h(
            "div.answers",
            {},
            run.offer.map((k, i) =>
              h(
                "button.answer",
                { type: "button", "data-first": i === 0, "data-hue": PERKS[k].hue, onclick: take(k) },
                h("strong", {}, PERKS[k].name, run.perks[k] && h("b", { text: ` ×${run.perks[k] + 1}` })),
                h("small", { text: PERKS[k].text }),
              ),
            ),
          ),
          h("p.note", {
            text: `${run.lives} ${run.lives > 1 ? "vies" : "vie"}. ${(run.wave + 1) % EVERY ? `Vague ${run.wave + 1} ensuite.` : "Une étoile arrive."}`,
          }),
          Object.keys(run.perks).length > 0 && worn(run.perks),
          button("Garder pour plus tard", go(null)),
        );
      }),

    /**
     * End of an attempt. Resolves with "again", "arena" or "home".
     * @param {object} run
     * @param {string[]} beaten records that have just fallen
     */
    over: (run, beaten) =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        const best = save.survival.best[run.level];
        show(
          "over",
          h(
            "div.panel",
            {},
            h("p.kicker", { text: `Survie, ${LEVELS[run.level].name}` }),
            h("h1.small", { text: `Vague ${run.wave}` }),
            h("p.xp-line", {
              text: beaten.includes("wave") ? "Nouveau record" : `Record : vague ${best.wave}`,
            }),
            h(
              "dl.tally",
              {},
              Object.entries(RECORDS).map(([k, [name, say]]) =>
                h(
                  "div",
                  { class: beaten.includes(k) ? "beaten" : null },
                  h("dt", {}, name, beaten.includes(k) && h("small", { text: " record" })),
                  h("dd", { text: say(run[k]) }),
                ),
              ),
            ),
            Object.keys(run.perks).length > 0 && worn(run.perks),
            h(
              "div.choices.wide",
              {},
              main("Rejouer", go("again"), { cue: "launch" }),
              button("Changer d'équipement", go("arena")),
              button("Revenir à l'accueil", go("home")),
            ),
          ),
        );
      }),
  };
}
