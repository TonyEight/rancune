# Rancune

**Les étoiles meurent. Leur haine arrive avant la nuit.**

Rancune est un jeu de tir vertical et de rôle, dessiné en direct comme une planche de manga gravée. Il se joue au pouce, à la souris ou au clavier, dans une seule page web, sans compte et sans réseau.

![Quatre moments de combat](docs/images/combat.webp)

## L'histoire

La rancune des étoiles mortes tombe sur les villes. Ilan Vesper, ancien secouriste, signe un pacte avec Algol, l'étoile du démon : elle devient son vaisseau et ses lames, il lui cède son corps morceau par morceau. Sa soeur avait signé avant lui. Elle n'est pas revenue seule.

## Le jeu

- **Pouce posé** : le vaisseau vole, tire seul et marque ce qu'il touche.
- **Pouce levé**, dès trois marques : le temps se fige et les marques se relient en constellation.
- **Pouce reposé à l'instant juste** : la syzygie, des dégâts multipliés par deux et demi.
- **Trois constellations** : la lame à trois marques, la Méduse à cinq, l'éclipse à sept.
- **L'emprise** : chaque frappe nourrit Algol. À cent, la bête prend les commandes, puis te coûte une vie.
- **La progression** : quatre qualités, douze éclats à sertir, un choix définitif devant chaque étoile vaincue, une sauvegarde à chaque vague.

Une nuit compte quatre vagues et trois boss : la Main, Nova et l'étoile. Les nuits suivantes reprennent ce parcours en plus dur, sous d'autres étoiles.

## Jouer

Ouvre `index.html` dans un navigateur récent (Chrome 111, Firefox 115, Safari 16.4 ou plus). Pour l'installer et y jouer hors réseau, sers le dossier depuis un site en https.

Le jeu contient des éclats lumineux et des secousses. Un premier écran propose de les réduire.

## Travailler sur le jeu

```
npm install
npm start          # le jeu à l'adresse affichée
npm run build      # réassemble index.html
npm test           # règles, sauvegarde, page livrée, documentation
npm run test:e2e   # parcours complets dans un navigateur
npm run test:a11y  # accessibilité de chaque menu
npm run test:bots  # trois robots jouent toutes les vagues
```

## Documentation

- [Guide du joueur](docs/GUIDE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Identité : univers, dessin, son, écriture](docs/IDENTITE.md)
- [Accessibilité et sobriété](docs/ACCESSIBILITE_SOBRIETE.md)
- [Journal des modifications](CHANGELOG.md)

## Licence

Le code est sous licence GNU GPL 3, voir `LICENSE`. Les polices Shippori Mincho B1 et Barlow sont sous licence SIL Open Font, dans `src/fonts/`.
