# Équilibrage

## Le principe

La difficulté vient de trois endroits : ce que l'ennemi fait, le niveau choisi, et les risques que le joueur prend de lui-même. Les deux premiers se règlent dans le code. Le troisième (serments, ennemis jurés, vies gardées ou non avant l'étoile) appartient au joueur et paie en cendres.

Un combat ordinaire doit user, une étoile doit résister. Les combats ordinaires se gagnent presque toujours au niveau Veille : ce sont les vies et l'emprise qu'on y laisse qui comptent devant l'étoile.

## Les niveaux

| | Récit | Veille | Cruel | Sans aube |
| --- | --- | --- | --- | --- |
| Force des ennemis | 0,78 | 1 | 1,3 | 1,65 |
| Vitesse des tirs | 0,84 | 1 | 1,1 | 1,2 |
| Vies | +3 | 0 | -1 | -2 |
| Largeur de l'instant juste | 1,6 | 1 | 0,9 | 0,8 |
| Montée de l'emprise | 0,7 | 1 | 1,2 | 1,4 |
| Cendres | 1 | 1 | 1,25 | 1,5 |

La force des ennemis agit sur leur résistance, leur rythme, le nombre de tirs et les renforts. Elle monte aussi de 0,36 par nuit et de 0,4 à chaque fois que l'histoire recommence. Les tirs vont 6 % plus vite à chaque nuit.

Trois réglages fins s'ajoutent à n'importe quel niveau : vitesse des tirs (60 à 130 %), nombre de tirs (50 à 100 %), vies en plus (0 à 5). Aucun ne ferme une fin, un rite ou un lieu.

## La mesure

Trois robots jouent chaque combat : un malhabile, un habituel, un expert. Ils ont le vaisseau d'un joueur ordinaire arrivé à cette nuit, avec toutes ses vies et une emprise à zéro. Le tableau donne la part de victoires sur 24 parties, dans cet ordre, et la durée du robot habituel au niveau Veille.

| Nuit | Combat | Récit | Veille | Cruel | Sans aube | Durée |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | L'embarcadère | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 29 s |
| 1 | La halle | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 96 / 100 / 100 | 26 s |
| 1 | La clinique | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 42 s |
| 1 | La jetée (la Main) | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 79 / 100 / 100 | 38 s |
| 1 | Bételgeuse | 100 / 100 / 100 | 100 / 96 / 100 | 75 / 96 / 88 | 67 / 67 / 46 | 55 s |
| 2 | Le tunnel | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 26 s |
| 2 | Les grues | 100 / 100 / 100 | 100 / 100 / 100 | 75 / 100 / 100 | 46 / 92 / 96 | 30 s |
| 2 | Les signatures | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 92 / 100 / 100 | 26 s |
| 2 | Antarès | 92 / 100 / 100 | 58 / 92 / 88 | 50 / 67 / 54 | 29 / 50 / 38 | 53 s |
| 3 | L'école | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 88 / 100 / 100 | 32 s |
| 3 | Le bac (Nova) | 100 / 100 / 100 | 75 / 88 / 96 | 67 / 67 / 83 | 17 / 58 / 67 | 39 s |
| 3 | Le stade | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 92 | 92 / 96 / 100 | 49 s |
| 3 | Mira | 100 / 100 / 100 | 100 / 100 / 96 | 88 / 88 / 75 | 50 / 50 / 21 | 79 s |
| 4 | Le hangar | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 33 s |
| 4 | Sous la tour | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 96 / 100 / 100 | 49 s |
| 4 | Capella | 88 / 100 / 96 | 54 / 83 / 88 | 38 / 50 / 92 | 13 / 25 / 13 | 66 s |
| 5 | La maison Vesper | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 92 / 100 / 100 | 40 s |
| 5 | L'eau | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 | 43 s |
| 5 | Algol | 100 / 100 / 100 | 63 / 88 / 96 | 25 / 50 / 75 | 4 / 13 / 13 | 78 s |

Mesure du 27/12/2026, avec `npm run test:bots -- 24 all <niveau>`.

## Comment lire ce tableau

- **Un robot n'est pas un joueur.** Il réagit sans fatigue mais ne comprend rien : il ne garde pas ses vies, ne choisit pas ses rites et ne tire aucune leçon d'une défaite. Le tableau sert à comparer deux versions, pas à prédire une partie.
- **Sans aube** est fait pour un joueur qui choisit bien ses rites, ses éclats et ses serments. Les robots ne le font pas, d'où leurs échecs devant les dernières étoiles.
- **24 parties laissent du hasard** : un écart de moins de dix points ne veut rien dire.
- **Aucune personne n'a encore servi de mesure.** C'est le prochain réglage à faire.

## Changer un réglage

1. Lancer les robots avant : `npm run test:bots -- 24 all fair > avant.txt`.
2. Changer un seul nombre. Niveaux : `levels.js`. Combats et renforts : `fights.js`. Ennemis : `foes.js`. Étoiles : `stars.js`.
3. Lancer les robots après, et comparer.
4. Mettre à jour le tableau de ce document dans le même commit.

`npm test` garde quelques bornes : la première nuit reste ouverte à un joueur malhabile, un niveau plus dur l'est vraiment, et chaque combat a une fin.
