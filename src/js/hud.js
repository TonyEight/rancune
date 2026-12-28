/** What is written over the fight: lives, hold, frozen time, names of the blows, advice, whispers. */
import { $, h, replay } from "./dom.js";
import { TIER_NAMES, TIERS } from "./boosts.js";
import { GLYPHS } from "./glyphs.js";
import { RITES } from "./rites.js";
import { SPOILS } from "./spoils.js";
import { WHISPERS } from "./story.js";
import { blowOf } from "./world.js";

/** Names shouted by the staging. */
const CRIES = {
  blade: "La lame",
  medusa: "Méduse",
  eclipse: "Éclipse",
  syzygie: "Syzygie",
  frole: "Frôlé",
  riposte: "Riposte",
  rage: "Dernière rage",
  bete: "La bête",
  dette: "Une vie de moins",
  phase2: "La couronne se fend",
  phase3: "Le coeur est à nu",
};

/** What each new enemy asks for, whatever the way to play. */
const HINTS = {
  counter: "Un cercle clair entoure l'ennemi qui va attaquer. Perce à cet instant : son attaque est annulée.",
  lantern: "Tant qu'une lanterne brille, elle protège les autres. Frappe quand elle s'éteint.",
  sworn: "Une auréole d'os : ennemi juré, plus dur. Il laisse toujours sa dépouille, renforcée.",
  soul: "Ceux-là ne se combattent pas. Va les chercher.",
  weaver: "Les fils coupent. Passe avant qu'ils se tendent, ou abats la fileuse.",
  bell: "La cloche sonne trois fois. Reste entre les ondes.",
  watcher: "Des pilotes, comme toi. Ils changent de place : fige-les.",
  buoy: "Une bouée touchée par un tir éclate. Coupe-la avec une frappe, ou passe au large.",
  wagon: "Le train ne s'arrête pas. Casse un wagon et passe par le trou.",
  mistress: "Quand elle se retourne, ne bouge plus. Elle tire sur ce qui bouge.",
  quill: "La plume dessine des traits qui coupent. Abats-la : ils s'effacent.",
  bearer: "Sa porte arrête tes aiguilles. Perce : tu passes par-dessus, et il s'ouvre par derrière.",
  fry: "Un banc d'alevins : relie-les. Une seule constellation les atteint tous.",
  eel: "Une ombre rouge, puis la murène. Écarte-toi, et frappe-la quand elle reprend son souffle.",
  ferrier: "Le passeur relève ceux que tu abats. Perce-le pendant qu'il appelle.",
  thief: "Les naufrageurs emportent tes braises. Abats-les avant qu'ils s'enfuient : ils rendent tout.",
  moored: "Les amarrés partagent une corde. Abats-les ensemble : seul, le survivant enrage.",
  spoil: "Une constellation fait tomber la dépouille de l'ennemi. Va la chercher : elle agit tout de suite.",
  rite: "Un rite t'attend en bas de l'écran. Touché pendant le temps figé, il frappe deux fois plus fort.",
};

/** Titles written above the name of a boss. */
const TITLES = { hand: "Ce qui tient", nova: "Celle qui a signé", shade: "Ce qui te ressemble" };

/** Advice for each way to play. */
const ADVICE = {
  touch: {
    fly: "Garde le pouce posé : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Lève le pouce.",
    strike: "Repose-le quand les deux cercles se touchent.",
    pierce: "Lève et repose le pouce : tu perces à travers les tirs et les ennemis.",
    start: "Pose le pouce",
  },
  mouse: {
    fly: "Déplace la souris : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Maintiens le clic.",
    strike: "Relâche quand les deux cercles se touchent.",
    pierce: "Clique : tu perces à travers les tirs et les ennemis.",
    start: "",
  },
  keys: {
    fly: "Flèches pour voler : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Maintiens espace.",
    strike: "Relâche quand les deux cercles se touchent.",
    pierce: "Appuie sur espace : tu perces à travers les tirs et les ennemis.",
    start: "",
  },
};

/**
 * Creates the display of the fight.
 * @param {{ mode: string, ready: boolean }} controls
 * @param {object} save
 */
