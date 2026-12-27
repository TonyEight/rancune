# Architecture

Le jeu tient dans une page, `index.html`, que `build.mjs` assemble à partir de `src/`. Modèles, polices, dessin et musique voyagent dedans. `sw.js` garde une copie pour jouer hors réseau quand un site sert le jeu.

## Le principe : quatre couches qui ne se mélangent pas

1. **Les règles** avancent d'un soixantième de seconde à la fois, sans écran, sans son et sans horloge. Mêmes gestes et même graine donnent toujours le même combat. C'est ce qui permet aux tests de le rejouer et aux robots de régler la difficulté.
2. **Le récit** lit et écrit la sauvegarde : lieux ouverts, réponses possibles, conséquences, fins. Il ne dessine rien, ce qui permet de jouer des milliers d'histoires en quelques secondes.
3. **La mise en scène** lit ce que les règles annoncent et le transforme en images. Elle peut arrêter l'image ou secouer la caméra, sans jamais modifier le combat.
4. **L'interface** affiche, demande et enregistre.

## Les modules de `src/js`

| Couche | Fichier | Rôle |
| --- | --- | --- |
| | `main.js` | relie tout, tient l'horloge, déroule l'histoire dans l'ordre |
| Règles | `world.js` | vol, tirs, marques, temps figé, frappes, emprise |
| | `fights.js` | ce qui arrive dans chaque combat, et quand |
| | `foes.js`, `bosses.js`, `stars.js` | ennemis ordinaires et jurés, puis la Main et Nova, puis les cinq étoiles |
| | `rites.js` | les quinze pouvoirs, leur prix et leur effet |
| | `boosts.js` | braises et ferveur, reliques, serments |
| | `build.js`, `levels.js` | progression et difficulté, traduites en nombres pour les règles |
| Récit | `nights.js` | les cinq nuits, leurs lieux, leurs réponses |
| | `story.js` | prologue, étoiles, voix, fins, murmures |
| | `fate.js` | conditions, conséquences, heures, fins |
| | `save.js` | sauvegarde, réparation, conversion, code de transfert |
| Mise en scène | `director.js` | caméra, arrêts sur image, corps, coupes |
| | `spectacle.js` | rites, braises, reliques, âmes |
| | `render.js`, `shaders.js`, `gl.js` | moteur de dessin et programmes de la carte graphique |
| | `audio.js`, `sounds.js`, `music.js` | qui sonne et où, recettes des sons, morceaux |
| Interface | `controls.js`, `hud.js` | gestes, puis ce qui s'écrit pendant le combat |
| | `panels.js` | ce dont chaque menu est fait |
| | `screens.js`, `map.js`, `books.js` | écrans de l'histoire, carte et coque, fenêtres ouvertes à tout moment |
| | `updates.js` | numéro installé, nouvelle version |
| | `dom.js`, `math.js` | petits outils |

## Une image, étape par étape

1. Le ciel, l'étoile et la ville se dessinent en lumière.
2. Les modèles s'éclairent. Ils sont sculptés par `tools/sculpt.py` à partir de formules, puis allégés.
3. Les effets s'ajoutent : flammes, fumée, coupures.
4. L'encre transforme cette lumière en noir, os et une couleur : hachures, contours, lignes de vitesse. Chaque étoile apporte la sienne.
5. Les signes utiles au jeu (tirs ennemis, marques, dangers) se posent après l'encre pour rester lisibles.

Quand l'appareil ralentit, `main.js` baisse la finesse du dessin par paliers. Si cela n'accélère rien, il revient au palier précédent et n'y touche plus.

## Une réponse, étape par étape

1. `nights.js` décrit le lieu : ce qui s'y dit, ce qu'on y demande, ce que fait chaque réponse.
2. `encounter()` ne garde que les répliques et les réponses que le passé autorise.
3. `apply()` écrit la conséquence dans la sauvegarde et rend la liste de ce que le joueur reçoit.
4. `leavePlace()` note la réponse et retire les heures. Rien n'est écrit avant : fermer le jeu au milieu d'une question la repose.

## Où changer quoi

- **Un combat** : `fights.js`, une ligne par arrivée. Lancer ensuite les robots.
- **Un ennemi** : ses valeurs et son comportement dans `foes.js`, son dessin dans la fonction `body` de `director.js`.
- **Un rite** : son texte dans `RITES`, son départ dans `CASTS`, sa durée dans `LASTS` (`rites.js`), son image dans `spectacle.js`. Un lieu ou une étoile doit le donner, sinon les tests refusent.
- **Un éclat** : son texte dans `build.js`, son effet là où `build.has("nom")` est lu.
- **Un lieu, une réponse, une réplique** : voir [Récit et décisions](RECIT.md).
- **Un niveau de difficulté** : `levels.js`, voir [Équilibrage](EQUILIBRAGE.md).
- **Une musique** : `music.js`, où chaque tambour est une ligne de "X" et de points.
- **Un modèle** : `tools/sculpt.py`, puis `npm run sculpt` (Python avec numpy, scipy, scikit-image et fast-simplification).

## Décisions

| Décision | Pourquoi | Ce que cela coûte |
| --- | --- | --- |
| Tout dessiner en direct | une seule main pour toute l'image, et des combats jamais deux fois identiques | la carte graphique travaille en continu |
| Des règles sans écran | des robots mesurent la difficulté au lieu de la deviner | tout effet visible doit être annoncé par un événement |
| Un récit en données | un test peut jouer 6 000 histoires et trouver une réplique impossible à atteindre | une condition nouvelle demande de compléter `holds()` |
| Une sauvegarde par lieu | jouer dix minutes suffit, quitter ne coûte rien | un combat quitté se recommence |
| Aucune bibliothèque dans la page | rien à mettre à jour, rien d'inconnu dans le fichier | le moteur de dessin est à notre charge |

## La sauvegarde

Un seul objet, sous la clé `rancune` du navigateur. `repair()` reconstruit une partie valide à partir de n'importe quoi : un fichier abîmé ne bloque jamais le jeu. `shape` donne la version du format, et `convert()` traduit les parties de la première version.

## La page livrée

Elle est verrouillée par une politique de sécurité à empreintes : seuls le script et le style assemblés par `build.mjs` peuvent s'exécuter, et aucune adresse extérieure n'est joignable. Les tests vérifient ces deux points, ainsi que le poids.
