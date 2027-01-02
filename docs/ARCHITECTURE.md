# Architecture

Le jeu tient dans une page, `index.html`, que `build.mjs` assemble à partir de `src/`. Modèles, polices, dessin et musique voyagent dedans. `site.json` porte le seul réglage propre à un site : l'identifiant Google. `sw.js` garde une copie pour jouer hors réseau quand un site sert le jeu.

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
| | `arms.js` | les quatre pilotes, leur arme et ses formes |
| | `crowd.js` | la place entre les ennemis, pour que chacun se voie |
| | `causes.js` | le nom et la parade de chaque attaque du jeu |
| | `counter.js` | le moment avant chaque attaque, la riposte, la dernière rage |
| | `fights.js` | ce qui arrive dans chaque combat, et quand |
| | `foes.js`, `bosses.js`, `stars.js` | ennemis ordinaires et jurés, puis la Main, Nova et l'ombre, puis les sept étoiles |
| | `dark.js` | les pouvoirs obscurs des quatre pilotes : degrés, seuils, effets |
| | `fury.js` | ce que fait le joueur sous son propre ciel : le compte, ses trois crans, la chute et ce qu'elle rend |
| | `skies.js` | le ciel de chaque étoile : sa loi, son noeud, et comment il se brise |
| | `limbs.js` | les membres des étoiles, les greffes, Suri et Nova en vol |
| | `giant.js` | le dernier acte d'une étoile : trois étages, deux passages, trois nerfs |
| | `turns.js` | ce que chaque lieu fait à mi-combat : 27 retournements, un seul moteur |
| | `horde.js` | les hordes, l'éclatement en chaîne et les assauts |
| | `chiefs.js`, `bare.js` | l'attaque de plus des chefs, puis les étoiles privées de leurs membres |
| | `accords.js` | deux pouvoirs de même couleur qui se répondent |
| | `survival.js` | la survie : vagues, renforts, records, tentative en cours |
| | `crossing.js` | la traversée : cinq rades, qui attend à quel quai, le registre, le lien d'une nuit |
| | `boat.js` | le bac en combat : qui le vise, qui tombe à l'eau, les traits qui arrêtent les tirs |
| | `passengers.js` | les quarante passagers, leurs douze pouvoirs et les huit paires qui se répondent |
| | `surges.js` | ce que fait un renfort une fois complet |
| | `interest.js` | les points de la survie et du défi, et le multiplicateur que nourrissent cinq gestes différents |
| | `groups.js` | les petits groupes d'ennemis que tirent la survie et les assauts |
| | `ranks.js`, `feats.js`, `daily.js` | rang d'un combat, exploits et peintures, défi du jour |
| | `crew.js` | l'équipage noyé : six ennemis qui demandent chacun une autre réponse que tirer droit |
| | `losses.js` | le prix d'Algol et les lieux perdus : souvenirs vendus, rendus, et les scènes sans le joueur |
| | `spoils.js` | les dépouilles : qui laisse quoi, les trois crans, l'horloge commune, ce qu'une blessure retire |
| | `passage.js` | les vols au-dessus de la ville : voix, lumières où choisir, et les quatre gestes calmes |
| | `echoes.js` | cinq réponses de l'histoire qui reviennent en combat : la distance de Suri, Nova, et trois visiteurs |
| | `practice.js` | la chute d'ouverture, le premier vol et l'essai d'un rite : des combats sans danger, avec les mêmes règles |
| | `rites.js` | les quinze pouvoirs, leur prix et leur effet |
| | `boosts.js` | braises et ferveur, serments |
| | `build.js`, `levels.js` | progression et difficulté, traduites en nombres pour les règles |
| Récit | `nights.js` | les sept nuits, leurs lieux, leurs réponses |
| | `calls.js` | les 49 appels radio : qui appelle, quel geste, quel renfort, et ce que devient un lieu délaissé |
| | `voyage.js` | traduit la nuit en moments de vol : appels, chemin, voix, réponses, éclats, verdict |
| | `story.js` | prologue, étoiles, voix, fins, faits connus et questions ouvertes |
| | `links.js` | ce qui relie les scènes : la légende, la nuit d'avant, qui est l'étoile |
| | `pages.js`, `book.js` | ce que le livre dit de chaque lieu, puis la partie réécrite en roman |
| | `plates.js` | les planches du livre : photos prises en jeu, encre, trame et cases |
| | `reopen.js` | la photo de chaque nuit, le retour à l'une d'elles, et les histoires mises de côté quand on recommence |
| | `fate.js` | conditions, conséquences, heures, fins |
| | `save.js` | forme de la sauvegarde, réparation, conversion, code de transfert |
| Mise en scène | `director.js` | caméra, arrêts sur image, corps, coupes |
| | `spectacle.js` | rites, braises, âmes |
| | `heavens.js` | ciels, constellations, noeud et effets des pouvoirs obscurs |
| | `cinema.js` | les scènes qui précèdent un pouvoir obscur ou le ciel d'une étoile : plans, visages, durées |
| | `ruin.js` | l'image qui se brise : les morceaux de chaque pilote et leur mouvement |
| | `blows.js` | le coup que reçoit chaque ennemi, selon le pilote, et le temps entre deux coups |
| | `anatomy.js` | membres, greffes, alliées, et la mort de chaque étoile |
| | `colossus.js` | l'étoile qui remplit le ciel : globe, passages, nerfs, croûte qui se ferme |
| | `wake.js` | le bac, ses passagers, ceux qui sont à l'eau, la visée et les traits dorés |
| | `weather.js` | pluie, vent, brume et orage, toujours derrière le combat |
| | `armory.js` | l'image des quatre armes : tir, impact, recul, et ce qu'une pointe y change |
| | `regalia.js` | les dépouilles portées : l'arrachement, l'absorption, les plaques, les rubans, la pleine parure |
| | `beacons.js` | l'image des vols sans danger : quartiers de la ville, lumières, faisceaux, lueurs à porter |
| | `ships.js` | les quatre vaisseaux, leurs peintures et ce que la coque d'Ilan garde de la partie |
| | `textures.js` | ouvre les images rangées dans la page : corps, matières, murs, simulations |
| | `towers.js` | les immeubles : huit silhouettes, avec leurs retraits, leurs toits et ce qu'on y a posé |
| | `turmoil.js` | hordes, retournements, souffles, accords et emballement |
| | `cues.js` | la fente, les crochets et le nez du vaisseau : où foncer, et pour quel effet |
| | `drowned.js` | l'équipage noyé, et les dépouilles au sol |
| | `glyphs.js` | le dessin de chaque dépouille, pour le combat et pour l'affichage |
| | `shots.js`, `acting.js` | choisir le plan de chaque réplique, puis placer visages, lumière et fond |
| | `faces.js` | humeurs, lèvres, peau, et ce qui distingue chaque personnage |
| | `people.js` | les sept têtes et leurs douze muscles, lissés une fois par le navigateur |
| | `joints.js` | les huit ennemis qui bougent de l'intérieur : leur charnière, leur balancement, leur élan |
| | `airs.js`, `pigments.js` | couleurs de chaque lieu, puis matière de chaque corps |
| | `render.js`, `shaders.js`, `gl.js` | moteur de dessin et programmes de la carte graphique |
| | `squeeze.js` | range les modèles pour le transport et les rend au navigateur |
| | `audio.js`, `sounds.js` | qui sonne et où, recettes des sons |
| | `scores.js`, `styles.js`, `music.js`, `desk.js` | les mélodies écrites, les orchestres au choix, le lecteur qui passe d'une partie à l'autre, puis la table de mixage |
| | `relay.js` | ce qui vient de se passer, dit une seule fois à l'image, au son et aux textes, même si l'un d'eux échoue |
| | `buzz.js` | ce que le téléphone fait sentir à la main |
| Interface | `controls.js`, `hud.js` | gestes, puis ce qui s'écrit pendant le combat |
| | `voice.js` | la voix à la radio, le nom des lumières et les menus au-dessus de la ville. Chaque lumière est un vrai bouton, pour le clavier et les lecteurs d'écran |
| | `coach.js` | les consignes du premier vol, puis les conseils des premiers combats, selon la main qui joue |
| | `cards.js` | la fiche de chaque pouvoir : effet, combien, quand |
| | `panels.js` | ce dont chaque menu est fait, onglets compris |
| | `back.js` | le retour du téléphone et la touche Échap : une fenêtre, un écran, puis la pause |
| | `screens.js`, `map.js`, `books.js` | écrans de l'histoire, carte et coque, fenêtres ouvertes à tout moment |
| | `arena.js` | les écrans de la survie et du défi : préparation, évolution, renfort, bilan |
| | `quay.js` | les pages de la traversée : porte, quai, confidence, question, arrivée, registre |
| | `photo.js`, `card.js` | l'instant de la chute, puis l'image du défi du jour |
| | `talk.js` | les dialogues : rythme, retour, relecture |
| | `reader.js` | lire le livre, l'enregistrer, le ranger |
| | `mark.js`, `lettering.js` | le dessin de l'icône et du titre, puis ses lettres (fichier produit) |
| | `cuts.js` | les entailles rouges des écrans sans danger |
| Partie et appareil | `vault.js` | seconde copie de la partie, et parties remplacées |
| | `keeper.js` | fichier, texte, choix entre deux parties |
| | `drive.js` | copie dans le Google Drive du joueur |
| | `home.js` | installer le jeu, selon l'appareil |
| Interface | `updates.js` | numéro installé, nouvelle version |
| | `dom.js`, `math.js` | petits outils |

