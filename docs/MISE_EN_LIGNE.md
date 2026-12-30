# Mise en ligne

Le jeu est servi tel quel : une page, un service hors réseau, des icônes. Le dépôt est public et GitHub Pages est activé depuis le 30/12/2026, à l'adresse [tonyeight.github.io/rancune](https://tonyeight.github.io/rancune/). Le bouton "Jouer maintenant" du README y mène. Les étapes 1 à 4 demandent un compte GitHub ou Google : seul le propriétaire peut les faire.

## Avant de partager l'adresse

- [ ] Vérifier le nom **R4NCūN3** à l'INPI. Une recherche rapide du 27/12/2026 n'a trouvé aucun jeu qui le porte : elle ne vaut pas une recherche d'antériorité.
- [x] Relire l'historique du dépôt : il ne contient aucune clé connue, et l'adresse mail des commits est masquée. `docs/SCENARIO.md` dévoile l'histoire et reste lisible sur GitHub, avec un avertissement en tête.
- [ ] Jouer la première nuit sur un vrai téléphone, sur iPhone et sur Android.
- [ ] Écouter le jeu au casque.

## 1. Choisir où le servir

| Solution | Ce qu'elle demande | Adresse |
| --- | --- | --- |
| **GitHub Pages** (recommandé) | un dépôt public, ou un compte payant pour le garder privé | `https://tonyeight.github.io/rancune/` |
| Un autre hébergeur de fichiers | HTTPS, et les fichiers listés plus bas | la tienne |

La licence GPL 3 demande de donner accès au code à ceux qui reçoivent le jeu : un dépôt public règle les deux questions d'un coup.

## 2. Ouvrir GitHub Pages

1. Dans le dépôt : Settings, General, tout en bas, "Change repository visibility", Public.
2. Settings, Pages. Source : "Deploy from a branch". Branche `main`, dossier `/ (root)`. Enregistrer.
3. Attendre une à deux minutes, puis ouvrir l'adresse affichée en haut de la page.
4. Vérifier que "Enforce HTTPS" est coché : l'installation et le jeu hors réseau en dépendent.

Chaque envoi sur `main` met ensuite le site à jour. Les joueurs voient la nouvelle version sur l'écran d'accueil et décident du moment.

### Ce que le site montre

Le site ne sert que les dix fichiers du jeu, nommés un par un dans `_config.yml`. Le scénario, le script, les sources et les outils n'y sont pas : ils se lisent seulement dans le dépôt. Un nouveau fichier reste hors du site tant qu'il n'est pas nommé, et `npm test` vérifie la liste.

Cela évite de tomber sur la fin par hasard. Cela ne la cache pas à qui la cherche : les dialogues voyagent dans la page du jeu, et le dépôt est public.

Pour un autre hébergeur, copier à la racine du site : `index.html`, `sw.js`, `rancune.webmanifest`, `icone.svg`, les quatre fichiers `icone-*.png` et les deux images `docs/images/accueil.jpg` et `docs/images/combat.jpg`.

## 3. Ouvrir la synchronisation avec Google Drive

Facultatif. Sans cette étape, le jeu marche et la partie voyage par fichier ou par texte. Le code est en place, il attend un identifiant.

1. Aller sur `console.cloud.google.com` et créer un projet, par exemple "R4NCuN3".
2. API et services, Bibliothèque : activer **Google Drive API**.
3. Écran de consentement OAuth : type "Externe", nom du jeu, adresse de contact. Ajouter le champ d'application `https://www.googleapis.com/auth/drive.appdata`, et aucun autre.
4. Identifiants, Créer, "ID client OAuth", type **Application Web**.
   - Origine JavaScript autorisée : `https://tonyeight.github.io`
   - URI de redirection autorisé : `https://tonyeight.github.io/rancune/` (barre finale comprise, au caractère près)
5. Copier l'identifiant qui finit par `.apps.googleusercontent.com` dans `site.json` :

   ```json
   { "googleClientId": "123456-abc.apps.googleusercontent.com" }
   ```

6. `npm run build`, commit, envoi. La page n'est autorisée à parler à Google que si cet identifiant est rempli.
7. Sur l'écran de consentement, passer l'application "En production". En mode test, seuls les comptes inscrits à la main peuvent se connecter.

L'identifiant est public par nature : il se lit dans la page. **Google propose aussi un "secret client" : ne le copie nulle part**, le jeu ne s'en sert pas.

### Ce que le joueur accepte

Le jeu ne peut ouvrir que son propre dossier caché : il ne voit aucun autre fichier du Drive. Il y garde un seul fichier, la partie. Google prête l'accès pour une heure, puis demande une touche de plus pour recommencer.

### Le compromis

Sans serveur, il faut utiliser la connexion directe depuis le navigateur. Google la documente toujours mais recommande une autre méthode, qui demande un serveur. Le risque est limité par trois choses : un droit réduit au dossier du jeu, un accès gardé une heure dans l'onglet seulement, une réponse refusée si le jeu ne l'a pas demandée. Si Google retire cette méthode, le fichier et le texte continuent de marcher.

## 4. Contrôler en ligne

- [ ] La page s'ouvre, le numéro affiché dans les réglages est le bon.
- [ ] Mode avion après une première visite : le jeu s'ouvre encore.
- [ ] Android, Chrome : "Installer le jeu" ouvre la demande du système.
- [ ] iPhone, Safari : les étapes affichées correspondent aux boutons réels, l'icône arrive sur l'écran d'accueil.
- [ ] Une partie enregistrée en fichier sur un appareil se reprend sur un autre.
- [ ] Si Drive est ouvert : relier, jouer un lieu, synchroniser, retrouver la partie sur un second appareil.

## 5. Publier la version

1. Créer l'étiquette et la release sur GitHub : Releases, "Draft a new release", étiquette du numéro affiché dans `package.json`, texte de l'entrée du [journal](../CHANGELOG.md).
2. Partager l'adresse, pas le fichier : l'installation, les nouvelles versions et Drive n'existent que sur le site.

## Revenir en arrière

Annuler le dernier commit sur `main` avec `git revert`, puis envoyer. Le site reprend la version d'avant sous un nouveau numéro. Une partie écrite par une version plus récente reste lisible tant que `shape` n'a pas changé.
