# Ateliers de formation

Activités en ligne pour les formations d'Aurélien Mizeret : les participants scannent un QR code, travaillent sur smartphone ou ordinateur, et le formateur projette les réponses en direct.

## Adresses

| Page | Adresse |
| --- | --- |
| Activités d'une formation | `/plan-com` |
| Une activité (cible des QR codes) | `/plan-com/ex2` |
| Dossier du participant (PDF) | `/plan-com/dossier` |
| Vue formateur à projeter | `/anim/plan-com` |

## Fonctionnement

- **Front** : HTML, CSS et JavaScript sans compilation, dans `public/`.
- **Données** : fonctions Netlify (`netlify/functions/api.mjs`) et Netlify Blobs. Un dossier par participant et par session.
- **Vue formateur** : protégée par la variable d'environnement `ANIM_KEY` (à définir dans Netlify).
- **Purge** : `netlify/functions/purge.mjs` supprime chaque nuit les dossiers inactifs depuis 90 jours.

## Ajouter une formation

Copier `public/formations/plan-com.js` sous un autre nom, par exemple `assertivite.js`, puis décrire ses activités. Elle sera disponible sur `/assertivite`. Types de champs disponibles : `text`, `textarea`, `number`, `date`, `list`, `choice`, `multi`, `checklist`, `pick`, `sentence`, `swot`, `rows`, `grid`, `group`, `recall`, `live`, `section`, `html`, plus les activités `quiz`.

## Tester en local

```
node tools/dev-server.mjs
```

Puis http://localhost:8888/plan-com (clé formateur locale : `test`).
