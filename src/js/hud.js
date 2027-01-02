/** What is written over the fight: lives, hold, frozen time, names of the blows, advice, whispers. */
import { $, h, replay } from "./dom.js";
import { TIER_NAMES, TIERS } from "./boosts.js";
import { BRIEF, drawing } from "./cards.js";
import { SWIM } from "./boat.js";
import { LEGS } from "./crossing.js";
import { afloat } from "./passengers.js";
import { ADVICE, createCoach, HINTS, MISSED } from "./coach.js";
import { DEGREES, degreeOf, POWERS } from "./dark.js";
import { FURY, ripe, STEPS } from "./fury.js";
import { GESTURES, LASTS, spaced, times } from "./interest.js";
import { GRAFTS } from "./limbs.js";
import { awake } from "./mark.js";
import { RITES } from "./rites.js";
import { isGreen } from "./save.js";
import { SKIES } from "./skies.js";
import { fullClock, SPOILS, worn, WORN } from "./spoils.js";
import { WHISPERS } from "./story.js";
import { DAYLIGHT } from "./survival.js";
import { blowOf, outside } from "./world.js";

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
  tranche: "Membre tranché",
  souffle: "Souffle",
  whole: "Pleine parure",
  tais: "Tes aiguilles se taisent",
};

/** How a sky breaks: what the player did, then what it opens. */
const BROKEN = {
  cut: ["Noeud coupé", "Son ciel se déchire : l'étoile est ouverte"],
  clash: ["Ciel contre ciel", "Le tien tient plus longtemps : l'étoile est ouverte"],
};

/** Titles written above the name of a boss. */
const TITLES = { hand: "Ce qui tient", nova: "Celle qui a signé", shade: "Ce qui te ressemble" };

/**
 * Creates the display of the fight.
 * @param {{ mode: string, ready: boolean }} controls
 * @param {object} save
 * @param {() => { half: number, aspect: number }} lens what the camera shows, in units of the field
 */
