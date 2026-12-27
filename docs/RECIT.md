# Récit et décisions

**Ce document dévoile toute l'histoire.** Il sert à écrire la suite sans se contredire.

## Le mensonge

La nuit de l'évacuation, Ilan Vesper chargeait le bac de Port-Sel : soixante places pour cent une personnes. Aux quarante et une autres, il a dit que le suivant arrivait. Il avait eu la radio, il savait que c'était faux.

Tout le récit tient dans une question : à qui le dira-t-il, quand, et à quel prix ? Aucun personnage n'a entièrement raison.

- **Ilan** a menti pour que des gens meurent calmes, et parce que c'était plus facile pour lui.
- **Nova** avait une place. Elle est restée sur le quai parce que son frère mentait, et elle attend depuis deux ans qu'il le dise.
- **Suri** a oublié sa mère, Awa. Awa était sur le quai et attendait sa fille. Ilan lui a parlé.
- **Capella Dorn** a trouvé comment calmer une étoile : lui donner un nom, que tout le monde oublie. Elle a donné les quarante et un, après avoir donné le sien.
- **Algol** a dévoré sa propre soeur. Elle cherche quelqu'un qui ait fait la même chose qu'elle.
- **Sofiane Bel**, le pilote du bac, avait cru Ilan. Il a fait demi-tour pour être le suivant.
- **Josué** est le seul du quai encore en vie. Il n'apparaît que si Ilan a rallumé la halle.

## Les cinq nuits

| Nuit | Étoile | Ceux qu'on y entend | Lieux, heures données |
| --- | --- | --- | --- |
| 1 | Bételgeuse | ceux qui ont attendu | 5 lieux, 5 heures |
| 2 | Antarès | ceux qui ont poussé | 5 lieux, 4 heures |
| 3 | Mira | ceux qu'on a oubliés | 5 lieux, 4 heures |
| 4 | Capella | les noms vendus par Dorn | 5 lieux, 4 heures |
| 5 | Algol | Ilan | 3 lieux, 2 heures |

## Les règles d'une bonne décision

1. **Elle coûte quelque chose des deux côtés.** Une réponse sans perte est une réplique, pas une décision.
2. **Le jeu ne juge pas.** Aucune étiquette de bien ou de mal, aucun compteur de moralité affiché.
3. **L'effet de jeu se voit, l'effet de récit se découvre.** Le joueur sait ce qu'il gagne en cendres. Il apprend plus tard ce qu'il a déclenché.
4. **Ce qui n'est pas dit finit par être dit par quelqu'un d'autre.** Si Ilan se tait et que Josué est en vie, c'est Josué qui parle à Suri, la quatrième nuit.

## Les fils qui traversent plusieurs nuits

| Choix | Où | Ce qu'il change ensuite |
| --- | --- | --- |
| Dire la vérité, mentir ou en dire la moitié | l'embarcadère, nuit 1 | le ton de Suri dès la nuit 2, l'accès à son dîner, le rite Témoin pour le menteur |
| Rallumer la halle | nuit 1 | Josué est en vie : un lieu s'ouvre la nuit 3, et il parlera la nuit 4 si Ilan s'est tu |
| Garder la photo ou la donner | la clinique, nuit 1 | une réponse de plus chez Suri, la nuit 2 |
| Accuser Dorn, la comprendre ou demander son nom | la tour, nuit 2 | une réponse de plus dans son bureau, la nuit 4 |
| Dire à Suri qui était Awa | les archives, nuit 3 | la voix d'Awa, l'ouverture de la nuit 4 et plusieurs lignes des fins |
| Avouer à Nova | le bac, nuit 3 | sa fréquence la nuit 4, sa présence à la fin |
| Accepter la clé de Dorn | nuit 4 | Ilan tient le livre après elle, si le jour revient |
| Dévorer une étoile | chaque nuit | un rite de plus, une emprise de départ plus haute, et un nom retrouvé disparaît du carnet |

## Les voix

Douze voix du quai peuvent être retrouvées et notées dans le carnet. Elles se gagnent en prenant le temps de recopier des noms plutôt que des ressources. Neuf voix, et la vérité dite à quelqu'un, ouvrent la dernière fin.

## Les quatre fins

- **Rendre le jour** : Ilan donne tous les noms à Algol. Le matin revient, personne ne sait plus ce qu'il a coûté. Le carnet se vide.
- **Laisser parler** : l'oeil d'Algol reste ouvert. Les morts parlent, le jour ne revient pas.
- **Prendre sa place** : Algol s'éteint, Ilan tient la nuit à sa place.
- **Faire l'appel** : Ilan lit les noms et dit ce qu'il a fait. Suri ne pardonne pas, elle reste jusqu'à la fin de la liste.

Après une fin, l'histoire recommence avec des ennemis plus durs. Le vaisseau, les rites et le carnet sont gardés.

## Écrire une réplique ou un lieu

- Les lieux sont dans `src/js/nights.js`, les autres textes dans `src/js/story.js`.
- Une réplique peut porter une condition : `"awa"`, `"!awa"`, `"awa|mother"`, `"suri>=2"`. Les mots séparés par des espaces sont tous nécessaires.
- Une réponse agit par `do` : `flags` (ce dont l'histoire se souvient), `trust` (la confiance de quelqu'un), `voice`, `ashes`, `grip`, `rite`, `shard`, `hours`, `heal`.
- `npm test` joue 6 000 histoires au hasard et refuse un lieu, une réponse, une réplique ou une fin que personne ne peut atteindre.
