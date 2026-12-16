# ID9_AGENCY — journal des audits et avancées

Journal chronologique : ne pas effacer les constats précédents. Une correction ajoute une nouvelle entrée et référence le constat d'origine.

## 2026-12-11 — Initialisation du système de mémoire GitHub

**Type :** gouvernance documentaire / baseline GitHub.  
**Dépôt :** wenslyferdinand-Mudoo/ID9_Agency_website.  
**Branche :** docs/id9-project-memory-system-2026-12-11.  
**Base :** main — SHA observé 5dc4099ebb35e0db266edec9c454c62c867f0b8e.  
**Environnement :** lecture GitHub uniquement ; aucun service de production/staging modifié.

### Objectif
Créer une mémoire centrale, un journal chronologique et des règles de mise à jour systématiques afin de préserver le contexte et rendre chaque audit/amélioration vérifiable.

### Éléments corrects confirmés
- Dépôt GitHub accessible, public, branche par défaut main.
- Issue #80 existe et contient le programme directeur de perfectionnement.
- Le dépôt possédait déjà memory/PRD.md, docs/ et plusieurs audits/plans.
- Les informations de marque, stack et gouvernance ont été consolidées à partir du dossier de référence et des éléments GitHub lus.
- PR ouvertes observées : #109, #108, #107, #106, #100, #99, #98, #96, #87, #86, #77, #53 et #4.

### Points d'attention
- memory/PRD.md contient des sections historiques et des détails de stack/architecture qui ne doivent pas être considérés comme l'état courant sans confrontation au code.
- Les audits de novembre sont datés et ne prouvent pas l'état du HEAD actuel.
- Les PR ouvertes ne prouvent pas que les checks sont verts, que Preview est validée ou que les changements sont prêts à merger.
- L'état live de Vercel, Render, Atlas et Sanity n'a pas été contrôlé pendant cette initialisation.

### Modifications réalisées dans cette proposition
- Création de memory/README.md : procédure obligatoire de consultation et mise à jour.
- Création de memory/PROJECT_MEMORY.md : mémoire centrale consolidée.
- Création de memory/CHANGELOG.md : journal et modèle de compte rendu.
- Aucun code applicatif, configuration, secret, donnée ou service externe modifié.
- Aucun merge, déploiement ou changement de main.

### Tests et preuves
- Lecture GitHub des métadonnées du dépôt, branches, contenu racine, memory/PRD.md, issue #80 et PR ouvertes.
- Aucun test applicatif, build, workflow CI, E2E, Atlas ou QA navigateur exécuté.
- La création des documents doit être confirmée par le commit GitHub et la revue de la PR dédiée.

### Statut
**PR :** [#110](https://github.com/wenslyferdinand-Mudoo/ID9_Agency_website/pull/110), ouverte en Draft. HEAD initial : 5cc5d7e2fa2bacc5a5bb1f96b28188ac54f718b7. Commentaire de suivi ajouté à la PR.

**Vérification après création :** GitHub confirme 3 fichiers ajoutés (275 lignes), PR ouverte, non fusionnée et mergeable=true au moment de la lecture. Sur 4 checks observés, 2 étaient SUCCESS et 2 encore IN_PROGRESS ; aucune validation globale CI n'est donc déclarée.

**En cours — documentation proposée dans la PR #110 ; CI partiellement en cours, revue et validation humaine restantes.**

### Prochaine action
Créer et vérifier une PR documentaire vers main, sans la fusionner. La fusion reste soumise à la validation explicite du fondateur.

---

## Modèle à copier pour chaque audit ou amélioration

## YYYY-MM-DD — [titre court]

**Type :** audit / correction / amélioration / incident / décision.  
**Priorité :** P0 / P1 / P2 / P3.  
**Issue / PR :** #NN.  
**Dépôt :** owner/repo.  
**Branche :** nom.  
**SHA base :** commit.  
**SHA examiné / livré :** commit.  
**Environnement :** local / Preview / staging / Production.  
**URL/service vérifié :** URL exacte ou « non vérifié ».

### Objectif et périmètre
Décrire ce qui devait être vérifié/corrigé et ce qui est hors périmètre.

### Éléments corrects confirmés
Lister les points positifs avec preuves.

### Problèmes détectés
Pour chaque anomalie : identifiant, priorité, preuve, impact, cause racine si démontrée, fichiers/composants concernés.

### Corrections proposées / réalisées
Distinguer proposition, modification effectuée et changement non intégré.

### Validation
Commandes/tests, résultats exacts, liens CI/Preview, SHA testé, limites et tests non exécutés.

### Risques résiduels et dépendances
Lister risques ouverts, prérequis externes et blocages.

### Statut
À vérifier / En cours / Bloqué / Corrigé non validé / Validé.

### Décision et prochaine action
Décision, approbateur si nécessaire et une prochaine action unique, concrète et vérifiable.

### Commentaire GitHub
Ajouter un commentaire de synthèse dans l'issue #80 ou l'issue/PR concernée, avec lien vers cette entrée et les preuves. Ne jamais commenter « résolu » sans preuve.
