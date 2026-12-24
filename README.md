# Inventra – version hors ligne

Logiciel de gestion de stock qui fonctionne **sans Internet** : toutes les données restent sur l'appareil du client.

## Télécharger les installateurs
Onglet **Actions** de ce dépôt → ouvrir la dernière exécution réussie → section **Artifacts** :
- **Inventra-Windows** : installateur `.exe` pour PC.
- **Inventra-Android** : fichier `.apk` pour téléphone Android (autoriser l'installation d'applications inconnues).

## iPhone / navigateur
Publier ce dépôt sur Vercel (framework Next.js, aucune variable à définir). Ouvrir le site dans Safari → Partager → « Sur l'écran d'accueil ». Après la première ouverture, l'application fonctionne sans Internet.

## Connexion
Au premier lancement, le client crée son compte (nom + mot de passe) et reçoit un **code de récupération** à noter. Le mot de passe est stocké chiffré (PBKDF2). Il n'existe pas de compte partagé ni de serveur.

## Sauvegarde
Menu **Sauvegarde** : créer un fichier `.json` complet et le restaurer sur un autre appareil. Un rappel s'affiche chaque semaine.

## Développement
```
npm ci
npm run dev        # http://localhost:3000
npm run build      # export statique dans out/
```