## Une image, étape par étape

1. Le ciel, la ville et l'étoile se dessinent avec les couleurs du lieu (`airs.js`).
2. Les visages et les modèles s'éclairent. Un visage projette d'abord ses ombres sur lui-même : nez, mèches, lunettes. Ennemis, vaisseaux et membres portent chacun une image calculée dans Blender : couleur, relief, lumière cachée dans les plis. Les étoiles et quelques petits corps gardent une matière commune.
3. Les effets s'ajoutent : flammes, fumée, coupures.
4. L'encre pose les noirs, les contours, la trame et les lignes de vitesse, en gardant la couleur. Elle s'allège sur la peau, les vaisseaux et tous les corps gravés dans Blender, qui portent leur propre trait. Un impact ne garde que deux tons.
5. Les signes utiles au jeu (tirs ennemis, marques, dangers) se posent après l'encre pour rester lisibles.

Quand l'appareil ralentit, `main.js` baisse la finesse du dessin par paliers. Aux paliers bas, les programmes de dessin passent au rendu allégé (`uLite`) : matière sans relief, moins de fumée. Si cela n'accélère rien, il revient au palier précédent et n'y touche plus.

## Une attaque, étape par étape

1. `windup()` (`counter.js`) dit où en est l'attaque de chaque ennemi, de 0 à 1. C'est la seule source.
2. La mise en scène plie le corps avec ce nombre : ramassé, puis détendu. Les règles s'en servent pour autoriser la riposte. Ce que le joueur voit est donc exactement ce qu'il peut interrompre.
3. `counter()` annule l'attaque, efface les zones que cet ennemi avait annoncées et l'ouvre un instant.
4. Les corps reculent et se fendent dans la carte graphique, à partir des mêmes modèles : `uCoil` pour la posture, `uWear` pour l'usure.

