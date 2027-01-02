# Accessibilité et sobriété

Autoévaluation du 02/01/2027, faite par l'équipe du jeu. Ce document n'est ni un audit externe, ni une déclaration de conformité au RGAA ou au RGESN.

## Accessibilité

### Ce qui est en place

- Un premier écran annonce les éclats lumineux et propose de les réduire, avant toute image rapide. Il prévient aussi que le récit parle de deuil et de culpabilité. Si l'appareil demande déjà moins de mouvement, le jeu commence dans ce mode.
- Les images d'impact sont limitées à trois par seconde. Le réglage "Réduire les éclats" les retire. Les lueurs du combat sur la ville ne s'allument pas plus de trois fois par seconde non plus. Ce réglage les adoucit, et arrête le balancement des ennemis sans toucher aux gestes qui annoncent une attaque.
- Les scènes des pouvoirs arrêtent le combat : rien ne peut toucher le joueur pendant ce temps. "Réduire les éclats" ne garde que leur version courte.
- Les secousses se dosent de zéro au maximum. Les vibrations se coupent dans les réglages, et aucune information n'en dépend.
- Un combat se joue avec un seul geste au pouce, à la souris ou au clavier : aucun mouvement rapide, aucun second doigt n'est demandé, sauf pour appeler un rite. La riposte se fait pouce posé, en volant vers l'ennemi. Le clic droit et la touche majuscule sont des raccourcis : rien ne les exige.
- La mort d'une étoile se passe d'une touche. "Réduire les éclats" retire aussi l'air qui tremble, la caméra qui plonge et les fonds à rayons des dialogues et arrête la caméra. Les visages, eux, continuent de jouer.
- L'expression d'un visage n'est jamais la seule source d'une information : le texte la porte toujours.
- Une défaite nomme l'attaque en toutes lettres et donne sa parade : comprendre une erreur ne demande pas d'avoir tout vu.
- L'ennemi qui va attaquer se signale par un arc qui se remplit, donc par une forme en plus de la couleur.
- Trois façons de jouer : pouce, souris, clavier, avec une sensibilité réglable pour chacune.
- Les gestes s'apprennent sans limite de temps et sans rien perdre. Les consignes suivent la façon de jouer, deviennent plus précises après deux essais manqués, et le premier vol se refait à volonté.
- La difficulté se règle à tout moment : quatre niveaux, puis la vitesse des tirs, leur nombre et des vies en plus. Aucun réglage ne ferme une partie du jeu.
- **La vitesse du jeu se règle** de 70 à 100 %, même pendant une pause. Tout le combat ralentit, sauf la main : il reste plus de temps pour réagir. Seul le défi du jour l'ignore, parce que tout le monde y a le même ciel.
- **L'écran d'un téléphone reste lisible** : les corps et les aiguilles du joueur y occupent 30 % de surface en moins qu'en 4.1.0, et les tirs ennemis gardent leur taille.
- Les menus se parcourent au clavier et sont décrits aux lecteurs d'écran. `npm run test:a11y` contrôle 61 écrans en trois tailles avec axe, de nuit et de jour : règles A et AA, taille des boutons (44 pixels au moins), largeur de 320 pixels, présence du focus.
- Aucune information n'est donnée par la couleur seule : les tirs ennemis ont une forme et un contour, les dangers des hachures, les marques un dessin d'oeil, les ennemis jurés une auréole. La couleur d'une nuit ne change jamais celle du danger.
- **Les voix en vol** passent quand rien ne menace, sur un fond uni. Un toucher appelle la suivante, et tout se relit dans le carnet. Chaque lumière où voler est aussi un vrai bouton : le clavier et un lecteur d'écran choisissent sans piloter.
- Les dialogues avancent au rythme du joueur, sur un fond uni. On peut revenir d'une réplique, tout relire, passer, changer la taille du texte (de 85 à 160 %) et sa vitesse, jusqu'à l'affichage immédiat.
- Chaque pouvoir a une fiche courte de même forme, toujours dans le même ordre, à relire dans le carnet.
- Le but de la nuit et les faits déjà appris se relisent à tout moment : reprendre après une longue pause ne demande pas de mémoire.

