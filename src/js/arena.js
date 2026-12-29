/** Screens of the survival: what the ship wears, one reinforcement in three between two waves, the end of an attempt. */
import { SHARDS } from "./build.js";
import { FORMS, PILOTS } from "./arms.js";
import { scoreCard } from "./card.js";
import { autopsy, BRIEF, featLines, forms } from "./cards.js";
import { dayOf, LENGTH, readable, today } from "./daily.js";
import { h } from "./dom.js";
import { hand, lasted } from "./keeper.js";
import { LEVELS } from "./levels.js";
import { RITES } from "./rites.js";
import { coatsOf } from "./feats.js";
import { COATS } from "./ships.js";
import { evolving, EVERY, flowed, fullAt, kitOf, LATE, noBest, PERKS, pilotsOf } from "./survival.js";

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
 * Words before what the last copy of a reinforcement adds.
 * @param {string} id
 * @param {number} n copies already worn
 */
const stage = (id, n) => {
  const full = fullAt(id);
  if (n >= full) return "Acquis : ";
  if (n + 1 === full) return "Maintenant : ";
  return full === 2 ? "Au 2e : " : `Au ${full}e : `;
};

/**
 * Creates the screens of the survival.
 * @param {{ save: object, audio: object, director: object }} game
 * @param {object} panels
 */