## Un combat en trois temps, étape par étape

1. `place()` (`fights.js`) décrit un lieu par ses trois temps. Chaque ligne est une arrivée, une horde (`flood`), un assaut (`siege`), un chef (`chief`) ou un boss (`last`).
2. `advance()` passe à la ligne suivante quand le ciel se vide. Entre deux temps, `rest()` éteint tout et laisse tomber une vie.
3. `turnOver()` (`turns.js`) lance le retournement du lieu. Il ne touche qu'à quelques nombres du combat : bords, vent, lumière, vitesse du temps, zones. `settleDown()` les remet en place.
4. Une défaite note le temps atteint et les membres tranchés dans `save.again`. Le combat suivant repart de là.

## Une vague de survie, étape par étape

1. `waveOf()` (`survival.js`) tire un petit combat au hasard, à partir du numéro de la vague et de ce que la partie a déjà montré (`met()`). La même tentative donne toujours les mêmes vagues.
2. `worldOf()` en fait un vrai combat, avec le pilote, les formes de son arme et les renforts ajoutés aux nombres du vaisseau. Un renfort complet entre dans `build.surge`, que lit `surges.js`.
3. `pass()` range ce qui reste après la vague, `choose()` prend le renfort, `finishRun()` compare aux records.
4. Rien n'écrit hors de `save.survival`, sauf les exploits (`save.feats`) : l'histoire et la survie ne se touchent pas.
5. `interest.js` compte les points pendant le vol, sans rien changer au combat : `w.due` n'existe que dans la survie et le défi. `count()` les ajoute à la tentative.
6. Le défi du jour suit le même chemin, avec une partie inventée (`GUEST`, `daily.js`) à la place de celle du joueur. C'est ce qui le rend identique pour tous.

## Une traversée, étape par étape

1. `newNight()` tire une nuit d'un seul nombre : le même nombre donne le même ciel et les mêmes passagers à quelqu'un d'autre.
2. Au quai, `waitingAt()` dit qui attend, `embark()` qui monte. `quay.js` montre, `crossing.js` décide.
3. `legOf()` compose le combat de la rade, et `newBoat()` y met le bac. `world.js` appelle `boat.js` à chaque pas, et `passengers.js` au moment du geste qu'un pouvoir change.
4. `berth()` ramène au quai ceux qui restent, `endNight()` écrit les noms. Rien ne touche l'histoire.

## Une nuit de l'histoire, étape par étape

1. `hover()` (`main.js`) vole au-dessus de la ville. `agenda()` (`calls.js`) choisit les appels : le fil principal vient seul et à son heure, les autres viennent par deux, de préférence un combat et un geste.
2. `callMoments()` (`voyage.js`) en fait des **moments**. Un moment est une réplique (`say`), un geste (`task`), ou un choix (`doors`). `passage.js` les déroule pendant le vol et dit ce qui a été choisi.
3. Un lieu de combat se gagne avec `beat()`. Un lieu calme se joue avec son geste. `settle()` passe ensuite les voix, la question et l'éclat, toujours en vol.
4. Les visages ne reviennent que pour les lieux de `REVEALED`, à partir de la réplique indiquée.
5. `answer()` écrit ce que devient le lieu délaissé, `lend()` prête le renfort, `news()` rassemble ce qui sera dit au-dessus de la ville.
6. Rien n'est écrit avant la fin d'un lieu : fermer le jeu au milieu d'une question la repose.

