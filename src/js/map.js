/** Between the fights: map of the night, hull of the ship, what someone asks, what the player receives. */
import { airOfHour, airOfPlace, STAR_AIR, swatch } from "./airs.js";
import { FORMS } from "./arms.js";
import { OATHS } from "./boosts.js";
import { buildOf, QUALITIES, QUALITY_MAX, SHARDS, toNext } from "./build.js";
import { answers, drawing } from "./cards.js";
import { slashes } from "./cuts.js";
import { h } from "./dom.js";
import { asks, hoursOf, LIFE_COST, mend, placesOf, waysOut } from "./fate.js";
import { rising, VEILED, YESTERDAY } from "./links.js";
import { nightAt } from "./nights.js";
import { icon, ICONS } from "./panels.js";
import { RITES } from "./rites.js";
import { MEMORIES } from "./losses.js";
import { LEFT, SPOILS } from "./spoils.js";
import { waiting } from "./survival.js";
import { BODIES } from "./causes.js";
import { STARS_SAY, VERDICTS, VOICES } from "./story.js";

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

  /** Route of the night, drawn as a constellation through the places already seen. */
  const route = (places) => {
    const points = Object.keys(save.done)
      .filter((k) => k.startsWith(`${save.night}.`))
      .map((k) => places.find((p) => p.id === k.split(".")[1])?.chart)
      .filter(Boolean);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    line.setAttribute("points", points.map((p) => p.join(",")).join(" "));
    line.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(line);
    return svg;
  };

  /** Enemies already met that wait in a place, each with what it leaves: enough to choose the rites, never a surprise spoilt. */
  const foes = (id) => {
    const { known, fresh } = waiting(save, id);
    if (!known.length) return false;
    return h(
      "p.waiting",
      {},
      "T'y attendent : ",
      known.map((k) => h("span", { "data-hue": SPOILS[LEFT[k]].hue }, drawing(LEFT[k]), BODIES[k].replace(/^(un|une|des) /, ""))),
      fresh > 0 && h("span", { text: fresh > 1 ? `${fresh} inconnus` : "1 inconnu" }),
    );
  };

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

    /**
     * Map of the night. Resolves with the name of a place, null for the star, or "home" for the title.
     * @param {string} [learned] what the last place has just taught
     */
    map: (learned) =>
      new Promise((done) => {
        const night = nightAt(save.night);
        const star = night.name[0].toUpperCase() + night.name.slice(1);
        const root = h("div.sky");
        const leave = (id) => () => (hide(), done(id));
        let chosen = null;
        const draw = (focus) => {
          const places = placesOf(save);
          const locked = places.some((p) => p.state === "locked");
          if (!places.some((p) => p.id === chosen && p.state === "open")) chosen = chosen === "star" ? "star" : null;
          chosen ??= places.find((p) => p.state === "open")?.id ?? "star";
          const b = built();
          const lives = Math.min(save.lives ?? b.lives, b.lives);
          const place = places.find((p) => p.id === chosen);
          // The sky takes the colour of the place looked at: a map of colours as much as of streets.
          const airOf = (p) => (p ? airOfPlace(night.star, p.id, p.fight) : STAR_AIR[night.star]);
          director.air = place || chosen === "star" ? airOf(place) : airOfHour(night.star, save.hours, night.hours);
          const pick = (id) => () => {
            audio.cue("touch");
            chosen = id;
            draw(id);
          };
          const spot = (id, [x, y], name, state, note, air) =>
            h(
              "button.spot",
              {
                type: "button",
                class: `spot ${state}`,
                "data-key": id,
                "aria-pressed": String(chosen === id),
                "aria-disabled": state === "open" ? null : "true",
                "--x": `${x}%`,
                "--y": `${y}%`,
                "--air": state === "open" || state === "locked" ? swatch(air) : null,
                onclick: state === "open" ? pick(id) : null,
              },
              h("i"),
              h("span", {}, name, note && h("small", { text: note })),
            );
          const notes = { done: "Vu", closed: "Trop tard", lost: "Perdu", locked: "Plus tard", open: "" };
          const oaths = save.oaths.map((o) => OATHS[o].name).join(", ");
          redraw(
            root,
            focus,
            h(
              "header.dusk",
              {},
              h("h1.small", { text: nightName(save.night) + (save.cycle > 1 ? `, ${save.cycle}e histoire` : "") }),
              h("p.aim", { text: aimOf(save.night) }),
              learned && h("p.learned", {}, strong("Tu sais maintenant : "), learned),
              h(
                "p.hours",
                {},
                h(
                  "span.hourglass",
                  { "aria-hidden": "true" },
                  Array.from({ length: Math.max(save.hours, hoursOf(save.night, save.cycle)) }, (_, i) => h(i < save.hours ? "i.on" : "i")),
                ),
                save.hours ? `${many(save.hours, "heure")} avant ${night.name}` : `${star} ${night.day ? "commence" : "se lève"}`,
              ),
            ),
            h(
              "div.chart",
              { role: "group", "aria-label": "Lieux de la nuit" },
              route(places),
              spot("star", [50, 9], star, locked ? "locked" : "open", "", airOf(null)),
              places.map((p) =>
                spot(p.id, p.chart, p.name, p.state, notes[p.state] || (p.cost > 1 ? many(p.cost, "heure") : ""), airOf(p)),
              ),
            ),
            h(
              "div.about",
              {},
              h(
                "div",
                { "aria-live": "polite" },
                h("h2", { text: place ? place.name : `${star}, ${STARS_SAY[night.star].of.toLowerCase()}` }),
                h("p", {
                  text: place
                    ? place.teaser
                    : save.hours
                      ? `Tu peux ${night.day ? "le rejoindre" : "l'appeler"} maintenant. ${save.hours > 1 ? `Les ${save.hours} heures gardées te rendent chacune` : "L'heure gardée te rend"} une vie. Le reste ${night.day ? "du jour" : "de la nuit"} sera perdu.`
                      : "Il n'y a plus d'heure à prendre.",
                }),
                h("p.tags", {
                  text: [
                    place ? many(place.cost, "heure") : "",
                    place ? (place.fight ? "Combat" : "Sans combat") : asks(night.star) ? "Combat, puis un choix définitif" : "Combat",
                    DANGERS[place?.danger ?? 1],
                  ]
                    .filter(Boolean)
                    .join(" - "),
                }),
                place?.fight && foes(place.id),
              ),
              main(place ? "Y aller" : night.day ? "Aller vers le soleil" : "Appeler l'étoile", leave(place ? place.id : null), {
                cue: !place || place.fight ? "launch" : "seal",
                "data-key": "go",
              }),
              (!place || place.fight) &&
                button(oaths ? `Serments : ${oaths}` : "Prêter serment", async () => (await books.oaths(), keep(), draw("oaths")), {
                  class: "oaths",
                  "data-key": "oaths",
                }),
            ),
            h("p.state", {
              text: `${many(lives, "vie")} sur ${b.lives}, emprise ${Math.round(Math.max(save.grip, b.gripStart))}, ${many(save.ashes, "cendre")}`,
            }),
            h(
              "nav",
              { "aria-label": "Préparer le vol" },
              [
                ["hull", "Coque", () => map.hull(), save.hero.points],
                ["rites", "Rites", () => books.rites()],
                ["book", "Carnet", () => books.notebook()],
                ["settings", "Réglages", () => books.settings()],
                ["home", "Accueil", leave("home")],
              ].map(([key, name, act, badge]) =>
                h(
                  "button",
                  {
                    type: "button",
                    "data-key": key,
                    "data-back": key === "home",
                    onclick: async () => {
                      audio.cue("touch");
                      await act();
                      // The map is over: showing it again here once hid the home screen.
                      if (key === "home") return;
                      if (!root.isConnected) show("night", root);
                      draw(key);
                    },
                  },
                  icon(ICONS[key]),
                  h("span", { text: name }),
                  badge ? h("b", { text: badge, "aria-label": `${many(badge, "point")} à placer` }) : "",
                ),
              ),
            ),
          );
        };
        draw();
        show("night", root);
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
     * A question, with the answers that the past allows. Resolves with the answer chosen.
     * @param {string} ask
     * @param {object[]} answers
     */
    choice: (ask, answers) =>
      new Promise((done) =>
        show(
          "choice",
          h("h1.ask", { text: ask }),
          h(
            "div.answers",
            {},
            answers.map((a) =>
              h(
                "button.answer",
                { type: "button", class: a.need ? "answer earned" : "answer", onclick: () => (audio.cue("seal"), hide(), done(a)) },
                strong(a.name),
                h("small", { text: a.text }),
              ),
            ),
          ),
        ),
      ),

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

    /** The choice in front of a beaten star. Resolves with "devour" or "soothe". */
    verdict: () =>
      new Promise((done) =>
        show(
          "choice",
          h("h1.ask", { text: "Ce choix est définitif" }),
          h(
            "div.pair",
            {},
            Object.entries(VERDICTS).map(([k, v]) =>
              h(
                "button.verdict",
                { type: "button", class: `verdict ${k}`, onclick: () => (audio.cue("fall"), hide(), done(k)) },
                strong(v.name),
                h("small", { text: v.text }),
              ),
            ),
          ),
        ),
      ),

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
