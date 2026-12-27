/** Dialogs that can be opened at any time: how to play, settings, rites, notebook, oaths. */
import { OATHS, OATHS_MAX } from "./boosts.js";
import { $, h } from "./dom.js";
import { raise } from "./fate.js";
import { FINE, LEVELS, plainFine } from "./levels.js";
import { RANK_MAX, rankCost, RITES } from "./rites.js";
import { erase, fromCode, store, toCode } from "./save.js";
import { ENDINGS, VOICES, VOICES_NEEDED } from "./story.js";
import { ask, NEWS, state, update, VERSION } from "./updates.js";

/** Rows of the page that explains the blows. */
const BLOWS = [
  ["3 marques", "La lame tranche tout ce qu'elle entoure."],
  ["5 marques", "La Méduse change en pierre tout ce qu'Algol regarde."],
  ["7 marques", "L'éclipse efface le ciel : chaque tir trouve sa cible."],
];

/**
 * Creates the dialogs.
 * @param {{ save: object, audio: object, taste: object }} game
 * @param {object} panels
 */
export function createBooks({ save, audio, taste }, panels) {
  const { button, dialog, keep, redraw } = panels;
  const strong = (text) => h("strong", { text });

  /** Fight in progress: a level chosen now waits for the next one. */
  const later = () => !$("#hud").hidden || $("#screen").classList.contains("paused");

  return {
    /** How to play. */
    rules: () =>
      dialog(
        "Comment jouer",
        h(
          "ol.rules",
          {},
          h("li", {}, strong("Vole."), " Pouce posé, le vaisseau suit ton geste et tire seul. Chaque ennemi touché reçoit une marque."),
          h("li", {}, strong("Fige."), " Dès trois marques, lève le pouce : le temps s'arrête et les marques se relient."),
          h(
            "li",
            {},
            strong("Frappe."),
            " Un cercle rouge se referme. Repose le pouce quand il touche le cercle clair : c'est la syzygie, tes dégâts sont multipliés par deux et demi.",
          ),
          h("li", {}, strong("Esquive."), " Un geste vif te fait traverser les tirs. Au dernier moment, il recharge le temps figé."),
          h(
            "li",
            {},
            strong("Appelle un rite."),
            " Touche l'un des deux rites en bas de l'écran. Seul, il coûte de la réserve. Touché pendant que le temps est figé, il se mêle à ta frappe et tombe deux fois plus fort.",
          ),
          h("li", {}, strong("Ramasse."), " Les braises dorées font monter ta ferveur : plus de dégâts, jusqu'à ce qu'un tir te touche."),
        ),
        h(
          "dl.blows",
          {},
          BLOWS.flatMap(([dt, dd]) => [h("dt", { text: dt }), h("dd", { text: dd })]),
        ),
        h("p", {
          text: "Chaque frappe nourrit l'emprise d'Algol. À cent, la bête prend les commandes pendant sept secondes. Elle est invincible, et elle te coûte une vie. Les frappes justes la nourrissent moins. Un rite sans réserve la nourrit beaucoup.",
        }),
        h("p", {
          text: "Entre les combats, chaque lieu prend une heure ou deux. La nuit ne suffit pas pour tout voir : ce que tu laisses est perdu pour cette histoire. Tes réponses aussi comptent, parfois plusieurs nuits plus tard.",
        }),
        h("p", {
          text: "À la souris : déplace-la pour voler, maintiens le clic pour figer, relâche pour frapper, clic droit pour esquiver, touches 1 et 2 pour les rites. Au clavier : flèches, espace, majuscule, 1 et 2.",
        }),
      ),

    /** Settings. */
    settings() {
      const s = save.settings;
      const range = (label, value, [min, max, step], act, words) => {
        const out = words && h("output", { text: words(value) });
        return h(
          "label.range",
          {},
          h("span", {}, label, out && [" ", out]),
          h("input", {
            type: "range",
            min,
            max,
            step,
            value,
            oninput: (e) => {
              act(Number(e.target.value));
              if (out) out.textContent = words(Number(e.target.value));
              keep();
            },
          }),
        );
      };
      const mix = (label, key, act) => range(label, s[key], [0, 1, 0.05], (v) => ((s[key] = v), act()));

      const fine = h("div");
      const share = (v) => `${Math.round(v * 100)} %`;
      const drawFine = () =>
        fine.replaceChildren(
          ...Object.entries(FINE).map(([k, f]) =>
            range(f.name, s.fine[k], [f.low, f.high, f.step], (v) => (s.fine[k] = v), k === "lives" ? (v) => `${v}` : share),
          ),
          button("Revenir aux valeurs du niveau", () => ((s.fine = plainFine()), keep(), drawFine())),
        );
      drawFine();
      const levels = h(
        "fieldset.levels",
        {},
        h("legend", { text: "Difficulté" }),
        Object.entries(LEVELS).map(([k, l]) =>
          h(
            "label",
            {},
            h("input", { type: "radio", name: "level", value: k, checked: s.level === k, onchange: () => ((s.level = k), keep()) }),
            h("span", {}, strong(l.name), h("small", { text: l.text })),
          ),
        ),
      );

      const code = h("textarea", { rows: 3, readonly: true, "aria-label": "Code de ma partie", value: toCode(save) });
      const entry = h("textarea", { rows: 3, "aria-label": "Code reçu d'un autre appareil", placeholder: "Colle un code ici" });
      const answer = h("p.note", { role: "status" });
      const version = h("div");
      const drawVersion = (said) =>
        version.replaceChildren(
          h("p", { text: `Version ${VERSION}. Derniers changements : ${NEWS}.` }),
          state.newer
            ? h("p", {}, strong(`Version ${state.newer.version} disponible : `), `${state.newer.news}.`)
            : h("p.note", { role: "status", text: said || "" }),
          state.newer
            ? button("Mettre à jour", update)
            : button("Chercher une mise à jour", async () => {
                const found = await ask(true);
                drawVersion(found ? "Tu as la dernière version." : "Le site n'a pas répondu. Tu peux jouer quand même.");
              }),
        );
      drawVersion();
      return dialog(
        "Réglages",
        levels,
        later() && h("p.note", { text: "La difficulté change au prochain combat." }),
        h("details", {}, h("summary", { text: "Réglages fins" }), h("p", { text: "Ils s'ajoutent au niveau choisi." }), fine),
        mix("Musique", "music", () => audio.mix()),
        mix("Effets sonores", "sound", () => audio.mix()),
        mix("Secousses", "shake", () => (taste.shake = s.shake)),
        h(
          "label.toggle",
          {},
          h("input", { type: "checkbox", checked: s.calm, onchange: (e) => ((s.calm = taste.calm = e.target.checked), keep()) }),
          h("span", {}, strong("Réduire les éclats"), h("small", { text: "Retire les images d'impact et adoucit les lignes de vitesse." })),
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
        h("details", {}, h("summary", { text: "Version du jeu" }), version),
        h(
          "details",
          {},
          h("summary", { text: "Effacer ma partie" }),
          h("p", { text: "Le personnage, les rites et les choix sont effacés de cet appareil. Il n'y a pas de retour en arrière." }),
          button("Effacer pour de bon", () => (erase(), location.reload()), { class: "danger" }),
        ),
        h("p.note", { text: "Aucune donnée ne quitte cet appareil." }),
      );
    },

    /** The fifteen rites: two are worn, the others wait or remain to be found. */
    rites() {
      const { hero } = save;
      const list = h("div.list");
      const hint = h("p.note", { role: "status" });
      const purse = h("p.purse", { role: "status" });
      const wear = (id) => {
        const at = hero.worn.indexOf(id);
        if (at >= 0) hero.worn[at] = null;
        else {
          const free = hero.worn.indexOf(null);
          if (free < 0) return void (hint.textContent = "Tu portes déjà deux rites. Retires-en un d'abord.");
          hero.worn[free] = id;
        }
        hint.textContent = "";
        audio.cue("seal");
        keep();
        draw(id);
      };
      const draw = (focus) => {
        purse.textContent = `${save.ashes} cendres. ${Object.keys(hero.rites).length} rites sur ${Object.keys(RITES).length}.`;
        const mine = Object.entries(RITES).sort(([a], [b]) => Boolean(hero.rites[b]) - Boolean(hero.rites[a]));
        redraw(
          list,
          focus,
          mine.map(([id, r]) => {
            const rank = hero.rites[id];
            if (!rank) return h("div.rite.unknown", {}, strong("Rite inconnu"), h("small", { text: `${r.from}.` }));
            const cost = rankCost(rank);
            return h(
              "div.rite",
              { "data-hue": r.hue },
              h(
                "button.wear",
                { type: "button", "data-key": id, "aria-pressed": String(hero.worn.includes(id)), onclick: () => wear(id) },
                h(
                  "span.ranks",
                  { role: "img", "aria-label": `Rang ${rank} sur ${RANK_MAX}` },
                  [1, 2, 3].map((i) => h(i <= rank ? "i.on" : "i")),
                ),
                strong(r.name),
                h("small", { text: r.text }),
                h("small.cost", { text: `Réserve : ${Math.round(r.cost * (1 - 0.1 * (rank - 1)))} sur 100` }),
              ),
              rank < RANK_MAX &&
                button(
                  `Élever pour ${cost} cendres`,
                  () => {
                    if (!raise(save, id)) return;
                    audio.cue("level");
                    keep();
                    draw(id);
                  },
                  { class: "raise", disabled: save.ashes < cost, "aria-label": `Élever ${r.name} pour ${cost} cendres` },
                ),
            );
          }),
        );
      };
      draw();
      return dialog(
        "Rites",
        h("p", { text: "Deux rites partent avec toi. Touche pour porter ou retirer. Les cendres se gagnent en combat." }),
        purse,
        hint,
        list,
      );
    },

    /** The notebook: names found, ways the story has ended. */
    notebook: () =>
      dialog(
        "Carnet",
        h("h3", { text: `Les noms, ${save.voices.length} sur ${Object.keys(VOICES).length}` }),
        h("p", { text: `Quarante et une personnes sont restées sur le quai. Avec ${VOICES_NEEDED} noms, tu pourras faire l'appel.` }),
        h(
          "ul.names",
          {},
          Object.entries(VOICES).map(([id, [name, words]]) =>
            save.voices.includes(id) ? h("li", {}, strong(name), h("small", { text: words })) : h("li.unknown", {}, "Une ligne blanche"),
          ),
        ),
        h("h3", { text: `Les fins, ${save.endings.length} sur ${Object.keys(ENDINGS).length}` }),
        h(
          "ul.names",
          {},
          Object.entries(ENDINGS).map(([id, e]) =>
            save.endings.includes(id) ? h("li", {}, strong(e.name)) : h("li.unknown", {}, "Une fin que tu n'as pas vue"),
          ),
        ),
        h("h3", { text: "Depuis le début" }),
        h("p", {
          text: `${save.best.kills} abattus, ${save.best.saved} âmes attrapées au vol, ${save.best.falls} chutes. Meilleure suite : ${save.best.combo}. Syzygies à la file : ${save.best.chain}.`,
        }),
      ),

    /** Oaths sworn for the next fight only. */
    oaths() {
      const list = h("div.list");
      const hint = h("p.note", { role: "status" });
      const draw = (focus) =>
        redraw(
          list,
          focus,
          Object.entries(OATHS).map(([id, o]) =>
            h(
              "button.shard",
              {
                type: "button",
                "data-key": id,
                "aria-pressed": String(save.oaths.includes(id)),
                onclick: () => {
                  if (save.oaths.includes(id)) save.oaths = save.oaths.filter((x) => x !== id);
                  else if (save.oaths.length < OATHS_MAX) save.oaths.push(id);
                  else return void (hint.textContent = "Deux serments au plus. Retires-en un d'abord.");
                  hint.textContent = "";
                  audio.cue("seal");
                  draw(id);
                },
              },
              strong(o.name),
              h("small", { text: o.text }),
            ),
          ),
        );
      draw();
      return dialog(
        "Serments",
        h("p", {
          text: "Un serment te prend quelque chose et te rend plus fort, le temps du prochain combat. Chacun rapporte moitié de cendres en plus.",
        }),
        hint,
        list,
      );
    },
  };
}
