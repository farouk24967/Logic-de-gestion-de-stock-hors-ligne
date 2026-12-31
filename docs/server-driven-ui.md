# Server-Driven UI — Inventra

Inventra utilise un export Next.js statique et doit rester utilisable hors ligne. Le moteur SDUI est donc **data-only** : il accepte un document JSON validé et ne télécharge/exécute jamais de JavaScript, HTML, CSS ou composants arbitraires.

## Fonctionnement

1. L'application charge sa configuration intégrée (fallback).
2. Elle lit le cache local `inventra:remote-ui:cache:v1`.
3. Si l'application est en ligne et que `NEXT_PUBLIC_INVENTRA_REMOTE_CONFIG_URL` est défini, elle récupère un document JSON HTTPS (timeout 4 s, taille maximale 128 Ko).
4. Le document est validé (schéma 1, textes limités, thèmes/icônes autorisés, routes internes autorisées).
5. Une configuration valide est mise en cache. En cas de réseau indisponible ou d'erreur, la dernière configuration valide ou la configuration intégrée est utilisée.

## Configuration distante

Définir à la compilation :

```env
NEXT_PUBLIC_INVENTRA_REMOTE_CONFIG_URL=https://example.com/inventra/remote-ui.json
```

Le fichier doit être servi en HTTPS avec le type MIME `application/json`. Il ne doit contenir que des données.

Exemple minimal :

```json
{
  "schemaVersion": 1,
  "configVersion": "1.0.1",
  "updatedAt": "2027-01-01T00:00:00Z",
  "enabled": true,
  "hijriDateOffsetDays": 0,
  "campaigns": {
    "ramadan": {
      "enabled": true,
      "components": [
        {
          "id": "ramadan-banner",
          "type": "banner",
          "slot": "top",
          "theme": "emerald",
          "eyebrow": "RAMADAN",
          "title": "Ramadan Moubarak",
          "subtitle": "Un mois de sérénité, de partage et de réussite.",
          "icon": "moon"
        }
      ]
    }
  }
}
```

Composants acceptés : `banner`, `card`, `carousel`, `button`. Emplacements : `top`, `content`. Thèmes : `emerald`, `midnight`, `sand`, `blue`, `neutral`. Les boutons et liens ne peuvent pointer que vers une liste de routes internes approuvées.

## Calendrier saisonnier

La détection locale utilise le calendrier Umm al-Qura via `Intl.DateTimeFormat`, dans le fuseau `Africa/Algiers`. Les dates hégiriennes restent indicatives : l'observation locale du croissant peut créer un décalage. `hijriDateOffsetDays` permet un ajustement de -2 à +2 jours dans le JSON distant.

Campagnes intégrées : Ramadan, les dix dernières nuits du Ramadan, Aïd el-Fitr, les dix premiers jours de Dhul Hijjah, jour de Arafat, Aïd el-Adha, nouvel an hégirien, Achoura, Mawlid, Isra et Mi'raj, milieu de Chaabane et Nouvel An grégorien. Les campagnes de fêtes sont des thèmes d'interface et messages, pas des règles commerciales.

Le thème du Nouvel An grégorien est volontairement neutre et ne contient aucun symbole de Noël (sapin, Père Noël ou décorations de Noël).

## Limites de sécurité

- Aucun `eval`, script distant, HTML distant ou CSS arbitraire.
- Aucun changement des permissions, données métier ou règles de paiement par JSON.
- Les actions métier restent dans le code de l'application.
- Les icônes, thèmes, composants, emplacements et destinations sont en liste blanche.
- L'icône de l'application et les fonctions natives restent livrées dans le build.
