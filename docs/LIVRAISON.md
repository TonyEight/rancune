# Tests et livraison

## Les tests

| Commande | Ce qu'elle contrôle | Durée |
| --- | --- | --- |
| `npm test` | règles du combat, premier vol, fiches des pouvoirs, musique, récit, livre, sauvegarde, copies entre appareils, numéro de version, page livrée, fichiers servis par le site, documentation du code | 10 secondes |
| `npm run test:e2e` | 34 parcours complets dans un navigateur, du premier lancement à une fin, avec un faux Google pour Drive. Le début est joué trois fois : au pouce, à la souris, au clavier | 4 minutes |
| `npm run test:a11y` | 64 écrans en trois tailles, de nuit et de jour : contrastes, noms, taille des boutons, débordements | 5 minutes |
| `npm run test:bots -- 24 all fair` | trois robots jouent tous les combats d'un niveau : voir [Équilibrage](EQUILIBRAGE.md) | 5 minutes |

Les deux suites du navigateur se lancent l'une après l'autre : elles demandent toutes les deux le processeur. Les parcours se jouent quatre par quatre. Après un échec, rejouer seulement celui qui est concerné : `node tests/e2e.mjs "une partie de son nom"`. Sur une machine sans carte graphique, elles reçoivent les ordres de dessin sans les exécuter. `PHOTOS=dossier npm run test:e2e` les exécute et garde les images.

## Le numéro de version

`version.mjs` le calcule à chaque commit, par le crochet `hooks/pre-commit`, avec la même règle que Carton plein, Heure de perm et Smart Moula. Il compare le code à celui de `origin/main` :

| Part du code qui change | Le numéro avance | Exemple |
| --- | --- | --- |
| 10 % ou plus | refonte | 2.4.1 devient 3.0.0 |
| de 1 % à 10 % | nouvelle fonction | 2.4.1 devient 2.5.0 |
| moins de 1 %, ou documentation seule | correction | 2.4.1 devient 2.4.2 |

- **Déclarer une refonte** : une grande évolution peut peser moins de 10 % du code. Écrire alors le premier numéro voulu dans `package.json`, au champ `major`. Le calcul ne descend jamais dessous, et ce champ n'a plus d'effet une fois ce numéro atteint. C'est ainsi que la 4.0.0 a été choisie.
- Le numéro avance une seule fois par envoi sur `main`, quel que soit le nombre de commits.
- Les commentaires et la mise en page du code ne comptent pas.
- Le crochet corrige aussi le titre de l'entrée en cours du journal et la version affichée en haut du README, puis réassemble la page. Un commit fait sur le site de GitHub ne passe pas par lui.
- `npm install` active le crochet. Pour le faire à la main : `git config core.hooksPath hooks`.

## Ce que voit le joueur

1. La page porte son numéro, sa date et ses trois derniers changements, écrits dans son en-tête par `build.mjs` à partir du journal.
2. Au lancement, puis au plus toutes les dix minutes, elle demande au site quelle version il sert. Seul `sw.js` pose cette question, et seulement à son propre site.
3. Un numéro plus récent fait apparaître une carte sur l'écran d'accueil, avec ce qu'il apporte. Rien ne change pendant une partie.
4. "Mettre à jour" recharge la page, qui confirme ensuite le nouveau numéro.
5. Les réglages montrent le numéro installé et cherchent une mise à jour à la demande.

Ouvert comme un simple fichier, le jeu ne demande rien à personne, ne s'installe pas et n'annonce aucune mise à jour.

## La sauvegarde d'une version à l'autre

`shape` donne la forme de la sauvegarde. Quand elle change, `convert()` traduit l'ancienne dans `src/js/save.js`, et un test joue la conversion sur une vraie sauvegarde de la version précédente. Une partie commencée ne doit jamais être perdue.

## Livrer

1. Décrire la livraison en tête de `CHANGELOG.md`, sous un titre `## JJ/MM/AAAA - Version x.y.z, sujet`. Le numéro se corrige tout seul. Les trois premiers titres en gras du journal deviennent l'annonce faite au joueur : courts, en mots simples. Si l'entrée en a moins de trois, l'annonce continue avec ceux de la précédente. Une livraison sans effet pour le joueur n'en porte aucun.
2. `npm run build`, puis les trois suites de tests. Les robots aussi si une règle ou un nombre a changé.
3. Regarder le moment modifié, sur ordinateur et à la taille d'un téléphone. Si le dessin a changé, refaire l'art book et les images du README (`node tools/artbook.mjs`, quelques minutes), puis regarder chaque planche.
4. Faire le commit et envoyer `main`.
5. Pour une version majeure ou une étape marquante, créer la release sur le site de GitHub : étiquette `v` puis le numéro, posée sur le commit de cette version, titre et texte du journal. Une version rattrapée après coup ne prend pas le badge "Latest". Les autres versions restent dans le journal.
6. Attendre que le site se mette à jour ([Mise en ligne](MISE_EN_LIGNE.md)), puis vérifier le numéro affiché dans les réglages.
