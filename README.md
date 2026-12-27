<p align="center">
  <img src="docs/images/banniere.webp" width="100%" alt="R4NCūN3. Les étoiles meurent. Leur haine arrive avant la nuit. Un vaisseau d'os vole au-dessus d'une ville gravée à l'encre, sous une étoile noire dont l'oeil est ouvert.">
</p>

**R4NCūN3** (se lit "rancune") est un jeu de tir vertical et de rôle, dessiné en direct comme une planche de manga gravée. Cinq étoiles à arrêter, un mensonge à porter jusqu'au bout, dix fins. Il se joue au pouce, à la souris ou au clavier, dans une seule page web, sans compte obligatoire et sans réseau.

<p align="center">
  <img src="docs/images/combat.webp" width="100%" alt="Cinq combats : Bételgeuse en rouge, la queue d'Antarès en vert, Mira en violet prise dans une toile, Capella en or et sa colonne de feu, Algol en blanc.">
</p>

## L'histoire

Quand une étoile meurt, elle tombe, et là où elle tombe il ne reste rien. On peut l'arrêter en plein ciel, à condition de signer un pacte avec une autre étoile.

Il y a deux ans, la ville de Port-Sel a été évacuée. Cent une personnes sur le quai, un bac, soixante places. Aux quarante et une autres, le secouriste Ilan Vesper a dit que le suivant arrivait. Il était sûr que non. On ne les a jamais retrouvées, et sa soeur Nova a disparu la même nuit.

Ce soir, cinq étoiles vont tomber sur la ville vide, une par nuit. Ilan signe avec Algol : elle devient son vaisseau, il lui cède un morceau de lui. Avant chaque étoile, il lui reste quelques heures pour chercher.

## Ce qu'on y fait

- **Figer le temps** : lever le pouce relie les ennemis marqués en constellation, le reposer à l'instant juste la fait tomber.
- **Collectionner quinze rites** : des pouvoirs occultes, deux à porter à la fois, à lancer seuls ou à mêler à une constellation.
- **Prendre des risques** : braises à ramasser sous les tirs, ennemis jurés qui laissent une relique, serments prêtés avant un combat.
- **Choisir sa nuit** : 49 lieux, trop peu d'heures pour tous les voir, des réponses dont certaines ne se paient que cinq nuits plus tard.
- **Suivre le fil** : chaque nuit rappelle ce que tu cherches, ce que tu sais et ce qui reste à comprendre. Les dialogues se relisent, à ta vitesse et à ta taille.
- **Décider du sort des étoiles** : dévorer ou apaiser, sans retour. Dix fins.
- **Relire sa partie** : à la fin, tes décisions deviennent un livre, à lire dans le jeu ou à garder.
- **Régler la difficulté** : quatre niveaux et trois réglages fins, modifiables à tout moment.

<p align="center">
  <img src="docs/images/ecrans.webp" width="100%" alt="Cinq écrans sur téléphone : la page de chapitre avec le but et les faits connus, un dialogue avec Dorn, la carte de la nuit, une décision et le livre de la partie.">
</p>

## Jouer

Télécharge [`index.html`](index.html), puis ouvre-le dans un navigateur récent (Chrome 111, Firefox 115, Safari 16.4 ou plus). Une partie dure environ une heure et quart, et il en faut plusieurs pour voir les dix fins.

Servi par un site en https, le jeu s'installe sur un téléphone ou un ordinateur, marche sans réseau et annonce ses nouvelles versions : voir [Mise en ligne](docs/MISE_EN_LIGNE.md).

La partie s'enregistre toute seule. Elle passe d'un appareil à l'autre par un fichier, un texte à copier, ou le Google Drive du joueur quand le site l'a ouvert.

Le jeu contient des éclats lumineux et des secousses : un premier écran propose de les réduire. Il parle de deuil et s'adresse à des adultes.

## Documentation

| Document | Pour savoir |
| --- | --- |
| [Guide du joueur](docs/GUIDE.md) | les gestes, les rites, les ennemis, la difficulté |
| [Récit et décisions](docs/RECIT.md) | l'histoire entière et ce que change chaque choix (dévoile tout) |
| [Équilibrage](docs/EQUILIBRAGE.md) | comment la difficulté est réglée et mesurée |
| [Identité](docs/IDENTITE.md) | personnages, dessin, couleurs, son, écriture |
| [Architecture](docs/ARCHITECTURE.md) | comment le code est organisé et où changer quoi |
| [Mise en ligne](docs/MISE_EN_LIGNE.md) | ouvrir le site, l'installation et Google Drive |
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
