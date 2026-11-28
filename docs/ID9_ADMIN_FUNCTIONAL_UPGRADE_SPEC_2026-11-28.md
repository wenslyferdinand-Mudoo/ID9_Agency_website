# ID9_Admin — Cahier des charges technique et plan d'implémentation

- **Date :** 28 novembre 2026
- **Dépôt :** `wenslyferdinand-Mudoo/ID9_Agency_website`
- **Document de cadrage :** proposition issue de l'audit du code existant
- **Statut :** spécification à valider — aucune fonctionnalité n'est déclarée implémentée
- **Référence de départ :** `main` — `076fda96a4691b0ff05259aa5183d9de6ccc7453`
- **Gouvernance :** issue #80, une priorité active à la fois

## 1. Objectif et résultat attendu

Faire évoluer ID9_Admin d'un tableau de gestion de contenu vers un back-office opérationnel pour Impact Digital 9 Agency, sans régression du site public, sans perte de données et sans migration risquée.

Le produit cible doit permettre de :
1. traiter chaque demande client et suivre son cycle commercial ;
2. gérer le Portfolio et le Journal avec une source de vérité explicite ;
3. superviser la livraison des notifications et les erreurs ;
4. mesurer uniquement des indicateurs reposant sur des données réelles ;
5. renforcer la sécurité et la traçabilité des opérations administrateur.

Ce document définit les exigences et les gates. Il ne constitue pas une autorisation de déploiement, de migration, de modification de données ou de changement d'authentification.

## 2. Principes non négociables

- Une seule priorité active à la fois, conformément à l'issue #80.
- Toute implémentation dans une branche dédiée et une PR Draft.
- Aucun push direct sur `main`; aucun merge ou déploiement Production sans approbation explicite.
- Aucun secret dans les logs, captures, rapports ou réponses.
- Aucune suppression, réécriture ou migration de données existantes sans inventaire, sauvegarde vérifiée, plan de migration, test de restauration et approbation.
- Les API administrateur doivent appliquer l'authentification et l'autorisation côté serveur ; masquer un bouton dans React n'est pas un contrôle d'accès.
- Les métriques doivent être calculées depuis des événements/données définis. Pas de KPI fictif ni de conversion déduite sans définition.
- Toute mutation doit gérer les erreurs, les états en attente et la récupération après échec.
- Toute fonctionnalité doit avoir des tests automatisés et des critères de recette documentés.
- Les contrats API proposés ci-dessous sont indicatifs : confirmer les conventions et modèles existants avant de les figer.

## 3. Périmètre fonctionnel cible

### 3.1 Dashboard

**But :** donner une vue opérationnelle, pas seulement des compteurs.

Indicateurs initiaux :
- demandes reçues sur une période ;
- demandes non lues ;
- demandes sans prochaine action ;
- prospects par étape du pipeline ;
- prospects qualifiés ;
- notifications email en échec/en attente ;
- articles publiés et brouillons.

Indicateurs ultérieurs, uniquement si la collecte existe :
- taux de conversion avec définition documentée du numérateur, dénominateur et fenêtre temporelle ;
- demandes par service, canal et budget ;
- trafic et conversions GA4, après vérification de l'installation, du consentement et de la qualité des événements.

**Critères d'acceptation**
- chaque KPI affiche sa période, sa source et sa règle de calcul ;
- états loading, empty, error et retry sont disponibles ;
- filtres temporels cohérents et fuseau horaire documenté ;
- les résultats correspondent aux requêtes de référence testées ;
- aucun chiffre n'est affiché si sa source n'est pas disponible.

### 3.2 CRM & Leads — évolution de Submissions

**Pipeline proposé**
`Nouveau → Contacté → Qualifié → Proposition envoyée → Négociation → Gagné / Perdu`

Le statut de lecture (`read/unread`) doit rester distinct du statut commercial. La suppression définitive ne doit pas être utilisée comme méthode normale d'archivage.

**Fonctions**
- recherche par nom, email, téléphone et entreprise ;
- filtres par statut de lecture, étape commerciale, service, budget, période et responsable ;
- tri et pagination côté serveur ;
- fiche prospect avec coordonnées et demande originale ;
- notes internes horodatées et attribuées à leur auteur ;
- responsable assigné ;
- prochaine action et date de relance ;
- historique chronologique des changements et actions ;
- archivage/restauration avec contrôle d'accès ;
- export CSV limité aux champs autorisés, avec journalisation et protection contre l'injection de formules CSV.

