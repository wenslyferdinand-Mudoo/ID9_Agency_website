# ID9_Admin Dashboard — plan d'amélioration et de mise à jour

Date : 28 novembre 2026  
Branche : `feat/admin-dashboard-reliability-2026-11-28`  
Base : `a7e6c078a64a4dd577639a1fba9e5eb20b415779`

## Objectif

Transformer l'écran Overview en tableau de bord fiable : indicateurs calculés côté serveur, accès administrateur obligatoire, erreurs visibles, actualisation explicite et provenance des données affichée. Aucun chiffre ne doit être présenté comme une mesure du site public si sa source ne le garantit pas.

## Diagnostic confirmé

- `AdminOverview.jsx` récupérait `/portfolio`, `/blog` et `/contact` en parallèle depuis le navigateur.
- Le endpoint `/contact` retourne au maximum 500 éléments : les compteurs étaient donc incomplets au-delà de cette limite.
- `/blog` est une route publique limitée aux articles publiés : aucun compteur de brouillons fiable.
- `/portfolio` lit les enregistrements MongoDB historiques, alors que le site public privilégie Sanity : ce nombre ne représente pas nécessairement le portfolio publié public.
- Les erreurs étaient silencieusement ignorées et les zéros initiaux pouvaient être confondus avec des données réellement nulles.

## Plan d'exécution

### Lot 1 — Source de données fiable (implémenté dans cette branche)
1. Ajouter `GET /api/admin/overview`, protégé par `get_current_admin`.
2. Calculer les métriques avec `count_documents` côté MongoDB, sans charger des listes limitées.
3. Retourner les compteurs Portfolio API, articles publiés, brouillons, demandes, demandes non lues et notifications email échouées.
4. Ajouter un horodatage UTC de génération.
5. Ne renvoyer aucun document, email, contenu de message, token ou donnée personnelle.

### Lot 2 — Interface Dashboard (implémenté dans cette branche)
1. Remplacer les trois requêtes navigateur par une seule requête administrative.
2. Ajouter des états distincts loading, error, retry et loaded.
3. Ajouter un bouton d'actualisation manuelle.
4. Présenter six indicateurs navigables.
5. Afficher l'heure de dernière actualisation.
6. Expliquer clairement que le compteur Portfolio est celui des enregistrements API MongoDB historiques, et non le nombre de projets publiés dans Sanity.
7. Ne jamais afficher zéro lorsqu'une requête a échoué.

### Lot 3 — Qualification (à exécuter en CI / Preview)
1. Tester l'accès anonyme (401) et le rôle non-admin (403).
2. Tester les comptages exacts, y compris au-delà de la limite historique de 500 demandes.
3. Tester la séparation articles publiés / brouillons et les échecs email.
4. Exécuter les tests backend, tests frontend et build de production.
5. Vérifier le Dashboard avec une session administrateur dans le Preview.
6. Vérifier les vues mobile, tablette et desktop.

## Contrat API

`GET /api/admin/overview` retourne uniquement des agrégats :
- `portfolio_api_records`
- `journal_published`
- `journal_drafts`
- `submissions_total`
- `submissions_unread`
- `email_notifications_failed`
- `generated_at`

Toutes les valeurs de compteurs sont des entiers non négatifs. Les compteurs Portfolio décrivent la collection MongoDB historique. Les projets Sanity ne sont pas inclus tant que la source canonique du Portfolio n'a pas été unifiée.

## Critères d'acceptation

- Route protégée par le contrôle administrateur existant.
- Agrégats calculés en base sans pagination artificielle ni chargement des documents.
- Pas de données personnelles dans la réponse.
- L'interface différencie chargement, erreur et données valides.
- Erreur réseau/API visible avec possibilité de réessayer.
- Les nombres reflètent les collections complètes.
- Aucun changement de données, de secrets, d'authentification, de Render, de MongoDB Atlas ou de Sanity.
- CI verte et recette manuelle Preview avant sortie de Draft ou merge.

## Hors périmètre de ce lot

- CRM/pipeline commercial, notes, assignations et relances.
- Analytics de trafic GA4 et conversions.
- Graphiques temporels et comparaisons de périodes.
- Media Library, Activity Log, Team & Access.
- Migration Portfolio MongoDB vers Sanity.
- Déploiement Production et fusion.

## Risques et dépendances

- Le compteur Portfolio ne peut pas être présenté comme le nombre de projets publics tant que MongoDB et Sanity restent deux sources distinctes.
- Les brouillons sont comptés uniquement lorsque `published: false`; les documents historiques sans ce champ ne sont pas classés automatiquement comme brouillons.
- La disponibilité de l'endpoint dépend de l'accès backend et de MongoDB. L'interface affiche l'échec plutôt que des zéros de substitution.
- La qualification finale nécessite une recette authentifiée sur le Preview.

