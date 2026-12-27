/** Menus of the whole game. Each screen is a promise kept by the player. */
import { buildOf, SHARDS } from "./build.js";
import { createBooks } from "./books.js";
import { h } from "./dom.js";
import { easier, LEVELS } from "./levels.js";
import { createMap, nightName } from "./map.js";
import { nightAt } from "./nights.js";
import { createPanels } from "./panels.js";
import { ENDINGS, NAMES } from "./story.js";
import { NEWS, NUMBER, state, update } from "./updates.js";

/** Time between two letters of a dialogue, in milliseconds. */
const LETTER = 20;

/**
 * Creates the menus.
 * @param {{ save: object, audio: object, taste: object, director: object, pose: (place: string) => void }} game
 */
export function createScreens(game) {
  const { save, audio, taste, director } = game;
  const panels = createPanels(game);
  const { button, hide, keep, main, show } = panels;
  const books = createBooks(game, panels);

  const screens = {
    ...panels,
    ...books,
    ...createMap(game, panels, books),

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
            text: "Rancune contient des éclats lumineux et des secousses. Ils peuvent gêner les personnes sensibles à la lumière. Le récit parle de deuil et de culpabilité.",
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

    /** Title. Resolves when the player goes in. */
    title: () =>
      new Promise((done) => {
        const night = nightAt(save.night);
        const where = `${nightName(save.night)}, ${save.step === "verdict" ? "devant l'étoile" : `${save.hours} h avant ${night.name}`}`;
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
        state.change = tell;
        const go = () => {
          state.change = () => 0;
          save.seen = NUMBER;
          hide();
          done();
        };
        tell();
        show(
          "title",
          h("div.name", {}, h("h1", {}, "Rancune"), h("p", { text: "Les étoiles meurent. Leur haine arrive avant la nuit." })),
          h(
            "div.choices",
            {},
            news,
            main(save.started ? "Reprendre" : "Signer", go, { cue: "seal" }),
            save.started && h("p.where", { text: `${where}. Niveau ${save.hero.level}.` }),
            h("div.row", {}, button("Comment jouer", books.rules), button("Réglages", books.settings)),
          ),
        );
      }),

    /**
     * Plays a dialogue, one line at a time.
     * @param {Array<[string | null, string]>} lines
     */
    talk: (lines) =>
      new Promise((done) => {
        if (!lines.length) return done();
        let [i, letters, timer] = [-1, 0, 0];
        const who = h("p.who");
        const words = h("p.words");
        const next = () => {
          if (i >= 0 && letters < lines[i][1].length) return finish();
          if (++i >= lines.length) return end();
          const [speaker, text] = lines[i];
          director.speak(speaker);
          audio.cue("line");
          box.dataset.who = speaker || "none";
          who.textContent = speaker ? NAMES[speaker] : "";
          letters = 0;
          words.replaceChildren(
            h("span.sr", { text }),
            h("span", { "aria-hidden": "true" }),
            h("span.rest", { "aria-hidden": "true", text }),
          );
          clearInterval(timer);
          timer = setInterval(() => {
            letters += 1;
            words.children[1].textContent = text.slice(0, letters);
            words.children[2].textContent = text.slice(letters);
            if (letters >= text.length) clearInterval(timer);
          }, LETTER);
        };
        const finish = () => {
          clearInterval(timer);
          letters = lines[i][1].length;
          words.children[1].textContent = lines[i][1];
          words.children[2].textContent = "";
        };
        const end = () => {
          clearInterval(timer);
          director.speak(null);
          hide();
          done();
        };
        const box = h("div.talk", { "aria-live": "polite" }, who, words);
        show(
          "dialogue",
          h("button.skip", { type: "button", onclick: end }, "Passer"),
          box,
          h("button.next", { type: "button", "data-first": true, "aria-label": "Suite", onclick: next }),
        );
        next();
      }),

    /**
     * Results of a fight that was won, with the shard to choose when there is one.
     * @param {object} w
     * @param {{ levels: number, ashes: number }} gained
     * @param {string[]} choices
     */
    result: (w, { levels, ashes }, choices) =>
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
            h(
              "dl.tally",
              {},
              line("Abattus", tally.kills),
              line("Frappes justes", `${tally.perfect} sur ${tally.strikes}`),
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
                  h("small", { text: SHARDS[k].text }),
                ),
              ),
            ),
            choices.length ? "" : main("Continuer", go),
          ),
        );
      }),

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
            h("p", { text: words }),
            h(
              "p.xp-line",
              {},
              `+${Math.round(w.tally.xp / 2)} d'expérience gardée`,
              levels ? h("strong", { text: ` Niveau ${save.hero.level}` }) : "",
            ),
            h("p.note", { text: `Aucune heure perdue. Tu repars avec ${lives} vies.` }),
            h(
              "div.choices",
              {},
              main("Repartir", go(true), { cue: "launch" }),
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

    /**
     * Last page of a story.
     * @param {string} id
     */
    theEnd: (id) =>
      new Promise((done) =>
        show(
          "defeat",
          h(
            "div.panel",
            {},
            h("h1.small", { text: ENDINGS[id].name }),
            h("p", {
              text: `Fin ${save.endings.length} sur ${Object.keys(ENDINGS).length}. Ce que tu as choisi reste écrit dans ton carnet.`,
            }),
            h("p", {
              text: "Tu peux tout recommencer avec ton niveau, tes rites et tes éclats. Les nuits seront plus dures, et les lieux que tu n'as pas vus t'attendent.",
            }),
            h(
              "div.choices",
              {},
              main("Revenir au premier soir", () => (hide(), done()), { cue: "launch" }),
            ),
          ),
        ),
      ),

    /** Pause. Resolves with "play" or "leave". */
    paused: () =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        show(
          "paused",
          h("h1.small", { text: "Pause" }),
          h(
            "div.choices",
            {},
            main("Reprendre", go("play")),
            button("Comment jouer", books.rules),
            button("Réglages", books.settings),
            button("Quitter le combat", go("leave")),
          ),
          h("p.note", { text: "Quitter le combat ramène à la carte, sans rien gagner ni perdre." }),
        );
      }),
  };
  return screens;
}
