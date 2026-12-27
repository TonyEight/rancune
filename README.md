<p align="center">
  <img src="docs/images/banniere.webp" width="100%" alt="Rancune. Les étoiles meurent. Leur haine arrive avant la nuit. Un vaisseau d'os vole au-dessus d'une ville gravée à l'encre, sous une étoile noire dont l'oeil est ouvert.">
</p>

**Rancune** est un jeu de tir vertical et de rôle, dessiné en direct comme une planche de manga gravée. Cinq nuits, cinq étoiles, un mensonge à porter jusqu'au bout. Il se joue au pouce, à la souris ou au clavier, dans une seule page web, sans compte et sans réseau.

<p align="center">
  <img src="docs/images/combat.webp" width="100%" alt="Cinq combats : Bételgeuse en rouge, la queue d'Antarès en vert, Mira en violet prise dans une toile, Capella en or et sa colonne de feu, Algol en blanc.">
</p>

## L'histoire

Il y a deux ans, la ville de Port-Sel a été évacuée. Cent une personnes sur le quai, un bac, soixante places. Ilan Vesper, secouriste, a dit aux quarante et une autres que le suivant arrivait. Il savait que non.

Depuis, les étoiles mortes tombent sur la ville avec la voix de ceux qui ont attendu. Ilan signe un pacte avec Algol, l'étoile du démon : elle devient son vaisseau, il lui cède son corps morceau par morceau. Sa soeur Nova a signé avant lui.

## Ce qu'on y fait

- **Figer le temps** : lever le pouce relie les ennemis marqués en constellation, le reposer à l'instant juste la fait tomber.
- **Collectionner quinze rites** : des pouvoirs occultes, deux à porter à la fois, à lancer seuls ou à mêler à une constellation.
- **Prendre des risques** : braises à ramasser sous les tirs, ennemis jurés qui laissent une relique, serments prêtés avant un combat.
- **Choisir sa nuit** : 23 lieux, trop peu d'heures pour tous les voir, 48 réponses dont certaines ne se paient que trois nuits plus tard.
- **Décider du sort des étoiles** : dévorer ou apaiser, sans retour. Quatre fins.
- **Régler la difficulté** : quatre niveaux et trois réglages fins, modifiables à tout moment.

<p align="center">
  <img src="docs/images/ecrans.webp" width="100%" alt="Cinq écrans sur téléphone : la carte de la nuit, une décision, les rites, les serments et un dialogue avec Suri.">
</p>

## Jouer

Télécharge [`index.html`](index.html), puis ouvre-le dans un navigateur récent (Chrome 111, Firefox 115, Safari 16.4 ou plus). Pour l'installer sur un téléphone et recevoir les nouvelles versions, sers le dossier depuis un site en https.

Le jeu contient des éclats lumineux et des secousses : un premier écran propose de les réduire. Il parle de deuil et s'adresse à des adultes.

## Documentation

| Document | Pour savoir |
| --- | --- |
| [Guide du joueur](docs/GUIDE.md) | les gestes, les rites, les ennemis, la difficulté |
| [Récit et décisions](docs/RECIT.md) | l'histoire entière et ce que change chaque choix (dévoile tout) |
| [Équilibrage](docs/EQUILIBRAGE.md) | comment la difficulté est réglée et mesurée |
| [Identité](docs/IDENTITE.md) | personnages, dessin, couleurs, son, écriture |
| [Architecture](docs/ARCHITECTURE.md) | comment le code est organisé et où changer quoi |
| [Tests et livraison](docs/LIVRAISON.md) | contrôler, numéroter et livrer une version |
| [Accessibilité et sobriété](docs/ACCESSIBILITE_SOBRIETE.md) | ce qui est en place et ce qui manque |
| [Journal des modifications](CHANGELOG.md) | ce qui a changé, et quand |

## Modifier le jeu

```bash
npm install        # active aussi le numéro de version automatique
npm start          # le jeu à l'adresse affichée
npm run build      # réassemble index.html
npm test           # règles, récit, sauvegarde, page livrée, documentation
```

`index.html` est un fichier produit : une modification faite directement dedans disparaît à l'assemblage suivant. Les tests dans un navigateur et les robots sont décrits dans [Tests et livraison](docs/LIVRAISON.md).

## Licence

Le code et les dessins sont sous [licence GNU GPL 3](LICENSE). Les polices Shippori Mincho B1 et Barlow gardent leur licence SIL Open Font, dans `src/fonts/`.
