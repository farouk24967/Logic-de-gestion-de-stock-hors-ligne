# Commercialisation et licences Inventra

## Décisions commerciales

- Facturation : annuelle, en dinars algériens (DZD).
- Assistance incluse : 12 mois à partir de l'activation de la licence.
- Essai : 14 jours gratuits, accès aux fonctionnalités Pro, sans moyen de paiement et sans renouvellement automatique.
- Fonctionnement : Inventra reste utilisable hors ligne. Une période de grâce de 14 jours est prévue pour une vérification de licence retardée.
- Expiration : les fonctions sous licence peuvent être limitées après expiration, mais les données locales, la sauvegarde et l'export des données ne doivent jamais être bloqués.

## Offres annuelles proposées

| Offre | Prix/an | Appareils | Positionnement |
|---|---:|---:|---|
| Basic | 9 900 DA | 1 | Gestion essentielle, stock, caisse, clients, sauvegardes et exports de base |
| Pro | 24 900 DA | 3 | Scan QR/code-barres, promotions, fidélité, coupons, rapports avancés, exports complets et comptes employés |
| Premium | 49 900 DA | 5 | Fonctions Pro, plusieurs points de vente, permissions avancées, marges, journal d'activité, dépenses et tableaux de bord personnalisés |

Les prix et limites sont des paramètres commerciaux initiaux. Ils doivent être confirmés avant toute publication ou facturation.

## Cycle de vie

1. L'essai démarre à la première activation et dure 14 jours.
2. Le client choisit Basic, Pro ou Premium et paie une année.
3. Le service de licences crée un identifiant de licence, les dates d'émission/début/expiration, la formule, les appareils autorisés et la fin d'assistance.
4. Le service signe les informations de licence avec une clé privée conservée uniquement côté serveur.
5. L'application vérifie la signature avec une clé publique embarquée. Elle ne doit jamais contenir la clé privée.
6. Un renouvellement ajoute 12 mois à la date d'expiration courante si la licence est encore active ; sinon il repart de la date de renouvellement.
7. À expiration, afficher un avertissement et proposer le renouvellement. Ne jamais supprimer ni chiffrer les données du client.

## Architecture requise avant une commercialisation réelle

Le dépôt actuel est une application hors ligne/statique. Le catalogue TypeScript n'est pas un serveur de licences et ne peut pas empêcher une modification locale du code. Avant d'activer les restrictions payantes, il faut déployer un service sécurisé qui gère :
- création et signature des licences ;
- activation/désactivation des appareils et contrôle du nombre maximal ;
- renouvellements, révocations et historique de facturation ;
- validation de l'essai et prévention des essais réinitialisés simplement ;
- vérification de signature hors ligne et cache local avec grâce de 14 jours ;
- protection contre le retour de l'horloge système (date de dernière validation signée) ;
- portail ou procédure d'administration pour émettre les licences.

Ne jamais stocker de secret de signature dans le navigateur, l'APK ou le programme Windows. Ne pas se fier à une simple date stockée dans localStorage pour prouver qu'une licence est valide.

## Assistance

L'assistance standard est valable 12 mois à compter de l'activation et couvre l'aide à l'installation, la configuration initiale et les questions d'utilisation. Les développements sur mesure, la récupération de données endommagées et les interventions sur site doivent faire l'objet d'un devis séparé. La Premium bénéficie d'un traitement prioritaire, sans promettre une disponibilité 24 h/24.

## Règles de renouvellement à afficher au client

- Rappel 30 jours, 7 jours et 1 jour avant expiration.
- Aucun prélèvement automatique prévu.
- Le client renouvelle manuellement.
- En cas d'expiration, les données restent accessibles et exportables.
- Une nouvelle période d'assistance de 12 mois commence à chaque renouvellement payé.
