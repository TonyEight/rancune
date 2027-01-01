/**
 * Pages of the crossing: its door, each quay with those who wait, what somebody confides, the question, and the register.
 *
 * A name is never given a gender by the interface: the words speak of the person, of their power, of their light.
 */
import { PILOTS } from "./arms.js";
import { autopsy } from "./cards.js";
import { asking, confiding, linkOf, LEGS, pairsOf, poolOf, readLink, reply, seatsAt, trust, waitingAt, embark } from "./crossing.js";
import { h } from "./dom.js";
import { lasted } from "./keeper.js";
import { DUOS, FAMILIES, GIFTS, NAMES, PEOPLE, QUESTION, strengths } from "./passengers.js";

/** How many pairs there are to bring back, all pilots together. */
const PAIRS = Object.keys(DUOS).length * Object.keys(PILOTS).length;

/**
 * Creates the pages of the crossing.
 * @param {{ save: object, audio: object, director: object }} game
 * @param {object} panels
 * @param {{ arena: (page: object) => Promise<string> }} arena the page where the ship is prepared
 */
export function createQuay({ save, audio, director }, panels, { arena }) {
  const { button, hide, keep, main, show } = panels;
  const log = () => save.crossing;
  const strong = (text) => h("strong", { text });
  const powerOf = (id) => GIFTS[PEOPLE[id].gift];

  /**
   * What a power does. A second form that only adds to the first one is told with it.
   * @param {string} id
   * @param {boolean} deep
   */
  const does = (id, deep) => {
    const { one, two } = powerOf(id);
    return !deep ? one : two.startsWith("Et ") ? `${one} ${two}` : two;
  };
  const hueOf = (id) => FAMILIES[powerOf(id).family].hue;

  /** Puts these people on the ferry that waits behind the page. */
  const board = (ids) => director.berth && (director.berth.crew = ids);

  /** Everything that the two doors of the ship do not share. */
  const door = {
    /** Somebody has sent a night, or how far the register has come. */
    line: (go) => {
      const invited = log().invite && readLink(log().invite);
      if (invited)
        return h(
          "button.day-line",
          { type: "button", "data-key": "invite", onclick: () => (audio.cue("launch"), go("invite")()) },
          strong("On t'envoie une nuit"),
          h("span", { text: `Même ciel, mêmes gens, la coque de ${PILOTS[invited.pilot].name}` }),
        );
      return h(
        "div.day-line",
        {},
        strong(`Noms : ${log().names.length} sur ${NAMES.length}`),
        h("span", { text: `Duos : ${pairsOf(save)} sur ${PAIRS}` }),
      );
    },
    brief: () =>
      h(
        "div.brief",
        {},
        h("p", { text: "Un bac, cinq rades, et toujours plus de monde que de places. Chaque passager te prête un pouvoir." }),
        h("p", { text: "Quand on vise le bac, riposte, ou frappe à côté de lui : tes traits arrêtent les tirs." }),
        h("p", { text: "Ceux que tu ramènes retrouvent leur nom. Rien ici ne change ton histoire." }),
      ),
    /** @param {object} run */
    resume: (run) => (run.sailing ? `Reprendre la rade ${run.leg}` : `Revenir au quai ${run.leg}`),
    register: (kit, pick, read) => [
      `Noms ${log().names.length}/${NAMES.length}`,
      () => {
        const { names, heard, duos } = log();
        const id = read.names ?? names.at(-1);
        const mine = duos[kit.pilot] ?? [];
        return [
          id
            ? h(
                "div.told",
                { "aria-live": "polite" },
                h("p", {}, strong(`${PEOPLE[id].name}, ${PEOPLE[id].trade}. `), PEOPLE[id].says),
                heard.includes(id)
                  ? PEOPLE[id].tells.map((text) => h("p", { text }))
                  : h("p.note", { text: "Tu n'as pas encore entendu sa confidence." }),
              )
            : h("p.told", { text: "Personne encore. Un nom entre ici quand tu amènes quelqu'un de l'autre côté." }),
          h(
            "div.picks",
            {},
            names.map((k) => pick(k, k === id, { class: "chip", "data-hue": hueOf(k) }, () => (read.names = k), PEOPLE[k].name)),
          ),
          h("p.note", {
            text: `Il en manque ${NAMES.length - names.length}.${poolOf(save) < NAMES.length ? " D'autres viendront sur les quais à mesure que les étoiles tombent." : ""}`,
          }),
          h("p.note", {
            text: `Duos ramenés avec ${PILOTS[kit.pilot].name} : ${mine.length ? mine.map((k) => DUOS[k].name).join(", ") : "aucun"} (${mine.length} sur ${Object.keys(DUOS).length}).`,
          }),
        ];
      },
    ],
  };

  /** One page with one way on. */
  const say = (kicker, title, lines, next, note = null) =>
    new Promise((done) =>
      show(
        "perk quay",
        h("p.kicker", { text: kicker }),
        h("h1.ask", { text: title }),
        h(
          "div.said",
          {},
          lines.map((text) => h("p", { text })),
        ),
        note && h("p.note", { text: note }),
        main(next, () => (hide(), done(true))),
      ),
    );

  return {
    /** The door of the crossing. Resolves with "new", "resume", "invite" or "home". */
    ferry: () => arena(door),

    /**
     * Everything that happens at a quay. Resolves with false when the player keeps the rest for later.
     * @param {object} run
     */
    async quay(run) {
      board(run.aboard.map((p) => p.id));
      const where = `Quai ${run.leg} sur ${LEGS}`;
      const id = confiding(run);
      if (id) {
        trust(run, id, save);
        keep();
        audio.cue("level");
        await say(
          `${PEOPLE[id].name}, ${PEOPLE[id].trade}`,
          PEOPLE[id].mute ? "Sans un mot" : "À voix basse",
          PEOPLE[id].tells,
          "Garder ça pour toi",
          `${powerOf(id).name}, seconde forme. ${does(id, true)}`,
        );
      }
      const who = asking(run);
      if (who) {
        const answer = await new Promise((done) => {
          const take = (k) => () => (audio.cue("seal"), hide(), done(k));
          const way = (k, first) =>
            h(
              "button.answer",
              { type: "button", "data-first": first, onclick: take(k) },
              strong(QUESTION[k].name),
              h("small", { text: QUESTION[k].gives }),
            );
          show(
            "perk quay",
            h("p.kicker", { text: `${PEOPLE[who].name}, ${PEOPLE[who].trade}` }),
            h("h1.ask", { text: QUESTION.ask }),
            h("div.answers", {}, way("truth", true), way("lie")),
          );
        });
        reply(run, who, answer);
        keep();
        board(run.aboard.map((p) => p.id));
        await say(PEOPLE[who].name, answer === "truth" ? "La vérité" : "Le mensonge", [QUESTION[answer].told], "Continuer");
      }
      return new Promise((done) => {
        const seats = seatsAt(run.leg);
        const before = run.aboard.map((p) => p.id);
        const here = waitingAt(run);
        let going = [...before];
        let read = null;
        let full = false;
        const told = (k) => run.aboard.find((p) => p.id === k)?.told;
        const page = h("div.pier");
        const leave = (ok) => () => (hide(), ok && embark(run, going), done(ok));

        /** Somebody steps on or off. */
        const toggle = (k) => () => {
          read = k;
          full = false;
          if (going.includes(k)) going = going.filter((x) => x !== k);
          else if (going.length < seats) going = [...going, k];
          else full = true;
          audio.cue(full ? "touch" : "seal");
          draw(k);
        };
        /** One person: on the quay, they speak. On board, their power is enough. */
        const card = (k, speaks) => {
          const { name, trade, says } = PEOPLE[k];
          const on = going.includes(k);
          return h(
            "button.soul",
            {
              type: "button",
              class: speaks ? "soul speaks" : "soul",
              "data-key": k,
              "data-hue": hueOf(k),
              "aria-pressed": String(on),
              onclick: toggle(k),
            },
            h("b", {}, name, speaks && h("i", { text: `, ${trade}` })),
            speaks && h("q", { text: says }),
            h("small", {}, h("em", { text: powerOf(k).name }), speaks && ` ${does(k, told(k))}`),
          );
        };

        const draw = (focus) => {
          const { gifts, duos } = strengths(going.map((id) => ({ id, told: told(id) })));
          const off = before.filter((k) => !going.includes(k));
          board(going);
          const says = full
            ? `Plus de place. Fais descendre quelqu'un, puis reprends ${PEOPLE[read].name}.`
            : read
              ? `${PEOPLE[read].name} ${going.includes(read) ? "monte" : "reste à quai"}. ${powerOf(read).name} : ${does(read, gifts[PEOPLE[read].gift] === 2)}`
              : run.soaked?.length
                ? `${run.soaked.map((k) => PEOPLE[k].name).join(", ")} : l'eau les a rendus au quai.`
                : "Touche un nom pour le faire monter ou descendre.";
          const top = page.scrollTop;
          page.replaceChildren(
            h("header", {}, h("p.kicker", { text: where }), h("h1.ask", { text: `${going.length} à bord, ${seats} places` })),
            h("p.told", { class: full ? "told full" : "told", "aria-live": "polite", text: says }),
            h("h2", { text: "Sur le quai" }),
            h(
              "div.souls",
              {},
              here.map((k) => card(k, true)),
            ),
            before.length > 0 && h("h2", { text: "À bord" }),
            h(
              "div.souls.crew",
              {},
              before.map((k) => card(k)),
            ),
            duos.size > 0 &&
              h(
                "ul.pairs",
                { "aria-label": "Duos à bord" },
                [...duos].map((k) => h("li", {}, strong(`${DUOS[k].name} : `), DUOS[k].text)),
              ),
            h(
              "footer",
              {},
              off.length > 0 && h("p.note", { text: `${off.map((k) => PEOPLE[k].name).join(", ")} : tu les laisses ici.` }),
              run.leg === LEGS && h("p.note", { text: "Dernière rade : tout arrive ensemble, et l'eau ne rend plus personne." }),
              main("Larguer les amarres", leave(true), { cue: "launch", ...(going.length ? {} : { disabled: true }) }),
            ),
            button("Garder pour plus tard", leave(false), { "data-back": true }),
          );
          page.scrollTop = top;
          if (focus) page.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
        };
        draw();
        show("wharf", page);
      });
    },

    /**
     * The end of a night. Resolves with "new", "door" or "home".
     * @param {object} run
     * @param {{ won: boolean, kept: string[], names: string[], duos: string[] }} end
     * @param {object | null} w the stretch where the ship fell
     */
    ashore: (run, end, w) =>
      new Promise((done) => {
        const go = (what) => () => (hide(), done(what));
        board(end.kept);
        const all = log().names.length;
        const sent = h("p.note", { "aria-live": "polite" });
        const url = `${location.origin}${location.pathname}#${linkOf(run)}`;
        /** The link leaves only when the player asks. */
        const share = async () => {
          const text = "La même nuit, le même ciel, les mêmes gens. Qui ramènes-tu ?";
          try {
            if (navigator.share && matchMedia("(pointer: coarse)").matches) return await navigator.share({ title: "R4NCūN3", text, url });
            await navigator.clipboard.writeText(url);
            sent.textContent = "Lien copié.";
          } catch (e) {
            if (e.name !== "AbortError") sent.textContent = url;
          }
        };
        show(
          "over",
          h(
            "div.panel",
            {},
            h("p.kicker", { text: `La traversée, ${lasted(run.time)}` }),
            h("h1.small", { text: end.won ? "L'autre côté" : `Perdus en rade ${run.leg}` }),
            h("p.said", {
              text: end.won
                ? `${end.kept.length} ${end.kept.length > 1 ? "personnes descendent" : "personne descend"}. Tu écris leur nom.`
                : end.kept.length
                  ? "Seuls ceux qui se sont confiés gardent leur nom."
                  : "Personne ne t'avait encore rien confié. L'eau garde leurs noms.",
            }),
            end.kept.length > 0 &&
              h(
                "ul.perks",
                { "aria-label": "Ceux que tu as ramenés" },
                end.kept.map((k) => h("li", { "data-hue": hueOf(k), class: end.names.includes(k) ? "full" : null }, PEOPLE[k].name)),
              ),
            h("p.xp-line", {
              text: `${end.names.length ? `${end.names.length} ${end.names.length > 1 ? "nouveaux noms" : "nouveau nom"}. ` : ""}${all} sur ${NAMES.length} au registre.`,
            }),
            end.duos.length > 0 &&
              h("p", {
                text: `Ramenés ensemble pour la première fois avec ${PILOTS[run.pilot].name} : ${end.duos.map((k) => DUOS[k].name).join(", ")}.`,
              }),
            w && autopsy(w),
            h(
              "div.choices.wide",
              {},
              main("Repartir", go("new"), { cue: "launch" }),
              button("Envoyer cette nuit à quelqu'un", share),
              sent,
              button("Changer d'équipement", go("door")),
              button("Revenir à l'accueil", go("home")),
            ),
          ),
        );
      }),
  };
}
