# Identité

## Le nom

**R4NCūN3**, qui se lit "rancune". Le 4 et le 3 remplacent deux voyelles : des chiffres à la place des lettres, comme un numéro de billet à la place d'un nom. Le trait sur le "ū" est une paupière qui se ferme. Dans le titre dessiné, la lettre devient l'oeil d'Algol. Les images de cette page sont montrées en grand dans l'[art book](artbook/README.md).

- Garder la casse exacte : quatre signes hauts, "ū" petit, deux signes hauts.
- Un lecteur d'écran entend "Rancune".
- Le dépôt, les fichiers et la clé de sauvegarde gardent le mot simple `rancune` : une adresse ne supporte pas l'accent, et changer la clé perdrait les parties.

## Le titre dessiné

![Le titre et l'oeil de sa quatrième lettre](artbook/01-titre.webp)

Des lettres hautes et serrées, taillées à la lame : pleins épais, longues pointes, bords ébréchés. La première et la dernière sont plus grandes et tiennent les autres entre elles.

- Dégradé du noir vers le sang, de haut en bas. Des hachures d'os gravent la tête des lettres, comme elles gravent le ciel du jeu. Autour, un liseré d'os, un trait noir, puis une ombre de sang tranchée : le titre se lit sur n'importe quel ciel.
- Les lettres sont calculées par `tools/lettering.py`, qui taille aussi l'alphabet du jeu, décrit plus bas.
- Sur les écrans sans danger (accueil, rappel de la nuit, couverture), des entailles rouges tranchent l'image à angle droit. Jamais en combat, où le rouge blesse. Une seule exception : l'oeil du bouton des pouvoirs obscurs, qui est celui du titre et ne bouge pas.

## L'icône

![L'icône](../icone.svg)

C'est la lettre "ū" du titre. Le "u" est une coque de bac vue de face, le trait au-dessus une paupière qui tombe. Entre les deux, un oeil rouge à la pupille fendue reste ouvert. Derrière, un ciel rouge à rayons noirs.

- Trois couleurs : encre, os, sang.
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

Chaque visage se reconnaît à sa silhouette : mèches en désordre pour Ilan, cheveux rouges aux épaules et mèches devant l'oeil cédé pour Nova, tresses et chignon haut pour Suri, cheveux d'argent tirés et lunettes d'or pour Dorn, foulard noué pour Awa, barbe grise pour Josué, frange et gilet orange pour l'enfant.

## L'équipage noyé

Les six ennemis venus du port portent chacun un reste de l'évacuation, et leur silhouette dit quoi en faire.

- **Le Battant** : un docker derrière la porte étanche d'un navire. La porte est tout ce qu'on voit de face, le dos est nu.
- **Les Alevins** : des crânes à queue de poisson. Un seul n'est rien, le banc dessine un corps.
- **La Murène** : une mâchoire trop longue au bout d'une colonne d'os. Elle vient toujours après son ombre.
- **Le Passeur** : une capuche vide, une barque, une rame et sa lampe. Il ramène ceux qui sont tombés.
- **Le Naufrageur** : un crabe et son filet. Plus il a volé, plus le filet brille.
- **Les Amarrés** : deux noyés pris dans leur bitte d'amarrage, une seule corde pour deux.

## Les dépouilles

![Quinze dépouilles, chacune avec son dessin et sa couleur](artbook/16-depouilles.webp)

Un dessin plein, lisible à vingt pixels, sur un disque d'encre cerclé de sa couleur. Jamais de rouge : ce qui se ramasse ne peut pas ressembler à ce qui blesse. Deux anneaux d'os disent "renforcée", un arc dit "vite". Portée, chacune garde sa couleur : la pointe sur l'arme, le bouclier sur la coque, la goutte dans le sillage, et un trait de plus à chaque cran.

## Le dessin

Une planche peinte, puis encrée. Les visages, les étoiles, les ennemis et les vaisseaux ont une lumière douce et un relief réel. La ville a la même lumière, plus sombre, pour rester derrière le combat. Le contour est à l'encre et la trame reste discrète.

### Les couleurs

| Couleur | Valeur | Sens |
| --- | --- | --- |
| Encre | `#070708` | l'ombre, le contour |
| Os | `#ece4d5` | le texte, le papier |
| Sang | `#cc1213` | le danger, l'ennemi |
| Bleu pâle | `#cce0f0` | le pouvoir du joueur, la voix d'Algol |
| Orange de secours | selon la lumière | le gilet : les bandes du vaisseau, l'enfant du quai |
| Vert-de-gris | `#56c9a5` | Antarès et ses rites |
| Violet | `#b592f0` | Mira et ses rites |
| Or | `#e8a93a` | Capella et ses rites, les braises, les cendres |

- **Un tir ennemi reste rouge et cerclé de noir**, quelle que soit la couleur du ciel. C'est la règle qui passe avant toutes les autres.
- **L'étoile dit qui regarde, l'ambiance dit où l'on est.** L'étoile colore sa couronne et les flammes des ennemis. L'ambiance du lieu règle le ciel, les nuages, le béton, les lampes, les enseignes et la lumière sur les visages.
- Une même nuit traverse plusieurs ambiances, et chaque lieu a la sienne. Aucune ambiance n'est rouge vif.
- Le temps figé retire la couleur : l'écran passe au gris, le bleu pâle reste.

### Les matières

- **La peau** : elle laisse passer la lumière, comme une vraie peau. Les ombres sont douces et tièdes à leur bord, les pores et les reflets se voient de près, plus marqués avec l'âge et presque absents chez l'enfant. L'encre n'y pose que les émotions.
- **Les étoiles, leurs membres, les ennemis et les vaisseaux** suivent la même règle : une lumière douce, un relief réel, presque pas de traits. Un ennemi garde la couleur de sa matière dans tous les lieux, pour se détacher du ciel. L'encre reste aux tirs, aux contours et aux impacts.
- **Les cheveux** : des brins dans le sens où ils poussent ou tombent, avec un reflet cassé.
- **Les vêtements** : une trame tissée, et deux rangs de points le long des bordures.
- **Les ennemis** : sculptés pièce par pièce, et chaque pièce a sa matière et ce que le temps en a fait. Porcelaine fendue, corne brûlée, bronze verdi, tissu usé, métal mangé par le sel. Huit d'entre eux bougent de l'intérieur : ils respirent, retiennent leur souffle, puis se tendent avant de frapper.
- **La ville** : cinq sortes de façades, avec balcons, tuyaux, volets et linge oublié. Des réservoirs et des antennes sur les toits, quelques fenêtres allumées qui éclairent leur mur, des enseignes pour personne. Le pied des tours est mouillé et se prolonge dans l'eau noire. La brume commence au loin. Le combat l'éclaire : la lueur du vaisseau suit les toits, un impact embrase les façades. Ces feux sont chauds, jamais rouge pur.
- **Ses marques** : les victoires laissent des fissures réparées à l'or pâle et des toits ouverts, jamais de rouge. Elles doivent se voir sur un téléphone, derrière le combat.
- **La brume** : claire, en lambeaux, jamais de la couleur de la suie, qui disparaît sur un ciel de nuit.
- **Le ciel** : des nuages peints à bords nets.

### Le vaisseau

![Le vaisseau, ses détails et ses formes](artbook/09-vaisseau-details.webp)

Un vaisseau est bâti sur ce que son pilote a perdu, et se reconnaît à sa seule silhouette, à soixante pixels de large.

- **Ilan** : la coque d'un bac en verre noir, soixante sièges vides, deux longues lames, deux bouées orange. Les rangées de sièges s'ouvrent comme des paupières quand l'emprise monte.
- **Nova** : une épave ressoudée, dissymétrique, une aile prise ailleurs, un harpon.
- **Suri** : un hydravion de secours, la lampe de sa clinique, des ailes recousues d'un fil bleu.
- **Les Veilleurs** : des appareils identiques, un anneau, une plaque dont le nom est limé.

La coque d'Ilan garde les décisions du joueur : pièces d'étoiles dévorées, coutures d'or des étoiles apaisées, cicatrices de la nuit.

### Le mouvement

- Le trait est redessiné douze fois par seconde, comme un dessin animé tourné à la main, pendant que la caméra reste fluide.
- Un coup fort arrête l'image, puis montre un ou deux dessins en deux couleurs avant de reprendre.
- **Un corps parle avant d'agir.** Il se ramasse avant l'attaque, se détend quand elle part, recule sous les coups, se fend en s'affaiblissant. Le bleu pâle autour de lui veut toujours dire la même chose : c'est à toi.
- Le caractère 怨 (rancune) couvre l'écran à la mort d'un boss, à ce moment seulement.
- **Le jour** échange l'encre et l'os dans l'interface : fond clair, texte noir. Le rouge du danger ne bouge pas, et le bleu pâle du joueur devient un bleu profond pour rester lisible.

Trois écritures, chacune à sa place :

- **La lame**, celle du titre, pour ce qui se nomme ou se crie : modes, écrans, lieux, étoiles, pouvoirs, coups réussis, vagues. Que des capitales, avec deux tailles différentes de chaque lettre pour que deux voisines ne soient jamais identiques. Jamais pour une phrase : elle se lit moins vite qu'un texte.
- **Shippori Mincho B1** pour ce que le joueur répond, les questions et les mots forts dans une phrase.
- **Barlow** pour les dialogues et les textes.

`tools/lettering.py` taille la lame (`src/fonts/lame.woff2`, 11 Ko) à partir de traits écrits à la main, avec la même fonction que le titre. Une lettre qui manque s'ajoute dans `ALPHABET`. Shippori n'a pas de "ū" : `tools/fonts.py` le construit avec son propre "u".

## Les visages

![Quatorze humeurs et six formes de bouche](artbook/07-emotions.webp)

- **Des proportions humaines d'abord.** Les sept têtes partent d'un même corps humain libre de droits (MakeHuman), préparé dans Blender. Le dessin exagère ensuite un seul trait par personne : la mâchoire d'Ilan, le regard de Nova, les pommettes de Suri, l'arcade de Dorn. Les yeux sont à peine agrandis, un peu plus chez l'enfant.
- **Une humeur par réplique** : calme, tristesse, chagrin, colère, dureté, peur, stupeur, sourire, tendresse, ironie, doute, fatigue, question, ailleurs. Elle règle les sourcils, les paupières, la bouche, la nuque et le regard.
- **L'encre suit l'humeur** : ombre en éclats sur le front pour la colère et la peur, traits sous les yeux pour la fatigue et le chagrin, joues hachurées pour la tendresse. Les traits sont droits et vont tous dans le même sens : courbes ou horizontaux, ils se lisent comme des rides.
- **Les lèvres suivent les lettres** à mesure que le texte s'écrit, et s'arrêtent avec lui. Celui qui écoute réagit.
- **Une réplique, un plan** : l'humeur choisit un cadre, une lumière et un fond. Le même cadre ne revient jamais deux fois de suite, et chacun garde son côté de l'image. Un gros plan coupe les cheveux avant la bouche.
- **Les marques du pacte** sont noires et dessinées pour nous. Ilan porte l'échelle de tirant d'eau d'une coque, Nova trois larmes d'encre. Avant le pacte, le visage d'Ilan est nu.

## Les dialogues

Le texte se lit sur une feuille pleine, sous l'image et jamais dessus. Le nom porte la couleur du personnage, la réplique d'avant reste au-dessus en plus petit, et la narration se distingue par un trait en marge.

## Les ennemis

Chacun se reconnaît à sa silhouette avant de tirer : le Masque est un ovale, le Cornu une fourche, le Pèlerin une colonne, la Lanterne un halo, la Cloche une masse qui balance, la Fileuse des pattes, le Veilleur un vaisseau, la Bouée une cloche hérissée, le Wagon un cercueil sur rails, la Maîtresse une robe et un dos, la Plume un bec qui écrit. Un ennemi juré porte une auréole d'os : trois pointes s'il est rapide, six s'il est lourd, neuf s'il se venge en mourant.

## Les armes

Chaque arme a sa couleur, son impact et son recul. Aucune ne porte de rouge, réservé aux tirs ennemis, et toutes se dessinent sous l'encre et sous ces tirs.

| Pilote | Ce qu'on voit | Couleur |
| --- | --- | --- |
| Ilan | des traits fins, longs, serrés | bleu pâle |
| Nova | un croissant large et court, qui laisse une balafre | violet |
| Suri | un fil tendu, qui vibre et claque | bleu pâle |
| Un Veilleur | une colonne épaisse, annoncée par trois battements | vert-de-gris |

Le vaisseau du Veilleur passé de ton côté porte du vert-de-gris, pour ne jamais être pris pour un ennemi.

## Le son

Tambours, basse saturée, cordes rapides, choeur sans paroles, métal. Tout est en ré, sur une gamme à deux pas étroits. Chaque marque monte d'une note : l'oreille compte pour le joueur. Le temps figé coupe la musique et laisse un battement de coeur. L'impact revient après un souffle.

**L'orchestre écoute le joueur.** Frappe juste, riposte, percée, rite et pouvoir obscur ont chacun leur instrument, dans la gamme et à la hauteur du thème joué. Une blessure ne laisse que le tambour pendant une mesure. **Le relief vient du silence** : chaque étoile a un refrain, précédé de deux temps vides. Pousser la basse n'aurait rien donné sur un téléphone.

**Cinq orchestres** jouent les mêmes mélodies, au choix du joueur. L'originale est celle du récit. La version Shatta Bouyon garde la basse qui glisse du shatta, puis part sur la grosse caisse à chaque temps et la caisse claire en 3-3-2 du bouyon. La version Drill est deux fois plus lente à l'oreille : piano sombre, basse 808, charleston en triolets. La version Reggae pose la caisse sur le troisième temps, la guitare à contretemps et la mélodie au mélodica. La version Soca saute sur chaque temps, avec le fer qui tinte sans arrêt et la mélodie au steel pan.

Le mixage suit quatre règles. Une grosse caisse et une basse ne sonnent jamais au même niveau en même temps. Rien de grave n'entre dans la réverbération. Les tambours sonnent dans une petite pièce, les voix dans une grande. Le reggae traîne, la soca et le shatta balancent un peu, et la fin de chaque partie retire la grosse caisse et la basse pour que la suivante tombe plus fort.

Les caisses claires et les basses de ces quatre orchestres sont accordées sur ré, le ton du jeu. Leurs basses restent entre 49 et 92 Hz, la zone qu'un téléphone laisse encore deviner grâce à leurs harmoniques. Une mélodie ne change jamais d'une note d'un orchestre à l'autre.

Chaque étoile a son thème, avec sa vitesse et son instrument. Un thème de combat tient plus d'une minute sans se répéter : plusieurs parties, une respiration où les tambours se taisent, et une mélodie de huit mesures ou plus. Il passe à la partie suivante quand une vague arrive ou quand l'étoile change de phase.
