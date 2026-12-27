# Inventra – version hors ligne

Logiciel de gestion de stock qui fonctionne **sans Internet** : toutes les données restent sur l'appareil du client.

## Télécharger les installateurs
Onglet **Actions** de ce dépôt → ouvrir la dernière exécution réussie → section **Artifacts** :
- **Inventra-Windows** : installateur `.exe` pour PC.
- **Inventra-Android** : fichier `.apk` pour téléphone Android (autoriser l'installation d'applications inconnues).

## iPhone / navigateur
Publier ce dépôt sur Vercel (framework Next.js, aucune variable à définir). Ouvrir le site dans Safari → Partager → « Sur l'écran d'accueil ». Après la première ouverture, l'application fonctionne sans Internet.

## Connexion
30 comptes sont préparés à l'avance (`src/lib/accounts.json`), sans création de compte ni serveur. Seuls des hachages PBKDF2 des mots de passe sont stockés. Les données sont séparées par compte.

## Sauvegarde
Menu **Sauvegarde** : créer un fichier `.json` complet et le restaurer sur un autre appareil. Un rappel s'affiche chaque semaine.

## Factures et exports sur téléphone
Sur l'application Android, la facture A4, le bon de caisse et les exports (CSV, QR, sauvegarde) sont créés en fichier puis proposés dans le menu de partage (enregistrer, WhatsApp, Drive, imprimante…). La facture existe en français et en arabe.

## Développement
```
npm ci
npm run dev        # http://localhost:3000
npm run build      # export statique dans out/
```
