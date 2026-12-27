# Architecture

Le jeu tient dans une page, `index.html`, que `build.mjs` assemble à partir de `src/`. Modèles, polices, dessin et musique voyagent dedans. `sw.js` garde une copie pour jouer hors réseau quand un site sert le jeu.

## Le principe : trois couches qui ne se mélangent pas

1. **Les règles** avancent d'un soixantième de seconde à la fois, sans écran, sans son et sans horloge. Mêmes gestes et même graine donnent toujours le même combat. C'est ce qui permet aux tests de le rejouer et aux robots de régler la difficulté.
2. **La mise en scène** lit ce que les règles annoncent et le transforme en images. Elle peut arrêter l'image ou secouer la caméra, sans jamais modifier le combat.
3. **L'interface** affiche, demande et enregistre.

## Les modules de `src/js`

| Fichier | Rôle |
| --- | --- |
| `main.js` | relie tout, tient l'horloge, déroule l'histoire dans l'ordre |
| `world.js` | règles du combat : vol, tirs, marques, temps figé, frappes, emprise |
| `foes.js`, `bosses.js` | ce que font les ennemis, puis la Main, Nova et l'étoile |
| `waves.js` | ce qui arrive, et quand |
| `build.js` | niveaux, qualités et éclats, traduits en nombres pour les règles |
| `save.js` | sauvegarde, réparation d'un fichier abîmé, code de transfert |
| `director.js` | mise en scène : caméra, arrêts sur image, effets, corps tranchés |
| `render.js` | moteur de dessin : scène en 3D, puis encre, puis signes lisibles par-dessus |
| `shaders.js` | programmes de la carte graphique |
| `gl.js`, `math.js` | outils de dessin et de calcul |
| `sounds.js` | recettes des sons |
| `music.js` | morceaux écrits en motifs, joués par couches |
| `audio.js` | qui sonne, où, et comment la musique suit le combat |
| `controls.js` | pouce, souris et clavier, ramenés aux mêmes gestes |
| `hud.js` | ce qui s'écrit pendant le combat |
| `screens.js` | menus, dialogues, camp, résultats, réglages |
| `story.js` | tous les textes dits |
| `dom.js` | petits outils d'interface |

## Une image, étape par étape

1. Le ciel, l'étoile et la ville se dessinent en lumière.
2. Les modèles s'éclairent. Ils sont sculptés par `tools/sculpt.py` à partir de formules, puis allégés.
3. Les effets s'ajoutent : flammes, fumée, coupures.
4. L'encre transforme cette lumière en noir, os et rouge : hachures, contours, lignes de vitesse.
5. Les signes utiles au jeu (tirs ennemis, marques, dangers) se posent après l'encre pour rester lisibles.

Quand l'appareil ralentit, `main.js` baisse la finesse du dessin par paliers. Si cela n'accélère rien, il revient au palier précédent et n'y touche plus.

## Où changer quoi

- **Une vague** : `waves.js`, une ligne par arrivée. Lancer ensuite `npm run test:bots`.
- **Un ennemi** : ses valeurs et son comportement dans `foes.js`, son dessin dans la fonction `body` de `director.js`.
- **Un éclat** : son texte dans `build.js`, son effet là où `build.has("nom")` est lu.
- **Une réplique** : `story.js`. Les tests vérifient les noms, la longueur et les caractères.
- **Une musique** : `music.js`, où chaque tambour est une ligne de "X" et de points.
- **Un modèle** : `tools/sculpt.py`, puis `npm run sculpt`.

## La sauvegarde

Un seul objet, sous la clé `rancune` du navigateur. `repair()` reconstruit une partie valide à partir de n'importe quoi : un fichier abîmé ne bloque jamais le jeu. `shape` donne la version du format, pour convertir les parties le jour où il changera.

## La page livrée

Elle est verrouillée par une politique de sécurité à empreintes : seuls le script et le style assemblés par `build.mjs` peuvent s'exécuter, et aucune adresse extérieure n'est joignable. Les tests vérifient ces deux points, ainsi que le poids.