export function createHud(controls, save, lens) {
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
      "dark",
      "fervor",
      "boons",
      "turn",
      "acts",
      "wave",
      "due",
      "missed",
      "fury",
    ].map((id) => [id, $(`#${id}`)]),
  );
  const coach = createCoach(controls);
  const shown = {};
  let slots = [];
  /** Name of the rite of each button. */
  let shownRites = [];
  let ticks = {};
  let advice = null;
  /** Advice already given since the page was opened: once is enough for what the picture explains. */
  const told = new Set();
  let [quiet, whisperEnd, adviceEnd] = [0, 0, 0];
  /** Until when the name of a power fills the bottom of the picture: advice waits. */
  let titled = 0;
  let wordless = false;
  el.dark.prepend(h("i.blaze"), awake());
  // The press, not the click, like the rites.
  el.dark.onpointerdown = (e) => (e.preventDefault(), controls.call(e, null));
  el.dark.onclick = (e) => e.detail === 0 && (controls.dark = true);

  /** Writes a value only when it changes: the page is not laid out again for nothing. */
  const put = (key, value, act) => {
    if (shown[key] !== value) act((shown[key] = value));
  };

  const hud = {
    /**
     * Prepares the display for a fight.
     * @param {object} w
     * @param {() => void} [leave] way out of a flight without danger
     */
    open(w, leave) {
      coach.open(w, leave);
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
                  controls.call(e, i);
                },
                onclick: (e) => e.detail === 0 && (controls.rite = i),
              },
              h("i.blaze"),
              h("b"),
              h("span", { text: RITES[rite.id].name }),
              h("kbd", { "aria-hidden": "true", text: i + 1 }),
            ),
          );
      el.rites.replaceChildren(...slots);
      shownRites = w.rites.map((r) => r.id);
      // The eye sits above the rites, however many there are.
      el.hud.style.setProperty("--rites", slots.length);
      for (const k of Object.keys(shown)) delete shown[k];
      el.hud.hidden = false;
      el.dark.hidden = !!w.drill;
      // The hold at which each degree learnt answers, on the gauge.
      el.grip.replaceChildren(h("b"), ...DEGREES.slice(0, w.drill ? 0 : w.depth).map(({ need }) => h("i", { "--at": need / 100 })));
      el.boss.hidden = true;
      // The survival has no words, Algol's included.
      wordless = outside(w);
      const acts = outside(w) || w.drill ? 0 : w.script.acts;
      el.acts.replaceChildren(...Array.from({ length: acts }, (_, i) => h(i <= w.act ? "i.on" : "i")));
      el.wave.textContent = w.survival ? `Vague ${w.survival.wave}` : "";
      el.wave.classList.toggle("crew", !!w.crossing);
      el.due.hidden = !w.due;
      ticks = Object.fromEntries(Object.entries(GESTURES).map(([k, { name, hue }]) => [k, h("i", { "data-hue": hue, text: name })]));
      el.due.children[2].replaceChildren(...Object.values(ticks));
      for (const k of ["cry", "whisper", "combo", "card", "turn", "missed", "due"]) el[k].className = "";
      el.hud.classList.remove("scene");
      advice = null;
      el.advice.textContent = "";
    },
    close: () => (el.hud.hidden = true),

    /**
     * Where the button of a rite is, in units of the field: its energy leaves from there.
     * @param {string} id
     * @returns {[number, number] | null}
     */
    spot(id) {
      const slot = slots[shownRites.indexOf(id)];
      if (!slot) return null;
      const box = slot.getBoundingClientRect();
      const { half, aspect } = lens();
      const all = $("canvas").getBoundingClientRect();
      if (!box.width || !all.height) return null;
      return [
        ((box.x + box.width / 2 - all.x) / all.width - 0.5) * 2 * half * aspect,
        (0.5 - (box.y + box.height / 2 - all.y) / all.height) * 2 * half,
      ];
    },

    /**
     * Shouts the name of a blow, or starts a full screen sign.
     * @param {string} what
     * @param {any} more
     * @param {any} title
     * @param {string} [over] what a chief is, above its name
     */
    cry(what, more, title, over) {
      if (what === "execution") return replay(el.seal, "on");
      if (what === "boss") {
        el.card.replaceChildren(h("span", { text: over ?? TITLES[more] ?? "L'étoile" }), h("strong", { text: title }));
        el.status.textContent = title;
        return replay(el.card, "on");
      }
      if (what === "turn") {
        // The place turns over: what happens, then how to live with it.
        el.turn.replaceChildren(h("strong", { text: more }), h("span", { text: title }));
        el.turn.className = "";
        el.status.textContent = `${more}. ${title}`;
        return replay(el.turn, "on");
      }
      // A scene hides the field: what belongs to the fight leaves with it.
      if (what === "scene") {
        el.hud.classList.toggle("scene", more);
        if (more) for (const k of ["turn", "card", "cry"]) el[k].className = "";
        return;
      }
      if (what === "ultimate") {
        // The name of a power, letter against the glass, then the law of its sky.
        el.turn.replaceChildren(h("em", { text: title.over }), h("strong", { text: more }), h("span", { text: title.text }));
        el.turn.dataset.hue = title.hue;
        el.status.textContent = `${title.over} : ${more}. ${title.text}`;
        for (const k of ["turn", "cry"]) el[k].className = "";
        el.turn.style.setProperty("--last", `${title.last}s`);
        titled = performance.now() + title.last * 1000;
        return replay(el.turn, "ultimate");
      }
      if (what === "rompu" || what === "dark") {
        const [name, text] = what === "dark" ? [more, title.text] : BROKEN[more];
        el.cry.replaceChildren(h("strong", { text: name }), h("span", { text }));
        Object.assign(el.cry.dataset, { kind: "dark", hue: title?.hue ?? "gold" });
        return replay(el.cry, "on");
      }
      if (what === "temps") {
        for (const [i, step] of [...el.acts.children].entries()) step.className = i <= more ? "on" : "";
        return;
      }
      if (what === "accord") {
        el.cry.replaceChildren(h("strong", { text: more }), h("span", { text: title.text }));
        Object.assign(el.cry.dataset, { kind: "accord", hue: title.hue });
        return replay(el.cry, "on");
      }
      if (what === "greffe") {
        // A graft says what it is, then what it does.
        const { name, text, hue } = GRAFTS[more];
        el.cry.replaceChildren(h("strong", { text: name }), h("span", { text }));
        Object.assign(el.cry.dataset, { kind: "spoil", hue });
        return replay(el.cry, "on");
      }
      if (what === "spoil" || what === "rite") {
        // What has just been received or called: its name, then what it does.
        const [name, text, hue] = what === "rite" ? [RITES[more].name, BRIEF[more], RITES[more].hue] : [more, title.text, title.hue];
        el.cry.replaceChildren(h("strong", { text: title?.n > 1 ? `${name} ×${title.n}` : name }), h("span", { text }));
        Object.assign(el.cry.dataset, { kind: what, hue });
        if (what === "rite") titled = performance.now() + 1100;
        return replay(el.cry, "on");
      }
      if (what === "fury") {
        el.cry.replaceChildren(h("strong", { text: more }));
        Object.assign(el.cry.dataset, { kind: "fury", hue: title.hue });
        return replay(el.cry, "on");
      }
      // A step of fervour shouts its own name.
      const text = CRIES[what] ?? more;
      el.cry.replaceChildren(h("strong", { text }), what === "syzygie" && more > 1 ? h("span", { text: `${more} de suite` }) : "");
      el.cry.dataset.kind = what;
      el.cry.dataset.hue = what === "mirror" ? title : what === "tier" ? "gold" : "";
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
      if (wordless || now < quiet || Math.random() > odds) return;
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
      const now = performance.now();
      for (const e of w.events) {
        if (e.type === "learned" && coach.right(e.name)) hud.cry("right", coach.right(e.name));
        if (e.type === "hurt" && e.lives > 0 && !w.drill) hud.whisper(e.lives === 1 ? "last" : "hurt", e.lives === 1 ? 1 : 0.6);
        if (e.type === "seized") {
          quiet = 0;
          hud.whisper("seized");
          if (e.reins && save.learned.reins < 3) (save.learned.reins++, ([advice, adviceEnd] = ["reins", now + 5000]));
        }
        if (e.type === "graze" && e.n === 1 && save.learned.graze < 2 && now > adviceEnd)
          (save.learned.graze++, ([advice, adviceEnd] = ["graze", now + 4500]));
        if (e.type === "ways" && save.learned.ways < 2) (save.learned.ways++, ([advice, adviceEnd] = ["ways", now + 5000]));
        // The ferry explains itself the first times: what it risks, how to save it, who is in the water.
        for (const [type, name] of [
          ["raid", "raid"],
          ["boatHit", "swim"],
        ])
          if (e.type === type && save.learned[name] < 3 && now > adviceEnd)
            (save.learned[name]++, ([advice, adviceEnd] = [name, now + 5000]));
        if (e.type === "freed") ((quiet = 0), hud.whisper("freed"));
        if (e.type === "release" && e.perfect) hud.whisper("syzygy", 0.35);
        if (e.type === "blow" && e.blow !== "blade") hud.whisper(e.blow, 0.45);
        if (e.type === "release") save.learned.strike++;
        if (e.type === "pierce") save.learned.pierce++;
        if (e.type === "counter") {
          save.learned.counter++;
          if (e.leap) save.learned.charge++;
        }
        // Why it met nobody, for as long as the gesture is being learnt. A door always explains itself.
        if (e.type === "astray" && (e.door || w.drill || isGreen(save))) {
          const unit = 100 / (2 * lens().half);
          el.missed.textContent = MISSED[e.why];
          el.missed.style.setProperty("--x", `${(e.x * unit).toFixed(1)}vh`);
          el.missed.style.setProperty("--y", `${(50 - e.y * unit).toFixed(1)}vh`);
          el.missed.dataset.side = e.x > 1 ? "left" : "right";
          replay(el.missed, "on");
        }
        if (e.type === "first") [advice, adviceEnd] = ["counter", performance.now() + 4500];
        if (e.type === "spoil") {
          save.learned.spoil++;
          if (!outside(w) && !w.replay && !save.found.includes(e.kind)) save.found.push(e.kind);
        }
        if (e.type === "sever" && !save.learned.graft) [advice, adviceEnd] = ["graft", performance.now() + 6000];
        if (e.type === "graft") {
          save.learned.graft++;
          if (!outside(w) && !save.grafts.includes(e.star)) save.grafts.push(e.star);
        }
        if (e.type === "rite") {
          save.learned[e.set ? "set" : "rite"]++;
          // The button burns while its energy leaves for the ship.
          const slot = slots[shownRites.indexOf(e.id)];
          if (slot && !e.said) replay(slot.firstElementChild, "on");
        }
        if (e.type === "dark") replay(el.dark.firstElementChild, "on");
        if (e.type === "dark" || e.type === "realm") {
          save.learned.dark++;
          hud.whisper(["murmur", "reverse", "closed", "bare"][e.degree - 1], 0.6);
        }
        if (e.type === "fall") save.learned.fury++;
        if (e.type === "accord") save.learned.accord++;
        if (e.type === "breath" && !save.learned.breath++) [advice, adviceEnd] = ["breath", performance.now() + 4500];
        // Said while the thumb is up, to whoever has one hand free: that is when a button can be touched.
        if (
          e.type === "hold" &&
          controls.mode === "touch" &&
          slots.length &&
          !w.drill &&
          save.learned.rest < 3 &&
          performance.now() > adviceEnd
        ) {
          save.learned.rest++;
          [advice, adviceEnd] = ["rest", performance.now() + 5500];
        }
        if (e.type === "raise") {
          replay(el.due, "on");
          // Told the first times only: what has just happened, then what to do with it.
          if (save.learned.times < 4 && now > adviceEnd) {
            save.learned.times++;
            [advice, adviceEnd] = [e.times < 3 ? "double" : "triple", now + 7000];
          }
        }
        if (e.type === "tier" && e.tier === 3) hud.whisper("trance", 0.7);
        if (["credit", "saved", "lost", "regard"].includes(e.type)) hud.whisper(e.type, e.type === "regard" ? 0.8 : 0.4);
        if (e.type === "beat") {
          const { learned } = save;
          // Gestures never made yet are told in any fight, for those who come back to an older game.
          const missing =
            e.i === 1
              ? w.rites.length && learned.rite + learned.set < 2
                ? "rite"
                : w.fight !== "quay" && !learned.pierce && "pierce"
              : e.i > 4 && w.rites.length > 1 && !learned.accord
                ? "accord"
                : e.i > 2 && learned.spoil < 2 && "spoil";
          const hint = e.hint ?? (missing || null);
          const known =
            {
              pierce: learned.pierce > 2,
              horde: told.has("horde"),
              siege: told.has("siege"),
              clad: told.has("clad"),
              counter: learned.charge > 2,
              mark: true,
              seven: true,
              spoil: learned.spoil > 1,
            }[hint] ?? save.cycle > 1;
          if (!hint && e.i === 1 && w.ally && !learned.ally++) [advice, adviceEnd] = ["ally", now + 6500];
          if (hint) told.add(hint);
          if (hint && !known) [advice, adviceEnd] = [hint, now + 5500];
        }
        if (e.type === "phase" && e.phase) el.boss.dataset.phase = e.phase;
        if (e.type === "boss" && e.star && !save.learned.graft) [advice, adviceEnd] = ["limb", performance.now() + 7000];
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
      if (w.drill && w.drill.kind !== "passage") coach.draw(w);
      if (w.boat) {
        // Who is there, or how long whoever is in the water still has.
        const { aboard, swimmers, seats } = w.boat;
        const left = swimmers.length && Math.ceil(Math.min(...swimmers.map((s) => s.left ?? 1)) * afloat(w, SWIM.life).life);
        put("crew", left ? `À l'eau : ${left} s` : `Rade ${w.crossing.leg} sur ${LEGS}, ${aboard.length} à bord`, (v) => {
          el.wave.textContent = v;
          el.wave.classList.toggle("urgent", !!left);
        });
      }
      put("lives", `${me.lives}/${me.max}${me.veil ? "v" : ""}`, () => {
        el.lives.replaceChildren(...Array.from({ length: me.max }, (_, i) => h(i < me.lives ? "i" : "i.gone")), me.veil ? h("i.veil") : "");
        el.lives.setAttribute("aria-label", `${me.lives} vies sur ${me.max}`);
      });
      const hold = w.seized > 0 ? 100 : Math.round(w.grip);
      put("grip", hold, (v) => {
        el.grip.style.setProperty("--v", v / 100);
        el.grip.classList.toggle("high", v > 75);
        el.grip.setAttribute("aria-label", `Emprise d'Algol : ${v} sur 100`);
        // The eyelid of the button is the gauge of the hold, seen from the inside.
        el.dark.style.setProperty("--open", v / 100);
      });
      const degree = degreeOf(w);
      const [fury, fall] = [w.realm, ripe(w)];
      put("fury", fury ? fury.n : -1, (n) => {
        el.fury.hidden = el.hud.classList.toggle("raging", n >= 0) === false;
        if (n < 0) return;
        const [number, word] = el.fury.children;
        const { step } = fury;
        el.fury.dataset.step = step;
        number.textContent = `×${n}`;
        word.textContent = step ? STEPS[step - 1].name : `Fureur à ${FURY.steps[0]}`;
        if (n) replay(el.fury, "on");
      });
      if (fury) put("furyLeft", Math.round((1 - fury.t / fury.last) * 50), (v) => el.fury.style.setProperty("--v", Math.max(0, v / 50)));
      put("dark", fury ? `fury${fall}` : `${degree}${w.sky && degree > 1 ? "!" : ""}`, () => {
        el.dark.classList.toggle("fall", fall);
        if (fury) {
          // The same eye brings the sky down.
          Object.assign(el.dark, { disabled: !fall });
          el.dark.querySelector("span").textContent = "Achève";
          return el.dark.setAttribute("aria-label", "Faire tomber ton ciel");
        }
        el.dark.dataset.degree = degree;
        // Under the sky of a star, a reversal or a sky of one's own is an answer: the button says so.
        el.dark.classList.toggle("answer", !!w.sky && degree > 1);
        el.dark.disabled = !degree;
        el.dark.querySelector("span").textContent = degree ? DEGREES[degree - 1].name : "";
        el.dark.setAttribute("aria-label", degree ? `Pouvoir obscur : ${POWERS[w.pilot][degree - 1].name}` : "Pouvoir obscur, endormi");
      });
      put("charge", Math.round(w.charge), (v) => el.charge.style.setProperty("--v", v / 100));
      const boss = w.foes.find((f) => f.boss);
      put("boss", boss ? boss.id : 0, () => {
        el.boss.hidden = !boss;
        el.boss.dataset.phase = 1;
        if (boss) el.boss.firstElementChild.textContent = boss.title;
      });
      if (boss) put("life", Math.ceil((boss.life / boss.full) * 200), (v) => el.boss.style.setProperty("--v", v / 200));
      put("spree", w.spree, (v) => (el.combo.dataset.spree = v));
      put("combo", w.combo > 2 ? w.combo : 0, (v) => {
        el.combo.replaceChildren(v ? h("strong", { text: v }) : "", v ? h("span", { text: "à la suite" }) : "");
        if (v) replay(el.combo, "on");
      });

      if (w.due) {
        const { points, purse, dawn } = w.survival;
        // After the dawn, what is not kept yet is written apart.
        put(
          "points",
          dawn ? `${spaced(purse + w.due.points * DAYLIGHT)} à encaisser` : `${spaced(points + w.due.points)} points`,
          (v) => (el.due.children[0].textContent = v),
        );
        put("times", times(w), (v) => {
          el.due.children[1].textContent = `×${v}`;
          el.due.dataset.times = v;
        });
        // Each gesture empties its own line: what is about to stop counting is seen.
        for (const k of Object.keys(ticks))
          put(`due-${k}`, Math.ceil(((w.due.alive[k] ?? 0) / LASTS) * 20), (v) => {
            ticks[k].style.setProperty("--v", v / 20);
            ticks[k].classList.toggle("lit", v > 0);
          });
      }
      put("fervor", Math.round((w.fervor / TIERS[2]) * 100), (v) => el.fervor.style.setProperty("--v", v / 100));
      put("tier", w.tier, (v) => {
        el.fervor.dataset.tier = v;
        el.fervor.lastElementChild.textContent = TIER_NAMES[v];
      });
      const boons = worn(w);
      put("boons", `${w.whole}${boons.map((k) => k + w.boons[k])}`, () => {
        el.boons.classList.toggle("whole", !!w.whole);
        el.boons.replaceChildren(
          ...(boons.length ? [h("i.clock")] : []),
          ...boons.map((k) =>
            h(
              "span",
              { "data-hue": SPOILS[k].hue },
              drawing(k),
              SPOILS[k].name,
              h("b", {}, ...Array.from({ length: WORN.most }, (_, i) => h(i < w.boons[k] ? "i.on" : "i"))),
            ),
          ),
        );
      });
      // One clock for all of them, above the list.
      put("clock", Math.ceil((w.clock / fullClock(w)) * 40), (v) => el.boons.style.setProperty("--v", v / 40));
      slots.forEach((slot, i) => {
        const rite = w.rites[i];
        put(`wait${i}`, Math.ceil(rite.wait * 10), (v) => slot.style.setProperty("--v", v / 25));
        const set = w.mode === "held" && w.held.rite === i;
        const poor = w.charge < RITES[rite.id].cost * (1 - 0.1 * (rite.rank - 1)) * (w.mode === "held" && w.build.has("setting") ? 0.5 : 1);
        const ready = !poor && rite.wait <= 0;
        put(
          `look${i}`,
          `${set ? "set" : ""} ${poor ? "poor" : ""} ${ready ? "ready" : ""} ${w.mode === "held" ? "held" : ""}`,
          (v) => (slot.className = v),
        );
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
      if (degree && w.depth && save.learned.dark < 2 && !w.sky) say ??= words.dark;
      // One's own sky: what to do with it, then how to end it.
      if (fury && save.learned.fury < 3) say = fury.t < fury.last * 0.45 ? words.fury : words.fall;
      // Under a sky, how to live comes before anything else.
      if (w.sky) say = `${SKIES[w.sky.key].way} Ou coupe le noeud qui brille.`;
      if (now < titled) say = "";
      put("advice", say, (v) => {
        el.advice.textContent = v || "";
        el.advice.className = v ? "on" : "";
      });
      if (now > whisperEnd) (put("whisper", now > whisperEnd, () => 0), (el.whisper.className = ""));
    },
  };
  return hud;
}
