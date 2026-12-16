# ID9_AGENCY — système de mémoire du projet

Ce dossier est le point d'entrée documentaire pour toute intervention sur le site Impact Digital 9.

## Références
- PROJECT_MEMORY.md : mémoire consolidée, identité, architecture, gouvernance, état GitHub connu, risques et priorités.
- CHANGELOG.md : journal chronologique des audits, corrections, validations et décisions.
- PRD.md : document historique de cadrage. Certaines informations sont anciennes ou dépassées ; ne pas le traiter comme l'état actuel.

## Consultation obligatoire
Avant chaque audit, correction, développement ou revue de PR :
1. Lire README, PROJECT_MEMORY et les dernières entrées de CHANGELOG.
2. Vérifier en direct GitHub : branche par défaut, SHA de main, branches, PR ouvertes, issue maîtresse #80, checks et fichiers concernés.
3. Vérifier les services externes concernés (Vercel, Render, MongoDB Atlas, Sanity). Un statut historique n'est jamais une preuve d'état actuel.
4. Identifier l'environnement : local, Preview, staging ou Production.
5. Travailler sur une branche dédiée et passer par une PR. Aucun push direct sur main.

## Mise à jour obligatoire
Après chaque audit ou intervention, mettre à jour le journal et, si nécessaire, la mémoire consolidée. Ajouter un commentaire de suivi dans l'issue #80 ou dans l'issue/PR pertinente.

Chaque compte rendu contient : date/périmètre ; dépôt, branche et SHA ; environnement/URL ; objectif et méthode ; éléments corrects confirmés ; anomalies, priorité, preuves et impact ; corrections proposées/réalisées ; fichiers concernés ; tests et résultats ; statut ; risques résiduels ; PR/issue/commit ; prochaine action unique.

Statuts autorisés : À vérifier / En cours / Bloqué / Corrigé non validé / Validé.

Ne pas confondre code modifié, CI réussie, Preview validée et Production vérifiée. Une fonctionnalité n'est validée qu'avec des preuves adaptées au périmètre.

## Priorités
- P0 : sécurité, indisponibilité, perte/corruption de données, build ou déploiement bloquant.
- P1 : parcours métier, authentification, accessibilité critique, intégration ou SEO majeur.
- P2 : performance, conversion, analytics, cohérence éditoriale et UX.
- P3 : évolutions non essentielles.

## Gouvernance
- Aucun merge sans validation explicite du fondateur.
- Aucune modification de main, déploiement Production, migration/suppression de données ou changement sensible de secrets/configuration sans autorisation explicite.
- Ne jamais inscrire de secrets, tokens, mots de passe ou valeurs privées d'environnement dans GitHub ou la mémoire.
- Préférer les corrections minimales, testables et réversibles.
- Conserver les constats historiques ; une correction ajoute une nouvelle entrée, elle ne réécrit pas l'histoire.

Utiliser le modèle de compte rendu dans CHANGELOG.md. Les rapports détaillés peuvent être enregistrés dans docs/audits/ avec une date dans le nom.
