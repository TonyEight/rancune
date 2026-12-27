/**
 * Puts the game on the home screen: in one touch when the browser allows it, with steps drawn for the device
 * otherwise. Opened from a disk or inside another page, there is nothing to install.
 */
import { $, h } from "./dom.js";
import { toCode } from "./save.js";

/** What the browser offers, kept until the player asks for it. change: called when it comes or is used. */
export const home = { offer: null, change: () => {} };

/** Whether the page is served by a site of its own. */
export const onSite = () =>
  (location.protocol === "https:" || location.hostname === "localhost") && window.top === window && Boolean($("html").dataset.site);

/** Whether the game was opened from its own icon. */
export const installed = () =>
  navigator.standalone === true || ["standalone", "fullscreen"].some((m) => matchMedia(`(display-mode: ${m})`).matches);

/** Whether installing means something here. */
export const installable = () => onSite() && !installed();

/**
 * Kind of device, which decides the steps.
 * @param {string} agent
 * @param {number} fingers recent iPads claim to be Macs, their screen gives them away
 */
export function deviceOf(agent, fingers = 0) {
  const apple = /iPhone|iPad|iPod/.test(agent) || (/Mac/.test(agent) && fingers > 1);
  if (/FBAN|FBAV|Instagram|Snapchat|TikTok|musical_ly|Line\//.test(agent)) return apple ? "innerApple" : "inner";
  if (apple) return "apple";
  if (/Android/.test(agent)) return "android";
  if (/Firefox/.test(agent)) return "firefox";
  return /Mac/.test(agent) && !/Chrom|Edg/.test(agent) ? "mac" : "desk";
}

/** Steps for each device: what to do, then a hint for whoever does not find it. */
export const STEPS = {
  apple: [
    ["Touche Partager : un carré d'où sort une flèche.", "Absent ? Il est dans le menu à trois points, près de l'adresse."],
    ["Choisis Sur l'écran d'accueil.", "Plus bas dans la liste."],
    ["Touche Ajouter.", "Si on te propose de l'ouvrir comme une app, laisse activé."],
  ],
  android: [
    ["Ouvre le menu du navigateur.", "Trois points ou trois traits, en haut ou en bas."],
    ["Choisis Ajouter à l'écran d'accueil.", "Ou Installer l'application."],
    ["Touche Installer.", "Ou Ajouter, selon le navigateur."],
  ],
  mac: [
    ["Dans Safari, ouvre le menu Fichier.", "Tout en haut de l'écran."],
    ["Choisis Ajouter au Dock, puis confirme.", ""],
  ],
  desk: [
    ["Clique sur le dessin d'écran au bout de la barre d'adresse.", "Absent ? Ouvre le menu du navigateur et cherche Installer."],
    ["Clique sur Installer.", ""],
  ],
  firefox: [["Copie l'adresse du jeu et ouvre-la dans Chrome ou Edge.", "Firefox sur ordinateur n'installe pas toujours les jeux."]],
  innerApple: [["Copie l'adresse du jeu et ouvre-la dans Safari.", "Tu es dans une autre application, qui ne sait pas installer le jeu."]],
  inner: [["Copie l'adresse du jeu et ouvre-la dans Chrome.", "Tu es dans une autre application, qui ne sait pas installer le jeu."]],
};

/** Listens to the browser from the start: it only offers once. */
export function listen() {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    home.offer = e;
    home.change();
  });
  addEventListener("appinstalled", () => {
    home.offer = null;
    home.change();
  });
}

/**
 * Installs in one touch, or shows the steps.
 * @param {object} save
 * @param {object} panels
 */
export async function putHome(save, panels) {
  const { offer } = home;
  home.offer = null;
  if (offer) {
    try {
      return await offer.prompt();
    } catch {
      // The browser changed its mind: the steps remain.
    }
  }
  const device = deviceOf(navigator.userAgent, navigator.maxTouchPoints);
  const said = h("p.note", { role: "status" });
  const copy = (name, text) =>
    panels.button(name, async () => {
      const ok = await navigator.clipboard?.writeText(text()).then(
        () => true,
        () => false,
      );
      said.textContent = ok ? "Copié." : "Le navigateur refuse la copie. Passe par les réglages, partie Sauvegarde.";
    });
  const steps = STEPS[device].map(([what, hint]) => h("li", {}, h("strong", { text: what }), hint && h("small", { text: hint })));
  // An iPhone gives the installed game an empty memory: the game in progress has to be carried by hand.
  const carry = device === "apple" && save.started;
  if (carry) {
    steps.unshift(
      h(
        "li",
        {},
        h("strong", { text: "Copie ta partie." }),
        h("small", { text: "L'iPhone ne la transmet pas tout seul au jeu installé." }),
        copy("Copier ma partie", () => toCode(save)),
      ),
    );
    steps.push(h("li", {}, h("strong", { text: "Ouvre le jeu installé, puis touche J'ai déjà une partie." })));
  }
  await panels.dialog(
    "Installer le jeu",
    h("p", { text: "Il s'ouvre d'une touche, en plein écran, même sans réseau." }),
    h("ol.steps", {}, steps),
    ["firefox", "inner", "innerApple"].includes(device) && copy("Copier l'adresse", () => location.href.split(/[?#]/)[0]),
    said,
  );
}
