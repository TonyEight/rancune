/**
 * What the notebook tells about the dark powers: the four degrees, the night that each pilot closes, the skies of the
 * stars. Each sheet only opens once the player has lived what it is about. The whole of it is in docs/LORE.md.
 */
import { depthOf } from "./dark.js";
import { SKIES } from "./skies.js";
import { met, pilotsOf } from "./survival.js";

/** The rule of each degree, as Algol would tell it. */
export const DEPTHS = [
  "Une étoile tenue en laisse respire dans le cou de son pilote. Au premier degré, on la laisse souffler une fois.",
  "La rancune mord ce qui la tient. Au deuxième degré, on la retourne comme un gant : elle mord ce qui arrive du dehors.",
  "Chaque pilote a une nuit qui l'a fait signer. Au troisième degré, il la referme sur les autres, et sa loi devient la seule.",
  "Un ciel fermé a un bord, et le bord protège celui qui l'ouvre. Au quatrième degré, il n'y en a plus. Il ne reste qu'à le laisser tomber.",
];

/** The night that each pilot closes on the others. */
export const NIGHTS_CLOSED = {
  ilan: "Un quai, une file, et personne qui avance. Ilan leur a dit d'attendre. Dans son ciel, ils attendent encore, et l'attente est devenue pierre.",
  nova: "Cette nuit-là, Nova a dit la vérité à ceux qui restaient. Chaque mot coupait. Dans son ciel, les mots sont plantés dans l'eau noire.",
  suri: "Une chambre pleine de fils tendus. Suri ne sait pas à qui elle est. Elle sait seulement où sont rangés les ciseaux.",
  watcher: "Un phare tourne pour des bateaux qui ne rentrent plus. Le Veilleur n'a jamais reçu l'ordre de l'éteindre.",
};

/** What each star keeps in her sky, told once she has been beaten. The last one has no sheet of her own: see docs/LORE.md. */
export const SKIES_KEPT = {
  betelgeuse: "Le soir où son coeur a grossi au point de toucher ses propres planètes. Il bat encore, une fois près, une fois loin.",
  antares: "Le désert qu'elle a fait autour d'elle, à force de mordre ce qui restait. Rien n'y tient debout deux fois au même endroit.",
  mira: "La mer telle qu'on la voit du fond, une nuit d'orage. Il y a toujours une porte dans la pluie. Personne ne l'a trouvée pour elle.",
  capella:
    "La salle où l'on juge ce qui est lourd et ce qui est léger. Elle condamne un quart du ciel à la fois, sans regarder qui s'y tient.",
  algol: "La salle où l'on attend son tour. Elle ferme les yeux pour laisser passer, et les ouvre pour compter.",
  sol: "Une journée qui refuse de finir. Il ne reste qu'une ombre, et elle est à quelqu'un.",
  nova: "La même nuit que son frère, vue de l'autre bout du quai.",
};

/**
 * Sheets that this player may read.
 * @param {object} save
 */
export function sheets(save) {
  const { stars, places } = met(save);
  const seen = Object.keys(SKIES_KEPT).filter((k) => (k === "nova" ? places.some((p) => p.endsWith(".ferry")) : stars.includes(k)));
  return {
    depth: depthOf(stars.length),
    pilots: ["ilan", ...pilotsOf(save).filter((k) => k !== "ilan")],
    skies: seen.map((k) => ({ id: k, ...SKIES[k], text: SKIES_KEPT[k] })),
  };
}
