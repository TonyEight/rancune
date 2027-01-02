/** Dialogs that can be opened at any time: how to play, settings, rites, notebook, oaths. */
import { begun, KEPT, reopenable, restartable } from "./reopen.js";
import { OATHS, OATHS_MAX } from "./boosts.js";
import { answers, cardView, drawing } from "./cards.js";
import { $, h } from "./dom.js";
import { raise, thread } from "./fate.js";
import { DEPTHS, NIGHTS_CLOSED, sheets } from "./lore.js";
import { answerTo } from "./causes.js";
import { readable } from "./daily.js";
import { DEGREES } from "./dark.js";
import { PILOTS } from "./arms.js";
import { installable, putHome } from "./home.js";
import { spaced } from "./interest.js";
import { lasted } from "./keeper.js";
import { FINE, FLOW, LEVELS, plainFine, TOUCHY } from "./levels.js";
import { RANK_MAX, rankCost, RITES } from "./rites.js";
import { aimOf, nightName } from "./map.js";
import { COATS } from "./ships.js";
import { FEATS } from "./feats.js";
import { replays } from "./ranks.js";
import { STYLES } from "./styles.js";
import { open, PERKS } from "./survival.js";
import { nightAt } from "./nights.js";
import { ENDINGS, VOICES, VOICES_NEEDED } from "./story.js";
import { ask, NEWS, state, update, VERSION } from "./updates.js";

/** Rows of the page that explains the blows. */
const BLOWS = [
  ["3 marques", "La lame tranche tout ce qu'elle entoure."],
  ["5 marques", "La Méduse change en pierre tout ce qu'Algol regarde."],
  ["7 marques", "L'éclipse efface le ciel : chaque tir trouve sa cible."],
];

/** Where the rites and the eye stand on a touch screen, and who each side is for. */
const SIDES = {
  left: ["À gauche", "Tu pilotes du pouce droit, le gauche lance tes pouvoirs."],
  right: ["À droite", "Tu pilotes du pouce gauche, ou tu joues d'une seule main, la droite."],
};

/** Names of the ways to fly, in the settings. */
const HANDS = { touch: "Au pouce", mouse: "À la souris", keys: "Au clavier" };

/** The ways to fly that this device has: a phone is not asked about a mouse. An unknown device gets everything. */
const handsHere = () => {
  const [thumb, mouse] = ["coarse", "fine"].map((kind) => matchMedia(`(any-pointer: ${kind})`).matches);
  return Object.keys(HANDS).filter((k) => (k === "touch" ? thumb || !mouse : mouse || !thumb));
};

/** Words for the speed of the text, from the slowest to the immediate one. */
const PACES = ["Lente", "Posée", "Normale", "Rapide", "Immédiate"];

/**
 * Gives the page the size of text and the side of the buttons chosen by the player.
 * @param {{ text: number, side: string }} settings
 */
export const dressed = ({ text, side }) => {
  $("html").style.setProperty("--text", text);
  $("html").dataset.side = side;
};

/**
 * Creates the dialogs.
 * @param {{ save: object, audio: object, taste: object, lesson: () => Promise<void>, trial: (id: string) => Promise<void>, replay: (fight: object) => Promise<void>, reopenNight: (night: number | null) => void, startAgain: (what: string | number) => void }} game
 * @param {object} panels
 * @param {object} keeper
 * @param {object} reader
 */