## Statut

- Plan : établi.
- Lot 1 API : implémenté, tests à exécuter.
- Lot 2 UI : implémenté, tests/build à exécuter.
- Lot 3 : en attente de CI et recette Preview.
- Merge / Production : non autorisés dans ce lot.


## Lot 4 — Dashboard discoverability and operational focus (en cours)
Objectif : rendre les fonctions déjà présentes immédiatement visibles sans inventer de capacités backend.

1. Ajouter une zone « Needs your attention » alimentée exclusivement par les agrégats existants : demandes non lues, brouillons Journal et notifications email en échec.
2. Ajouter une zone « Manage your studio » avec des raccourcis descriptifs vers les trois modules actuellement présents : Portfolio, Journal et Submissions.
3. Afficher explicitement les limites : aucune action de relance automatique email, aucun journal de livraison ni analytics de trafic dans cette version.
4. Conserver la hiérarchie visuelle sombre, l'accent orange, les cartes arrondies et la navigation mobile à quatre entrées observés dans la capture de référence mobile fournie le 28 novembre 2026.
5. Vérifier l'accessibilité clavier, les états loading/error et la mise en page mobile/tablette/desktop.

### Critères de validation du Lot 4
- Les raccourcis ne pointent que vers des routes existantes.
- Aucun nouveau endpoint ni accès aux données personnelles n'est ajouté.
- Les indicateurs de suivi ne prétendent pas offrir des actions inexistantes.
- Les sections restent lisibles à 360 px de largeur et au-delà.
- Tests frontend, build, Preview READY et recette UI restent obligatoires.

### Hors périmètre explicite
CRM/pipeline commercial, gestion d'équipe et rôles, paramètres du compte, audit log, centre de notifications, analytics GA4, automatisation email et bibliothèque média. Ces modules nécessitent un lot de conception et des contrats backend dédiés avant toute implémentation.


## Lot 5 — CRM & Leads : premier module commercial (en cours)
Objectif : transformer les demandes existantes du formulaire public en pipeline commercial simple, sans créer une seconde base de contacts.

### Périmètre livré dans la branche
- Route admin protégée `/admin/crm`.
- Réutilisation des soumissions existantes comme enregistrements Lead.
- Cinq étapes explicites : New, Qualified, Proposal, Won, Lost.
- Recherche locale par nom, email, service et budget.
- Filtres par étape et compteurs par étape.
- Mise à jour de l'étape via endpoint protégé; seules les métadonnées de pipeline sont modifiées.
- Les enregistrements historiques sans `lead_status` sont présentés comme `new` par défaut.
- La navigation mobile conserve une grille responsive; le nouvel item s'ajoute sans imposer une barre horizontale.
- Aucun endpoint public, aucune donnée existante supprimée, aucune modification des messages ou coordonnées des prospects.

### Sécurité et limites
- L'endpoint refuse les utilisateurs anonymes/non-admin via `get_current_admin`.
- Les valeurs de statut sont strictement limitées à `new | qualified | proposal | won | lost`.
- Les réponses de mutation ne renvoient pas le message ou les coordonnées du prospect.
- Pas encore de notes, propriétaire, historique d'interactions, fiches client distinctes, tâches, devis, factures ou prévisions de revenus.
- La page CRM lit la liste existante `GET /api/contact`; le volume actuel est borné par l'endpoint historique à 500 enregistrements. Pagination serveur à concevoir avant croissance.

### Validation obligatoire
- Tests HTTP : accès admin, transition valide, statut invalide, lead inexistant.
- Tests frontend/build.
- Vérification responsive sur Preview READY, incluant capture mobile.
- Vérifier la compatibilité des anciens documents MongoDB sans champ `lead_status`.
- Ne pas fusionner ni déployer sans approbation explicite.

## Lot 6 — Client Management (prochaine étape, non implémentée)
- Définir la conversion explicite d'un lead gagné en client.
- Définir identité client et déduplication avant toute création.
- Lier projets, contacts et notes à un client sans copier les données personnelles inutilement.
- Ajouter permissions, rétention et journal d'audit.
- Ne pas créer ce module avant validation du modèle CRM et de ses tests.


## Lot 7 — Client Directory (implémenté, validation en cours)
Objectif : rendre les opportunités gagnées visibles dans un espace Clients, sans introduire prématurément une nouvelle collection ni dupliquer les données personnelles.

