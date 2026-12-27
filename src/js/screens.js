/** Menus: title, dialogue, camp, results, choice, settings. Each screen is a promise kept by the player. */
import { buildOf, QUALITIES, QUALITY_MAX, SHARDS, toNext } from "./build.js";
import { $, h } from "./dom.js";
import { erase, fromCode, store, toCode } from "./save.js";
import { NAMES, NIGHTS, VERDICTS } from "./story.js";
import { WAVES } from "./waves.js";

/** Ordinal numbers of the nights, in words as long as it reads well. */
const COUNT = ["Première", "Deuxième", "Troisième", "Quatrième", "Cinquième", "Sixième", "Septième", "Huitième", "Neuvième", "Dixième"];

/**
 * Name of a night.
 * @param {number} n
 */
export const nightName = (n) => (COUNT[n - 1] ? `${COUNT[n - 1]} nuit` : `Nuit ${n}`);

/**
 * Name of a wave: the last one bears the name of the star of the night.
 * @param {number} night
 * @param {number} wave
 */
export const waveName = (night, wave) => (wave === 3 ? NIGHTS[(night - 1) % NIGHTS.length] : WAVES[wave]);

/**
 * Creates the menus.
 * @param {{ save: object, audio: object, taste: object, director: object }} game
 */
export function createScreens({ save, audio, taste, director }) {
  const place = $("#screen");

  /** Shows a screen and gives the focus to its first useful element. */
  const show = (name, ...children) => {
    place.className = name;
    place.replaceChildren(...children.filter(Boolean));
    place.hidden = false;
    (place.querySelector("[data-first]") || place.querySelector("button"))?.focus({ preventScroll: true, focusVisible: false });
  };
  const hide = () => {
    place.hidden = true;
    place.className = "";
    place.replaceChildren();
  };

  const button = (text, act, props = {}) =>
    h("button", { type: "button", ...props, onclick: () => (audio.cue(props.cue || "touch"), act()) }, text);
  const main = (text, act, more = {}) => button(text, act, { class: "main", "data-first": true, ...more });

  /** Writes the save and warns, once, when the browser refuses. */
  let warned = false;
  const keep = () => {
    if (store(save) || warned) return;
    warned = true;
    notice("Ce navigateur refuse la sauvegarde. Copie ton code dans les réglages avant de fermer la page.");
  };

  /** A sentence that comes and goes at the bottom of the screen. */
  const notice = (text) => {
    const el = $("#notice");
    el.textContent = text;
    el.className = "on";
    clearTimeout(notice.wait);
    notice.wait = setTimeout(() => (el.className = ""), 6000);
  };

  /** Dialog over the current screen. Resolves once closed. */
  const dialog = (title, ...children) =>
    new Promise((done) => {
      const box = h(
        "dialog",
        { "aria-labelledby": "dialog-title" },
        h(
          "header",
          {},
          h("h2", { id: "dialog-title", text: title }),
          h("button.close", { type: "button", "aria-label": "Fermer", onclick: () => box.close() }, "×"),
        ),
        ...children,
      );
      box.addEventListener("close", () => (box.remove(), done(box.returnValue)));
      box.addEventListener("click", (e) => e.target === box && box.close());
      document.body.append(box);
      box.showModal();
    });

  const screens = {
    show,
    hide,
    keep,
    notice,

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
            text: "Rancune contient des éclats lumineux et des secousses. Ils peuvent gêner les personnes sensibles à la lumière.",
          }),
          h("p", { text: "Tu peux jouer sans. Ce choix se change à tout moment dans les réglages." }),
          h(
            "div.choices",
            {},
            main("Jouer avec tous les effets", () => pick(false)),
            button("Réduire les éclats et les secousses", () => pick(true)),
          ),
          h("p.note", { text: "Le jeu a été pensé pour être écouté au casque." }),
        );
      }),

    /** Title. Resolves with "play" or "again". */
    title: () =>
      new Promise((done) => {
        const go = (what) => (hide(), done(what));
        const where = `${nightName(save.night)}, ${save.step === "verdict" ? "le choix" : waveName(save.night, save.wave)}`;
        show(
          "title",
          h("div.name", {}, h("h1", {}, "Rancune"), h("p", { text: "Les étoiles meurent. Leur haine arrive avant la nuit." })),
          h(
            "div.choices",
            {},
            main(save.started ? "Reprendre" : "Signer", () => go("play"), { cue: "seal" }),
            save.started && h("p.where", { text: `${where}. Niveau ${save.hero.level}.` }),
            h(
              "div.row",
              {},
              button("Comment jouer", () => screens.rules()),
              button("Réglages", () => screens.settings()),
            ),
          ),
        );
      }),

    /** How to play. */
    rules: () =>
      dialog(
        "Comment jouer",
        h(
          "ol.rules",
          {},
          h(
            "li",
            {},
            h("strong", { text: "Vole." }),
            " Pouce posé, le vaisseau suit ton geste et tire seul. Chaque ennemi touché reçoit une marque.",
          ),
          h("li", {}, h("strong", { text: "Fige." }), " Dès trois marques, lève le pouce : le temps s'arrête et les marques se relient."),
          h(
            "li",
            {},
            h("strong", { text: "Frappe." }),
            " Un cercle rouge se referme. Repose le pouce quand il touche le cercle clair : c'est la syzygie, tes dégâts sont multipliés par deux et demi.",
          ),
          h(
            "li",
            {},
            h("strong", { text: "Esquive." }),
            " Un geste vif te fait traverser les tirs. Au dernier moment, il recharge le temps figé.",
          ),
        ),
        h(
          "dl.blows",
          {},
          h("dt", { text: "3 marques" }),
          h("dd", { text: "La lame tranche tout ce qu'elle entoure." }),
          h("dt", { text: "5 marques" }),
          h("dd", { text: "La Méduse change en pierre tout ce qu'Algol regarde." }),
          h("dt", { text: "7 marques" }),
          h("dd", { text: "L'éclipse efface le ciel : chaque tir trouve sa cible." }),
        ),
        h("p", {
          text: "Chaque frappe nourrit l'emprise d'Algol. À cent, la bête prend les commandes pendant sept secondes. Elle est invincible, et elle te coûte une vie. Les frappes justes la nourrissent moins.",
        }),
        h("p", {
          text: "À la souris : déplace-la pour voler, maintiens le clic pour figer, relâche pour frapper, clic droit pour esquiver. Au clavier : flèches, espace, majuscule.",
        }),
      ),

    /** Settings. */
    settings: () => {
      const s = save.settings;
      const range = (label, key, act) =>
        h(
          "label.range",
          {},
          h("span", { text: label }),
          h("input", {
            type: "range",
            min: 0,
            max: 1,
            step: 0.05,
            value: s[key],
            oninput: (e) => ((s[key] = Number(e.target.value)), act(), keep()),
          }),
        );
      const toggle = (label, text, key, act) =>
        h(
          "label.toggle",
          {},
          h("input", { type: "checkbox", checked: s[key], onchange: (e) => ((s[key] = e.target.checked), act(), keep()) }),
          h("span", {}, h("strong", { text: label }), h("small", { text })),
        );
      const code = h("textarea", { rows: 3, readonly: true, "aria-label": "Code de ma partie", value: toCode(save) });
      const entry = h("textarea", { rows: 3, "aria-label": "Code reçu d'un autre appareil", placeholder: "Colle un code ici" });
      const answer = h("p.note", { role: "status" });
      return dialog(
        "Réglages",
        range("Musique", "music", () => audio.mix()),
        range("Effets sonores", "sound", () => audio.mix()),
        range("Secousses", "shake", () => (taste.shake = s.shake)),
        toggle("Réduire les éclats", "Retire les images d'impact et adoucit les lignes de vitesse.", "calm", () => (taste.calm = s.calm)),
        toggle(
          "Veille douce",
          "Trois vies de plus, instant juste plus large, ennemis plus fragiles. S'applique à la prochaine vague.",
          "gentle",
          () => 0,
        ),
        h(
          "details",
          {},
          h("summary", { text: "Continuer sur un autre appareil" }),
          h("p", { text: "Copie ce code, puis colle-le dans les réglages de l'autre appareil. Il contient ta partie, rien d'autre." }),
          code,
          button("Copier le code", async () => {
            code.select();
            const ok = await navigator.clipboard?.writeText(code.value).then(
              () => true,
              () => false,
            );
            answer.textContent = ok ? "Code copié." : "Le code est sélectionné : copie-le avec ton clavier ou un appui long.";
          }),
          entry,
          button("Reprendre cette partie", () => {
            const other = fromCode(entry.value);
            if (!other) return void (answer.textContent = "Ce code est incomplet. Copie-le en entier, du R au dernier caractère.");
            store(other);
            location.reload();
          }),
          answer,
        ),
        h(
          "details",
          {},
          h("summary", { text: "Effacer ma partie" }),
          h("p", { text: "Le personnage, les éclats et les choix sont effacés de cet appareil. Il n'y a pas de retour en arrière." }),
          button(
            "Effacer pour de bon",
            () => {
              erase();
              location.reload();
            },
            { class: "danger" },
          ),
        ),
        h("p.note", { text: `Rancune ${$("html").dataset.version || ""}. Aucune donnée ne quitte cet appareil.` }),
      );
    },

    /**
     * Plays a dialogue, one line at a time.
     * @param {Array<[string | null, string]>} lines
     */
    talk: (lines) =>
      new Promise((done) => {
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
          }, 22);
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

    /** Camp between two waves. Resolves when the player takes off. */
    camp: () =>
      new Promise((done) => {
        const { hero } = save;
        const stats = () => buildOf({ ...hero, gentle: save.settings.gentle });
        const body = h("div.panel");
        const draw = (focus) => {
          const b = stats();
          const lives = Math.min(save.lives ?? b.lives, b.lives);
          const rows = Object.entries(QUALITIES).map(([k, q]) => {
            const v = hero.qualities[k];
            const can = hero.points > 0 && v < QUALITY_MAX;
            return h(
              "div.quality",
              {},
              h("div", {}, h("strong", { text: q.name }), hero.points ? h("small", { text: q.text }) : ""),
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
          const slots = [0, 1, 2].map((i) => {
            const k = hero.set[i];
            return h(
              "button.slot",
              {
                type: "button",
                class: k ? "slot full" : "slot",
                "data-key": `slot${i}`,
                onclick: async () => (await screens.shards(), draw(`slot${i}`)),
              },
              k ? SHARDS[k].name : hero.owned.length > hero.set.length ? "Sertir un éclat" : "Vide",
            );
          });
          body.replaceChildren(
            h("p.sub", { text: `${nightName(save.night)}, vague ${save.wave + 1} sur 4` }),
            h("h1.small", { text: waveName(save.night, save.wave) }),
            h(
              "div.level",
              {},
              h("span", { text: `Niveau ${hero.level}` }),
              h("span.xp", {
                "--v": hero.xp / toNext(hero.level),
                role: "img",
                "aria-label": `${hero.xp} points d'expérience sur ${toNext(hero.level)}`,
              }),
              h("span", {
                text: hero.points
                  ? `${hero.points} ${hero.points > 1 ? "points à placer" : "point à placer"}`
                  : `${lives} ${lives > 1 ? "vies" : "vie"}, emprise ${Math.round(Math.max(save.grip, b.gripStart))}`,
              }),
            ),
            h("div.qualities", {}, rows),
            h("div.slots", { role: "group", "aria-label": "Éclats sertis sur la coque" }, slots),
            h(
              "div.go",
              {},
              h(
                "button.icon",
                { type: "button", "aria-label": "Réglages", onclick: async () => (await screens.settings(), draw()) },
                gear(),
              ),
              main("Décoller", () => (hide(), done()), { cue: "launch" }),
            ),
          );
          if (focus) body.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
        };
        draw();
        show("camp", body);
      }),

    /** Chooses the shards set on the hull, three at most. */
    shards: () => {
      const { hero } = save;
      const list = h("div.list");
      const draw = (focus) => {
        list.replaceChildren(
          ...(hero.owned.length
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
                  h("strong", { text: SHARDS[k].name }),
                  h("small", { text: SHARDS[k].text }),
                );
              })
            : [h("p", { text: "Tu n'as encore aucun éclat. Chaque vague gagnée t'en laisse un." })]),
        );
        if (focus) list.querySelector(`[data-key="${focus}"]`)?.focus();
      };
      const hint = h("p.note", { role: "status" });
      draw();
      return dialog(
        "Éclats d'étoile",
        h("p", { text: "Trois éclats au plus agissent en même temps. Touche pour sertir ou retirer." }),
        list,
        hint,
      );
    },

    /**
     * Results of a wave that was won, with the shard to choose.
     * @param {object} w
     * @param {number} levels
     * @param {string[]} choices
     */
    result: (w, levels, choices) =>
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
        show(
          "result",
          h(
            "div.panel",
            {},
            h("p.sub", { text: "Vague purgée" }),
            h("h1.small", { text: tally.hurt ? (w.me.lives === 1 ? "Sur le fil" : "Debout") : "Intact" }),
            h(
              "dl.tally",
              {},
              line("Abattus", tally.kills),
              line("Frappes justes", `${tally.perfect} sur ${tally.strikes}`),
              line("Meilleure suite", tally.longest),
              line("Tirs frôlés", tally.grazes),
            ),
            h("p.xp-line", {}, `+${tally.xp} d'expérience`, levels ? h("strong", { text: ` Niveau ${save.hero.level}` }) : ""),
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
     * After a defeat. Resolves with true to try again, false to go back to the camp.
     * @param {object} w
     * @param {number} levels
     * @param {string} words
     */
    defeat: (w, levels, words) =>
      new Promise((done) => {
        const go = (again) => () => (hide(), done(again));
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
            h(
              "div.choices",
              {},
              main("Repartir", go(true), { cue: "launch" }),
              button(levels || save.hero.points ? "Placer mes points" : "Revenir au camp", go(false)),
            ),
          ),
        );
      }),

    /** The choice in front of a beaten star. Resolves with "devour" or "soothe". */
    verdict: () =>
      new Promise((done) => {
        const card = (k) => {
          const v = VERDICTS[k];
          const text = save.hero.owned.includes(k === "devour" ? "crown" : "veil") ? v.again : v.text;
          return h(
            "button.verdict",
            { type: "button", class: `verdict ${k}`, onclick: () => (audio.cue("fall"), hide(), done(k)) },
            h("strong", { text: v.name }),
            h("small", { text }),
          );
        };
        show("choice", h("p.sub", { text: "Ce choix est définitif" }), h("div.pair", {}, card("devour"), card("soothe")));
      }),

    /** Pause. Resolves with "play" or "leave". */
    paused: () =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        const draw = () =>
          show(
            "paused",
            h("h1.small", { text: "Pause" }),
            h(
              "div.choices",
              {},
              main("Reprendre", go("play")),
              button("Comment jouer", () => screens.rules()),
              button("Réglages", () => screens.settings()),
              button("Quitter la vague", go("leave")),
            ),
            h("p.note", { text: "Quitter la vague la fait recommencer du début. Le reste est sauvegardé." }),
          );
        draw();
      }),
  };
  return screens;
}

/** Drawing of the settings button. */
function gear() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M3 7.5h18M3 16.5h18M15 4v7M9 13v7");
  svg.append(path);
  return svg;
}