export function createBooks({ save, audio, taste, lesson, trial, replay, reopenNight, startAgain }, panels, keeper, reader) {
  const { button, dialog, keep, redraw, tabbed } = panels;
  const strong = (text) => h("strong", { text });

  /** Fight in progress: a level chosen now waits for the next one. */
  const later = () => !$("#hud").hidden || $("#screen").classList.contains("paused");

  /** Ten seconds with a rite, unless a fight is waiting. */
  const tryOut = (id) =>
    !later() &&
    button("Essayer dix secondes", () => trial(id), {
      class: "raise",
      cue: "launch",
      "aria-label": `Essayer ${RITES[id].name} dix secondes`,
    });

  /** Fights already won, the best rank of each, and the way to play them again. */
  const fights = () => {
    const all = replays(save);
    if (!all.length) return false;
    const box = h("details.powers", {}, h("summary", { text: `Combats, ${all.length}` }));
    const list = h("ul.fights");
    const draw = () =>
      list.replaceChildren(
        ...replays(save).map((f) =>
          h(
            "li",
            {},
            h("span", {}, strong(f.name), h("small", { text: `Nuit ${f.night}` })),
            h("b", { "data-rank": f.rank ?? "", text: f.rank ?? "-", "aria-label": f.rank ? `Rang ${f.rank}` : "Pas encore de rang" }),
            !later() && button("Rejouer", async () => (await replay(f), draw()), { cue: "launch", "aria-label": `Rejouer ${f.name}` }),
          ),
        ),
      );
    draw();
    box.append(h("p", { text: "Le rang compte les ripostes, les frappes justes et les blessures. Le temps ne compte pas." }), list);
    return box;
  };

  /**
   * Asks before the night or the story starts again, and says what is undone, what waits and what is lost.
   * @param {"night" | "story"} what
   */
  const confirmAgain = (what) => {
    const story = what === "story";
    const named = ({ night, hero }) => `${nightName(night).toLowerCase()}, niveau ${hero.level}`;
    const { level } = (save.photos[story ? 1 : save.night] ?? { hero: { level: 1 } }).hero;
    const oldest = !save.aside && save.waiting.length >= KEPT && save.waiting[0].state;
    const kept = save.aside
      ? "Ce que tu as joué dans cette nuit rouverte est perdu. Ta vraie histoire attend toujours."
      : begun(save) && `Ton histoire actuelle (${named(save)}) est mise de côté. Tu la reprends ici quand tu veux.`;
    const line = (name, text) => h("li", {}, strong(name), h("small", { text }));
    return panels.dialog(
      story ? "Recommencer l'histoire ?" : "Recommencer cette nuit ?",
      h(
        "ul.names",
        {},
        line(
          story ? "Tu repars du premier soir" : `Tu repars au début de la ${nightName(save.night).toLowerCase()}`,
          `Au niveau ${level}, avec les rites, les éclats et les cendres que tu avais alors. Tes choix depuis ce moment sont à refaire.`,
        ),
        kept && line(save.aside ? "Cette reprise s'arrête" : "Ton histoire t'attend", kept),
        oldest &&
          line(
            "Une histoire est effacée",
            `${KEPT} histoires attendent déjà, et c'est le maximum. La plus ancienne (${named(oldest)}) disparaît pour de bon.`,
          ),
        line("Le reste ne change pas", "Survie, records, réglages et livres."),
      ),
      button("Recommencer", () => startAgain(what), { class: oldest ? "danger" : "main" }),
      button("Annuler", () => [...document.querySelectorAll("dialog[open]")].at(-1).close()),
    );
  };

  /** The night or the story from its start, and the stories that wait. Nothing else of the player moves. */
  const again = () => {
    if (!save.started) return false;
    const { waiting } = save;
    return [
      h("h3", { text: "Ton histoire" }),
      restartable(save) && button("Recommencer cette nuit", () => confirmAgain("night"), { class: "raise" }),
      !save.aside && button("Recommencer l'histoire", () => confirmAgain("story"), { class: "raise" }),
      h("p.note", {
        text: save.aside
          ? "Ton histoire attend toujours, et tes livres restent."
          : "Ton histoire en cours attendra ici. Survie, records, réglages et livres restent.",
      }),
      !save.aside &&
        waiting.map(({ state }, i) =>
          button(`Reprendre : ${nightName(state.night).toLowerCase()}, niveau ${state.hero.level}`, () => startAgain(i), {
            class: "raise",
          }),
        ),
    ];
  };

  /** Nights of the last finished story, each one a way to another end, or the way back from one of them. */
  const reopened = () => {
    if (later()) return false;
    if (save.aside)
      return [
        h("h3", { text: "Nuit rouverte" }),
        h("p", { text: "Ce qui se passe ici ne rapporte rien, à part une autre fin. Ton histoire t'attend, telle que tu l'as laissée." }),
        button("Revenir à mon histoire", () => reopenNight(null), { class: "raise" }),
      ];
    const nights = reopenable(save);
    if (!nights.length) return false;
    return [
      h("h3", { text: "Rouvrir une nuit" }),
      h("p", {
        text: "Tu repars de cette nuit avec ce que tu avais alors, pour chercher une autre fin. Les répliques déjà lues défilent seules. Ton histoire en cours attend, et rien ne se gagne.",
      }),
      h(
        "div.list",
        {},
        nights.map((n) =>
          h(
            "button.shard",
            { type: "button", onclick: () => reopenNight(n) },
            strong(nightAt(n).day ? "Le lendemain" : `Nuit ${n}`),
            h("small", { text: nightAt(n).title }),
          ),
        ),
      ),
    ];
  };

  /** The eight feats: what to do, and the paint that comes with it. */
  const feats = () =>
    h(
      "details.powers",
      {},
      h("summary", { text: `Exploits, ${save.feats.length} sur ${Object.keys(FEATS).length}` }),
      h("p", { text: "Chacun débloque une peinture de coque pour la survie." }),
      h(
        "ul.names",
        {},
        Object.entries(FEATS).map(([k, f]) =>
          h(
            "li",
            { class: save.feats.includes(k) ? "done" : null },
            strong(f.name),
            h("small", { text: `${f.text} Peinture "${COATS[f.coat].name}"${save.feats.includes(k) ? ", débloquée" : ""}.` }),
          ),
        ),
      ),
    );

  /** The last attempts of the survival, and what brings the ship down most often. They stay on this device. */
  const attempts = () => {
    const { log } = save.survival;
    if (!log.length) return false;
    const falls = {};
    for (const { by } of log) if (by) falls[by] = (falls[by] ?? 0) + 1;
    const [worst, times] = Object.entries(falls).sort(([, a], [, b]) => b - a)[0] ?? [];
    const answer = answerTo(worst);
    const many = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
    return h(
      "details.powers",
      {},
      h("summary", { text: `Dernières survies, ${log.length}` }),
      times > 1 && h("p", {}, strong(`Ce qui t'arrête le plus : ${worst}, ${times} fois sur ${log.length}.`), answer && ` ${answer}`),
      h(
        "ul.names",
        {},
        log.map((l) =>
          h(
            "li",
            {},
            strong(`Vague ${l.wave}, ${PILOTS[l.pilot].name}`),
            h("small", {
              text: `${l.day ? `${readable(l.day)}, ` : ""}${LEVELS[l.level].name}, ${lasted(l.time)}. ${l.points ? `${spaced(l.points)} points, ` : ""}${many(l.kills, "abattu")}, ${many(l.counters, "riposte")}.`,
            }),
            h("small", { text: `${l.dawn ? "Tu as vu le jour. " : ""}${l.by ? `Arrêtée par : ${l.by}.` : "Arrêtée par toi."}` }),
            h("small", {
              text: l.dark
                ? `Pouvoirs obscurs : ${l.dark}, jusqu'à ${DEGREES[l.deepest - 1]?.name ?? "Murmure"}.`
                : "Aucun pouvoir obscur appelé.",
            }),
            Object.keys(l.perks).length > 0 &&
              h("small", {
                text: `Renforts : ${Object.entries(l.perks)
                  .sort(([, a], [, b]) => b - a)
                  .map(([k, n]) => `${PERKS[k].name}${n > 1 ? ` x${n}` : ""}`)
                  .join(", ")}.`,
              }),
          ),
        ),
      ),
    );
  };

  return {
    /** How to play: what the hand does, what it calls, what the sky holds, how a night goes. */
    rules: () =>
      tabbed("Comment jouer", {
        Gestes: [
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
            h(
              "li",
              {},
              strong("Perce."),
              " Une fente de lumière montre où foncer. Quand les crochets se referment, tu es à bonne distance : le vaisseau s'élance seul et passe à travers. Blanche, la fente brise une porte. Sans fente, le choc te blesse.",
            ),
            h(
              "li",
              {},
              strong("Riposte."),
              " La fente est dorée quand un ennemi se ramasse avant d'attaquer. Le percer ou le frapper à cet instant annule son attaque : il reste ouvert, et tu peux percer de nouveau aussitôt.",
            ),
            h(
              "li",
              {},
              strong("Échappe-toi."),
              " Avec moins de trois marques, lève et repose le pouce : la percée part dans la direction de ton geste et traverse les tirs. Au dernier moment, elle recharge le temps figé.",
            ),
          ),
          handsHere().includes("mouse") &&
            h("p", {
              text: "À la souris : déplace-la pour voler, maintiens le clic pour figer, relâche pour frapper, clic droit pour percer à tout moment, touches 1 et 2 pour les rites, molette ou touche F pour le pouvoir obscur. Au clavier : flèches, espace à la place du clic, majuscule pour percer à tout moment, 1 et 2.",
            }),
          !later() && button("Refaire le premier vol", () => lesson(), { class: "raise" }),
        ],
        Pouvoirs: [
          h(
            "ul.rules",
            {},
            h(
              "li",
              {},
              strong("Appelle un rite."),
              " Touche l'un des deux rites en bas de l'écran. Seul, il coûte de la réserve. Touché pendant que le temps est figé, il se mêle à ta frappe et tombe deux fois plus fort. Garde le pouce dessus : il part sans frapper, et tu voles depuis là.",
            ),
            h(
              "li",
              {},
              strong("Appelle Algol."),
              " L'emprise monte à droite, et l'oeil s'ouvre au-dessus du second rite. Touche-le pour la dépenser : un Murmure à vingt, un Revers à quarante-deux, puis ton propre ciel. Chaque étoile vaincue t'apprend un degré plus profond.",
            ),
            h(
              "li",
              {},
              strong("Déchaîne-toi."),
              " Sous ton propre ciel, tout le monde est marqué et la réserve ne baisse plus : lève et repose le pouce, encore et encore. Chaque ennemi touché par ta frappe ou ta percée, et chaque ennemi abattu, fait monter le compte. À 8, 20 et 40, ton ciel dure plus longtemps et frappe plus fort. Touche l'oeil une seconde fois pour le faire tomber sur eux.",
            ),
            h(
              "li",
              {},
              strong("Sors de leur ciel."),
              " Une étoile blessée referme son ciel sur toi. Suis sa loi, écrite en bas de l'écran, coupe le noeud qui brille, ou réponds par ton Revers ou ton propre ciel. Un ciel brisé laisse l'étoile ouverte.",
            ),
            h(
              "li",
              {},
              strong("Accorde."),
              " Un rite et une dépouille de la même couleur se répondent : le rite tombe plus fort et l'horloge des dépouilles regagne trois secondes.",
            ),
          ),
          h("p", {
            text: "Chaque frappe nourrit l'emprise d'Algol. À cent, la bête prend les commandes pendant sept secondes. Elle est invincible, et elle te coûte une vie. Les frappes justes la nourrissent moins. Un rite sans réserve la nourrit beaucoup.",
          }),
        ],
        Combat: [
          h("h3", { text: "Les dépouilles, tes bonus" }),
          h(
            "ul.shapes",
            {},
            [
              ["blood", "Pointe", "ton arme frappe"],
              ["hush", "Bouclier", "ta coque protège"],
              ["breath", "Goutte", "ton sillage aide"],
            ].map(([id, name, text]) => h("li", {}, drawing(id), strong(name), text)),
          ),
          h(
            "ul.rules",
            {},
            h(
              "li",
              {},
              strong("Gagne."),
              " Ta frappe en arrache une à un ennemi. Abattu juste après une riposte, ou auréolé d'os, il en laisse une plus forte.",
            ),
            h(
              "li",
              {},
              strong("Prends."),
              " Passe dessus : son pouvoir agit, et ton vaisseau le porte. Tout s'ajoute, et la même monte jusqu'à trois crans.",
            ),
            h(
              "li",
              {},
              strong("Entretiens."),
              " Une seule horloge les tient toutes. Chaque dépouille prise et chaque riposte la remplissent.",
            ),
            h("li", {}, strong("Perds."), " Une blessure t'arrache la moitié de tes crans. Horloge vide, tout s'éteint."),
            h("li", {}, strong("Réunis."), " Une pointe, un bouclier et une goutte ensemble : pleine parure, ton vaisseau se transforme."),
          ),
          h("h3", { text: "Et aussi" }),
          h(
            "ul.rules",
            {},
            h("li", {}, strong("Ramasse."), " Les braises dorées font monter ta ferveur : plus de dégâts, jusqu'à ce qu'un tir te touche."),
            h(
              "li",
              {},
              strong("Fauche."),
              " Les hordes sont fragiles : une constellation ou un rite les fait éclater en chaîne, et chacun qui éclate te rend de la réserve.",
            ),
          ),
          h("h3", { text: "Plus de marques, plus d'effet" }),
          h(
            "dl.blows",
            {},
            BLOWS.flatMap(([dt, dd]) => [h("dt", { text: dt }), h("dd", { text: dd })]),
          ),
          h("p", {
            text: "Un lieu se joue en trois temps. Au deuxième, il change ta façon de voler. Entre deux temps, une vie tombe du ciel : va la chercher. Si tu perds, tu reprends au dernier temps atteint.",
          }),
        ],
        Parties: [
          h("p", {
            text: "Entre les combats, chaque lieu prend une heure ou deux. La nuit ne suffit pas pour tout voir : ce que tu laisses est perdu pour cette histoire. Tes réponses aussi comptent, parfois plusieurs nuits plus tard.",
          }),
          open(save) &&
            h("p", {
              text: "La survie, depuis l'accueil, enchaîne des vagues de plus en plus dures avec les pouvoirs que tu as trouvés. Tu choisis ton pilote parmi ceux que tu as croisés : chacun a son arme. Entre deux vagues, tu prends un renfort sur trois, et le troisième exemplaire d'un même renfort change ta façon de jouer. Aux vagues 3 et 10, l'arme change de forme. Le défi du jour s'y trouve aussi. Rien de tout cela ne touche à ton histoire.",
            }),
        ],
      }),

    /** Settings. */
    settings() {
      const s = save.settings;
      const share = (v) => `${Math.round(v * 100)} %`;
      const range = (label, value, [min, max, step], act, words = share, after) => {
        const out = h("output", { text: words(value) });
        return h(
          "label.range",
          {},
          h("span", {}, label, " ", out),
          h("input", {
            type: "range",
            min,
            max,
            step,
            value,
            oninput: (e) => {
              act(Number(e.target.value));
              out.textContent = words(Number(e.target.value));
              keep();
            },
            // Heard or seen once the finger has chosen.
            onchange: after,
          }),
        );
      };
      const mix = (label, key, act, after) => range(label, s[key], [0, 1, 0.05], (v) => ((s[key] = v), act()), share, after);

      const fine = h("div");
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
      const hands = handsHere();
      return tabbed("Réglages", {
        Combat: [
          levels,
          later() && h("p.note", { text: "La difficulté change au prochain combat." }),
          range("Vitesse du jeu", s.flow, [FLOW.low, FLOW.high, FLOW.step], (v) => (s.flow = v), share),
          h("p.note", {
            text: "Tout le combat ralentit, sauf ta main. Change aussitôt, même pendant une pause. Le défi du jour reste à 100 %.",
          }),
          h("details", {}, h("summary", { text: "Réglages fins" }), h("p", { text: "Ils s'ajoutent au niveau choisi." }), fine),
        ],
        Gestes: [
          hands.includes("touch") &&
            h(
              "fieldset.levels",
              {},
              h("legend", { text: "Côté des rites et de l'oeil" }),
              Object.entries(SIDES).map(([k, [name, text]]) =>
                h(
                  "label",
                  {},
                  h("input", {
                    type: "radio",
                    name: "side",
                    value: k,
                    checked: s.side === k,
                    onchange: () => ((s.side = k), dressed(s), keep()),
                  }),
                  h("span", {}, strong(name), h("small", { text })),
                ),
              ),
            ),
          h("h3", { text: "Sensibilité" }),
          h("p", { text: "Plus elle est haute, plus le vaisseau va loin pour le même geste." }),
          hands.map((k) => range(HANDS[k], s.reach[k], [TOUCHY.low, TOUCHY.high, TOUCHY.step], (v) => (s.reach[k] = v), share)),
          hands.includes("touch") &&
            h(
              "label.toggle",
              {},
              h("input", { type: "checkbox", checked: s.buzz, onchange: (e) => ((s.buzz = e.target.checked), keep()) }),
              h(
                "span",
                {},
                strong("Vibrations"),
                h("small", { text: "Pour les frappes, les ripostes et les blessures. Sans effet si ton appareil ne les gère pas." }),
              ),
            ),
          !later() && button("Refaire le premier vol", () => lesson(), { class: "raise" }),
        ],
        Son: [
          mix("Volume de la musique", "music", () => audio.mix()),
          mix(
            "Volume des effets",
            "sound",
            () => audio.mix(),
            () => audio.cue("touch"),
          ),
          h(
            "fieldset.levels",
            {},
            h("legend", { text: "Musique" }),
            Object.entries(STYLES).map(([k, l]) =>
              h(
                "label",
                {},
                h("input", {
                  type: "radio",
                  name: "band",
                  value: k,
                  checked: s.band === k,
                  onchange: () => ((s.band = k), audio.mix(), keep()),
                }),
                h("span", {}, strong(l.name), h("small", { text: l.text })),
              ),
            ),
            h("p.note", { text: "Les mêmes mélodies, cinq orchestres. Le changement s'entend aussitôt." }),
          ),
        ],
        Image: [
          range("Taille du texte", s.text, [0.85, 1.6, 0.05], (v) => ((s.text = v), dressed(s))),
          range(
            "Vitesse du texte",
            2 - s.pace,
            [0, 2, 0.5],
            (v) => (s.pace = 2 - v),
            (v) => PACES[v * 2],
          ),
          mix("Secousses", "shake", () => (taste.shake = s.shake)),
          h(
            "label.toggle",
            {},
            h("input", { type: "checkbox", checked: s.calm, onchange: (e) => ((s.calm = taste.calm = e.target.checked), keep()) }),
            h(
              "span",
              {},
              strong("Réduire les éclats"),
              h("small", { text: "Retire les images d'impact et adoucit les lignes de vitesse." }),
            ),
          ),
        ],
        Partie: [
          installable() && button("Installer le jeu sur cet appareil", () => putHome(save, panels)),
          again(),
          keeper.section(),
          h("details", {}, h("summary", { text: "Version du jeu" }), version),
          h(
            "details",
            {},
            h("summary", { text: "Tout effacer" }),
            h("p", {
              text: "Histoires, survie, records et livres sont effacés de cet appareil, sans retour possible.",
            }),
            button("Effacer pour de bon", keeper.wipe, { class: "danger" }),
          ),
          h("p.note", { text: "Rien ne quitte cet appareil, sauf ta partie si tu la relies toi-même à ton Drive." }),
        ],
      });
    },

    /** The fifteen rites: two are worn, the others wait or remain to be found. */
    rites() {
      const { hero } = save;
      const list = h("div.list");
      const places = h("div.places");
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
          places,
          focus,
          hero.slots.map((rank, i) => {
            const cost = rankCost(rank);
            return h(
              "div.place",
              { "data-hue": RITES[hero.worn[i]]?.hue ?? "bone" },
              h("small", { text: i ? "Second emplacement" : "Premier emplacement" }),
              strong(hero.worn[i] ? RITES[hero.worn[i]].name : "Vide"),
              h(
                "span.ranks",
                { role: "img", "aria-label": `Rang ${rank} sur ${RANK_MAX}` },
                [1, 2, 3].map((n) => h(n <= rank ? "i.on" : "i")),
              ),
              rank < RANK_MAX &&
                button(
                  `Élever pour ${cost} cendres`,
                  () => {
                    if (!raise(save, i)) return;
                    audio.cue("level");
                    keep();
                    draw(`place${i}`);
                  },
                  {
                    class: "raise",
                    "data-key": `place${i}`,
                    disabled: save.ashes < cost,
                    "aria-label": `Élever le ${i ? "second" : "premier"} emplacement pour ${cost} cendres`,
                  },
                ),
            );
          }),
        );
        redraw(
          list,
          focus,
          mine.map(([id, r]) => {
            if (!hero.rites[id]) return h("div.rite.unknown", {}, strong("Rite inconnu"), h("small", { text: `${r.from}.` }));
            return h(
              "div.rite",
              { "data-hue": r.hue },
              h(
                "button.wear",
                { type: "button", "data-key": id, "aria-pressed": String(hero.worn.includes(id)), onclick: () => wear(id) },
                strong(r.name),
                answers("rite", id),
                h("small.cost", { text: `Réserve : ${r.cost} sur 100` }),
              ),
              tryOut(id),
            );
          }),
        );
      };
      draw();
      return dialog(
        "Rites",
        h("p", {
          text: "Deux rites partent avec toi. Touche pour porter ou retirer. Le rang appartient à l'emplacement : change de rite quand tu veux, tu ne repaies rien. Chaque rang ajoute un tiers de force.",
        }),
        purse,
        places,
        hint,
        list,
      );
    },

    /**
     * The notebook: everything already found, powers first, then the thread of the story, the names, the ends and the
     * books. It never says that something is missing.
     */
    notebook() {
      const { hero } = save;
      const family = (name, kind, ids, more = () => false) =>
        ids.length > 0 &&
        h(
          "details.powers",
          {},
          h("summary", { text: `${name}, ${ids.length}` }),
          h(
            "div.list",
            {},
            ids.map((id) => cardView(kind, id, more(id))),
          ),
        );
      const known = sheets(save);
      /** The dark powers: the rule of each degree learnt, then the night of each pilot already met. */
      const obscure = () =>
        h(
          "details.powers",
          {},
          h("summary", { text: `Pouvoirs obscurs, ${known.pilots.length * known.depth}` }),
          h("p", {
            text: "L'emprise se dépense. Plus tu la laisses monter, plus le pouvoir est profond. À cent, la bête prend les commandes.",
          }),
          h(
            "ul.names",
            {},
            DEGREES.slice(0, known.depth).map((d, i) => h("li", {}, strong(d.name), h("small", { text: DEPTHS[i] }))),
          ),
          known.depth < DEGREES.length && h("p.note", { text: "D'autres degrés viendront avec les étoiles vaincues." }),
          known.pilots.flatMap((who) => [
            h("h4", { text: PILOTS[who].name }),
            h("p", { text: NIGHTS_CLOSED[who] }),
            h(
              "div.list",
              {},
              DEGREES.slice(0, known.depth).map((_, i) => cardView("dark", `${who}${i + 1}`)),
            ),
          ]),
        );
      /** The skies already lived: what they keep, their law, and the way out. */
      const skies = () =>
        known.skies.length > 0 &&
        h(
          "details.powers",
          {},
          h("summary", { text: `Ciels, ${known.skies.length}` }),
          h("p", {
            text: "Une étoile blessée referme son ciel sur toi. Trois issues : suivre sa loi, couper le noeud, ou répondre par ton Revers ou ton propre ciel.",
          }),
          h(
            "ul.names",
            {},
            known.skies.map((s) =>
              h("li", {}, strong(s.name), h("small", { text: `${s.text} Sa loi : ${s.law[0].toLowerCase()}${s.law.slice(1)} ${s.way}` })),
            ),
          ),
        );
      const { facts, questions } = thread(save);
      const list = (all) =>
        h(
          "ul.thread",
          {},
          all.map((text) => h("li", { text })),
        );
      const { day, title } = nightAt(save.night);
      return tabbed("Carnet", {
        Histoire: [
          h("p.aim", {}, strong(title), h("span", { text: aimOf(save.night) })),
          button("Relire mon histoire depuis le début", () => reader.read(), { class: "raise" }),
          h("h3", { text: "Ce que tu sais" }),
          list(facts),
          !day && questions.length > 0 && [h("h3", { text: "Ce que tu ne sais pas encore" }), list(questions)],
          h("h3", { text: `Les noms, ${save.voices.length}` }),
          h("p", { text: `Quarante et une personnes sont restées sur le quai. Avec ${VOICES_NEEDED} noms, tu pourras faire l'appel.` }),
          h(
            "ul.names",
            {},
            save.voices.map((id) => h("li", {}, strong(VOICES[id][0]), h("small", { text: VOICES[id][1] }))),
          ),
          save.endings.length > 0 && [
            h("h3", { text: "Les fins que tu as vues" }),
            h(
              "ul.names",
              {},
              save.endings.map((id) => h("li", {}, strong(ENDINGS[id].name))),
            ),
          ],
          reopened(),
          save.shelf.length > 0 && [h("h3", { text: "Tes livres" }), h("div.list", {}, reader.shelf())],
        ],
        Pouvoirs: [
          h("h3", { text: "Tes pouvoirs" }),
          obscure(),
          skies(),
          family("Rites", "rite", Object.keys(hero.rites), tryOut),
          family("Dépouilles", "spoil", save.found),
          family("Greffes", "graft", save.grafts),
          family("Éclats", "shard", hero.owned),
          family("Serments", "oath", Object.keys(OATHS)),
        ],
        Combats: [
          fights(),
          attempts(),
          feats(),
          h("h3", { text: "Depuis le début" }),
          h("p", {
            text: `${lasted(save.time.all)} de jeu. ${save.best.kills} abattus, ${save.best.saved} âmes attrapées au vol, ${save.best.falls} chutes. Meilleure suite : ${save.best.combo}. Syzygies à la file : ${save.best.chain}.`,
          }),
        ],
      });
    },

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
              answers("oath", id),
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
