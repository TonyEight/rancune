/** Menus of the whole game. Each screen is a promise kept by the player. */
import { buildOf, SHARDS } from "./build.js";
import { createArena } from "./arena.js";
import { createBooks } from "./books.js";
import { h } from "./dom.js";
import { easier, LEVELS } from "./levels.js";
import { createMap, nightName } from "./map.js";
import { nightAt } from "./nights.js";
import { createPanels } from "./panels.js";
import { FORMS } from "./arms.js";
import { answers, autopsy, featLines, forms } from "./cards.js";
import { home, installable, putHome } from "./home.js";
import { slashes } from "./cuts.js";
import { linked } from "./drive.js";
import { createKeeper, lasted } from "./keeper.js";
import { wordmark } from "./mark.js";
import { createReader } from "./reader.js";
import { ENDINGS, FALSE_END } from "./story.js";
import { open as survives } from "./survival.js";
import { createTalk } from "./talk.js";
import { NEWS, NUMBER, state, update } from "./updates.js";

/** The part of a fight reached before a defeat, in words. */
const ACTS = ["premier", "deuxième", "troisième"];

/** The name of the game, drawn, whose fifth letter is its mark. Read aloud as the word it hides. */
export const logo = () => h("h1.logo", {}, h("span.sr", { text: "Rancune" }), wordmark("wordmark"));

/**
 * Rank of a fight, and what was missing.
 * @param {{ rank: string, lack: string }} ranked
 */
const rankLine = ({ rank, lack }) =>
  h(
    "p.rank",
    { "data-rank": rank },
    h("span.sr", { text: "Rang " }),
    h("strong", { text: rank }),
    h("span", { text: lack || "Rien à redire." }),
  );

/**
 * Creates the menus.
 * @param {{ save: object, audio: object, taste: object, director: object, pose: (place: string) => void, lesson: () => Promise<void>, trial: (id: string) => Promise<void>, replay: (fight: object) => Promise<void> }} game
 */
