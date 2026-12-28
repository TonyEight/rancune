# Récit et décisions

**Ce document dévoile toute l'histoire, retournements compris.** Il sert à écrire la suite sans se contredire. Joue d'abord.

## L'histoire en dix phrases

1. Il y a deux ans, la ville de Port-Sel a été évacuée de nuit. Ilan Vesper, secouriste, remplissait le seul bac : soixante places.
2. À quarante et une personnes restées sur le quai, il a dit qu'un second bac arrivait. Il était sûr que c'était faux.
3. On ne les a jamais retrouvées, et personne ne se souvient d'elles.
4. Ilan signe un pacte avec Algol, une petite étoile, pour arrêter cinq étoiles qui tombent et retrouver sa soeur Nova.
5. Il apprend que Capella Dorn a donné leurs noms à une étoile, pour sauver neuf mille personnes. Un nom donné est oublié de tous, et la personne disparaît.
6. Il apprend que le second bac est venu. Son pilote avait cru Ilan. Dorn a donné les noms une minute trop tôt.
7. Il apprend qu'il a lui-même oublié quelqu'un : Lou, sa fille, montée avec le billet de Nova. Son prénom a payé son pacte.
8. Algol, la cinquième étoile, l'endort dans une journée où tout le monde a été sauvé. Le jeu fait semblant de finir.
9. Ilan en sort par la seule porte possible : la nuit du bac. La dernière étoile porte son nom.
10. Il peut changer une seule chose à cette nuit, et quelqu'un doit payer. C'est la fin que le joueur choisit.

## Les règles de ce monde

Elles sont dites au joueur, dans cet ordre. Aucune ne change en cours de route.

| Règle | Où elle est dite |
| --- | --- |
| Une étoile qui meurt tombe. Là où elle tombe, il ne reste rien. | prologue |
| Elle se nourrit en tombant de ce que les gens ont gardé pour eux : attente, peur, oubli, excuses. C'est leur rancune, et elle prend corps dans la ville. | nuits 1 à 4 |
| On peut l'arrêter en plein ciel. Les Veilleurs le font. | prologue |
| Un Veilleur signe un pacte avec une petite étoile. Elle prête sa force, il cède un morceau de lui. | prologue |
| Une étoile s'arrête aussi si on lui donne un nom. Tout le monde oublie alors la personne, et elle disparaît. | la tour, nuit 2 |
| Il reste des traces : une assiette de trop, une fiche blanche, un siège dans une voiture. | nuits 1 à 5 |
| Un nom retrouvé et noté dans le carnet revient dans la mémoire de ceux qui le lisent. | à partir de la nuit 1 |
| Un nom pris par un pacte se paie autrement : la personne reste en vie, et on l'oublie chaque jour. Le pacte efface aussi le passé : Ilan signe ce soir, et les deux années d'avant disparaissent avec le prénom. | Lou, nuits 4 à 6 |

## La nuit du bac, minute par minute

| Heure | Ce qui se passe | Où on l'apprend |
| --- | --- | --- |
| 23 h 40 | Dorn prévient Ilan par radio : il n'y aura pas de second bac. | le phare |
| ensuite | Ilan distribue les billets. Il y a cent deux personnes, il n'en gardera que cent une en mémoire. | la billetterie |
| au départ | Nova donne son billet, le numéro soixante, à Lou. Ilan met son gilet orange à sa fille et lui dit : "Monte. Ne te retourne pas. Je prends le suivant." | la porte du fond, la fosse, la passerelle |
| au départ | Il dit aux quarante et une autres que le suivant arrive. | prologue, l'embarcadère |
| en mer | Sofiane Bel, le pilote, l'a cru. Il dépose ses passagers et fait demi-tour. | le bac, l'îlot, la salle des bandes |
| 4 h 10 | Il est à deux cents mètres. Il voit les gens du quai. | la salle des bandes |
| 4 h 11 | Dans la tour, Dorn finit d'écrire les quarante et un noms. L'étoile s'arrête. | la salle des bandes, dernière nuit |
| 4 h 12 | Le quai est vide pour tout le monde. Sofiane repart. | la salle des bandes |

