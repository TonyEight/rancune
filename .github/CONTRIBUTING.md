# Contribuer à R4NCūN3

Merci de prendre du temps pour ce jeu. Un défaut bien décrit aide autant qu'une ligne de code.

## Signaler un défaut ou proposer une idée

[Ouvre un ticket](https://github.com/TonyEight/rancune/issues/new/choose) et choisis le modèle qui convient. Pour une faille de sécurité, suis plutôt la [politique de sécurité](SECURITY.md).

Si ton ticket parle de l'histoire, préviens dès la première ligne : d'autres n'ont pas fini le jeu.

## Modifier le jeu

1. Installe Node 22.13 ou plus, puis lance `npm install`. Cette commande active aussi le numéro de version automatique.
2. Change les fichiers de `src/`. La page `index.html` est assemblée par `npm run build` : une modification faite dedans disparaît.
3. Lance `npm test`, puis regarde le moment modifié sur ordinateur et à la taille d'un téléphone.
4. Décris le changement en tête de [`CHANGELOG.md`](../CHANGELOG.md).
5. Écris le message de commit en anglais, sous la forme `type(scope): summary`.

Pour savoir où changer quoi, commence par l'[architecture](../docs/ARCHITECTURE.md). Les tests plus longs et les étapes d'une version sont dans [Tests et livraison](../docs/LIVRAISON.md).

## Ce qui ne change pas

- Une seule page, sans bibliothèque et sans mesure du joueur.
- Une partie commencée n'est jamais perdue.
- Les tirs ennemis restent rouges et lisibles.
- Les noms, les personnages et les dessins sont propres au jeu.

Toute contribution est placée sous la [licence GNU GPL 3](../LICENSE) du projet.