## Une dépouille, étape par étape

1. `strip()` (`spoils.js`) l'arrache à un ennemi abattu par une frappe, une seule par frappe.
2. `take()` ajoute un cran, deux si elle est renforcée, et remplit l'horloge. Une riposte la remplit aussi (`rewind()`).
3. Une blessure appelle `spill()` : la moitié des crans s'en va, les plus hauts d'abord.
4. `worn()`, `stepOf()` et `isWhole()` répondent à tout le reste du jeu. `regalia.js` et `armory.js` ne font que les lire.

## Un vol sans danger, étape par étape

1. `practice.js` prépare un vrai combat qui porte `drill` : les règles sont les mêmes, mais rien n'y blesse, rien ne s'y gagne et l'emprise ne monte pas.
2. `aside()` (`main.js`) met de côté l'écran, les fenêtres, le ciel et la musique, lance le vol, puis remet tout en place. Un essai peut donc partir de n'importe quel menu.
3. `coach.js` écrit la consigne de l'étape en cours. Il lit le combat sans le changer.

## Une musique, étape par étape

1. `scores.js` décrit chaque morceau : ses parties, leur ordre, sa mélodie. Un tambour est une ligne de "X" et de points.
2. `styles.js` décrit les autres orchestres : tempo, tambours, basse, voix. `writeOut()` marie une mélodie et un orchestre. Un test vérifie que la mélodie reste la même.
3. `music.js` joue une mesure d'avance. `turn()` demande la partie suivante : elle arrive à la mesure qui suit, sans couper une note.
4. `audio.js` traduit les gestes en appels : `call("all")` pour une frappe juste, `"horn"` pour une riposte, `"glint"` pour une percée, `"pluck"` pour un rite, `"choir"` pour un pouvoir obscur, `wound()` pour une blessure. `replies` (`scores.js`) contient ce que chacun joue sur la mesure en cours. Rien dans les règles ne lit la musique.
5. Au dernier acte d'une étoile, `climb()` fait monter les tambours, `song()` ouvre le refrain après deux temps de silence, `finale()` tombe sur la dernière note. `scale()` donne aux sons des gestes la gamme et la hauteur du moment ; `lit()` allume les étages de la ville.
6. `desk.js` place chaque instrument de gauche à droite et l'envoie dans une petite pièce, un grand hall ou un écho. La grosse caisse et la basse restent au centre, sans réverbération. À chaque coup de grosse caisse, la basse baisse un instant.
7. `audio.js` appelle `turn()` quand une vague arrive ou quand une étoile change de phase.

## Un corps, un mur, une matière, une fumée : de Blender au jeu

1. `npm run forge` enchaîne tout (`tools/forge/make.py`). Il faut le module `bpy` de Blender 5, une copie de MakeHuman (`MAKEHUMAN=dossier`, seules ses données sont lues), et trois quarts d'heure environ.
2. **Les corps.** `foes.py` et `drowned.py` sculptent les ennemis, `ships.py` les vaisseaux, `limbs.py` les membres des étoiles. Chaque corps existe deux fois : une version très fine, qui compte souvent plus de cent mille points, et une version légère que le jeu dessine. `flesh.py` grave la première sur la seconde : la couleur, le relief et l'ombre des plis tiennent dans une image. `coats.py` contient les recettes : vieil os, bronze, porcelaine, tissu, peau noyée.
3. **La ville.** `city.py` construit cinq façades et un toit au mètre près, avec balcons, tuyaux et linge, puis les photographie de face. `towers.js` les pose sur les immeubles, et le programme `CITY` y allume les fenêtres. Les tours se dessinent une seconde fois à l'envers sous l'eau, que le programme `WATER` laisse voir : c'est leur reflet. Un appareil lent s'en passe.
4. **Les matières.** `matters.py` en calcule dix : couleur, relief, usure, brillance. La peau et les mèches servent aux visages (`faces.js`).
5. `books.py` simule fumée, feu, encre et eau avec le simulateur de fluides de Blender, Mantaflow, puis range chaque simulation en planche d'images.
6. `pack.py` écrit `forge.bin` (les corps) et `textures.bin` (les images). Il garde ce qui n'a pas été refait. La finesse se règle à deux endroits : `FINE` et `LAMP` (`flesh.py`) pour le nombre de facettes, les qualités de `pack.py` pour les images.
7. `engrave.py` calcule dans quel sens chaque corps se courbe (libigl), puis range ces directions dans de petites images (OpenCV), 44 Ko en tout. `pack.py` l'appelle à la fin. Lancé seul, `python tools/forge/engrave.py` regrave tout en quelques secondes, sans Blender.