Les comptes : 60 personnes à bord, Lou comprise, et 41 restées sur le quai. Les survivants n'en comptent que cinquante-neuf, car ils oublient Lou.

## Le début, en morceaux

Le joueur pilote après une scène de treize répliques, environ une minute. Elle avance par causes : une ville vidée, un homme qui y revient pour sa soeur, une porte fermée, donc un pacte. Rien n'est nommé avant d'avoir un sens : on voit l'étoile descendre avant d'entendre le nom d'Algol. Le reste vient entre deux moments de jeu, jamais plus de six répliques à la suite.

| Morceau | Quand | Ce qu'il apprend |
| --- | --- | --- |
| 1 | avant le premier vol | pourquoi Port-Sel est vide, ce qu'Ilan y faisait, qui il cherche, ce qu'est un Veilleur, d'où vient Algol |
| 2 | après le premier vol | pourquoi Algol l'a choisi, et qu'il lui manquera peut-être autre chose |
| 3 | après le premier combat | les chiffres de la nuit du bac et le mensonge, dits par Ilan à Dorn |
| 4 | avant le lieu suivant | les quarante et un jamais retrouvés, et Nova qui a signé la même nuit et ne répond plus |

Chaque morceau porte un résumé (`recap`), montré à qui le passe : `PROLOGUE` dans `src/js/story.js`. La sauvegarde retient combien ont été dits (`told`). `npm test` refuse plus de quatorze répliques ou de 210 mots avant de piloter, et vérifie que chaque chose est expliquée dans cet ordre.

L'étoile arrêtée "juste avant", dès la première minute, prépare la nuit 2 : Dorn lui avait donné des noms.

## Les personnages

Aucun n'a entièrement raison.

| Personnage | Ce qu'il veut | Ce qu'il cache | Ce qu'il lui en coûte |
| --- | --- | --- | --- |
| **Ilan Vesper**, 34 ans | retrouver Nova | il a menti parce que c'était plus facile pour lui | un oeil, puis le prénom de sa fille |
| **Nova Vesper**, sa soeur | qu'il dise la vérité | elle a donné sa place, et ne sait plus à qui | deux ans dehors |
| **Lou Vesper**, 9 ans | qu'on se souvienne d'elle | c'est elle qui raconte | oubliée chaque lendemain |
| **Suri Kanté**, 29 ans | comprendre pourquoi elle met deux assiettes | son pacte avec Véga a pris le nom de sa mère, déjà effacé | sa mère, puis ses ailes |
| **Capella Dorn**, 58 ans | sauver le plus grand nombre | elle avait coupé la radio pour ne pas les entendre | son propre nom, donné en premier |
| **Algol**, l'étoile | savoir comment dort quelqu'un qui a sacrifié les siens | elle est la cinquième, et elle a vidé sa soeur | rester seule |
| **Awa Kanté**, 57 ans | que sa fille ne s'inquiète pas | elle avait compris qu'Ilan mentait | sa vie |
| **Sofiane Bel**, 52 ans | tenir la promesse d'un autre | il pleure sans savoir pourquoi | son bac, puis lui |
| **Josué** | parler à quelqu'un | il a nagé | être le seul |

## Les sept nuits

Le joueur n'en voit que cinq au départ. Les deux dernières s'ouvrent après la fausse fin.

