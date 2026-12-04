# Ateliers de formation

Activités en ligne pour les formations d'Aurélien Mizeret : les participants cliquent sur le lien donné dans le chat (ou scannent un QR code), travaillent sur ordinateur ou smartphone, et le formateur partage les réponses en direct à l’écran.

## Adresses

| Page | Adresse |
| --- | --- |
| Activités d'une formation | `/plan-com` |
| Une activité (lien à donner dans le chat) | `/plan-com/ex2` |
| Dossier du participant (PDF) | `/plan-com/dossier` |
| Vue formateur à partager à l’écran | `/anim/plan-com` |
| Outil « Mon plan de communication » | `/plan-com/mon-plan` |
| Formation marque employeur (ORSYS DME) | `/dme`, vue formateur `/anim/dme` |
| Outil « Ma stratégie de marque employeur » | `/dme/ma-marque` |

## Fonctionnement

- **Front** : HTML, CSS et JavaScript sans compilation, dans `public/`.
- **Données** : fonctions Netlify (`netlify/functions/api.mjs`) et Netlify Blobs. Un dossier par participant et par session.
- **Vue formateur** : accessible avec le seul code de session. Pour la protéger par un mot de passe, définir la variable d’environnement `ANIM_KEY` dans Netlify. Elle propose une synthèse de session en PDF, un export Excel des réponses et les liens des récapitulatifs.
- **Récapitulatif participant** : `/plan-com/recap`, une page qui se télécharge en PDF, s’envoie par e-mail ou se rouvre par un lien personnel.
- **Purge** : `netlify/functions/purge.mjs` supprime chaque nuit les dossiers inactifs depuis 90 jours.

## Ajouter une formation

Copier `public/formations/plan-com.js` sous un autre nom, par exemple `assertivite.js`, puis décrire ses activités. Elle sera disponible sur `/assertivite`. Types de champs disponibles : `text`, `textarea`, `number`, `date`, `list`, `choice`, `multi`, `checklist`, `pick`, `sentence`, `swot`, `rows`, `grid`, `group`, `recall`, `live`, `section`, `html`, plus les activités `quiz`.

## Tester en local

```
node tools/dev-server.mjs
```

Puis http://localhost:8888/plan-com (sans clé formateur, sauf si `ANIM_KEY` est définie).

## Outil « Mon plan de communication »

`/plan-com/mon-plan` : huit étapes guidées (organisation, diagnostic, objectifs, publics, messages, actions, budget, calendrier, pilotage), contrôles de cohérence et exports aux couleurs et au logo de l’organisation du stagiaire :

- **Word** (.docx, bibliothèque `docx`) : page de garde, synthèse rédigée automatiquement, sections et tableaux ;
- **Excel de pilotage** (.xlsx, bibliothèque `exceljs`) : actions et budget (prévu, engagé, payé, écart), calendrier, tableau de bord mensuel avec dernière valeur et avancement calculés, risques avec criticité ;
- **PDF** de l’aperçu.

Il reprend les réponses de la formation quand le stagiaire est connecté, et fonctionne aussi seul (sauvegarde dans le navigateur, export et import en .json). Code : `public/js/plan/`.

## Formation « Marque employeur » (ORSYS DME)

`public/formations/dme.js` : test de positionnement, cinq ateliers individuels (persona et parcours candidat, kit d'enquête et fenêtre de l'employeur, plateforme et crash-test, offre d'emploi avec critique par IA et contrôle de conformité, tableau de bord), plan à 90 jours, test de fin. Options de configuration utilisées par l'application : `docTitle`, `sessionExample`, `welcome`, `tool`.

Outil associé `/dme/ma-marque` (code : `public/js/me/`) : six étapes, reprise des réponses de la formation, exports Word, Excel de pilotage et PDF aux couleurs de l'organisation.