**Le trait de gravure.** La fabrication donne seulement le sens du trait. À l'ouverture, `COMB` (`textures.js`) étire un grain le long de ces directions, et le range avec le relief. Au dessin, `engrave()` (`shaders.js`) compare ce grain à l'ombre du moment : le trait naît au bord de l'ombre, s'épaissit, puis se ferme en noir. `rows()` fait de même avec des traits réguliers. Les ennemis, les vaisseaux, les membres, les étoiles, la ville, le ciel, les cheveux et les vêtements passent tous par ces deux fonctions. La peau n'en porte pas : des traits noirs sur un visage se lisent comme des griffures.

**Un corps qui bouge de l'intérieur.** `tools/forge/joints.py` donne à chaque point sa part du mouvement et son retard, rangés dans deux octets de sa normale dont le dessin n'a pas besoin. `joints.js` dit où est la charnière, et de combien elle tourne au repos puis avant une attaque. Le programme `MESH` fait tourner les points et leur relief. Les deux fichiers portent les mêmes noms. Lancé seul, `python tools/forge/joints.py` réécrit ces octets sans Blender. Ce qui se touche ne change pas : un test refuse un élan qui élargit un corps de plus d'un dixième.

**La lumière du combat sur la ville.** `lamp()` (`director.js`) éclaire les corps, et nourrit aussi `gleams` : trois feux au plus, trois allumages par seconde au plus, plus la lueur du vaisseau. Les programmes `CITY` et `WATER` les posent sur les murs, la brume et l'eau. Un appareil lent s'en passe.

**Le transport.** Dans la page, les données sont écrites avec presque tous les caractères simples au lieu de soixante-quatre (`squeeze.js`) : sept bits par lettre, soit un septième de poids en moins. Un corps qui porte une image ne transporte plus la direction de ses facettes, le jeu la retrouve.

**Le défaut de Mantaflow** : le module Python de Blender charge le simulateur avant que ses grilles aient hérité de leurs méthodes. Le premier calcul s'arrête sur `setConst`. `fluid.py` crée un petit domaine d'amorce, puis reconstruit le simulateur une fois l'héritage en place.

## Un membre, étape par étape

1. `hold()` (`limbs.js`) fait pousser trois membres autour de l'étoile. Chacun est un ennemi ordinaire de la sorte `limb` : il se marque, se relie et se frappe avec les mêmes règles.
2. `sever()` le détache. `left()` retire son attaque de celles que l'étoile peut choisir.
3. `graft()` le fixe au vaisseau. Il agit seul jusqu'à la prochaine blessure.
4. `anatomy.js` dessine tout cela. La partie garde les greffes connues, et `ships.js` dessine la coque d'après les décisions.

## Un ciel, étape par étape

1. `closesIn()` (`skies.js`) ouvre le ciel quand l'étoile passe une part de sa vie. Elle efface ses attaques en cours et pose le noeud. Une étoile sans membres, comme Nova, ne peut pas tomber avant (`HOLDS`).
2. `underSky()` attend deux secondes, puis applique la loi (`LAWS`). Une loi n'invente aucune façon de blesser : elle passe par `threat()` et par les tirs ordinaires.
3. `breakSky()` le brise, par le noeud ou par un ciel du joueur. L'étoile reste ouverte.
4. `callDark()` (`dark.js`) dépense l'emprise et choisit le degré. Un Ciel clos ou nu devient `w.realm`. `feed()` (`fury.js`) y compte les coups du joueur. Quand il tombe, l'événement `fall` ouvre une scène, la dernière image du ciel est gardée par la carte graphique (`keep` dans `render.js`), puis le programme `INK` la montre en morceaux par-dessus le combat (`ruin.js`).
5. `heavens.js` choisit le décor, et le programme `REALM` de `shaders.js` le dessine derrière le combat. Les tirs ennemis restent rouges et au-dessus.

## La scène d'un pouvoir, étape par étape

1. Les règles jouent le pouvoir d'un seul coup, comme avant. Elles ne savent rien de la scène.
2. `withhold()` (`director.js`) retient ce que ce coup a produit : blessures, morts, sons. `main.js` arrête les règles tant que `busy` est vrai.
3. `cinema.js` joue les plans du pilote ou de l'étoile. `CUTS` donne la durée entière et la durée courte.
4. `blows.js` frappe chaque ennemi à son tour. Un ennemi mort dans les règles reste à l'image jusqu'à son coup.
5. `release()` laisse sortir ce qui reste, et le jeu reprend au ralenti. Chaque événement est montré une seule fois.

Un rite suit le même chemin en plus court : seule son énergie, du bouton au vaisseau, retient le jeu pendant deux dixièmes de seconde (`COMET`, `spectacle.js`).

## Un visage, de MakeHuman au jeu

