/**
 * Dialogues: one line at a time, on a plain sheet, with the previous one still in sight.
 *
 * Whoever loses the thread can go back a line, or open everything that has just been said. Narration, speech
 * and speakers are told apart by the shape and the name, never by the colour alone.
 */
import { h } from "./dom.js";
import { cast } from "./shots.js";
import { NAMES } from "./story.js";

/** Time between two letters at the ordinary pace, in milliseconds. */
const LETTER = 15;

/** Time given to a line already read, in milliseconds: at least, then for each letter. */
const GLANCE = { least: 450, letter: 16 };

/** Lines kept to be read again. */
const KEPT = 160;

/**
 * Creates the dialogue screen.
 * @param {{ save: object, audio: object, director: object }} game
 * @param {object} panels
 */
export function createTalk({ save, audio, director }, panels) {
  const { button, dialog, hide, show } = panels;
  /** Everything said since the page was opened: a list of conversations. */
  const past = [];

  /** One line of the list of what was said. */
  const row = ([who, text]) => {
    const { name } = who === "gain" ? {} : cast(who);
    return h("p.said", { "data-who": name || "none" }, name && h("strong", { text: NAMES[name] }), h("span", { text }));
  };

  /** Opens what has just been said, the latest at the bottom. */
  const reread = async () => {
    const list = h("div.log", { tabindex: "0" }, past.slice(-KEPT).map(row));
    const closed = dialog("Ce qui vient d'être dit", list);
    list.lastElementChild?.scrollIntoView({ block: "end" });
    await closed;
  };

  return {
    reread,
    /** Keeps a line heard in flight, to be read again. */
    heard: (line) => past.push(line),
    /**
     * Plays a dialogue.
     * @param {Array<[string | null, string]>} lines
     * @param {string} [recap] two sentences for whoever skips it
     * @param {{ head?: string, seen?: (i: number) => void, read?: (text: string) => boolean }} [more] head: where and when, written above the first line;
     *   seen: called at each line, for whoever changes the picture, read: whether a line was read in another story: it then goes by itself
     */
    talk: (lines, recap, { head, seen, read } = {}) =>
      new Promise((done) => {
        if (!lines.length) return done();
        let [i, letters, timer, furthest, turning] = [-1, 0, 0, -1, 0];
        const before = h("p.before", { "aria-hidden": "true" });
        const who = h("p.who");
        const words = h("p.words");
        const count = h("span.count", { "aria-hidden": "true" });
        const speech = h("div.talk", { "aria-live": "polite" }, before, who, words);

        const whole = () => {
          clearInterval(timer);
          letters = lines[i][1].length;
          words.children[1].textContent = lines[i][1];
          words.children[2].textContent = "";
        };
        const say = (n) => {
          i = n;
          const text = lines[i][1];
          const speaker = cast(lines[i][0]).name;
          director.speak(lines, i, sheet.offsetHeight / (innerHeight || 1));
          sheet.dataset.who = speaker || "none";
          const above = i === 0 && head;
          who.textContent = above || (speaker ? NAMES[speaker] : "");
          who.hidden = !who.textContent;
          sheet.classList.toggle("headed", Boolean(above));
          seen?.(i);
          const last = lines[i - 1];
          const previous = last && cast(last[0]).name;
          before.textContent = last ? `${previous && previous !== speaker ? `${NAMES[previous]} : ` : ""}${last[1]}` : "";
          count.textContent = `${i + 1} / ${lines.length}`;
          back.disabled = i === 0;
          letters = 0;
          words.replaceChildren(
            h("span.sr", { text }),
            h("span", { "aria-hidden": "true" }),
            h("span.rest", { "aria-hidden": "true", text }),
          );
          clearInterval(timer);
          clearTimeout(turning);
          if (read?.(text) && i > furthest) {
            furthest = i;
            past.push(lines[i]);
            whole();
            turning = setTimeout(() => sheet.isConnected && i === n && next(), GLANCE.least + GLANCE.letter * text.length);
            return;
          }
          // A line already heard, or a reader in a hurry, does not wait for the letters.
          if (i <= furthest || !save.settings.pace) return whole();
          furthest = i;
          past.push(lines[i]);
          audio.cue("line");
          timer = setInterval(() => {
            letters += 1;
            words.children[1].textContent = text.slice(0, letters);
            words.children[2].textContent = text.slice(letters);
            if (letters >= text.length) clearInterval(timer);
          }, LETTER * save.settings.pace);
        };
        const next = () => {
          if (letters < lines[i][1].length) return whole();
          if (i + 1 >= lines.length) return end();
          say(i + 1);
        };
        const end = () => {
          clearInterval(timer);
          // What was skipped can still be read afterwards.
          past.push(...lines.slice(furthest + 1));
          director.speak(null);
          hide();
          done();
        };
        /** Leaves before the end: what mattered is said in two sentences. */
        const skip = () => {
          if (!recap || i >= lines.length - 1) return end();
          clearInterval(timer);
          past.push(...lines.slice(furthest + 1));
          furthest = lines.length;
          director.speak(null);
          show(
            "dialogue",
            h(
              "div.sheet.recap",
              {},
              h("p.who", { text: "En bref" }),
              h("p.words", { text: recap }),
              h("div.tools", {}, button("Continuer", end, { class: "main", "data-first": true })),
            ),
          );
        };
        const back = button("Retour", () => i > 0 && say(i - 1), { class: "back", "aria-label": "Réplique précédente" });
        const sheet = h(
          "div.sheet",
          {},
          speech,
          h("div.tools", {}, back, button("Relire", reread), count, h("button.skip", { type: "button", onclick: skip }, "Passer")),
        );
        show("dialogue", h("button.next", { type: "button", "data-first": true, "aria-label": "Suite", onclick: next }), sheet);
        // The sheet covers the button that goes on: touching the words goes on too.
        speech.addEventListener("click", next);
        sheet.parentNode.onkeydown = (e) => e.key === "ArrowLeft" && i > 0 && say(i - 1);
        if (!save.settings.pace) past.push(...lines);
        if (!save.settings.pace) furthest = lines.length - 1;
        say(0);
      }),
  };
}