**Modèle logique indicatif**
- `contact_submissions` : conserver les données de demande originales et leur compatibilité ;
- `lead_metadata` : statut commercial, responsable, date de relance, archive et timestamps ;
- `lead_notes` : notes privées, auteur, date ;
- `lead_activities` : événements métier append-only (création, changement de statut, assignation, relance, archivage, export).

Ne pas dupliquer les coordonnées du formulaire dans plusieurs collections sans nécessité. Vérifier d'abord la structure réelle et les index MongoDB.

**Contrats API indicatifs**
- `GET /api/admin/leads?status=&stage=&service=&q=&from=&to=&page=&page_size=&sort=`
- `GET /api/admin/leads/{id}`
- `PATCH /api/admin/leads/{id}` pour les champs modifiables explicitement autorisés
- `POST /api/admin/leads/{id}/notes`
- `GET /api/admin/leads/{id}/activities`
- `POST /api/admin/leads/{id}/archive` et `POST /api/admin/leads/{id}/restore`
- `GET /api/admin/leads/export.csv` avec filtres autorisés et audit.

**Critères d'acceptation**
- pagination stable, sans omission ni doublon entre pages lorsque de nouvelles demandes arrivent ;
- validation serveur des statuts, identifiants et longueurs de champs ;
- notes et activités privées, jamais exposées aux routes publiques ;
- tests d'accès anonyme/interdit/administrateur ;
- tests de recherche, filtres combinés, tri, pagination, export et injection CSV ;
- archivage réversible et non destructif ;
- aucune modification de la demande originale lors d'une mise à jour CRM.

### 3.3 Journal — gestion éditoriale

**Correction P1 immédiate :** dissocier la lecture publique des articles et la lecture administrative. La route publique ne doit retourner que les contenus publiés ; une route admin authentifiée doit permettre de retrouver tous les contenus, y compris les brouillons.

**Fonctions**
- filtres par statut : brouillon, programmé, publié, archivé si retenu ;
- dates de création, modification et publication ;
- prévisualisation fidèle avant publication ;
- éditeur structuré compatible avec le modèle de contenu existant ;
- insertion d'images via une source média documentée ;
- catégories/tags si le modèle éditorial les justifie ;
- SEO title/description, slug et validation des champs ;
- programmation avec fuseau horaire explicite ;
- auteur et historique de révision si le modèle de publication le permet.

**Contrats API indicatifs**
- route publique existante `GET /blog` : contenus publiés uniquement ;
- `GET /api/admin/blog` : liste complète, filtrable et paginée ;
- `GET /api/admin/blog/{id}` ;
- `POST /api/admin/blog`, `PATCH /api/admin/blog/{id}` ;
- action explicite de publication/dépublication ou validation stricte du champ de statut.

**Critères d'acceptation**
- un brouillon reste visible après sauvegarde, rafraîchissement et reconnexion ;
- un visiteur non authentifié ne peut jamais récupérer un brouillon ;
- les transitions de statut sont validées côté serveur ;
- la prévisualisation ne publie pas le contenu ;
- les dates programmées sont testées autour des changements de jour et du fuseau choisi ;
- tests de non-régression sur les articles publiés, slugs, SEO et routes publiques.

### 3.4 Portfolio — source de vérité

L'audit a relevé un possible conflit entre les écritures administratives FastAPI/MongoDB et la lecture publique prioritaire depuis Sanity. La cible proposée est **Sanity comme source canonique du contenu Portfolio**, sous réserve de confirmer la configuration effective du site public et les capacités d'accès du Studio/API.

**Étapes obligatoires avant toute modification**
1. tracer précisément la lecture du Portfolio public (Sanity, fallback API, ordre de priorité) ;
2. tracer toutes les opérations Admin actuelles et les collections Mongo concernées ;
3. inventorier les documents Sanity et enregistrements Mongo sans les modifier ;
4. comparer les identifiants, slugs, médias, galeries, catégories et champs ;
5. produire une matrice de correspondance et relever les divergences ;
6. définir stratégie de synchronisation ou migration, sauvegarde et rollback ;
7. obtenir approbation avant toute écriture/migration.

**Décision interdite à ce stade :** supprimer MongoDB, copier automatiquement les données ou modifier des documents Sanity en production.

**Critères d'acceptation**
- une seule source canonique explicitement documentée ;
- création/modification/publication depuis Admin visible sur le site public après le flux de publication attendu ;
- pas de perte des champs existants, galeries, références média, SEO ou slugs ;
- tests de lecture, écriture, permissions, erreurs réseau et rollback ;
- aucune donnée historique supprimée avant validation formelle.

### 3.5 Notifications email

