/** What every menu is made of: one screen at a time, dialogs over it, buttons that sound, a line at the bottom. */
import { $, h } from "./dom.js";
import { store } from "./save.js";
import { mirror } from "./vault.js";

/**
 * Drawing of a small button. Lines only, so that it takes the colour of the text.
 * @param {string} path
 */
export function icon(path) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("d", path);
  svg.append(line);
  return svg;
}

/** Lines of the icons. */
export const ICONS = {
  settings: "M3 7.5h18M3 16.5h18M15 4v7M9 13v7",
  hull: "M12 2v20M12 7C7 7 4 10 3 15M12 7c5 0 8 3 9 8M12 12c-3 0-5 2-5.5 5M12 12c3 0 5 2 5.5 5",
  rites: "M12 3l3 6 6 .8-4.5 4.2 1.2 6.5L12 17.3 6.3 20.5 7.5 14 3 9.800 9 9z",
  oaths: "M12 3v18M7 8l5-5 5 5M5 21h14M8 13h8",
  back: "M20 12H4M11 5l-7 7 7 7",
  home: "M3 11.5L12 4l9 7.5M6 9.500V20h12V9.500M10 20v-6h4v6",
  book: "M4 4h7l1 1.5L13 4h7v15h-7l-1 1.5L11 19H4zM12 5.5V20",
};

/**
 * The tab that the left and right arrows reach, as everywhere else.
 * @param {string[]} names
 * @param {string} now
 * @param {KeyboardEvent} e
 * @returns {string | undefined}
 */
export function beside(names, now, e) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  return names[(names.indexOf(now) + step + names.length) % names.length];
}

/**
 * Creates the tools shared by the menus.
 * @param {{ save: object, audio: object }} game
 */
export function createPanels({ save, audio }) {
  const place = $("#screen");
  let warned = false;
  let wait = 0;
  let written = 0;
  /** Last tab read in each dialog: a window opened again starts where it was left. */
  const read = {};

  const panels = {
    /** True once this page must not write any more: another game takes its place, or another tab went further. */
    closed: false,

    /** Shows a screen and gives the focus to its first useful element. */
    show(name, ...children) {
      place.className = name;
      place.replaceChildren(...children.flat().filter(Boolean));
      place.hidden = false;
      place.scrollTop = 0;
      (place.querySelector("[data-first]") || place.querySelector("button"))?.focus({ preventScroll: true, focusVisible: false });
    },
    hide() {
      place.hidden = true;
      place.className = "";
      place.replaceChildren();
    },

    /** A button that sounds before it acts. inside: more than words. */
    button: (text, act, props = {}) => {
      const { cue, inside = [text], ...rest } = props;
      return h("button", { type: "button", ...rest, onclick: () => (audio.cue(cue || "touch"), act()) }, ...inside);
    },
    /** The button that goes on, one per screen. */
    main: (text, act, more = {}) => panels.button(text, act, { class: "main", "data-first": true, ...more }),

    /**
     * Writes the save in both places and warns, once, when the browser refuses.
     * The date only moves when the game did: an older page left open must not pass for the latest one.
     */
    keep() {
      if (panels.closed) return;
      save.at = Math.max(Date.now(), save.at + 1);
      written = save.at;
      mirror(save);
      if (store(save) || warned) return;
      warned = true;
      panels.notice("Ce navigateur refuse la sauvegarde. Enregistre un fichier dans les réglages avant de fermer la page.");
    },

    /** From now on this page does not write any more. */
    stop: () => (panels.closed = true),
    stopped: () => panels.closed,

    /** Whether a writing found in the browser comes from another tab that went further. */
    isBehind: (at) => at > Math.max(written, save.at),

    /** A sentence that comes and goes at the bottom of the screen. */
    notice(text) {
      const el = $("#notice");
      el.textContent = text;
      el.className = "on";
      clearTimeout(wait);
      wait = setTimeout(() => (el.className = ""), 6000);
    },

    /**
     * Dialog cut into tabs: each part holds on about one screen, and the names of the others stay in sight.
     * @param {string} title
     * @param {Record<string, any[]>} parts what each tab shows, under its name
     */
    tabbed(title, parts) {
      const names = Object.keys(parts);
      const id = (k) => `part-${names.indexOf(k)}`;
      const open = (now) => {
        read[title] = now;
        for (const k of names) {
          const here = k === now;
          tabs[k].setAttribute("aria-selected", String(here));
          tabs[k].tabIndex = here ? 0 : -1;
          tabs[k].toggleAttribute("autofocus", here);
          sheets[k].hidden = !here;
        }
      };
      const go = (k) => {
        audio.cue("touch");
        open(k);
        tabs[k].focus({ preventScroll: true });
        tabs[k].closest("dialog").scrollTop = 0;
      };
      const tabs = Object.fromEntries(
        names.map((k) => [
          k,
          h("button", { type: "button", role: "tab", id: id(k), "aria-controls": `${id(k)}-sheet`, text: k, onclick: () => go(k) }),
        ]),
      );
      const sheets = Object.fromEntries(
        names.map((k) => [k, h("section", { role: "tabpanel", id: `${id(k)}-sheet`, "aria-labelledby": id(k) }, ...parts[k].flat(2))]),
      );
      const slide = (e) => {
        const next = beside(names, read[title], e);
        if (next) go(next);
      };
      open(names.includes(read[title]) ? read[title] : names[0]);
      const bar = h(
        "div.parts",
        { role: "tablist", "aria-label": title, onkeydown: slide },
        names.map((k) => tabs[k]),
      );
      return panels.dialog(title, bar, ...names.map((k) => sheets[k]));
    },

    /** Dialog over the current screen. Resolves once closed. */
    dialog: (title, ...children) =>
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
          ...children.flat(2),
        );
        // A dialog that steps aside for a flight comes back afterwards: it is not closed yet.
        box.addEventListener("close", () => "away" in box.dataset || (box.remove(), done()));
        box.addEventListener("click", (e) => e.target === box && box.close());
        document.body.append(box);
        box.showModal();
      }),

    /** Redraws a list and gives the focus back to the element that carried it. */
    redraw(root, focus, ...children) {
      root.replaceChildren(...children.flat().filter(Boolean));
      if (focus) root.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    },
  };
  return panels;
}
