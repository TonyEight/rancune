/** Dialogs about the save: where it is kept, how to carry it, how to bring it back. */
import { h } from "./dom.js";
import * as drive from "./drive.js";
import { nightName } from "./map.js";
import { erase, fromCode, store, toCode } from "./save.js";
import { empty, mirror, putAside, replaced } from "./vault.js";

/**
 * A duration as one says it.
 * @param {number} seconds
 */
export function lasted(seconds) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

/**
 * An instant as one says it.
 * @param {number} at
 */
const moment = (at) => (at ? new Date(at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "date inconnue");

/**
 * A game in one line, to tell two copies apart.
 * @param {object} save
 */
export const summary = (save) =>
  save.started
    ? `${nightName(save.night)}${save.cycle > 1 ? ` de la ${save.cycle}e histoire` : ""}, niveau ${save.hero.level}, ${lasted(save.time.all)} de jeu, enregistrée le ${moment(save.at)}`
    : "Partie pas encore commencée";

/**
 * Gives a file to the player: shared on a phone, downloaded elsewhere. Resolves with false when neither works.
 * @param {string} name
 * @param {string} type
 * @param {string} body
 */
export async function hand(name, type, body) {
  const file = new File([body], name, { type });
  try {
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return true;
    }
  } catch (e) {
    // Closing the sharing panel is a choice, not a failure.
    if (e.name === "AbortError") return true;
  }
  try {
    const url = URL.createObjectURL(file);
    const a = h("a", { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  } catch {
    return false;
  }
}

/** Date of today for the name of a file: 2026-12-27. */
export const stamp = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

/**
 * Creates the dialogs of the save.
 * @param {{ save: object }} game
 * @param {object} panels
 */
export function createKeeper({ save }, panels) {
  const { button, dialog, keep, notice } = panels;

  /** Replaces the game of this device, once the present one has been put aside. */
  const replace = async (other) => {
    await putAside(save);
    panels.stop();
    // Dated from now: it must win over what the mirror and the other tabs still hold.
    other.at = Date.now();
    store(other);
    await mirror(other);
    location.reload();
  };

  /** Shows two games and asks which one stays. Resolves with "here", "there" or null. */
  const compare = (title, there, words) =>
    new Promise((done) => {
      let answer = null;
      const choose = (what) => (e) => ((answer = what), e.currentTarget.closest("dialog").close());
      const card = (name, one, what) =>
        h("button.answer", { type: "button", onclick: choose(what) }, h("strong", { text: name }), h("small", { text: summary(one) }));
      dialog(
        title,
        h("p", { text: words }),
        h("div.answers", {}, card("Garder celle de cet appareil", save, "here"), card("Prendre l'autre", there, "there")),
        h("p.note", { text: "Celle que tu ne gardes pas reste dans les réglages, partie Sauvegarde, sur cet appareil." }),
      ).then(() => done(answer));
    });

  const keeper = {
    /**
     * Takes a game received as a text.
     * @param {string} text
     * @param {(words: string) => void} say
     */
    async take(text, say) {
      const other = fromCode(text);
      if (!other) return say("Cette partie est incomplète. Copie-la en entier, du R au dernier caractère, ou reprends le fichier.");
      if (!save.started || (await compare("Deux parties", other, "Laquelle veux-tu continuer ici ?")) === "there") return replace(other);
      say("Rien n'a changé.");
    },

    /** Both ways to receive a game: a file, or a text pasted. */
    receive() {
      const said = h("p.note", { role: "status" });
      const say = (words) => (said.textContent = words);
      const entry = h("textarea", { rows: 3, "aria-label": "Texte de la partie", placeholder: "Colle le texte ici" });
      const file = h("input.sr", {
        type: "file",
        id: "game-file",
        onchange: async (e) => {
          const [one] = e.target.files;
          if (one) await keeper.take(await one.text(), say);
          e.target.value = "";
        },
      });
      return h(
        "div",
        {},
        h("p", { text: "Choisis le fichier enregistré sur l'autre appareil, ou colle le texte de la partie." }),
        file,
        h("label.file", { for: "game-file" }, "Choisir le fichier"),
        entry,
        button("Reprendre cette partie", () => keeper.take(entry.value, say)),
        said,
      );
    },

    /** The same, in a dialog of its own: for a game just installed. */
    resume: () => dialog("J'ai déjà une partie", keeper.receive()),

    /**
     * Brings this device and the Drive together.
     * @param {boolean} quiet whether to stay silent when nothing changed
     */
    async sync(quiet = false) {
      if (!drive.lent()) return drive.connect();
      try {
        keep();
        const got = await drive.sync(save, (there) =>
          compare("Deux parties différentes", there, "Tu as joué des deux côtés depuis la dernière synchronisation."),
        );
        if (got.done === "taken") return await replace(got.save);
        if (!quiet || got.done !== "same")
          notice({ same: "Drive est à jour.", sent: "Partie envoyée sur ton Drive.", none: "Rien n'a changé." }[got.done]);
      } catch (e) {
        console.warn(e);
        notice("Drive n'a pas répondu. Ta partie reste enregistrée sur cet appareil.");
      }
    },

    /** Sends the game without a word, when the access is still lent. Nothing is asked in the middle of a story. */
    whisper() {
      if (!drive.linked() || !drive.lent()) return;
      drive
        .sync(save, async () => null)
        .then(
          (got) => got.done === "taken" && notice("Ton Drive a une partie plus récente. Synchronise depuis l'accueil pour la reprendre."),
          () => {},
        );
    },

    /** Section of the settings about the save. */
    section() {
      const said = h("p.note", { role: "status" });
      const old = h("div");
      replaced().then((list) =>
        old.replaceChildren(
          ...(list.length
            ? [
                h("h3", { text: "Parties remplacées" }),
                ...list.map((one) =>
                  h(
                    "p",
                    {},
                    `${summary(one)}. `,
                    button("Reprendre celle-ci", () => replace(one)),
                  ),
                ),
              ]
            : []),
        ),
      );
      const cloud = h("div");
      const drawCloud = () =>
        cloud.replaceChildren(
          h("h3", { text: "Google Drive" }),
          ...(!drive.CLIENT
            ? [h("p", { text: "La synchronisation n'est pas ouverte sur cette adresse. Le fichier et le texte marchent partout." })]
            : drive.linked()
              ? [
                  h("p", {
                    text: "Cet appareil est relié à ton Drive. La partie part toute seule pendant une heure, puis Google demande une touche pour continuer.",
                  }),
                  button("Synchroniser maintenant", () => keeper.sync()),
                  button("Ne plus relier cet appareil", () => (drive.unlink(), drawCloud())),
                ]
              : [
                  h("p", {
                    text: "Retrouve ta partie sur tous tes appareils. Le jeu ne voit que son propre dossier, caché dans ton Drive : aucun de tes fichiers.",
                  }),
                  button("Relier à mon Google Drive", () => (keep(), drive.connect())),
                ]),
        );
      drawCloud();
      return h(
        "details",
        { class: "keeper" },
        h("summary", { text: "Sauvegarde" }),
        h("p", {
          text: `Ta partie s'enregistre toute seule après chaque lieu et chaque choix, à deux endroits de ce navigateur.${save.at ? ` Dernier enregistrement : ${moment(save.at)}.` : ""}`,
        }),
        h("h3", { text: "Emporter ma partie" }),
        button("Enregistrer un fichier", async () => {
          const ok = await hand(`rancune-${stamp()}-nuit-${save.night}.txt`, "text/plain", toCode(save));
          said.textContent = ok
            ? "Fichier prêt. Ouvre-le depuis les réglages de l'autre appareil."
            : "Ce navigateur refuse les fichiers. Copie le texte.";
        }),
        button("Copier le texte", async () => {
          const ok = await navigator.clipboard?.writeText(toCode(save)).then(
            () => true,
            () => false,
          );
          said.textContent = ok
            ? "Texte copié. Colle-le dans les réglages de l'autre appareil."
            : "Ce navigateur refuse la copie. Enregistre le fichier.";
        }),
        said,
        h("h3", { text: "Reprendre une partie d'ailleurs" }),
        keeper.receive(),
        cloud,
        old,
      );
    },

    /** Erases everything on this device. */
    async wipe() {
      panels.stop();
      erase();
      await empty();
      location.reload();
    },
  };
  return keeper;
}
