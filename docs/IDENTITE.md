# Identité

## Le nom

**R4NCūN3**, qui se lit "rancune". Le 4 et le 3 remplacent deux voyelles : des chiffres à la place des lettres, comme un numéro de billet à la place d'un nom. Le trait sur le "ū" est une paupière qui se ferme. Dans le titre dessiné, la lettre devient l'oeil d'Algol.

- Garder la casse exacte : quatre signes hauts, "ū" petit, deux signes hauts.
- Un lecteur d'écran entend "Rancune".
- Le dépôt, les fichiers et la clé de sauvegarde gardent le mot simple `rancune` : une adresse ne supporte pas l'accent, et changer la clé perdrait les parties.

## L'icône

![L'icône](../icone.svg)

C'est la lettre "ū" du titre. Le "u" est une coque de bac vue de face, le trait au-dessus une paupière qui tombe. Entre les deux, un oeil rouge à la pupille fendue reste ouvert, et sa larme ouvre la coque en deux : l'eau qui entre, la place qui manque. Les entailles à droite sont celles du burin, comme dans tout le jeu.

- Trois couleurs seulement : encre, os, sang. Pas de dégradé, pas de contour gris.
- Elle se dessine dans `src/js/mark.js`, la même forme sert au titre du jeu. `node tools/icons.mjs` refabrique tous les fichiers.
- `icone-ronde-512.png` garde ses marges, pour les téléphones qui découpent en rond.

## Le ton

Adulte, sobre, sans humour familier. On parle de deuil, de dette et de ce qu'on dit aux gens pour qu'ils restent calmes. Phrases courtes. Un personnage ne dit jamais ce que l'image montre déjà.

Le jeu s'inspire des mangas de combat occulte pour le rythme : la mise en place, le silence, l'impact. Les noms, les personnages, les pouvoirs et les dessins sont les nôtres.

## Les personnages

![Ilan, Nova, Suri et Dorn](images/personnages.webp)

- **Ilan Vesper**, 34 ans, ancien secouriste. Il a menti à quarante et une personnes. Son oeil droit appartient à Algol.
- **Nova Vesper**, sa soeur. Elle a signé avant lui et reste dehors par choix.
- **Suri Kanté**, 29 ans, infirmière, liée à Véga. Elle met une assiette de trop sans savoir pour qui.
- **Capella Dorn**, 58 ans, dirige les Veilleurs. Elle a vendu son propre nom en premier.
- **Algol**, l'étoile du démon. Vaisseau, lames et créancière. Elle tutoie, elle plaisante, elle dit souvent vrai.
- **Awa Kanté**, 57 ans, couturière, la mère de Suri. Polie, attentive, jamais dupe.
- **Lou**, un gilet orange trop grand. Parle peu, compte ses pas, ne reproche rien.
- **Josué**, le seul du quai encore en vie. Poli jusqu'au bout.

Chaque visage se reconnaît à sa silhouette : mèches et queue nouée pour Ilan, cheveux longs d'un seul côté pour Nova, tresses et chignon pour Suri, raie au milieu et lunettes pour Dorn.

## Le dessin

Une planche gravée à l'encre. Le noir et l'os dominent toujours, et une seule couleur habite la nuit : celle de son étoile.

| Couleur | Valeur | Sens |
| --- | --- | --- |
| Encre | `#070708` | le vide, l'ombre |
| Os | `#ece4d5` | la matière, la lumière |
| Sang | `#cc1213` | le danger, l'ennemi, Bételgeuse |
| Bleu pâle | `#cce0f0` | le pouvoir du joueur |
| Vert-de-gris | `#56c9a5` | Antarès et ses rites |
| Violet | `#b592f0` | Mira et ses rites |
| Or | `#e8a93a` | Capella et ses rites, les braises, les cendres |

- **Un tir ennemi reste rouge et cerclé de noir**, quelle que soit la couleur de la nuit. C'est la règle qui passe avant toutes les autres.
- Algol n'a pas de couleur à elle : son ciel est blanc, et le danger y est d'autant plus visible.
- Les ombres sont des hachures. Elles bougent douze fois par seconde, comme un dessin animé tourné à la main, pendant que la caméra reste fluide.
- Un coup fort arrête l'image, puis montre un ou deux dessins en deux couleurs avant de reprendre.
- Le temps figé retire la couleur : l'écran passe au noir et blanc, le bleu pâle reste.
- Les personnages parlent en buste, éclairés par l'étoile de la nuit.
- Le caractère 怨 (rancune) couvre l'écran à la mort d'un boss, à ce moment seulement.

- **Le jour** échange l'encre et l'os : fond clair, dessin noir. Le rouge du danger ne bouge pas, et le bleu pâle du joueur devient un bleu profond pour rester lisible.

Titres et noms en Shippori Mincho B1, dialogues et textes en Barlow. Shippori n'a pas de "ū" : `tools/fonts.py` le construit avec son propre "u".

## Les dialogues

Le texte se lit sur une feuille pleine, sous l'image et jamais dessus. Le nom porte la couleur du personnage, la réplique d'avant reste au-dessus en plus petit, et la narration se distingue par un trait en marge.

## Les ennemis

Chacun se reconnaît à sa silhouette avant de tirer : le Masque est un ovale, le Cornu une fourche, le Pèlerin une colonne, la Lanterne un halo, la Cloche une masse qui balance, la Fileuse des pattes, le Veilleur un vaisseau, la Bouée une cloche hérissée, le Wagon un cercueil sur rails, la Maîtresse une robe et un dos, la Plume un bec qui écrit. Un ennemi juré porte une auréole d'os : trois pointes s'il est rapide, six s'il est lourd, neuf s'il se venge en mourant.

## Le son

Tambours, basse saturée, cordes rapides, choeur sans paroles, métal. Tout est en ré, sur une gamme à deux pas étroits. Chaque marque monte d'une note : l'oreille compte pour le joueur. Le temps figé coupe la musique et laisse un battement de coeur. L'impact revient après un souffle.