| Nuit | Titre | Étoile | Ce qu'on cherche | Ce qu'on découvre |
| --- | --- | --- | --- | --- |
| 1 | Le suivant arrive | Bételgeuse, ceux qui ont attendu | la trace des quarante et un | un billet de trop, un siège d'enfant |
| 2 | Ce que mange une étoile | Antarès, ceux qui ont poussé | qui a effacé leurs noms | Dorn, et le prix d'un nom |
| 3 | La deuxième assiette | Mira, ceux qu'on a oubliés | Nova | la mère de Suri, et le bac revenu |
| 4 | Quatre heures onze | Capella, ceux qui ont décidé | ce qui s'est passé sur le quai | une minute d'écart |
| 5 | Celle qui regarde | Algol, celle qui a regardé | arrêter la dernière étoile | Lou |
| 6 | Le jour | le soleil d'Algol | profiter de la journée | que rien n'est vrai |
| 7 | Le quai | Vesper, celle qui arrive avant la nuit | finir la nuit du bac autrement | qui il déteste |

Chaque nuit commence par un écran de chapitre : le but, les trois derniers faits appris, et les questions encore ouvertes. Le carnet garde la liste entière.

## Les retournements

Chacun surprend d'une façon différente. Un indice au moins le précède.

| Retournement | Comment il surprend | Indices semés avant |
| --- | --- | --- |
| Le mensonge était vrai | il renverse la faute du héros | "J'entends le moteur" (Bételgeuse), les jumelles de Samuel |
| Le héros a oublié sa fille | le joueur sait ce que le personnage ne sait pas | billet 60, siège d'enfant, petite main, phrase du dortoir |
| Algol est la cinquième étoile | l'alliée est l'adversaire | "comme toutes les étoiles qui tombent" |
| La fin est fausse | le jeu lui-même ment : générique, écran d'accueil clair | soleil fixe, compte de cent un, sept assiettes |
| La dernière étoile est lui | l'accroche du jeu change de sens | son nom de famille, celui de l'étoile du soir |
| Ses propres gestes se retournent | elle copie les rites et les frappes du joueur | l'ombre, sur la plage |
| La voix qui dit "tu" est celle de Lou | le livre final change de narrateur | mots au crayon de couleur, marge du dessin |

## Les dix fins

| Fin | Ce qu'il faut | Ce qui se passe |
| --- | --- | --- |
| **Rendre le jour** | rien | Ilan donne tous les noms. Le matin revient, personne ne sait ce qu'il a coûté. |
| **Laisser parler** | rien | L'oeil reste ouvert, les morts parlent, le jour ne revient pas. |
| **Prendre sa place** | rien | Algol s'en va. Ilan retient les étoiles, seul. |
| **Faire l'appel** | douze noms, et la vérité dite à quelqu'un | Il lit les noms et dit ce qu'il a fait. Suri ne pardonne pas, elle reste. |
| **Rester à table** | s'asseoir, nuit 6 | Il choisit le rêve. |
| **Tenir le livre** | la clé de Dorn | Il fait comme elle, en mieux, croit-il. |
| **La place soixante** | le prénom de Lou, et l'avoir rencontrée | Il change son départ, et la retrouve. |
| **Le second bac** | savoir que le bac est revenu, et quelqu'un pour faire signe | Quarante et une personnes montent. Il meurt. |
| **Manger Algol** | avoir dévoré les quatre premières étoiles | Il n'y a plus d'étoiles. Seulement lui. |
| **Donner ton propre nom** | avoir parlé d'un nom avec Dorn, et avoir dit la vérité | Une ligne au lieu de quarante et une. Personne ne sait qui il était. |

Une porte fermée dit ce qui manque, sans dire où le trouver. Trois fins restent toujours ouvertes devant Vesper : personne n'arrive au bout sans choix.

## Le livre

À la fin, `book.js` réécrit la partie comme un roman : prologue, un chapitre par nuit, la phrase de chaque lieu vu, les dialogues entendus et la conséquence de chaque réponse. Lou le signe si son prénom a été retrouvé. Le joueur peut l'enregistrer en une page qui s'ouvre partout et s'imprime. Le carnet garde les douze derniers.

- Un lieu nouveau demande sa page dans `src/js/pages.js` : une phrase d'arrivée, puis une phrase par réponse.
- Le livre dit "tu". C'est un indice, pas une habitude.

## Les fils qui traversent plusieurs nuits