Le statut technique d'envoi doit être distinct du statut commercial du lead.

**Fonctions**
- afficher `pending/sent/failed`, date et nombre de tentatives ;
- rendre visible une erreur exploitable sans révéler de secret ni données sensibles ;
- action de retry réservée aux administrateurs autorisés ;
- historique des tentatives et résultat ;
- clé d'idempotence / mécanisme anti-doublon ;
- backoff et limite de tentatives pour éviter les boucles ;
- corrélation par identifiant de notification.

**Contrat indicatif**
- `GET /api/admin/leads/{id}/notifications`
- `POST /api/admin/notifications/{notification_id}/retry`

**Critères d'acceptation**
- retry impossible si une tentative identique est déjà en cours ;
- un même événement métier ne génère pas plusieurs notifications réussies involontaires ;
- erreurs fournisseur, timeouts et réponses ambiguës sont testés ;
- la clé API Resend et les données sensibles ne sont jamais exposées au frontend ;
- les tentatives sont traçables et leur statut est cohérent.

### 3.6 Media Library

À construire après stabilisation du Journal et décision de source canonique Portfolio.

Fonctions :
- bibliothèque de médias avec recherche, filtres et prévisualisation ;
- métadonnées : type, dimensions, taille, format, texte alternatif, légende, crédit ;
- validation MIME réelle, taille maximale et limites de dimensions ;
- noms d'objets non prédictibles et contrôle d'accès ;
- optimisation/dérivés sans écraser les originaux ;
- suppression uniquement si le média n'est référencé nulle part, avec confirmation et audit ;
- intégration Sanity pour les médias Portfolio si Sanity est confirmé comme source canonique.

**Critères d'acceptation**
- contrôle de type de fichier côté serveur, pas uniquement extension ;
- protection contre fichiers malformés et upload surdimensionné ;
- alt text requis ou justification pour les images informatives ;
- références existantes préservées ;
- tests d'accès, upload, erreurs, dérivés et suppression protégée.

### 3.7 Analytics & Business Intelligence

Distinguer les métriques opérationnelles internes des données de trafic externes.

**Phase initiale**
- agrégats CRM calculés côté serveur ;
- définition versionnée des KPI ;
- période, fuseau, fraîcheur et source affichés.

**Phase ultérieure**
- vérifier la propriété GA4 et les événements existants ;
- cartographier CTA, contact, WhatsApp et conversions ;
- vérifier consentement et règles de confidentialité avant d'activer de nouveaux événements ;
- ne jamais confondre événements, utilisateurs et prospects uniques.

**Critères d'acceptation**
- tests unitaires sur les formules et cas limites ;
- rapprochement avec les enregistrements de référence ;
- aucune donnée de trafic simulée ;
- gestion explicite des données manquantes et délais de collecte.

### 3.8 Sécurité, accès et audit

Renforcer l'authentification existante sans remplacement global non justifié.

Axes d'étude :
- évaluer le risque XSS lié au stockage du jeton d'accès dans `localStorage` ;
- comparer cookie HttpOnly/Secure/SameSite, stratégie CSRF et contraintes CORS ;
- MFA/TOTP ou méthode équivalente ;
- liste des sessions actives, révocation individuelle et globale ;
- journal d'activité administrateur append-only ;
- rôles et permissions minimales ;
- alertes sur échecs répétés et événements sensibles ;
- limitation de débit et validation serveur de chaque mutation.

**Avant changement d'authentification :** threat model, tests de compatibilité, scénarios d'expiration/refresh/rotation/révocation, tests CSRF/XSS, plan de rollback et approbation explicite.

**Critères d'acceptation**
- chaque endpoint sensible refuse l'accès anonyme et les rôles insuffisants ;
- les événements d'audit ne contiennent ni token, ni mot de passe, ni secret ;
- les sessions révoquées ne peuvent plus être renouvelées ;
- tests de rotation, expiration, réutilisation et révocation ;
- MFA testé sur récupération/perte du second facteur ;
- les permissions sont appliquées côté backend.

### 3.9 Internationalisation FR/EN

- extraire les chaînes UI dans des ressources de traduction ;
- conserver les formats date/nombre et le fuseau ;
- traduire les états, erreurs, validations et emails système ;
- ne pas traduire les données saisies par les prospects ;
- tester les libellés longs et les layouts mobiles.

**Critères d'acceptation :** aucune chaîne d'interface visible oubliée dans les parcours critiques, changement de langue sans perte d'état et tests FR/EN.

## 4. Architecture logique cible