1. `tools/people.py` lit les données libres de MakeHuman et règle l'âge, l'ossature et les traits des sept personnes. Toutes gardent le même maillage : un sourire sert donc à tout le monde. Les dents et le fond de la bouche sont refaits.
2. `tools/wardrobe.py` sculpte cheveux, foulard, barbe, lunettes et manteaux sur chaque crâne, puis Blender mesure la lumière cachée dans les plis.
3. `people.bin` transporte peu de points. `people.js` les lisse au démarrage, une seule fois.
4. `faces.js` tire les douze muscles, relève les profondeurs, puis peint seulement ce qui est devant : peindre un visage est l'étape la plus coûteuse d'un dialogue. La peinture est placée sur le visage moyen : elle suit les traits de chacun, quoi que fasse le visage.

## Un dialogue, étape par étape

1. Le récit écrit l'humeur dans la tête de la réplique : `["suri sad", "Son texte."]`.
2. `board()` (`shots.js`) découpe toute la scène avant la première réplique : cadre, lumière, fond, côté de chacun.
3. `talk.js` écrit le texte et annonce chaque lettre à `acting.js`, qui en tire une forme de bouche.
4. `faces.js` déplace la mâchoire, les paupières et les sourcils dans la carte graphique. Un buste est un seul modèle : tous les crânes ont les yeux et la bouche au même endroit.

## Une réponse, étape par étape

1. `nights.js` décrit le lieu : ce qui s'y dit, ce qu'on y demande, ce que fait chaque réponse.
2. `placeMoments()` (`voyage.js`) en fait des lumières dans le ciel. `encounter()` ne garde que les répliques et les réponses que le passé autorise.
3. `apply()` écrit la conséquence dans la sauvegarde et rend la liste de ce que le joueur reçoit.
4. `leavePlace()` note la réponse et retire les heures. Rien n'est écrit avant : fermer le jeu au milieu d'une question la repose.

## Où changer quoi