| Choix | Où | Ce qu'il change ensuite |
| --- | --- | --- |
| Dire la vérité, mentir ou en dire la moitié | l'embarcadère, nuit 1 | le ton de Suri dès la nuit 2, le rite Témoin pour le menteur, trois fins |
| Garder le talon soixante, dire "je ne sais pas" pour le siège | nuit 1 | la porte du fond, nuit 5 |
| Répondre avec les phares | le château d'eau, nuit 1 | un signal pour le pilote, dernière nuit |
| Rallumer la halle | nuit 1 | Josué est en vie : sa fenêtre s'ouvre la nuit 3, et il parle la nuit 4 si Ilan s'est tu |
| Garder la photo ou la donner | la clinique, nuit 1 | une réponse de plus chez Suri, la nuit 2 |
| Accuser Dorn, la comprendre ou demander son nom | la tour, nuit 2 | une réponse de plus dans son bureau, une fin |
| Vendre ou acheter des noms | le revendeur, nuit 2 | le nombre de voix pour l'appel |
| Dire à Suri qui était Awa | les archives, nuit 3 | la voix d'Awa, le toit de la clinique, la file d'attente et plusieurs fins |
| Avouer à Nova | le bac, nuit 3 | sa fréquence la nuit 4, sa présence jusqu'au bout |
| Effacer la bande | nuit 4 | une emprise plus basse, et un fait que personne ne pourra plus prouver |
| Accepter la clé de Dorn | nuit 4 | la fin où il tient le livre |
| Demander le prénom | la porte du fond, nuit 5 | la fin où il retrouve Lou, et la signature du livre |
| Dévorer une étoile | nuits 1 à 4 | un rite de plus, une emprise de départ plus haute, un nom perdu, une fin |

Dix-huit voix du quai peuvent être retrouvées. Elles se gagnent en prenant le temps de recopier des noms plutôt que des ressources.

## Les règles d'une bonne décision

1. **Elle coûte quelque chose des deux côtés.** Une réponse sans perte est une réplique, pas une décision.
2. **Le jeu ne juge pas.** Aucune étiquette de bien ou de mal, aucun compteur de moralité affiché.
3. **L'effet de jeu se voit, l'effet de récit se découvre.** Le joueur sait ce qu'il gagne en cendres. Il apprend plus tard ce qu'il a déclenché.
4. **Ce qui n'est pas dit finit par être dit par quelqu'un d'autre.**

## Écrire un dialogue

- **Un fait nouveau par scène, dit en clair.** L'image et l'émotion viennent après, jamais à la place.
- Qui parle, à qui, et pourquoi maintenant : la première réplique répond à ces trois questions.
- Deux phrases courtes par réplique, trois au plus. Un personnage peut se tromper, il ne parle pas par énigmes.
- Une réplique utile au fil a son équivalent dans `FACTS` (`story.js`), en une phrase simple.
- Les lieux sont dans `src/js/nights.js`, les autres textes dans `src/js/story.js`.
- **L'humeur s'écrit après le nom** : `["dorn wry", "..."]`. Quatorze humeurs existent (`MOODS`, `src/js/faces.js`). Sans mot, la réplique est calme. Choisir ce que la personne ressent, pas ce qu'elle dit : le décalage entre les deux fait le jeu.
- Une réplique peut porter une condition : `"awa"`, `"!awa"`, `"awa|mother"`, `"suri>=2"`. Les mots séparés par des espaces sont tous nécessaires.
- Une réponse agit par `do` : `flags` (ce dont l'histoire se souvient), `trust` (la confiance de quelqu'un), `voice`, `voices`, `more` et `lose` (des noms), `ashes`, `grip`, `rite`, `shard`, `hours`, `heal`, `end`.
- `npm test` joue des milliers d'histoires au hasard et refuse un lieu, une réponse, une réplique ou une fin que personne ne peut atteindre. Il vérifie aussi que le livre de 250 histoires contient tout ce qui a été dit, dans l'ordre.
