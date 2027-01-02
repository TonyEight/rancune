/** Screens of the survival: what the ship wears, one reinforcement in three between two waves, the end of an attempt. */
import { SHARDS } from "./build.js";
import { FORMS, PILOTS } from "./arms.js";
import { scoreCard } from "./card.js";
import { autopsy, BRIEF, featLines, forms } from "./cards.js";
import { dayOf, LENGTH, readable, today } from "./daily.js";
import { h } from "./dom.js";
import { LASTS, spaced } from "./interest.js";
import { hand, lasted } from "./keeper.js";
import { beside, icon, ICONS } from "./panels.js";
import { LEVELS } from "./levels.js";
import { treasures } from "./reopen.js";
import { RITES } from "./rites.js";
import { coatsOf } from "./feats.js";
import { COATS } from "./ships.js";
import { depthOf, POWERS } from "./dark.js";
import { evolving, EVERY, flowed, fullAt, kitOf, LATE, met, noBest, PERKS, pilotsOf } from "./survival.js";

/** Rites worn at once, as in the story. */
const WORN = 2;

/** Shards set at once, as in the story. */
const SET = 3;

/** The five records, in the order of the page. */
const RECORDS = {
  wave: ["Vague", (v) => v],
  points: ["Points", spaced],
  kills: ["Abattus", (v) => v],
  longest: ["Meilleure suite", (v) => v],
  time: ["Durée", (v) => lasted(v)],
};

/**
 * Words before what the last copy of a reinforcement adds.
 * @param {string} id
 * @param {number} n copies already worn
 */
const lastCopy = (id, n) => {
  const full = fullAt(id);
  if (n >= full) return "Acquis : ";
  if (n + 1 === full) return "Maintenant : ";
  return full === 2 ? "Au 2e : " : `Au ${full}e : `;
};

/**
 * Creates the screens of the survival.
 * @param {{ save: object, audio: object, director: object, stage: object }} game
 * @param {object} panels
 */
