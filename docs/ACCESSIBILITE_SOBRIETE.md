# Accessibilité et sobriété

Autoévaluation du 27/12/2026, faite par l'équipe du jeu. Ce document n'est ni un audit externe, ni une déclaration de conformité au RGAA ou au RGESN.

## Accessibilité

### Ce qui est en place

- Un premier écran annonce les éclats lumineux et propose de les réduire, avant toute image rapide. Il prévient aussi que le récit parle de deuil et de culpabilité. Si l'appareil demande déjà moins de mouvement, le jeu commence dans ce mode.
- Les images d'impact sont limitées à trois par seconde. Le réglage "Réduire les éclats" les retire.
- Les secousses se dosent de zéro au maximum.
- Trois façons de jouer : pouce, souris, clavier.
- La difficulté se règle à tout moment : quatre niveaux, puis la vitesse des tirs, leur nombre et des vies en plus. Aucun réglage ne ferme une partie du jeu.
- Les menus se parcourent au clavier et sont décrits aux lecteurs d'écran. `npm run test:a11y` contrôle seize écrans en trois tailles avec axe : règles A et AA, taille des boutons (44 pixels au moins), largeur de 320 pixels, présence du focus.
- Aucune information n'est donnée par la couleur seule : les tirs ennemis ont une forme et un contour, les dangers des hachures, les marques un dessin d'oeil, les ennemis jurés une auréole. La couleur d'une nuit ne change jamais celle du danger.
- Les dialogues avancent au rythme du joueur et peuvent se passer.

### Ce qui manque

- Le combat demande de voir l'écran et de réagir vite. Il n'est pas jouable avec un lecteur d'écran.
- Les touches du clavier ne se changent pas et la manette n'est pas gérée.
- Les éclats n'ont pas été mesurés avec un outil spécialisé dans l'épilepsie photosensible. La limite de trois par seconde vient du code, pas d'une mesure de l'image.
- Aucun essai n'a été fait avec des personnes en situation de handicap.

## Sobriété

### Le budget de poids

La page ne peut pas dépasser 4 Mo, contrôle fait à chaque assemblage. Cette limite a été relevée par rapport à Heure de perm (310 Ko) à la demande du propriétaire, pour un jeu en 3D temps réel. La version livrée pèse environ 3,1 Mo, soit 2 Mo transférés après compression. Les visages et les ennemis plus détaillés expliquent presque toute la hausse depuis la première version (1,2 Mo).

| Contenu | Poids approximatif |
| --- | --- |
| Modèles sculptés | 2,7 Mo |
| Programme, récit, dessin et musique compris | 225 Ko |
| Polices | 80 Ko |

### Ce qui est en place

- Aucune image ni aucun fichier son : tout est dessiné et calculé sur l'appareil.
- Une seule page à charger. Ensuite, une question à son propre site pour savoir s'il existe une version plus récente, au plus toutes les dix minutes. Aucun site tiers, aucune mesure d'audience, aucun compte.
- Le dessin s'arrête en pause et quand la page est cachée. Le son aussi.
- La finesse du dessin baisse sur un appareil lent.

### Ce qui manque

- Un jeu en 3D sollicite la carte graphique en continu : il consomme bien plus qu'une page ou qu'un jeu de cartes. La consommation sur un vrai téléphone reste à mesurer.
- La vitesse réelle n'a pas été mesurée sur un téléphone d'entrée de gamme.