### Ce qui manque

- Le combat demande de voir l'écran et de réagir vite. Il n'est pas jouable avec un lecteur d'écran.
- Les touches du clavier ne se changent pas et la manette n'est pas gérée.
- Les éclats n'ont pas été mesurés avec un outil spécialisé dans l'épilepsie photosensible. La limite de trois par seconde vient du code, pas d'une mesure de l'image.
- Une réplique en vol avance seule. Le réglage de la vitesse du texte la garde plus longtemps à l'écran, mais aucun n'attend une touche du joueur.
- Aucun essai n'a été fait avec des personnes en situation de handicap.

## Sobriété

### Le budget de poids

La page ne peut pas dépasser 7,5 Mo, contrôle fait à chaque assemblage. Le propriétaire a relevé cette limite plusieurs fois : de 310 Ko (Heure de perm) à 4 Mo pour un jeu en 3D, à 5 Mo pour les matières et les effets fabriqués dans Blender, à 6 Mo pour la version 4, puis à 7,5 Mo pour des corps et une ville plus réalistes. La version livrée pèse environ 7 Mo, soit 5,8 Mo transférés après compression, contre 4,8 et 3,3 Mo pour la version 4.5.7. **C'est un recul de sobriété, choisi pour le dessin.** Le jeu se télécharge une fois, puis se rejoue sans réseau.

| Contenu | Poids approximatif |
| --- | --- |
| Corps, vaisseaux et visages, rangés et compressés | 3 Mo |
| Images : corps, murs, matières, fumée, feu et eau | 3,5 Mo |
| Programme, récit, dessin et musique compris | 420 Ko |
| Polices | 60 Ko |

### Ce qui est en place

- Aucun fichier son, et aucune image toute faite d'un combat : la page transporte des matières et des simulations, l'appareil dessine le reste.
- Une seule page à charger. Ensuite, une question à son propre site pour savoir s'il existe une version plus récente, au plus toutes les dix minutes. Aucune mesure d'audience, aucun compte obligatoire. Le seul autre site possible est le Google Drive du joueur, s'il le demande : un fichier de quelques Ko. Le défi du jour se calcule sur l'appareil à partir de la date, et l'image du score ne part que si le joueur la partage.
- Le dessin s'arrête en pause et quand la page est cachée. Le son aussi.
- La finesse du dessin baisse sur un appareil lent. Le jeu passe alors seul au rendu allégé : moins de relief, moins de fumée, aucune règle changée.
- L'art book et les captures restent dans le dépôt : le joueur ne les télécharge jamais avec le jeu, à part les deux images de la fiche d'installation.

### Le coût d'une image

Le coût de dessin de la version livrée n'a pas été mesuré en détail. Sur l'écran d'accueil, une machine sans carte graphique est passée de 5,5 à 4 images par seconde. Le tableau qui suit date de la version 4.

Les ennemis articulés et la lumière du combat sur la ville, comparés à la version 5.0.0 sur la même machine : environ 3 % de temps en plus pour dessiner un combat dense ou Bételgeuse, et 40 Ko de plus dans la page. Le rendu allégé retire cette lumière.

Neuf scènes de combat, comparées à la version 3.8.0 sur une machine sans carte graphique. Ces chiffres comparent deux versions et ne disent rien de la fluidité sur un téléphone.

| Format | Rendu complet | Rendu allégé |
| --- | --- | --- |
| Téléphone | -7 % | -13 % |
| Ordinateur | -1 % | -16 % |

Les scènes les plus chères en grand format sont la mêlée de dix ennemis (+20 %) et Algol (+15 %).

### Ce qui manque

- Google Drive est un service tiers, soumis aux règles de Google. Il reste facultatif et fermé tant que le site ne l'ouvre pas.
- Un jeu en 3D sollicite la carte graphique en continu : il consomme bien plus qu'une page ou qu'un jeu de cartes. La consommation sur un vrai téléphone reste à mesurer.
- La vitesse réelle n'a pas été mesurée sur un téléphone d'entrée de gamme.