- **Un combat** : `fights.js`, une ligne par arrivée. Lancer ensuite les robots.
- **Un ennemi** : ses valeurs et son comportement dans `foes.js`, la montée de son attaque dans `WINDS` (`counter.js`), son dessin dans la fonction `paint` de `director.js`. Un test vérifie que chaque ennemi annonce son attaque et peut être interrompu.
- **Un retournement** : `TURNS` (`turns.js`), son image dans `turmoil.js`. Un test vérifie qu'il change vraiment le vol, puis remet tout en place.
- **Un chef** : `CHIEFS` (`chiefs.js`). **Une étoile sans membres** : `BARE` (`bare.js`).
- **Une étoile géante** : `GIANT` (`giant.js`), son image dans `colossus.js`. Lancer ensuite les robots.
- **La traversée** : sa dureté dans `HARD` et `RUSH` (`crossing.js`), les attaques contre le bac dans `BOAT` et `SWIM` (`boat.js`), un passager ou un pouvoir dans `PEOPLE`, `GIFTS` et `DUOS` (`passengers.js`). Lancer ensuite `node tests/ferry.mjs 20 fair`.
- **Le temps qu'il fait** : `WEATHER` (`weather.js`).
- **Une arme ou une forme** : ses nombres dans `EDGE_OF`, ses mots dans `FORMS`, son comportement dans `WAYS` (`arms.js`), son image dans `armory.js`, sa façon d'être jouée dans `HANDS` (`tests/robot.mjs`).
- **Le nom et la parade d'une attaque** : `ATTACKS` (`causes.js`). Un test joue tous les combats et refuse une attaque sans nom.
- **Un rang** : ses seuils dans `STEPS` (`ranks.js`). **Un exploit** : `FEATS` (`feats.js`). **Les points et leur multiplicateur** : `WORTH`, `LASTS` et `GESTURES` (`interest.js`).
- **La place entre les ennemis** : `ROOM` (`crowd.js`), puis `npm run test:crowd`.
- **La taille des corps** : `KINDS` (`foes.js`), `STARS` (`stars.js`), `BOSSES` (`bosses.js`) et `HULL` (`director.js`). `r` est ce qui se touche, `size` ce qui se dessine : les changer ensemble.
- **La vitesse du jeu** : `FLOW` (`levels.js`). `main.js` fait moins de pas par seconde, `controls.js` compense pour la souris et le clavier.
- **Un renfort de survie** : `PERKS` (`survival.js`), son dernier exemplaire dans `surges.js`. Rejouer ensuite la survie avec les robots : `npm run test:survival`.
- **La percée, la riposte, la rage** : `PIERCE` (`world.js`, dont `near` et `door`, la distance où l'élan part seul), `DOOR` (`crew.js`, le temps que met une porte à céder sous les tirs), `OPEN` et `RAGE` (`counter.js`). Lancer ensuite les robots.
- **Un rite** : son texte dans `RITES`, son départ dans `CASTS`, sa durée dans `LASTS` (`rites.js`), son image dans `spectacle.js`. Un lieu ou une étoile doit le donner, sinon les tests refusent.
- **La fiche d'un pouvoir** : `cards.js`. Les tests refusent un rite, une dépouille, un éclat ou un serment sans fiche complète, ou sans chiffre.
- **Une dépouille** : ses trois crans dans `SPOILS`, l'horloge et le nombre de crans dans `WORN` (`spoils.js`), sa fiche dans `cards.js`, son image dans `regalia.js` et `armory.js`. Lancer ensuite les robots.
- **Un appel radio, le geste ou le renfort d'un lieu** : sa ligne dans `CALLS` (`calls.js`). Un test refuse un lieu sans appel.
- **Un geste calme** : ses nombres dans `LAMP`, `TUNE`, `LOAD` et `HUNT` (`passage.js`), sa consigne dans `TASKS` (`voice.js`), son image dans `beacons.js`.
- **Le premier vol** : ses étapes dans `practice.js`, ses mots dans `TAUGHT` (`coach.js`).
- **La vitesse au clavier et à la souris** : `PACE` et `FOLLOW` (`controls.js`).
- **Le retard d'un pouce qui se lève** : `GRACE` (`controls.js`). Plus long, il laisse le temps d'atteindre un bouton, mais le temps se fige plus tard.
- **La durée d'une scène** : `CUTS` (`cinema.js`). **Le rythme des coups** : `PACE` (`blows.js`).
- **Un éclat** : son texte dans `build.js`, son effet là où `build.has("nom")` est lu.
- **Un lieu, une réponse, une réplique** : voir [Scénario](SCENARIO.md).
- **La légende, un rappel, la présentation d'une étoile** : `links.js`.
- **Un niveau de difficulté** : `levels.js`, voir [Équilibrage](EQUILIBRAGE.md).
- **L'icône** : `mark.js`, puis `node tools/icons.mjs`.
- **Une lettre qui manque** : `tools/fonts.py` pour les textes, `ALPHABET` dans `tools/lettering.py` pour les noms.
- **Un orchestre** : une entrée de `STYLES` dans `styles.js`, et ses instruments dans `sounds.js`. Le réglage l'affiche tout seul.
- **Une musique** : `scores.js`. `node tools/music.mjs dossier [nom] [orchestre]` l'écrit en fichier mp3 et compte les échantillons saturés. Les tests refusent un thème de combat qui se répète avant soixante secondes.
- **Un ennemi, un vaisseau, un membre, un mur, une matière, une fumée** : le fichier concerné de `tools/forge/`. Chaque script accepte un nom : `python tools/forge/foes.py dossier bell`, puis `python tools/forge/pack.py dossier`. Regarder ensuite la planche de l'art book.
- **Un immeuble** : `towers.js`.
- **Un pouvoir obscur** : `POWERS` dans `dark.js`, sa fiche dans `cards.js`, sa scène dans `cinema.js`, son coup dans `blows.js`, son image dans `heavens.js`, sa chute dans `fury.js` et `ruin.js`, son origine dans `lore.js` et `docs/LORE.md`.
- **Le ciel d'une étoile** : `SKIES` et `LAWS` dans `skies.js`, son décor dans `REALM`, sa parade dans `causes.js`. Lancer ensuite les robots.
- **Un membre ou une greffe** : ses nombres dans `limbs.js`, sa fiche dans `cards.js`, son dessin dans `anatomy.js`. Lancer ensuite les robots.
- **Une couleur de lieu** : `AIRS` et `FIGHT_AIR` (`airs.js`). La couleur d'un ennemi est dans `pigments.js`.
- **Une expression** : `MOODS` (`faces.js`) pour les muscles et pour l'encre (`weary` sous les yeux et dans l'ombre, `gloom` sur le front, `flush` sur les joues), `FRAMES` et `LIGHTS` (`shots.js`) pour le cadre et la lumière.
- **Un personnage** : ses traits dans `PEOPLE` (`tools/people.py`), ses cheveux et ses vêtements dans `tools/wardrobe.py`, ses couleurs dans `LOOKS` (`faces.js`). Puis `MAKEHUMAN=dossier npm run people -- nom`, environ trois minutes pour tout le monde. Il faut une copie de MakeHuman et le module `bpy` de Blender : les commandes sont en tête du fichier.
- **Les lettres du titre et l'alphabet des noms** : `python3 tools/lettering.py` (Python avec numpy, shapely, fonttools et brotli), puis `node tools/icons.mjs`.
- **L'art book et les images du README** : `node tools/artbook.mjs`, planches décrites dans `tools/artbook-plates.mjs`.

## Décisions