export function createArena({ save, audio, director, stage }, panels) {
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

  /** The challenge of the day: one line, apart from what the ship wears. */
  const challenge = (go) => {
    const { run, score, held } = today(save, dayOf(new Date()));
    const said =
      score !== null
        ? `Fait : ${spaced(score)} points, ${held} ${held > 1 ? "vagues" : "vague"} sur ${LENGTH}`
        : run
          ? `En cours, à la vague ${run.wave} sur ${LENGTH}`
          : `${LENGTH} vagues, un seul essai`;
    return h(
      "button.day-line",
      { type: "button", "data-key": "daily", onclick: () => (audio.cue("launch"), go("daily")()) },
      h("strong", { text: "Défi du jour" }),
      h("span", { text: said }),
    );
  };

  /**
   * Stands the ship in the middle of the empty part of the page, whatever its size.
   * @param {HTMLElement} box
   */
  const stand = (box) => {
    const { left, top, width, height } = box.getBoundingClientRect();
    if (!director.puppet || !width) return;
    const unit = (2 * stage.half) / innerHeight;
    Object.assign(director.puppet, {
      x: (left + width / 2 - innerWidth / 2) * unit,
      // A little above the middle: its name is written under it.
      y: (innerHeight / 2 - top - height * 0.46) * unit,
      size: Math.min(width * 0.26, height * 0.29) * unit,
    });
  };

  return {
    /**
     * What the ship wears, for the survival or for the crossing. Resolves with "new", "resume", "home", or what the page adds.
     * @param {object | null} [page] what the crossing says instead of the survival, see quay.js
     */
    arena: (page = null) =>
      new Promise((done) => {
        const { survival } = save;
        const { rites, owned } = treasures(save);
        const kit = kitOf(save);
        survival.level ??= save.settings.level;
        // A power can have been lost with a page brought from elsewhere: only what is owned is worn.
        kit.worn = kit.worn.map((k) => (rites.includes(k) ? k : null));
        kit.set = kit.set.filter((k) => owned.includes(k));
        const [pilots, coats] = [pilotsOf(save), coatsOf(save)];
        if (!pilots.includes(kit.pilot)) kit.pilot = "ilan";
        if (!coats.includes(kit.coat)) kit.coat = null;
        survival.kit = kit;
        /** The empty part of the page: the ship is behind it. */
        const showcase = h("div.showcase", { role: "img" });
        const watch = new ResizeObserver(() => stand(showcase));
        const go = (what) => () => (keep(), watch.disconnect(), hide(), done(what));
        const body = h("div.deck");
        let tab = "pilot";
        // The rules open by themselves the first time only.
        const first = page ? "ferry" : "arena";
        let rules = !save.learned[first];
        save.learned[first] = 1;
        /** Last rite and last shard touched: the one whose words are shown. */
        const read = { rites: kit.worn[0], shards: kit.set[0] };
        const toggle = (list, k, most) => {
          const rest = list.filter((x) => x && x !== k);
          // Full: the oldest one leaves, so that one touch is always enough.
          return list.includes(k) ? rest : [...rest, k].slice(-most);
        };
        /** One button among several. */
        const pick = (k, on, props, act, ...inside) =>
          h(
            "button",
            {
              type: "button",
              "data-key": k,
              "aria-pressed": String(on),
              ...props,
              onclick: () => (audio.cue("seal"), act(), keep(), draw(k)),
            },
            ...inside,
          );
        /** Powers of the hero: the words of the last one touched, then all the names. */
        const powers = (what, all, on, words, none, act) => {
          const said = read[what] ?? all[0];
          if (!all.length) return [h("p.told", { text: none })];
          return [
            h("p.told", { "aria-live": "polite" }, strong(`${words(said)[0]}. `), words(said)[1]),
            h(
              "div.picks",
              {},
              all.map((k) =>
                pick(k, on.includes(k), { class: "chip", "data-hue": words(k)[2] }, () => ((read[what] = k), act(k)), words(k)[0]),
              ),
            ),
          ];
        };

        const TABS = {
          pilot: [
            "Pilote",
            () => [
              h(
                "div.picks.pilots",
                {},
                pilots.map((k) =>
                  pick(k, kit.pilot === k, { class: "chip", "data-hue": PILOTS[k].hue }, () => (kit.pilot = k), PILOTS[k].name),
                ),
              ),
              h("p.told", { "aria-live": "polite", text: PILOTS[kit.pilot].text }),
              h("p.note", {
                text: `Pouvoirs obscurs : ${POWERS[kit.pilot]
                  .slice(0, depthOf(met(save).stars.length))
                  .map((p) => p.name)
                  .join(", ")}.`,
              }),
              pilots.length < Object.keys(PILOTS).length && h("p.note", { text: "D'autres pilotes viendront avec l'histoire." }),
            ],
          ],
          rites: [
            `Rites %/${WORN}`,
            () =>
              powers(
                "rites",
                rites,
                kit.worn,
                (k) => [RITES[k].name, BRIEF[k], RITES[k].hue],
                "Aucun rite pour l'instant : l'histoire t'en donnera.",
                (k) => {
                  const list = toggle(kit.worn, k, WORN);
                  kit.worn = [list[0] ?? null, list[1] ?? null];
                },
              ),
          ],
          shards: [
            `Éclats %/${SET}`,
            () =>
              powers(
                "shards",
                owned,
                kit.set,
                (k) => [SHARDS[k].name, SHARDS[k].text, SHARDS[k].hue],
                "Aucun éclat pour l'instant : l'histoire t'en donnera.",
                (k) => (kit.set = toggle(kit.set, k, SET)),
              ),
          ],
          paint: [
            "Peinture",
            () => [
              h(
                "div.dyes",
                {},
                [null, ...coats].map((k) =>
                  pick(
                    k ?? "bare",
                    kit.coat === k,
                    {
                      class: "dye",
                      "aria-label": k ? COATS[k].name : "D'origine",
                      "--dye": k ? COATS[k].swatch : PILOTS[kit.pilot].swatch,
                    },
                    () => (kit.coat = k),
                  ),
                ),
              ),
              coats.length < Object.keys(COATS).length && h("p.note", { text: "Chaque exploit réussi ouvre une peinture." }),
            ],
          ],
        };
        if (page) (delete TABS.paint, (TABS.names = page.register(kit, pick, read)));
        const names = Object.keys(TABS);
        const open = (k) => (audio.cue("touch"), (tab = k), draw(`tab-${k}`));
        /** Left and right go from one tab to the next, as everywhere else. */
        const slide = (e) => {
          const next = beside(names, tab, e);
          if (next) open(next);
        };

        const draw = (focus) => {
          const best = survival.best[survival.level] ?? noBest();
          const { run } = page ? save.crossing : survival;
          const coat = kit.coat ? COATS[kit.coat].name : "D'origine";
          wear(kit);
          showcase.setAttribute("aria-label", `Ton vaisseau : ${PILOTS[kit.pilot].name}, peinture ${coat}`);
          showcase.replaceChildren(strong(PILOTS[kit.pilot].name), h("span", { text: coat }));
          const counts = { rites: kit.worn.filter(Boolean).length, shards: kit.set.length };
          const scrolled = body.querySelector(".drawer")?.dataset.tab === tab ? body.querySelector(".drawer").scrollTop : 0;
          redraw(
            body,
            null,
            h(
              "header.top",
              {},
              h(
                "button.back",
                {
                  type: "button",
                  "data-back": true,
                  "aria-label": "Revenir à l'accueil",
                  onclick: () => (audio.cue("touch"), go("home")()),
                },
                icon(ICONS.back),
              ),
              h("h1", { text: page ? "La traversée" : "Survie" }),
              h(
                "button.ask",
                {
                  type: "button",
                  "data-key": "rules",
                  "aria-label": "Les règles",
                  "aria-expanded": String(rules),
                  onclick: () => (audio.cue("touch"), (rules = !rules), draw("rules")),
                },
                "?",
              ),
            ),
            page ? page.line(go) : challenge(go),
            showcase,
            rules &&
              (page?.brief() ??
                h(
                  "div.brief",
                  {},
                  h("p", {
                    text: `Des vagues de plus en plus dures. Une étoile déjà vaincue revient toutes les ${EVERY} vagues. Après la vague ${LATE}, plus rien ne te soigne.`,
                  }),
                  h("p", {
                    text: `Riposte, percée, frappe juste, rite, pouvoir obscur : chacun ajoute 1 au multiplicateur de points pendant ${LASTS} secondes.`,
                  }),
                  best.wave > 0 &&
                    h("p", {
                      text: `Record : ${best.points ? `${spaced(best.points)} points, ` : ""}${best.kills} abattus, ${best.longest} à la suite.`,
                    }),
                )),
            h(
              "div.tabs",
              { role: "tablist", "aria-label": "Préparer le vaisseau", onkeydown: slide },
              names.map((k) =>
                h("button", {
                  type: "button",
                  role: "tab",
                  id: `tab-${k}`,
                  "data-key": `tab-${k}`,
                  "aria-selected": String(k === tab),
                  "aria-controls": "drawer",
                  tabindex: k === tab ? "0" : "-1",
                  onclick: () => open(k),
                  text: TABS[k][0].replace("%", counts[k]),
                }),
              ),
            ),
            h(
              "div.drawer",
              { id: "drawer", role: "tabpanel", "aria-labelledby": `tab-${tab}`, "data-tab": tab, tabindex: "0" },
              TABS[tab][1](),
            ),
            h(
              "footer.launch",
              { class: run ? "launch two" : "launch" },
              h(
                "div.steps",
                { role: "group", "aria-label": "Difficulté" },
                Object.entries(LEVELS).map(([k, l]) =>
                  h("button", {
                    type: "button",
                    "data-key": k,
                    "aria-pressed": String(survival.level === k),
                    onclick: () => (audio.cue("touch"), (survival.level = k), keep(), draw(k)),
                    text: l.name,
                  }),
                ),
              ),
              run &&
                main("", go("resume"), {
                  cue: "launch",
                  inside: [
                    page ? page.resume(run) : `Continuer à la vague ${run.wave}`,
                    h("small", { text: `Niveau ${LEVELS[run.level].name}` }),
                  ],
                }),
              (run ? button : main)("", go("new"), {
                cue: "launch",
                inside: [
                  page ? "Nouvelle nuit" : run ? "Nouvelle tentative" : "Se lancer",
                  h("small.record", {
                    text: run
                      ? "Elle efface celle-ci"
                      : page
                        ? "Cinq rades, douze minutes"
                        : best.wave
                          ? `Record : vague ${best.wave}${flowed(best.flow)}`
                          : "Aucun record à ce niveau",
                  }),
                ],
              }),
            ),
          );
          body.querySelector(".drawer").scrollTop = scrolled;
          if (focus) body.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
          stand(showcase);
        };
        draw();
        show("arena", body);
        stand(showcase);
        watch.observe(showcase);
      }),

    /**
     * The star of the last wave has fallen: the day rises. Resolves with "home" or "stay".
     * @param {object} run
     */
    dawn: (run) =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        flown(run);
        show(
          "perk",
          h("p.kicker", { text: `Vague ${run.wave} tenue` }),
          h("h1.ask", { text: "Le jour se lève" }),
          h("p.said", { text: "La nuit est finie, et tu es encore là. C'est gagné." }),
          h("p.note", {
            text: `${spaced(run.points)} points, et ils sont à toi. Si tu restes, tout compte double, mais tu n'encaisses que lorsqu'une étoile tombe. Abattu avant, tu perds ce que tu n'as pas encaissé.`,
          }),
          h("div.choices.wide", {}, main("Rentrer", go("home")), button("En tenter une de plus", go("stay"), { cue: "launch" })),
        );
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
                h("small.last", {}, h("b", { text: lastCopy(k, run.perks[k] ?? 0) }), PERKS[k].last),
              ),
            ),
          ),
          h("p.note", {
            text: `${run.lives} ${run.lives > 1 ? "vies" : "vie"}. ${(run.wave + 1) % EVERY ? `Vague ${run.wave + 1} ensuite.` : "Une étoile arrive."}${run.purse ? ` ${spaced(run.purse)} points à encaisser.` : ""}`,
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
     * @param {object | null} w the last wave, as it ended, or null when the player went home with the day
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
            h("h1.small", { text: run.dawn || run.rising ? `L'aube, vague ${run.wave}` : `Vague ${run.wave}` }),
            run.purse > 0 && h("p.said", { text: `${spaced(run.purse)} points sont restés là-haut.` }),
            h("p.xp-line", {
              text: beaten.includes("wave") ? `Nouveau record${flowed(best.flow)}` : `Record : vague ${best.wave}${flowed(best.flow)}`,
            }),
            w ? autopsy(w) : h("p.said", { text: "Tu rentres avec le jour. Personne ne t'a fait tomber." }),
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
              h("div", {}, h("dt", { text: "Multiplicateur" }), h("dd", { text: `×${run.peak}` })),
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
            h("h1.small", { text: `${spaced(score)} points` }),
            h("p.xp-line", {
              text: counts
                ? record
                  ? "Ton meilleur score"
                  : `Ton meilleur : ${spaced(save.daily.best)}`
                : `Entraînement. Ton score du jour reste ${spaced(save.daily.score)}.`,
            }),
            run.held >= LENGTH ? h("p.said", { text: "Les dix vagues sont tenues." }) : autopsy(w),
            featLines(feats),
            h(
              "dl.tally",
              {},
              line("Vagues tenues", `${run.held} sur ${LENGTH}`),
              line("Multiplicateur", `×${run.peak}`),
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
