# Politique de sécurité

## Versions suivies

Seule la [dernière version](https://github.com/TonyEight/rancune/releases/latest) reçoit des corrections.

## Signaler une faille

Passe par l'onglet "Security" du dépôt, puis "Report a vulnerability" : le message reste privé. Si ce bouton n'apparaît pas, ouvre un ticket qui demande un contact privé, sans décrire la faille.

Indique la version (en bas des réglages du jeu), le navigateur et les étapes pour reproduire le problème.

## Ce qui est exposé

- Le jeu n'a pas de serveur et n'envoie aucune mesure. La partie reste dans le navigateur.
- Un texte ou un fichier de sauvegarde vient de l'extérieur : le jeu le vérifie avant de l'ouvrir. Une faille à cet endroit nous intéresse en premier.
- La connexion à Google Drive est facultative et limitée au dossier privé du jeu.