| Décision | Pourquoi | Ce que cela coûte |
| --- | --- | --- |
| Tout dessiner en direct | une seule main pour toute l'image, et des combats jamais deux fois identiques | la carte graphique travaille en continu |
| Des règles sans écran | des robots mesurent la difficulté au lieu de la deviner | tout effet visible doit être annoncé par un événement |
| L'élan part seul vers un ennemi cerclé ou une porte | le doigt reste posé, et le mouvement est le même au pouce, à la souris et au clavier | dans un ciel chargé, un élan peut partir sans être voulu : il faut voler franchement vers la cible |
| Apprendre dans un vrai combat sans danger | ce qui est appris est exactement ce qui servira | chaque règle qui blesse ou qui donne doit connaître `drill` |
| Des chefs et des retournements en données | un lieu nouveau s'écrit en vingt lignes, sans modèle 3D | tout retournement passe par les mêmes nombres |
| Une survie faite des mêmes règles | rien à réapprendre, et les robots la mesurent aussi | un réglage de combat change aussi la survie |
| Une arme qui part seule pour chaque pilote | le geste reste le même, et chaque renfort sert aux quatre | chaque arme demande son robot pour être équilibrée |
| La forme de la figure compte | trois marques bien placées valent un choix, sans geste de plus | l'écran doit montrer la figure avant que le pouce se lève |
| Le bac se joue avec les gestes du combat | rien à apprendre, et protéger devient une figure | le vaisseau et le bac se partagent le bas de l'écran |
| Un défi du jour sans serveur | aucun compte, aucune donnée envoyée | la date et les scores ne sont pas vérifiés |
| L'histoire se dit en vol | le joueur ne s'arrête plus entre deux combats, et la lecture a diminué de moitié | les voix doivent rester courtes, et jamais sous les tirs |
| Des bonus tenus par une seule horloge | une seule chose à surveiller, et quelque chose à perdre | tous s'éteignent ensemble |
| Un récit en données | un test peut jouer des milliers d'histoires et trouver une réplique impossible à atteindre | une condition nouvelle demande de compléter `holds()` |
| Une sauvegarde par lieu | jouer dix minutes suffit, quitter ne coûte rien | un combat quitté se recommence |
| Google Drive sans serveur | la partie reste entre le joueur et son compte, rien à héberger | l'accès dure une heure, et Google recommande une autre méthode : voir [Mise en ligne](MISE_EN_LIGNE.md) |
| Des têtes tirées de MakeHuman, préparées dans Blender | des proportions justes, demandées par le propriétaire après un premier essai sculpté par formules | refaire un visage demande ces deux outils. Jouer ou assembler la page n'en demande aucun |
| Corps, murs, matières et fumées calculés dans Blender | un relief, des plis et une physique que le navigateur ne peut pas calculer en direct | les trois quarts du poids de la page, et Blender pour les refaire |
| Des membres qui sont des ennemis comme les autres | aucune règle ni aucun geste à apprendre | chaque liste d'ennemis doit connaître la sorte `limb` |
| Aucune bibliothèque dans la page | rien à mettre à jour, rien d'inconnu dans le fichier | le moteur de dessin est à notre charge |

## La sauvegarde

Un seul objet, sous la clé `rancune` du navigateur, daté à chaque écriture (`at`). `repair()` reconstruit une partie valide à partir de n'importe quoi : un fichier abîmé ne bloque jamais le jeu. `shape` donne la version du format, et `convert()` traduit les parties plus anciennes.

1. `keep()` écrit dans la mémoire simple du navigateur, puis en double dans sa base de données (`vault.js`).
2. Au lancement, la plus récente des deux gagne.
3. Un autre onglet qui écrit arrête celui-ci : deux pages ne se marchent jamais dessus.
4. Avec Drive, `settleCopies()` compare trois dates : ici, là-bas, et la dernière copie commune. Si les deux ont avancé, le joueur choisit. La partie remplacée est toujours gardée.

## Une planche, étape par étape

1. `witness()` (`main.js`) photographie le combat juste après son dessin : la plus belle frappe, l'étoile à son dernier acte. `talk()` prend un visage, la carte prend la ville. Les mots de l'écran n'y sont jamais.
2. `album.keep()` (`plates.js`) range chaque photo dans la base du navigateur : une page fermée en pleine nuit ne perd rien.
3. À la fin de la nuit, `plate()` passe les photos à l'encre (`ink()`) : noir, papier, points de trame, et le rouge seul. Il choisit les cases selon le nombre de photos.
4. `reader.js` pose chaque planche à sa place dans le livre. Les planches des trois dernières histoires restent, les autres s'effacent. Elles ne voyagent ni dans le fichier ni dans Drive.

## La page livrée

Elle est verrouillée par une politique de sécurité à empreintes : seuls le script et le style assemblés par `build.mjs` peuvent s'exécuter, et aucune adresse extérieure n'est joignable. Une seule exception, si `site.json` porte un identifiant Google : l'adresse de Drive. Les tests vérifient ces deux points, ainsi que le poids.