- **Frontend Admin :** pages et composants par domaine, état serveur centralisé, composants réutilisables pour loading/error/empty/retry, validation de formulaires et contrôle d'accessibilité.
- **API FastAPI :** routes `/api/admin/*` séparées des routes publiques, schémas de validation, dépendances d'autorisation, pagination et services métier.
- **Données CRM :** conserver le document de soumission original ; ajouter les métadonnées métier et l'activité dans des structures clairement séparées si l'inspection confirme MongoDB comme stockage actuel.
- **Contenus :** Sanity canonique pour le Portfolio après vérification ; Journal selon sa source réelle existante, sans introduire une seconde source concurrente.
- **Médias :** stockage et CMS alignés sur la source canonique, pas de troisième référentiel sans décision architecturale.
- **Observabilité :** logs structurés, correlation IDs, métriques et audit trail sans PII superflue ni secret.

## 5. Plan d'exécution — une seule priorité active

| Ordre | Lot | Priorité | Dépendances / sortie |
|---|---|---|---|
| 0 | Discovery technique ciblée + baseline de tests | Gate | Confirmer routes, schémas, collections, source Portfolio, CI et environnement isolé |
| 1 | Journal : endpoint admin pour tous les statuts + tests | P1 | Brouillons récupérables ; public toujours publié uniquement |
| 2 | Portfolio : preuve de source canonique et plan de convergence | P1 | Architecture approuvée ; aucun transfert de données dans ce lot |
| 3 | Submissions : états UX, pagination, recherche, filtres | P1 | API paginée, erreurs explicites, tests de volume |
| 4 | Statut email + retry idempotent | P1 | Historique et anti-doublon validés |
| 5 | CRM : pipeline, notes, assignation, relances, activités | P2 | Schéma approuvé, migration additive et tests d'accès |
| 6 | Journal : preview, SEO, programmation et révisions | P2 | Flux éditorial complet |
| 7 | Media Library | P2 | Source de stockage/canonicalité validée |
| 8 | Analytics opérationnelles puis GA4 | P2 | KPI définis, données réelles et consentement vérifié |
| 9 | Sécurité : MFA, sessions, audit log, rôles | P2 | Threat model et tests de sécurité |
| 10 | Internationalisation FR/EN | P3 | Couverture UI et recette bilingue |

Le lot 0 n'est pas un prétexte pour lancer plusieurs chantiers : il sert uniquement à confirmer les contrats et à rendre le premier lot sûr. Une fois le lot 1 engagé, aucun lot parallèle ne doit devenir priorité active.

## 6. Définition of Done pour chaque lot

Une PR n'est recevable que si elle contient :
- périmètre limité et justification ;
- liste des fichiers et résumé du diff ;
- tests unitaires/intégration et commandes exactes ;
- tests de sécurité et de permissions pertinents ;
- résultats CI sur le SHA exact ;
- preuve Preview et recette adaptée lorsque disponible ;
- captures pour les changements UI, sans données clients réelles ;
- impact données/migration explicitement documenté ;
- risques, limites et procédure de rollback ;
- aucune régression des routes publiques ;
- PR maintenue Draft jusqu'à validation des gates convenues.

**Bloquants automatiques :** secrets exposés, tests rouges, source de vérité ambiguë, migration destructive, endpoint admin public, données clients de production utilisées en test, ou validation effectuée sur un SHA différent du HEAD proposé.

## 7. Séquence immédiate proposée

**Prochaine tâche unique : Lot 0 — discovery du Journal et des soumissions, sans écriture.**

1. relever les routes FastAPI réelles et leur dépendance d'authentification ;
2. examiner les modèles Pydantic et les requêtes Mongo associées ;
3. tracer le frontend AdminBlog et les tests existants ;
4. déterminer le contrat public `GET /blog` et les comportements de cache ;
5. vérifier les tests isolés disponibles et définir les fixtures sans données réelles ;
6. rédiger le contrat précis du lot 1 et les cas de tests avant tout changement de code.

**Sortie attendue :** mini-ADR validée pour le Journal, matrice de tests, liste exacte des fichiers à modifier et plan de PR Draft. Aucun changement de backend, base de données, authentification ou production dans cette étape de discovery.

## 8. État et limites de preuve

Ce cahier des charges traduit les constats du précédent audit en exigences vérifiables. Il ne prouve pas à lui seul que chaque comportement a été reproduit en production. La validation interactive authentifiée, les données réelles, la configuration complète des services et la recette navigateur restent des gates distinctes.

**Aucun changement applicatif, aucune migration, aucune modification d'authentification, aucun merge et aucun déploiement Production ne sont inclus dans ce document.**
