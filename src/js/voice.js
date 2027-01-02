/**
 * The words of the flights without danger: the voice on the radio, the names of the lights, and the way to the menus.
 *
 * The lights are real buttons: a keyboard or a screen reader chooses like a ship that flies. A touch on the voice goes to
 * the next line.
 */
import { $, h } from "./dom.js";
import { cast } from "./shots.js";
import { NAMES } from "./story.js";
import { pick } from "./passage.js";
import { hurry } from "./voyage.js";

/** What the ship must do, said the first times each gesture comes. */
export const TASKS = {
  light: "Tout est noir. Éclaire ce qui brille, et reste dessus un instant.",
  signal: "La voix bouge. Reste dans le cercle pour l'entendre.",
  carry: "Prends chaque lueur et amène-la au cercle clair. Doucement : elle tombe si tu vas trop vite.",
  flee: "Ne te fais pas voir. Sors des faisceaux avant qu'ils s'allument.",
  calls: "Vole dans une lumière et restes-y un instant.",
};

/** How many times a gesture is explained. */
const TIMES = 2;

/**
 * @param {object} save
 * @param {object} audio
 * @param {() => { half: number, aspect: number }} lens what the camera shows, in units of the field
 * @param {(line: [string | null, string]) => void} keep remembers what was heard, to read it again
 */
export function createVoice(save, audio, lens, keep) {
  const box = $("#radio");
  const who = h("strong");
  const text = h("span");
  const hint = h("p.hint");
  const line = h("button.voice", { type: "button", "aria-live": "polite", onclick: () => w?.drill && (w.drill.next = true) }, who, text);
  const lights = h("div.lights", { role: "group", "aria-label": "Où aller" });
  const menu = h("nav", { "aria-label": "Préparer le vol" });
  const pass = h("button.pass", { type: "button", onclick: () => w && hurry(w) }, "Passer");
  box.append(line, hint, lights, pass, menu);
  let w = null;
  let buttons = [];
  let shown = {};
  /** Writes a value only when it changes. */
  const put = (key, value, act) => shown[key] !== value && steady(() => act((shown[key] = value)));
  /** Changes the words. A button that leaves with the keyboard on it gives it back to the sky. */
  const steady = (act) => {
    const had = box.contains(document.activeElement);
    act();
    const on = document.activeElement;
    if (had && (!box.contains(on) || on.hidden || on.disabled)) $("canvas").focus();
  };

  return {
    /**
     * Prepares the words of a flight.
     * @param {object | null} world null to hide everything
     * @param {{ name: string, act: () => void, badge?: number, key: string, mark: Node }[]} [ways] menus that can be opened from here
     */
    open(world, ways = []) {
      w = world;
      box.hidden = !w;
      shown = {};
      buttons = [];
      lights.replaceChildren();
      menu.replaceChildren(
        ...ways.map(({ name, act, badge, key, mark }) =>
          h(
            "button",
            { type: "button", "data-key": key, onclick: act },
            mark,
            h("span", { text: name }),
            badge ? h("b", { text: badge }) : "",
          ),
        ),
      );
      menu.hidden = !ways.length;
    },

    /** Steps back behind the pause, and comes back. */
    hide: (away) => (box.hidden = away || !w),

    /** @param {object} e something that has just happened */
    hear(e) {
      if (e.type === "voice" && e.text) {
        keep([e.who, e.text]);
        audio.cue("line");
      }
      if (e.type !== "moment") return;
      const { doors } = w.drill;
      const { half } = lens();
      buttons = (doors ?? []).map((o) =>
        h(
          "button.light",
          {
            type: "button",
            "data-key": o.id,
            "data-hue": o.hue,
            "--x": `${((o.x / (2 * half)) * 100).toFixed(2)}vh`,
            "--y": `${(50 - (o.y / (2 * half)) * 100).toFixed(2)}vh`,
            // The thumb flies over it: only the keyboard presses it.
            onclick: (ev) => ev.detail === 0 && pick(w, o.id),
          },
          h("strong", { text: o.name }),
          o.text ? h("small", { text: o.text }) : "",
          o.gain ? h("small.lent", { text: `Renfort : ${o.gain}` }) : "",
        ),
      );
      steady(() => lights.replaceChildren(...buttons));
      lights.classList.toggle("answers", !!doors && !w.drill.map);
      const gesture = e.task ?? (doors ? "calls" : null);
      hint.textContent = gesture && save.learned[gesture] < TIMES ? TASKS[gesture] : "";
      if (gesture) save.learned[gesture]++;
    },

    /** Writes the flight. */
    draw() {
      const d = w.drill;
      const v = d.voice;
      const words = (v ? v.text : d.ask)?.replace(/ ([?!:;])/g, "\u00a0$1");
      put("words", words + (v?.who ?? ""), () => {
        const gain = v?.who === "gain";
        const name = gain ? "gain" : cast(v?.who ?? null).name;
        who.textContent = gain ? "Reçu" : name ? NAMES[name] : "";
        who.hidden = !name;
        line.dataset.who = v ? name || "none" : "ask";
        text.textContent = words;
        line.hidden = !words;
        line.disabled = !v;
      });
      // Nothing is left to skip once the lights are there.
      put("pass", !d.doors, (can) => (pass.hidden = !can));
      put("far", d.task?.kind === "signal" && d.task.tuned < 0.5, (far) => line.classList.toggle("far", far));
      (d.doors ?? []).forEach((o, i) =>
        put(`door${i}`, Math.round(o.held * 20), (k) => {
          buttons[i]?.style.setProperty("--k", k / 20);
          buttons[i]?.classList.toggle("near", k > 0);
        }),
      );
    },
  };
}