### Périmètre
- Route protégée `/admin/clients`, intégrée à la navigation et au Dashboard.
- Réutilisation de `GET /api/contact` et filtrage strict des seuls enregistrements `lead_status = won`.
- Recherche par nom, email ou service.
- Indicateurs « Won opportunities » et « Visible results ».
- Lien vers la soumission d'origine pour consulter le dossier complet.
- Sélecteur métier isolé et couvert par tests unitaires.

### Limite de domaine explicite
Ce module est un répertoire provisoire des opportunités gagnées, pas encore un référentiel Client canonique. Il ne crée aucune fiche distincte, ne permet pas de gérer contrats, factures, interlocuteurs, notes, projets ou valeur client. Les anciennes soumissions sans statut CRM ne sont jamais assimilées à des clients.

### Dépendances et risques
- Le endpoint source ne retourne actuellement que 500 soumissions maximum.
- Le modèle Client canonique doit définir déduplication, conversion explicite, identifiant stable et règles de rétention avant toute persistance dédiée.
- La route ne doit pas être considérée comme un système de gestion client complet.

### Validation obligatoire
- Tests unitaires du filtre : uniquement Won, recherche insensible à la casse et entrée invalide.
- CI complète et Preview READY sur le SHA exact.
- Recette authentifiée et responsive sur mobile, tablette et desktop.
- Aucun merge ni déploiement Production sans approbation.

## Lot 8 — Activity Log (prochaine étape, non implémentée)
- Définir une taxonomie d'événements et un schéma append-only.
- Journaliser uniquement les actions administratives métier nécessaires, sans contenu de messages, emails personnels, mots de passe, tokens ni secrets.
- Assurer la cohérence d'écriture : une action métier ne doit pas être déclarée réussie si son événement d'audit obligatoire n'a pas été persisté.
- Ajouter endpoint de lecture protégé, pagination serveur et filtres temporels.
- Prévoir rétention, intégrité, permissions et tests d'échec de persistance avant activation.


## Lot 8 — Activity Log (implémentation initiale, validation en cours)

### Backend
- Collection dédiée `admin_activity`, créée à l'écriture par MongoDB si absente.
- Événements minimisés : identifiant admin, action, type/ID de l'entité, métadonnées de transition et horodatage.
- Aucune adresse email, aucun message de prospect, aucun token ou secret n'est copié dans les événements.
- Journalisation des transitions CRM et des soumissions marquées comme lues.
- Endpoint `GET /api/admin/activity` protégé, filtrable par action et paginé.
- Taille de page bornée à 100 événements.
- Échec de persistance de l'événement : l'API ne confirme pas le succès métier et renvoie 503.

### Frontend
- Route protégée `/admin/activity`.
- Navigation et raccourci Dashboard.
- Filtres par type d'action, pagination, états loading/error/empty et actualisation.
- Affichage des transitions de statut, identifiants d'entité et horodatage.

### Limites et risques non masqués
- Couverture partielle : les transitions CRM et le marquage lu sont enregistrés; les autres actions administratives ne le sont pas encore.
- L'écriture métier et l'écriture d'audit ne sont pas dans une transaction MongoDB commune. Si l'audit échoue après une mutation métier, l'état métier peut déjà avoir changé alors que l'API renvoie 503. La réponse demande de vérifier l'historique avant toute répétition. Une transaction/outbox durable est à concevoir avant de revendiquer une atomicité complète.
- Append-only au niveau applicatif uniquement : aucune politique MongoDB de refus d'update/delete, rétention ou preuve cryptographique d'intégrité n'est encore configurée.
- Aucun historique d'authentification ni de suppression de données n'est inclus dans ce lot.

### Validation requise
- Tests HTTP : anonymes 401, pagination et filtres, transition CRM auditée, absence de PII, erreur d'écriture audit.
- Tests frontend/build, Preview READY sur SHA exact et recette manuelle mobile/tablette/desktop.
- Aucune donnée existante n'est migrée ou supprimée.

## Lot 9 — Notifications Center (prochaine séquence, non implémentée)
- Construire un centre d'alertes à partir des sources déjà fiables : soumissions non lues, brouillons Journal, échecs de notification email et événements CRM récents.
- Distinguer alertes calculées à la volée des notifications persistées; ne pas inventer de statut lu/archivé pour une alerte sans modèle dédié.
- Liens profonds vers les pages administratives existantes.
- Aucun envoi de notification externe, aucune relance email automatique et aucune modification de configuration Resend dans cette phase.
- Définir pagination, priorité, déduplication, rétention et permissions avant toute persistance.
