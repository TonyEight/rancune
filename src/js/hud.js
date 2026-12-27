/** What is written over the fight: lives, hold, frozen time, names of the blows, advice, whispers. */
import { $, h, replay } from "./dom.js";
import { NIGHTS, WHISPERS } from "./story.js";
import { blowOf } from "./world.js";

/** Names shouted by the staging. */
const CRIES = {
  blade: "La lame",
  medusa: "Méduse",
  eclipse: "Éclipse",
  syzygie: "Syzygie",
  esquive: "Frôlé",
  bete: "La bête",
  dette: "Une vie de moins",
  phase2: "La couronne se fend",
  phase3: "Le coeur est à nu",
};

/** Advice for each way to play. */
const ADVICE = {
  touch: {
    fly: "Garde le pouce posé : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Lève le pouce.",
    strike: "Repose-le quand les deux cercles se touchent.",
    dodge: "Un geste vif pour esquiver. Tu passes à travers les tirs.",
    start: "Pose le pouce",
  },
  mouse: {
    fly: "Déplace la souris : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Maintiens le clic.",
    strike: "Relâche quand les deux cercles se touchent.",
    dodge: "Clic droit pour esquiver. Tu passes à travers les tirs.",
    start: "",
  },
  keys: {
    fly: "Flèches pour voler : le vaisseau tire seul et marque ce qu'il touche.",
    lift: "Maintiens espace.",
    strike: "Relâche quand les deux cercles se touchent.",
    dodge: "Majuscule pour esquiver. Tu passes à travers les tirs.",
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
    ["hud", "lives", "grip", "charge", "boss", "combo", "cry", "advice", "whisper", "seal", "card", "status"].map((id) => [
      id,
      $(`#${id}`),
    ]),
  );
  const shown = {};
  let advice = null;
  let [quiet, whisperEnd, adviceEnd] = [0, 0, 0];

  /** Writes a value only when it changes: the page is not laid out again for nothing. */
  const put = (key, value, act) => {
    if (shown[key] !== value) act((shown[key] = value));
  };

  const hud = {
    /** Prepares the display for a wave. */
    open() {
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
     * @param {string} title
     */
    cry(what, more, title) {
      if (what === "execution") return replay(el.seal, "on");
      if (what === "boss") {
        el.card.replaceChildren(
          h("span", { text: { hand: "Ce qui tient", nova: "Celle qui a signé", star: "L'étoile" }[more] }),
          h("strong", { text: title }),
        );
        el.status.textContent = title;
        return replay(el.card, "on");
      }
      const text = CRIES[what];
      el.cry.replaceChildren(h("strong", { text }), what === "syzygie" && more > 1 ? h("span", { text: `${more} de suite` }) : "");
      el.cry.dataset.kind = what;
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
        if (e.type === "dash") save.learned.dodge++;
        if (e.type === "beat" && e.hint === "dodge" && save.learned.dodge < 3) ((advice = "dodge"), (adviceEnd = performance.now() + 4500));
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
        if (boss) el.boss.firstElementChild.textContent = boss.kind === "star" ? NIGHTS[(w.night - 1) % NIGHTS.length] : boss.title;
      });
      if (boss) put("life", Math.ceil((boss.life / boss.full) * 200), (v) => el.boss.style.setProperty("--v", v / 200));
      put("combo", w.combo > 2 ? w.combo : 0, (v) => {
        el.combo.replaceChildren(v ? h("strong", { text: v }) : "", v ? h("span", { text: "à la suite" }) : "");
        if (v) replay(el.combo, "on");
      });

      // Advice follows the hand: it only stays until the gesture has been made three times.
      const words = ADVICE[controls.mode];
      let say = null;
      if (!controls.ready && words.start) say = words.start;
      else if (save.learned.strike < 3 && w.wave === 0) {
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
      if (advice && now < adviceEnd) say = words[advice];
      put("advice", say, (v) => {
        el.advice.textContent = v || "";
        el.advice.className = v ? "on" : "";
      });
      if (now > whisperEnd) (put("whisper", now > whisperEnd, () => 0), (el.whisper.className = ""));
    },
  };
  return hud;
}
