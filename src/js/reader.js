/** The book of the player: read in the game, or kept as a file that opens and prints anywhere. */
import { plain, tell, words } from "./book.js";
import { h } from "./dom.js";
import { hand, lasted, stamp } from "./keeper.js";
import { LEVELS } from "./levels.js";
import { figure } from "./plates.js";
import { ENDINGS } from "./story.js";

/** Words read in a minute, to say how long a book takes. */
const PACE = 220;

/** Look of the file, on its own: a page of a novel, dark on light, ready to print. */
const SHEET = `body{max-width:34em;margin:0 auto;padding:3em 1.4em;background:#ece4d5;color:#070708;font:1.12em/1.6 Georgia,serif}
h1{font-size:3.4em;line-height:1;margin:1.2em 0 .1em}h2{margin:4em 0 1.4em;font-size:1.9em;line-height:1.15;break-before:page}
h2 small{display:block;font-size:.5em;letter-spacing:.02em;color:#a80d0e}h3{margin:2.4em 0 .8em;font-size:1.15em}
p{margin:0;text-indent:1.4em}h3+p,h2+p{text-indent:0}p.sign{margin-top:2em;text-align:right}p.about{text-indent:0;color:#4f483d}
figure{margin:0 0 2em}figure img{width:100%;height:auto}@media print{body{background:none;padding:0}}`;

/**
 * Chapters of a book as elements.
 * @param {ReturnType<typeof tell>} book
 */
const pages = (book) =>
  book.chapters.flatMap((c) => [
    h("h2", { "data-n": c.n ?? null }, h("small", { text: c.number }), c.title),
    ...c.scenes.flatMap((s) => [
      s.title && h("h3", { "data-key": s.key ?? null, text: s.title }),
      ...s.parts.map((p) => h("p", { text: p.text })),
    ]),
    c.sign && h("p.sign", { text: c.sign }),
  ]);

/**
 * Creates what reads the stories.
 * @param {{ save: object, audio: object }} game
 * @param {object} panels
 */
export function createReader({ save, album }, panels) {
  const { button, dialog, notice } = panels;

  /** Story in progress, in the shape of a finished one. */
  const present = () => ({
    cycle: save.cycle,
    night: save.night,
    done: save.done,
    trips: save.trips,
    pacts: save.hero.pacts,
    known: save.known,
    level: save.settings.level,
    time: save.time.story,
    tale: save.tale,
  });

  /**
   * Lays the plates of a story in its pages, as they come out of the storage.
   * @param {{ tale?: number }} from
   * @param {HTMLElement} article
   */
  const illustrate = async ({ tale }, article) => {
    for (const el of article.querySelectorAll("[data-n], [data-key]")) {
      const kept = await album.find(tale, el.dataset.n ?? el.dataset.key);
      if (kept) el.after(figure(kept));
    }
    return article;
  };

  /** What is said of a story under its title. */
  const about = (from, book) =>
    [
      from.end ? `Fin : ${ENDINGS[from.end].name}` : "Histoire en cours",
      `${lasted(from.time)} de jeu en ${LEVELS[from.level].name}`,
      `${Math.max(1, Math.round(words(book) / PACE))} min de lecture`,
    ].join(". ") + ".";

  /** Keeps the book as a page of its own. */
  const save_ = async (from, book) => {
    const file = document.implementation.createHTMLDocument("R4NCūN3");
    file.documentElement.lang = "fr";
    file.head.prepend(h("meta", { charset: "utf-8" }));
    file.head.append(h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }));
    file.body.append(
      h("h1", { text: "R4NCūN3" }),
      h("p.about", { text: about(from, book) }),
      await illustrate(from, h("article", {}, pages(book).filter(Boolean))),
    );
    const ok = await hand(
      `rancune-${stamp()}-livre.html`,
      "text/html",
      `<!DOCTYPE html>\n${file.documentElement.outerHTML.replace("</head>", `<style>${SHEET}</style></head>`)}`,
    );
    if (!ok) notice("Ce navigateur refuse les fichiers. Copie le texte du livre.");
  };

  const reader = {
    /**
     * Opens the book of a story.
     * @param {object} from a story of the shelf, or nothing for the one in progress
     */
    read(from = present()) {
      const book = tell(from);
      const article = h("article.book", { tabindex: "0", "aria-label": "Le livre" }, pages(book).filter(Boolean));
      illustrate(from, article);
      return dialog(
        from.end ? ENDINGS[from.end].name : "Ton histoire",
        h("p.note", { text: about(from, book) }),
        h(
          "div.row.keep",
          {},
          button("Garder le livre", () => save_(from, book)),
          button("Copier le texte", () =>
            navigator.clipboard?.writeText(plain(book)).then(
              () => notice("Texte copié."),
              () => notice("Ce navigateur refuse la copie."),
            ),
          ),
        ),
        article,
      );
    },

    /** Finished stories, the latest first, as buttons. */
    shelf: () =>
      [...save.shelf].reverse().map((from) =>
        h(
          "button.shard",
          { type: "button", onclick: () => reader.read(from) },
          h("strong", { text: ENDINGS[from.end].name }),
          h("small", {
            text: `${from.cycle}${from.cycle === 1 ? "re" : "e"} histoire, ${lasted(from.time)} de jeu en ${LEVELS[from.level].name}`,
          }),
        ),
      ),
  };
  return reader;
}