export function createHud(controls, save) {
  const el = Object.fromEntries(
    [
      "hud",
      "lives",
      "grip",
      "charge",
      "boss",
      "combo",
      "cry",
      "advice",
      "whisper",
      "seal",
      "card",
      "status",
      "rites",
      "fervor",
      "boons",
    ].map((id) => [id, $(`#${id}`)]),
  );
  const shown = {};
  let slots = [];
  let advice = null;
  let [quiet, whisperEnd, adviceEnd] = [0, 0, 0];

  /** Writes a value only when it changes: the page is not laid out again for nothing. */
  const put = (key, value, act) => {
    if (shown[key] !== value) act((shown[key] = value));
  };

  const hud = {
    /**
     * Prepares the display for a fight.
     * @param {object} w
     */
    open(w) {
      slots = w.oaths.has("bare")
        ? []
        : w.rites.map((rite, i) =>
            h(
              "button",
              {
                type: "button",
                "data-hue": RITES[rite.id].hue,
                "aria-label": `Rite : ${RITES[rite.id].name}`,
                // The press, not the click: a rite must leave at once, while the other thumb is flying.
                onpointerdown: (e) => {
                  e.preventDefault();
                  controls.rite = i;
                },
                onclick: (e) => e.detail === 0 && (controls.rite = i),
              },
              h("b"),
              h("span", { text: RITES[rite.id].name }),
              h("kbd", { "aria-hidden": "true", text: i + 1 }),
            ),
          );
      el.rites.replaceChildren(...slots);
      for (const k of Object.keys(shown)) delete shown[k];
      el.hud.hidden = false;
      el.boss.hidden = true;
      for (const k of ["cry", "whisper", "combo", "card"]) el[k].className = "";
      advice = null;
      el.advice.textContent = "";
    },
    close: () => (el.hud.hidden = true),

    /**
     * Shouts the name of a blow, or starts a full screen sign.
     * @param {string} what
     * @param {any} more
     * @param {any} title
     */
    cry(what, more, title) {
      if (what === "execution") return replay(el.seal, "on");
      if (what === "boss") {
        el.card.replaceChildren(h("span", { text: TITLES[more] ?? "L'étoile" }), h("strong", { text: title }));
        el.status.textContent = title;
        return replay(el.card, "on");
      }
      if (what === "spoil") {
        el.cry.replaceChildren(h("strong", { text: more }), h("span", { text: title.text }));
        Object.assign(el.cry.dataset, { kind: what, hue: title.hue });
        return replay(el.cry, "on");
      }
      // A rite or a step of fervour shouts its own name.
      const text = CRIES[what] ?? more;
      el.cry.replaceChildren(h("strong", { text }), what === "syzygie" && more > 1 ? h("span", { text: `${more} de suite` }) : "");
      el.cry.dataset.kind = what;
      el.cry.dataset.hue = what === "rite" || what === "mirror" ? title : what === "tier" ? "gold" : "";
      replay(el.cry, "on");
    },

    /**
     * Title of a wave, during the launch.
     * @param {string} night
     * @param {string} name
     */
    announce(night, name) {
      el.card.replaceChildren(h("span", { text: night }), h("strong", { text: name }));
      el.status.textContent = `${night}, ${name}`;
      replay(el.card, "on");
    },

    /**
     * One sentence of Algol, never two at once.
     * @param {string} about
     * @param {number} odds
     */
    whisper(about, odds = 1) {
      const now = performance.now();
      if (now < quiet || Math.random() > odds) return;
      quiet = now + 6000;
      whisperEnd = now + 2600;
      const list = WHISPERS[about];
      el.whisper.textContent = list[Math.floor(Math.random() * list.length)];
      el.whisper.className = "on";
    },

    /**
     * Follows what has just happened.
     * @param {object} w
     */
    watch(w) {
      for (const e of w.events) {
        if (e.type === "hurt" && e.lives > 0) hud.whisper(e.lives === 1 ? "last" : "hurt", e.lives === 1 ? 1 : 0.6);
        if (e.type === "seized") ((quiet = 0), hud.whisper("seized"));
        if (e.type === "freed") ((quiet = 0), hud.whisper("freed"));
        if (e.type === "release" && e.perfect) hud.whisper("syzygy", 0.35);
        if (e.type === "blow" && e.blow !== "blade") hud.whisper(e.blow, 0.45);
        if (e.type === "release") save.learned.strike++;
        if (e.type === "pierce") save.learned.pierce++;
        if (e.type === "counter") save.learned.counter++;
        if (e.type === "spoil") save.learned.spoil++;
        if (e.type === "rite") save.learned[e.set ? "set" : "rite"]++;
        if (e.type === "tier" && e.tier === 3) hud.whisper("trance", 0.7);
        if (["credit", "saved", "lost", "regard"].includes(e.type)) hud.whisper(e.type, e.type === "regard" ? 0.8 : 0.4);
        if (e.type === "beat") {
          const now = performance.now();
          const { learned } = save;
          // Gestures never made yet are told in any fight, for those who come back to an older game.
          const missing =
            e.i === 1
              ? w.rites.length && learned.rite + learned.set < 2
                ? "rite"
                : w.fight !== "quay" && !learned.pierce && "pierce"
              : e.i === 2 && w.fight !== "quay" && !learned.counter
                ? "counter"
                : e.i > 2 && learned.spoil < 2 && "spoil";
          const hint = e.hint ?? (missing || null);
          const known =
            { pierce: learned.pierce > 2, counter: learned.counter > 2, mark: true, seven: true, spoil: learned.spoil > 1 }[hint] ??
            save.cycle > 1;
          if (hint && !known) [advice, adviceEnd] = [hint, now + 5500];
        }
        if (e.type === "phase" && e.phase) el.boss.dataset.phase = e.phase;
      }
      if (w.grip > 80 && w.seized <= 0) hud.whisper("grip", 0.004);
    },

    /**
     * Writes the state of the fight.
     * @param {object} w
     */
    draw(w) {
      const { me } = w;
      const now = performance.now();
      put("lives", `${me.lives}/${me.max}${me.veil ? "v" : ""}`, () => {
        el.lives.replaceChildren(...Array.from({ length: me.max }, (_, i) => h(i < me.lives ? "i" : "i.gone")), me.veil ? h("i.veil") : "");
        el.lives.setAttribute("aria-label", `${me.lives} vies sur ${me.max}`);
      });
      const hold = w.seized > 0 ? 100 : Math.round(w.grip);
      put("grip", hold, (v) => {
        el.grip.style.setProperty("--v", v / 100);
        el.grip.classList.toggle("high", v > 75);
        el.grip.setAttribute("aria-label", `Emprise d'Algol : ${v} sur 100`);
      });
      put("charge", Math.round(w.charge), (v) => el.charge.style.setProperty("--v", v / 100));
      const boss = w.foes.find((f) => f.boss);
      put("boss", boss ? boss.id : 0, () => {
        el.boss.hidden = !boss;
        el.boss.dataset.phase = 1;
        if (boss) el.boss.firstElementChild.textContent = boss.title;
      });
      if (boss) put("life", Math.ceil((boss.life / boss.full) * 200), (v) => el.boss.style.setProperty("--v", v / 200));
      put("combo", w.combo > 2 ? w.combo : 0, (v) => {
        el.combo.replaceChildren(v ? h("strong", { text: v }) : "", v ? h("span", { text: "à la suite" }) : "");
        if (v) replay(el.combo, "on");
      });

      put("fervor", Math.round((w.fervor / TIERS[2]) * 100), (v) => el.fervor.style.setProperty("--v", v / 100));
      put("tier", w.tier, (v) => {
        el.fervor.dataset.tier = v;
        el.fervor.lastElementChild.textContent = TIER_NAMES[v];
      });
      const boons = Object.keys(w.boons).filter((k) => w.boons[k] > 0);
      put("boons", boons.map((k) => k + Math.ceil(w.boons[k])).join(), () =>
        el.boons.replaceChildren(
          ...boons.map((k) => {
            const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            icon.setAttribute("viewBox", "0 0 24 24");
            icon.setAttribute("aria-hidden", "true");
            const path = icon.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
            path.setAttribute("d", GLYPHS[k]);
            path.setAttribute("fill-rule", "evenodd");
            return h("span", { "data-hue": SPOILS[k].hue }, icon, `${SPOILS[k].name} ${Math.ceil(w.boons[k])}`);
          }),
        ),
      );
      slots.forEach((slot, i) => {
        const rite = w.rites[i];
        put(`wait${i}`, Math.ceil(rite.wait * 10), (v) => slot.style.setProperty("--v", v / 25));
        const set = w.mode === "held" && w.held.rite === i;
        const poor = w.charge < RITES[rite.id].cost * (1 - 0.1 * (rite.rank - 1)) * (w.mode === "held" && w.build.has("setting") ? 0.5 : 1);
        put(`look${i}`, `${set ? "set" : ""} ${poor ? "poor" : ""} ${w.mode === "held" ? "held" : ""}`, (v) => (slot.className = v));
      });

      // Advice follows the hand: it only stays until the gesture has been made three times.
      const words = ADVICE[controls.mode];
      let say = null;
      if (!controls.ready && words.start) say = words.start;
      else if (save.learned.strike < 3 && w.fight === "quay") {
        const n = w.foes.filter((f) => f.mark > 0 && !f.dead && !f.away).length;
        say =
          w.mode === "held"
            ? words.strike
            : w.mode === "fight" && blowOf(n) && w.charge > 20
              ? words.lift
              : w.mode === "fight" && w.t < 9
                ? words.fly
                : null;
      }
      if (advice && now < adviceEnd) say = words[advice] ?? HINTS[advice];
      put("advice", say, (v) => {
        el.advice.textContent = v || "";
        el.advice.className = v ? "on" : "";
      });
      if (now > whisperEnd) (put("whisper", now > whisperEnd, () => 0), (el.whisper.className = ""));
    },
  };
  return hud;
}
