/** Menus of the whole game. Each screen is a promise kept by the player. */
import { buildOf, SHARDS } from "./build.js";
import { createArena } from "./arena.js";
import { LEGS, sails } from "./crossing.js";
import { createQuay } from "./quay.js";
import { NAMES } from "./passengers.js";
import { createBooks } from "./books.js";
import { h } from "./dom.js";
import { easier, LEVELS } from "./levels.js";
import { createMap, nightName } from "./map.js";
import { nightAt } from "./nights.js";
import { createPanels } from "./panels.js";
import { FORMS } from "./arms.js";
import { answers, autopsy, featLines, forms } from "./cards.js";
import { RITES } from "./rites.js";
import { home, installable, putHome } from "./home.js";
import { slashes } from "./cuts.js";
import { linked } from "./drive.js";
import { createKeeper, lasted } from "./keeper.js";
import { wordmark } from "./mark.js";
import { createReader } from "./reader.js";
import { asked, MEMORIES, redeemable } from "./losses.js";
import { POWERS } from "./dark.js";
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

  /** One way out of a defeat, with what it costs. */
  const way = (name, text, act, more = {}) =>
    h(
      "button.answer",
      { type: "button", onclick: () => (audio.cue("seal"), act()), ...more },
      h("strong", { text: name }),
      h("small", { text }),
    );

  /** The screen of a defeat. Resolves with "again", "map", "leave" or "pay". */
  const fallen = (w, levels, words, times, leaves) =>
    new Promise((done) => {
      const go = (what) => () => (hide(), done(what));
      const lower = times > 1 && easier(save.settings.level);
      const most = buildOf(save.hero, save.settings.level, save.settings.fine).lives;
      const lives = Math.min(save.lives ?? most, most);
      const sells = asked(save).length > 0;
      const where = save.again ? `du ${ACTS[save.again.act]} temps` : "du début";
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
          h(
            "div.answers.ways",
            {},
            way("Reprendre", `Tu repars ${where}, avec ${lives} vies. Aucune heure perdue.`, go("again"), {
              class: "answer earned",
              "data-first": true,
            }),
            sells &&
              way(
                "Payer Algol",
                "Tu te relèves ici, tout de suite. Elle te prête un ciel jusqu'au matin, et elle prend un souvenir.",
                go("pay"),
                { class: "answer price" },
              ),
            leaves &&
              way(
                "Laisser la nuit finir sans toi",
                "Le lieu se ferme et l'heure passe. Tu verras ce que les vainqueurs ne voient pas.",
                go("leave"),
              ),
          ),
          h(
            "div.choices",
            {},
            lower &&
              button(`Passer en ${LEVELS[lower].name} et repartir`, () => {
                save.settings.level = lower;
                keep();
                go("again")();
              }),
            button("Revenir à la carte", go("map")),
          ),
        ),
      );
    });

  const arena = createArena(game, panels);
  const screens = {
    ...panels,
    ...books,
    ...createMap(game, panels, books),
    ...createTalk(game, panels),
    ...arena,
    ...createQuay(game, panels, arena),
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
        const words = h("p", { text: said });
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
              button("Compris", () => ((save.seen = NUMBER), keep(), news.replaceChildren(), tell(), offer())),
            );
          // It takes the place of the motto: the star and the ship stay in sight, and one thing is asked at a time.
          words.hidden = news.childElementCount > 0;
        };
        /** Offered after the first place, never again once refused. */
        const invite = h("div.invite");
        const offer = () => {
          const wanted =
            installable() && save.settings.home && Object.keys(save.done).length + save.endings.length > 0 && !news.childElementCount;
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
        state.change = () => (tell(), offer());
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
            h("small", {}, text),
          );
        const { run, best } = save.survival;
        const record = Math.max(0, ...Object.values(best).map((b) => b.wave));
        const free = survives(save);
        tell();
        offer();
        show(
          "title",
          slashes(4),
          h("div.name", {}, logo(), words, news),
          h(
            "div.choices",
            {},
            h(
              "div.ways",
              {},
              way(
                "story",
                "Histoire",
                save.started ? [h("span.sr", { text: "Reprendre. " }), `${where}. Niveau ${save.hero.level}.`] : "Signer et commencer.",
                {
                  "data-first": true,
                },
              ),
              way(
                "survival",
                "Survie",
                !free
                  ? "S'ouvre quand ta première étoile sera tombée."
                  : run
                    ? `Vague ${run.wave}.${record ? ` Record : ${record}.` : ""}`
                    : record
                      ? `Record : vague ${record}.`
                      : "Des vagues, sans récit.",
                { disabled: !free },
              ),
              // Nothing says that it exists before the third star: the player finds it.
              sails(save) &&
                way(
                  "crossing",
                  "La traversée",
                  save.crossing.run
                    ? `${save.crossing.run.sailing ? "Rade" : "Quai"} ${save.crossing.run.leg} sur ${LEGS}.`
                    : save.crossing.invite
                      ? "On t'envoie une nuit."
                      : save.crossing.nights
                        ? `Noms : ${save.crossing.names.length} sur ${NAMES.length}.`
                        : "Un bac à escorter.",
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
     * After a defeat: three ways out, each with what it costs. Resolves with "again", "map", "leave" to let the night end
     * without the player, or { sell } with the memory given to stand up on the spot.
     * @param {object} w
     * @param {number} levels
     * @param {string} words
     * @param {number} times defeats in a row in this place
     * @param {boolean} leaves whether the night can end without the player here
     */
    defeat: async function (w, levels, words, times, leaves) {
      const what = await fallen(w, levels, words, times, leaves);
      if (what !== "pay") return what;
      const id = await this.price("Qu'est-ce que tu lui donnes ?");
      return id ? { sell: id } : this.defeat(w, 0, words, times, leaves);
    },

    /**
     * What Algol asks for a closed sky until the morning. Resolves with a memory, or null.
     * @param {string} ask
     * @param {string[]} [said] what she says first
     */
    price: (ask, said = []) =>
      new Promise((done) => {
        const go = (id) => () => (audio.cue(id ? "fall" : "seal"), hide(), done(id));
        show(
          "choice",
          h("h1.ask", { text: ask }),
          said.map((text) => h("p.said", { text })),
          h("p.note", {
            text: `Jusqu'au matin, elle te prête un ciel, "${POWERS.ilan[2].name}", prêt dès le début de chaque combat : touche l'oeil, et tes ennemis deviennent pierre.`,
          }),
          h(
            "div.answers",
            {},
            asked(save).map((id) =>
              h(
                "button.answer",
                { type: "button", class: "answer price", onclick: go(id) },
                h("strong", { text: MEMORIES[id].name }),
                h("small", { text: MEMORIES[id].text }),
              ),
            ),
            h(
              "button.answer",
              { type: "button", "data-back": true, onclick: go(null) },
              h("strong", { text: "Rien" }),
              h("small", { text: "Tu gardes tout." }),
            ),
          ),
        );
      }),

    /**
     * In front of a beaten star: her rite, or a memory that Algol gives back. Resolves with the memory, or null.
     * @param {string} rite
     */
    ransom: (rite) =>
      new Promise((done) => {
        const go = (id) => () => (audio.cue("seal"), hide(), done(id));
        show(
          "choice",
          h("h1.ask", { text: "Son rite, ou ton souvenir" }),
          h("p.said", { text: "Algol veut bien te rendre ce que tu lui as vendu, si tu laisses ce que cette étoile te donne." }),
          h(
            "div.answers",
            {},
            redeemable(save).map((id) =>
              h(
                "button.answer",
                { type: "button", class: "answer price", onclick: go(id) },
                h("strong", { text: `Reprendre ${MEMORIES[id].name.replace(/^L/, "l")}` }),
                h("small", { text: MEMORIES[id].back }),
              ),
            ),
            h(
              "button.answer",
              { type: "button", onclick: go(null) },
              h("strong", { text: `Prendre son rite : ${RITES[rite].name}` }),
              h("small", { text: answers("rite", rite) }),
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
     * @param {boolean} [back] whether it was a reopened night: the real story comes next
     */
    theEnd: (id, back = false) =>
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
              text: back
                ? "Cette nuit rouverte est finie. Ton histoire t'attend, telle que tu l'as laissée."
                : `Tu peux recommencer avec ton niveau, tes rites et tes éclats. Les nuits seront plus dures et plus longues.${left ? ` Il reste ${left} ${left > 1 ? "fins" : "fin"} à trouver.` : " Tu as vu toutes les fins."}`,
            }),
            h(
              "div.choices",
              {},
              button(back ? "Reprendre mon histoire" : "Revenir au premier soir", () => (hide(), done()), { cue: "launch" }),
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
            kind === "passage" && button("Relire", screens.reread),
            button("Comment jouer", books.rules),
            button("Carnet", books.notebook),
            button("Réglages", books.settings),
            button(
              {
                drill: "Passer",
                passage: "Accueil",
                fight: "Quitter le combat",
                survival: "Garder pour plus tard",
                crossing: "Garder pour plus tard",
                replay: "Revenir au carnet",
              }[kind],
              go("leave"),
            ),
          ),
          kind === "fight" && h("p.note", { text: "Quitter le combat ramène à la carte, sans rien gagner ni perdre." }),
          kind === "crossing" && h("p.note", { text: "La nuit t'attend au début de cette rade, avec les vies qu'il te reste." }),
          kind === "survival" && h("p.note", { text: "La tentative t'attend au début de cette vague, avec les vies qu'il te reste." }),
        );
      }),
  };
  return screens;
}