export function createArena({ save, audio, director }, panels) {
  const { button, hide, keep, main, redraw, show } = panels;
  const strong = (text) => h("strong", { text });

  /** Shows the ship of a pilot, and its paint, behind the page. */
  const wear = ({ pilot, coat = null }) => director.puppet && Object.assign(director.puppet, { pilot, coat });

  /** Same thing for an attempt in progress: the challenge of the day flies without paint. */
  const flown = (run) => wear({ pilot: run.pilot, coat: run.day ? null : save.survival.kit?.coat });

  /** Reinforcements worn, the most taken first. */
  const worn = (perks) =>
    h(
      "ul.perks",
      { "aria-label": "Tes renforts" },
      Object.entries(perks)
        .sort(([, a], [, b]) => b - a)
        .map(([k, n]) =>
          h(
            "li",
            { "data-hue": PERKS[k].hue, class: n >= fullAt(k) ? "full" : null },
            PERKS[k].name,
            n > 1 && h("b", { text: ` ×${n}` }),
            n >= fullAt(k) && h("span.sr", { text: ", complet" }),
          ),
        ),
    );

  /** The challenge of the day: one line that says where it stands, and the way in. */
  const challenge = (go) => {
    const { run, score, held, best } = today(save, dayOf(new Date()));
    const said =
      score !== null
        ? `Fait : ${score} points, ${held} ${held > 1 ? "vagues" : "vague"} sur ${LENGTH}. Le prochain arrive demain.`
        : run
          ? `En cours, à la vague ${run.wave} sur ${LENGTH}.`
          : `${LENGTH} vagues, les mêmes pour tout le monde. Seul le premier essai compte.`;
    return h(
      "button.way.daily",
      { type: "button", "data-key": "daily", onclick: () => (audio.cue("launch"), go("daily")()) },
      h("strong", { text: "Défi du jour" }),
      h("small", { text: `${said}${best ? ` Ton meilleur : ${best}.` : ""}` }),
    );
  };

  return {
    /** What the ship wears. Resolves with "new", "resume", "daily" or "home". */
    arena: () =>
      new Promise((done) => {
        const { hero, survival } = save;
        const kit = kitOf(save);
        survival.level ??= save.settings.level;
        // A power can have been lost with a page brought from elsewhere: only what is owned is worn.
        kit.worn = kit.worn.map((k) => (hero.rites[k] ? k : null));
        kit.set = kit.set.filter((k) => hero.owned.includes(k));
        const [pilots, coats] = [pilotsOf(save), coatsOf(save)];
        if (!pilots.includes(kit.pilot)) kit.pilot = "ilan";
        survival.kit = kit;
        const go = (what) => () => (keep(), hide(), done(what));
        const body = h("div.panel");
        const toggle = (list, k, most) => {
          const rest = list.filter((x) => x && x !== k);
          // Full: the oldest one leaves, so that one touch is always enough.
          return list.includes(k) ? rest : [...rest, k].slice(-most);
        };
        /** One choice among several, always made. */
        const one = (name, all, on, words, pick) =>
          h(
            "fieldset.kit",
            {},
            h("legend", { text: name }),
            all.map((k) =>
              h(
                "button.chip",
                {
                  type: "button",
                  "data-key": k ?? "bare",
                  "data-hue": words(k)[2],
                  "aria-pressed": String(on === k),
                  onclick: () => (audio.cue("seal"), pick(k), keep(), draw(k ?? "bare")),
                },
                strong(words(k)[0]),
                words(k)[1] && h("small", { text: words(k)[1] }),
              ),
            ),
          );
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
          wear(kit);
          redraw(
            body,
            focus,
            h("h1.small", { text: "Survie" }),
            h("p", {
              text: `Des vagues de plus en plus dures. Une étoile déjà vaincue revient toutes les ${EVERY} vagues. Après la vague ${LATE}, plus rien ne te soigne.`,
            }),
            challenge(go),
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
                ? `Record : vague ${best.wave}${flowed(best.flow)}, ${best.kills} abattus, ${best.longest} à la suite.`
                : "Aucun record à ce niveau.",
            }),
            one(
              "Pilote",
              pilots,
              kit.pilot,
              (k) => [PILOTS[k].name, PILOTS[k].text, PILOTS[k].hue],
              (k) => (kit.pilot = k),
            ),
            pilots.length < Object.keys(PILOTS).length && h("p.note", { text: "D'autres pilotes viendront avec l'histoire." }),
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
            coats.length > 0 &&
              one(
                "Peinture",
                [null, ...coats],
                kit.coat ?? null,
                (k) => [k ? COATS[k].name : "D'origine", "", "bone"],
                (k) => (kit.coat = k),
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
        flown(run);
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
                {
                  type: "button",
                  "data-first": i === 0,
                  "data-hue": PERKS[k].hue,
                  class: (run.perks[k] ?? 0) + 1 === fullAt(k) ? "answer last" : "answer",
                  onclick: take(k),
                },
                h("strong", {}, PERKS[k].name, run.perks[k] && h("b", { text: ` ×${run.perks[k] + 1}` })),
                h("small", { text: PERKS[k].text }),
                h("small.last", {}, h("b", { text: stage(k, run.perks[k] ?? 0) }), PERKS[k].last),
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
     * The weapon evolves: two forms, one is kept. Resolves once chosen.
     * @param {object} run
     */
    form: (run) =>
      new Promise((done) => {
        const { arm, name } = PILOTS[run.pilot];
        const i = evolving(run);
        flown(run);
        show(
          "perk",
          h("p.kicker", { text: `Vague ${run.wave}, ${i ? "deuxième" : "première"} évolution` }),
          h("h1.ask", { text: `L'arme ${name === "Ilan" ? "d'Ilan" : name === "Le Veilleur" ? "du Veilleur" : `de ${name}`} change` }),
          forms(FORMS[arm][i], (id) => (audio.cue("level"), hide(), done(id))),
          h("p.note", { text: "Ce choix tient jusqu'à la fin de la tentative." }),
        );
      }),

    /**
     * End of an attempt. Resolves with "again", "arena" or "home".
     * @param {object} run
     * @param {string[]} beaten records that have just fallen
     * @param {object} w the last wave, as it ended
     * @param {string[]} feats feats that have just been done
     */
    over: (run, beaten, w, feats = []) =>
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
              text: beaten.includes("wave") ? `Nouveau record${flowed(best.flow)}` : `Record : vague ${best.wave}${flowed(best.flow)}`,
            }),
            autopsy(w),
            featLines(feats),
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

    /**
     * End of the challenge of the day. Resolves with "arena" or "home".
     * @param {object} run
     * @param {{ score: number, counts: boolean, record: boolean }} closed
     * @param {object} w the last wave, as it ended
     * @param {string[]} feats
     */
    dayOver: (run, { score, counts, record }, w, feats = []) =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        const line = (name, value) => h("div", {}, h("dt", { text: name }), h("dd", { text: value }));
        const send = async () => {
          const canvas = await scoreCard(run, score, w.fatal?.picture);
          const blob = await new Promise((give) => canvas.toBlob(give, "image/jpeg", 0.88));
          if (!blob || !(await hand(`rancune-defi-${run.day}.jpg`, "image/jpeg", blob)))
            panels.notice("Le navigateur refuse d'enregistrer l'image.");
        };
        show(
          "over",
          h(
            "div.panel",
            {},
            h("p.kicker", { text: `Défi du ${readable(run.day)}` }),
            h("h1.small", { text: `${score} points` }),
            h("p.xp-line", {
              text: counts
                ? record
                  ? "Ton meilleur score"
                  : `Ton meilleur : ${save.daily.best}`
                : `Entraînement. Ton score du jour reste ${save.daily.score}.`,
            }),
            run.held >= LENGTH ? h("p.said", { text: "Les dix vagues sont tenues." }) : autopsy(w),
            featLines(feats),
            h(
              "dl.tally",
              {},
              line("Vagues tenues", `${run.held} sur ${LENGTH}`),
              line("Abattus", run.kills),
              line("Frappes justes", `${run.perfect} sur ${run.strikes}`),
              line("Ripostes", run.counters),
              line("Blessures", run.hurt),
            ),
            h(
              "div.choices.wide",
              {},
              main("Garder l'image du score", send),
              h("p.note", { text: "Rien n'est envoyé : tu choisis à qui la montrer." }),
              button("Revenir à la survie", go("arena")),
              button("Revenir à l'accueil", go("home")),
            ),
          ),
        );
      }),
  };
}