export function createScreens(game) {
  const { save, audio, taste } = game;
  const panels = createPanels(game);
  const { button, hide, keep, main, show } = panels;
  const keeper = createKeeper(game, panels);
  const reader = createReader(game, panels);
  const books = createBooks(game, panels, keeper, reader);

  const screens = {
    ...panels,
    ...books,
    ...createMap(game, panels, books),
    ...createTalk(game, panels),
    ...createArena(game, panels),
    whisper: keeper.whisper,
    sync: keeper.sync,

    /** Warning about bright flashes, before anything moves fast. */
    warning: () =>
      new Promise((done) => {
        const pick = (calm) => {
          save.settings.calm = taste.calm = calm;
          if (calm) save.settings.shake = taste.shake = 0.3;
          save.settings.warned = true;
          keep();
          hide();
          done();
        };
        show(
          "warning",
          h("h1.small", { text: "Avant de commencer" }),
          h("p", {
            text: "Le jeu contient des éclats lumineux et des secousses. Ils peuvent gêner les personnes sensibles à la lumière. Le récit parle de deuil et de culpabilité.",
          }),
          h("p", { text: "Tu peux jouer sans les éclats. Ce choix se change à tout moment dans les réglages." }),
          h(
            "div.choices",
            {},
            main("Jouer avec tous les effets", () => pick(false)),
            button("Réduire les éclats et les secousses", () => pick(true)),
          ),
          h("p.note", { text: "Le jeu a été pensé pour être écouté au casque." }),
        );
      }),

    /** Level of difficulty, asked once before the first flight. */
    level: () =>
      new Promise((done) =>
        show(
          "choice",
          h("h1.ask", { text: "Comment veux-tu tomber ?" }),
          h(
            "div.answers",
            {},
            Object.entries(LEVELS).map(([k, l]) =>
              h(
                "button.answer",
                {
                  type: "button",
                  "data-first": k === "fair",
                  onclick: () => (audio.cue("seal"), (save.settings.level = k), keep(), hide(), done()),
                },
                h("strong", { text: l.name }),
                h("small", { text: l.text }),
              ),
            ),
          ),
          h("p.note", { text: "La difficulté se change à tout moment dans les réglages." }),
        ),
      ),

    /**
     * Title: two ways in, the story and the survival. Resolves with "story" or "survival".
     * @param {string} said what the title says under the name, when it lies
     */
    title: (said = "Les étoiles meurent. Leur haine arrive avant la nuit.") =>
      new Promise((done) => {
        const night = nightAt(save.night);
        const where = `${nightName(save.night)}, ${save.step === "verdict" ? "devant l'étoile" : `${save.hours} h avant ${night.day ? "le soir" : night.name}`}`;
        const news = h("div.news");
        /** A newer version online, or what this one brings to someone who knew the previous one. */
        const tell = () => {
          if (state.newer)
            news.replaceChildren(
              h("p", {}, h("strong", { text: `Version ${state.newer.version} disponible : ` }), `${state.newer.news}.`),
              button("Mettre à jour", update),
            );
          else if (save.started && save.seen !== NUMBER)
            news.replaceChildren(
              h("p", {}, h("strong", { text: `Version ${NUMBER} : ` }), `${NEWS}.`),
              button("Compris", () => ((save.seen = NUMBER), keep(), news.replaceChildren())),
            );
        };
        /** Offered after the first place, never again once refused. */
        const invite = h("div.invite");
        const offer = () => {
          const wanted = installable() && save.settings.home && Object.keys(save.done).length + save.endings.length > 0;
          invite.replaceChildren(
            ...(wanted
              ? [
                  button("Installer le jeu", () => putHome(save, panels)),
                  button("Plus tard", () => ((save.settings.home = false), keep(), offer()), {
                    "aria-label": "Ne plus proposer d'installer",
                  }),
                ]
              : []),
          );
        };
        home.change = offer;
        offer();
        state.change = tell;
        const go = (what) => () => {
          state.change = home.change = () => 0;
          save.seen = NUMBER;
          hide();
          done(what);
        };
        /** One of the two ways in: its name, then what waits there. */
        const way = (what, name, text, more = {}) =>
          h(
            "button.way",
            { type: "button", class: `way ${what}`, onclick: () => (audio.cue("seal"), go(what)()), ...more },
            h("strong", { text: name }),
            h("small", { text }),
          );
        const { run, best } = save.survival;
        const record = Math.max(0, ...Object.values(best).map((b) => b.wave));
        const free = survives(save);
        tell();
        show(
          "title",
          slashes(4),
          h("div.name", {}, logo(), h("p", { text: said })),
          h(
            "div.choices",
            {},
            news,
            h(
              "div.ways",
              {},
              way("story", "Histoire", save.started ? `Reprendre. ${where}. Niveau ${save.hero.level}.` : "Signer et commencer.", {
                "data-first": true,
              }),
              way(
                "survival",
                "Survie",
                !free
                  ? "S'ouvre quand ta première étoile sera tombée."
                  : run
                    ? `Continuer à la vague ${run.wave}.${record ? ` Record : ${record}.` : ""}`
                    : record
                      ? `Un défi par jour. Record : vague ${record}.`
                      : "Des vagues, tes pouvoirs, un défi par jour. Aucun récit.",
                { disabled: !free },
              ),
            ),
            !save.started && button("J'ai déjà une partie", keeper.resume),
            linked() && button("Synchroniser avec Drive", () => keeper.sync()),
            h("div.row", {}, button("Comment jouer", books.rules), button("Réglages", books.settings)),
            invite,
          ),
        );
      }),

    /**
     * Results of a fight that was won, with the shard to choose when there is one.
     * @param {object} w
     * @param {{ levels: number, ashes: number }} gained
     * @param {string[]} choices
     * @param {{ rank: string, lack: string } | null} [ranked] never given in front of a star: the notebook keeps it
     * @param {string[]} [feats]
     */
    result: (w, { levels, ashes }, choices, ranked = null, feats = []) =>
      new Promise((done) => {
        const { tally } = w;
        const go = () => (hide(), done());
        const line = (name, value) => h("div", {}, h("dt", { text: name }), h("dd", { text: value }));
        const take = (k) => () => {
          save.hero.owned.push(k);
          if (save.hero.set.length < 3) save.hero.set.push(k);
          audio.cue("seal");
          keep();
          go();
        };
        if (levels) setTimeout(() => audio.cue("level"), 500);
        const people = tally.saved + tally.lost;
        show(
          "result",
          h(
            "div.panel",
            {},
            h("h1.small", { text: tally.hurt ? (w.me.lives === 1 ? "Sur le fil" : "Debout") : "Intact" }),
            ranked && rankLine(ranked),
            featLines(feats),
            h(
              "dl.tally",
              {},
              line("Abattus", tally.kills),
              line("Frappes justes", `${tally.perfect} sur ${tally.strikes}`),
              line("Ripostes", tally.counters),
              tally.accords ? line("Accords", tally.accords) : "",
              line("Meilleure suite", tally.longest),
              people ? line("Âmes attrapées", `${tally.saved} sur ${people}`) : line("Tirs frôlés", tally.grazes),
            ),
            h(
              "p.xp-line",
              {},
              `+${tally.xp} d'expérience, +${ashes} cendres`,
              levels ? h("strong", { text: ` Niveau ${save.hero.level}` }) : "",
            ),
            choices.length ? h("p.sub", { text: "Prends un éclat sur les restes" }) : "",
            h(
              "div.list",
              {},
              choices.map((k, i) =>
                h(
                  "button.shard",
                  { type: "button", "data-first": i === 0, onclick: take(k) },
                  h("strong", { text: SHARDS[k].name }),
                  answers("shard", k),
                ),
              ),
            ),
            choices.length ? "" : main("Continuer", go),
          ),
        );
      }),

    /**
     * End of a fight played again for its rank. Resolves with true to play it once more.
     * @param {object} w
     * @param {{ rank: string, lack: string } | null} ranked null after a defeat
     * @param {boolean} better whether the rank written has gone up
     * @param {string[]} feats
     */
    replayed: (w, ranked, better, feats) =>
      new Promise((done) => {
        const go = (again) => () => (hide(), done(again));
        const line = (name, value) => h("div", {}, h("dt", { text: name }), h("dd", { text: value }));
        show(
          "result",
          h(
            "div.panel",
            {},
            h("h1.small", { text: ranked ? "Rejoué" : "Tu es tombé" }),
            ranked ? rankLine(ranked) : autopsy(w),
            better && h("p.xp-line", { text: "Meilleur rang" }),
            featLines(feats),
            h(
              "dl.tally",
              {},
              line("Blessures", w.tally.hurt),
              line("Frappes justes", `${w.tally.perfect} sur ${w.tally.strikes}`),
              line("Ripostes", w.tally.counters),
            ),
            h("p.note", { text: "Rejouer ne change que le rang : ni l'histoire, ni ton niveau." }),
            h("div.choices", {}, main("Rejouer", go(true), { cue: "launch" }), button("Revenir au carnet", go(false))),
          ),
        );
      }),

    /** The needles evolve, after the first star and after the third one. Resolves with the form chosen. */
    ripened: (i) =>
      new Promise((done) =>
        show(
          "perk",
          h("p.kicker", { text: i ? "Trois étoiles tombées" : "Une étoile tombée" }),
          h("h1.ask", { text: "Tes aiguilles changent" }),
          forms(FORMS.needles[i], (id) => (audio.cue("level"), hide(), done(id))),
          h("p.note", { text: "Tu pourras revenir sur ce choix depuis la coque." }),
        ),
      ),

    /**
     * After a defeat. Resolves with true to try again, false to go back to the map.
     * @param {object} w
     * @param {number} levels
     * @param {string} words
     * @param {number} times defeats in a row in this place
     */
    defeat: (w, levels, words, times) =>
      new Promise((done) => {
        const go = (again) => () => (hide(), done(again));
        const lower = times > 1 && easier(save.settings.level);
        const lives = buildOf(save.hero, save.settings.level, save.settings.fine).lives;
        show(
          "defeat",
          h(
            "div.panel",
            {},
            h("h1.small", { text: "Tu es tombé" }),
            autopsy(w),
            h("p.said", { text: words }),
            h(
              "p.xp-line",
              {},
              `+${Math.round(w.tally.xp / 2)} d'expérience gardée`,
              levels ? h("strong", { text: ` Niveau ${save.hero.level}` }) : "",
            ),
            h("p.note", {
              text: `Aucune heure perdue. Tu repars ${save.again ? `du ${ACTS[save.again.act]} temps, ` : ""}avec ${lives} vies.`,
            }),
            h(
              "div.choices",
              {},
              main(save.again ? `Reprendre au ${ACTS[save.again.act]} temps` : "Repartir", go(true), { cue: "launch" }),
              lower &&
                button(`Passer en ${LEVELS[lower].name} et repartir`, () => {
                  save.settings.level = lower;
                  keep();
                  go(true)();
                }),
              button("Revenir à la carte", go(false)),
            ),
          ),
        );
      }),

    /** The end that is not one: white, short, polite. Resolves when the player leaves. */
    falseEnd: () =>
      new Promise((done) =>
        show(
          "chapter",
          h(
            "div.panel.closing",
            {},
            h("h1.small", { text: FALSE_END.name }),
            FALSE_END.text.map((text) => h("p", { text })),
            h("p.aim", { text: "Fin" }),
            main("Revenir à l'accueil", () => (hide(), done()), { cue: "seal" }),
          ),
        ),
      ),

    /**
     * Last page of a story: how it ended, how long it took, and the book it became.
     * @param {string} id
     */
    theEnd: (id) =>
      new Promise((done) => {
        const story = save.shelf.at(-1);
        const left = Object.keys(ENDINGS).length - save.endings.length;
        const line = (name, value) => h("div", {}, h("dt", { text: name }), h("dd", { text: value }));
        show(
          "chapter",
          h(
            "div.panel",
            {},
            h("p.kicker", { text: "Fin" }),
            h("h1.small", { text: ENDINGS[id].name }),
            h(
              "dl.tally",
              {},
              line("Cette histoire", lasted(story.time)),
              line("Depuis le début", lasted(save.time.all)),
              line("Lieux vus", Object.keys(story.done).length),
              line("Fins trouvées", `${save.endings.length} sur ${Object.keys(ENDINGS).length}`),
            ),
            h("p", { text: "Tout ce que tu as décidé tient dans un livre. Il reste dans ton carnet." }),
            main("Lire ton histoire", () => reader.read(story), { cue: "seal" }),
            h("p", {
              text: `Tu peux recommencer avec ton niveau, tes rites et tes éclats. Les nuits seront plus dures et plus longues.${left ? ` Il reste ${left} ${left > 1 ? "fins" : "fin"} à trouver.` : " Tu as vu toutes les fins."}`,
            }),
            h(
              "div.choices",
              {},
              button("Revenir au premier soir", () => (hide(), done()), { cue: "launch" }),
            ),
          ),
        );
      }),

    /**
     * Pause. Resolves with "play" or "leave".
     * @param {"fight" | "drill" | "survival" | "replay"} [kind] what is waiting: a drill is a flight without danger
     */
    paused: (kind = "fight") =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        show(
          "paused",
          h("h1.small", { text: "Pause" }),
          h(
            "div.choices",
            {},
            main("Reprendre", go("play"), { "data-back": true }),
            button("Comment jouer", books.rules),
            button("Carnet", books.notebook),
            button("Réglages", books.settings),
            button(
              { drill: "Passer", fight: "Quitter le combat", survival: "Garder pour plus tard", replay: "Revenir au carnet" }[kind],
              go("leave"),
            ),
          ),
          kind === "fight" && h("p.note", { text: "Quitter le combat ramène à la carte, sans rien gagner ni perdre." }),
          kind === "survival" && h("p.note", { text: "La tentative t'attend au début de cette vague, avec les vies qu'il te reste." }),
        );
      }),
  };
  return screens;
}
