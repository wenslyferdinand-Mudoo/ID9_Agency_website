# ID9_Admin — Lot 0 Discovery technique (Journal & Submissions)

- **Date :** 28 novembre 2026
- **Périmètre :** inspection statique du code de `main`, routes FastAPI, schémas Pydantic, pages Admin et tests existants.
- **Référence contrôlée :** `main` = `076fda96a4691b0ff05259aa5183d9de6ccc7453`.
- **Statut :** discovery documentaire terminée ; aucune implémentation dans ce lot.
- **Liens de référence :** [server.py](../backend/server.py), [AdminBlog.jsx](../frontend/src/pages/admin/AdminBlog.jsx), [AdminContacts.jsx](../frontend/src/pages/admin/AdminContacts.jsx), [test_blog_visibility_unit.py](../backend/tests/test_blog_visibility_unit.py), [test_auth_session_http.py](../backend/tests/test_auth_session_http.py).

## 1. Résumé exécutif

Le code confirme le défaut de gestion des brouillons du Journal et le plafond de 500 demandes dans Submissions. La découverte précise également trois problèmes de contrat qui doivent être pris en compte avant le premier correctif :

1. **Le Journal mélange route publique et consommation administrative.** La page Admin appelle `GET /api/blog`, qui ne renvoie que les articles publiés. Les brouillons sauvegardés ne sont donc pas récupérables dans la liste Admin après rechargement.
2. **Les métadonnées de livraison email sont partiellement persistées mais insuffisamment exposées.** Le modèle de réponse `Contact` ne déclare que `email_status`, pas `email_sent_at` ni `email_error`. Les champs supplémentaires stockés en Mongo ne sont donc pas renvoyés par les routes ayant ce response model. Le frontend n'affiche même pas `email_status`.
3. **Le test d'intégration contact est en décalage avec le contrat HTTP actuel.** Le backend renvoie `201` à la création réussie (ou `202` si le brief est enregistré mais que l'email échoue), alors que le test CRUD distant attend `200`. Ce test doit être corrigé avant d'être utilisé comme preuve de validation.

Le socle de tests unitaires existant est réutilisable : il utilise des mocks/in-memory fakes pour éviter MongoDB/Atlas/Render. Le Lot 1 peut donc être développé et validé sans données de production.

## 2. Journal — cartographie des routes

| Méthode | Route | Accès constaté | Comportement |
|---|---|---|---|
| GET | `/api/blog` | Public | Filtre toujours `published: true`, filtre facultatif par catégorie, tri `created_at DESC`, limite 200 |
| GET | `/api/blog/{slug}` | Public | Recherche par slug avec `published: true`, 404 sinon |
| POST | `/api/blog` | Admin via `get_current_admin` | Création avec `BlogCreate` |
| PUT | `/api/blog/{item_id}` | Admin via `get_current_admin` | Remplacement des champs éditoriaux par `BlogCreate` |
| DELETE | `/api/blog/{item_id}` | Admin via `get_current_admin` | Suppression définitive |

Toutes ces routes sont déclarées sous le routeur `/api`.

### Défaut confirmé

- `AdminBlog.jsx` exécute `api.get("/blog")` pour charger sa liste.
- La route renvoie uniquement les posts publiés.
- Le formulaire autorise `published: false`.
- Après sauvegarde d'un brouillon, la page recharge la liste publique ; le brouillon n'y figure pas.
- La modification reste possible seulement si l'identifiant du brouillon est connu et que l'interface ouvre directement la ressource, mais aucun parcours de récupération de cet identifiant n'est proposé par la liste actuelle.

### Contrat et modèle actuels

`BlogCreate` définit : title, category, excerpt, content, cover_image, author, read_time, published et featured. `published` vaut actuellement `True` par défaut côté backend et dans le formulaire `EMPTY` côté frontend.

Le endpoint PUT exige un objet `BlogCreate` complet ; ce n'est pas un PATCH partiel. Le premier lot ne doit pas changer cette sémantique sans nécessité démontrée.

### Tests existants et lacunes

- `test_blog_visibility_unit.py` couvre le détail public : un brouillon/inexistant doit retourner 404, et un article publié doit être retourné.
- Il ne teste pas la liste publique `GET /blog`.
- Il ne teste pas l'existence d'une liste administrative incluant les brouillons.
- `test_id9_backend.py` couvre la liste publique et un CRUD admin sur un article publié, mais pas le cycle de vie brouillon → édition → publication.
- `test_auth_session_http.py` fournit un TestClient avec collections in-memory et vérifie déjà le refus des routes Admin anonymes ; son fake DB peut être étendu pour tester le nouvel endpoint sans service externe.

### Décision technique proposée pour Lot 1

Ajouter une route dédiée, par exemple `GET /api/admin/blog`, protégée par `Depends(get_current_admin)`, avec :
- liste de tous les statuts ;
- filtres `published` et `category` ;
- tri stable par `created_at DESC`, puis identifiant ;
- pagination explicite `page/page_size` ou `limit/offset`, avec plafond serveur ;
- réponse documentée (items + total + page + page_size).

La route publique `GET /api/blog` et le détail public restent strictement publiés uniquement. L'interface AdminBlog doit basculer sur la route administrative. Le nouveau contrat doit préserver les réponses existantes des routes publiques.

**Décision produit à confirmer avant implémentation :** les nouveaux articles doivent-ils être créés en brouillon par défaut ? La sécurité éditoriale recommande un défaut `published=false` et une action explicite de publication, mais cela modifie le comportement actuel ; il ne faut pas changer ce défaut sans décision claire et tests de compatibilité.

## 3. Submissions — cartographie des routes

| Méthode | Route | Accès constaté | Comportement |
|---|---|---|---|
| POST | `/api/contact` | Public + rate limit | Valide, persiste le brief, tente la notification email, renvoie 201 ou 202 |
| GET | `/api/contact` | Admin via `get_current_admin` | Trie par `created_at DESC`, puis `to_list(500)` |
| PATCH | `/api/contact/{contact_id}/read` | Admin | Passe `read=true` uniquement |
| DELETE | `/api/contact/{contact_id}` | Admin | Supprime définitivement le document |

### Modèle de données observé

`ContactCreate` valide name, email, whatsapp, budget, service, deadline et message avec limites de longueur et normalisation des espaces.

Le document persisté contient :
- `id`, les champs du formulaire ;
- `created_at` (ISO UTC) ;
- `read` ;
- `email_status` ;
- selon le résultat email, `email_sent_at` ou `email_error`.

Le modèle de réponse `Contact` expose `email_status`, mais ne déclare pas `email_sent_at` et `email_error`. Avec le comportement Pydantic actuel, les champs supplémentaires ne sont pas inclus dans la réponse typée. Ne jamais exposer un détail interne brut d'erreur fournisseur ; concevoir un code d'erreur public contrôlé et des logs privés expurgés.

### Limites confirmées

- Maximum de 500 documents par requête, sans pagination ni filtres serveur.
- Aucun index de collection `contacts` n'est créé dans `on_startup` ; seuls les index users, portfolio, blog, rate_limits et auth_sessions sont établis dans le code examiné.
- `AdminContacts.jsx` charge tous les éléments avec `GET /contact`.
- La page ne gère pas explicitement loading, error, retry ou état de mutation.
- Le frontend ne rend pas `email_status`.
- Aucun endpoint de retry email ni historique de tentatives n'a été trouvé dans les routes examinées.
- La suppression est définitive ; aucun archivage/restauration n'est disponible.
- Le statut `read` ne peut être passé que de false à true via l'endpoint existant.

### Notifications : comportement précis

Le backend persiste le brief avant d'appeler Resend dans un thread. Si l'envoi échoue, il marque `email_status=failed`, ajoute un marqueur interne `email_error=notification_delivery_failed` et renvoie HTTP 202 pour indiquer que le brief a été accepté/enregistré. Si l'envoi réussit, il marque `sent` et enregistre `email_sent_at`.

Cas de cohérence à traiter ultérieurement : si l'envoi réussit mais que l'update Mongo du statut échoue, le backend journalise l'incident et renvoie le modèle local avec `sent`, tandis que le document persistant peut rester `pending`. Un mécanisme d'état réconciliable ou de journal d'envoi devra traiter ce cas avant d'ajouter un retry manuel.

### Tests existants et lacunes

- `test_api_security_controls_unit.py` vérifie persistance avant envoi, statut sent, échec email avec HTTP 202, et conservation du brief.
- `test_id9_backend.py` couvre l'accès admin à la liste, la lecture et la suppression, mais son scénario de création attend HTTP 200 alors que la route actuelle déclare 201 et peut renvoyer 202.
- Le test d'intégration distant exige `ID9_TEST_ALLOW_REMOTE=true` et `ID9_TEST_ALLOW_MUTATIONS=true` pour les mutations. Ces variables ne doivent être activées que sur une base jetable explicitement isolée. Aucun test distant ou test de mutation n'a été exécuté dans cette discovery.
- Les tests unitaires utilisent des mocks et n'exigent pas d'accès à Atlas.

### Décision technique proposée pour les prochains lots Submissions

Le premier sous-lot Submissions devra être strictement limité à :
1. contrat de pagination serveur avec total et limites bornées ;
2. filtres exacts et validés (read, service, budget, date) ;
3. tri stable ;
4. index Mongo adaptés après examen du volume et des formes de requête ;
5. états UI loading/error/empty/retry et feedback des mutations ;
6. conservation de la route legacy pendant une transition compatible, si d'autres consommateurs existent.

Ne pas introduire tout de suite pipeline CRM, notes, assignation, archivage ou retry email dans ce sous-lot. Ils doivent avoir leurs propres modèles, autorisations et tests.

## 4. Authentification et frontière de sécurité

- `get_current_admin` valide le JWT, vérifie le type access, l'existence de la session non révoquée/non expirée, puis le rôle `admin`.
- Les routes de mutation Blog et les routes de lecture/mutation Contacts examinées utilisent cette dépendance.
- Les routes publiques blog et création contact restent publiques par conception.
- Les tests HTTP auth possèdent un faux stockage en mémoire et couvrent le refus anonyme et le rôle insuffisant pour des routes admin existantes.

Pour le nouvel endpoint Blog Admin, tests obligatoires :
- anonyme → 401 ;
- utilisateur authentifié sans rôle admin → 403 ;
- administrateur → 200 et brouillons inclus ;
- visiteur public via `GET /api/blog` → aucun brouillon ;
- détail public d'un brouillon → 404.

Aucun changement au mécanisme d'authentification n'est requis pour le Lot 1.

## 5. Plan de tests du Lot 1 — Journal

Tests backend à ajouter dans `backend/tests/test_blog_visibility_unit.py` ou un fichier dédié :
1. la liste publique exclut toujours les brouillons ;
2. la route Admin inclut publiés et brouillons ;
3. la route Admin exige le rôle admin ;
4. filtre `published=true/false` ;
5. filtre catégorie combiné au statut ;
6. pagination : page vide, première page, dernière page, limites min/max ;
7. ordre stable en cas de dates identiques ;
8. aucun champ Mongo interne `_id` dans la réponse ;
9. aucun changement du comportement de `GET /blog/{slug}` ;
10. test HTTP TestClient avec fake DB, sans démarrer le lifespan Mongo réel.

Tests frontend à ajouter :
1. AdminBlog appelle la route admin et rend brouillons + publiés ;
2. filtre de statut et état vide ;
3. erreur de chargement et retry ;
4. sauvegarde d'un brouillon puis rechargement conserve le post visible ;
5. suppression en échec donne un feedback et conserve l'élément ;
6. une erreur de chargement ne se présente pas comme « aucun article ».

Commandes de validation à exécuter dans la PR d'implémentation (pas exécutées pendant cette discovery) :
- `cd backend && python -m pytest -q tests/test_blog_visibility_unit.py tests/test_auth_session_http.py`
- `cd frontend && CI=true npm test -- --watchAll=false --runInBand`
- `cd frontend && npm run build`
- workflow GitHub Repository Quality Gates sur le SHA exact.

## 6. Ordre de réalisation et limites

| Lot | Décision | État |
|---|---|---|
| 0 — Discovery Journal/Submissions | Cartographie et contrat de tests | **Terminé — lecture seule** |
| 1 — Blog admin drafts | Ajouter endpoint admin + tests + brancher AdminBlog | **Prêt à spécifier/implémenter** |
| 2 — Portfolio source of truth | À traiter dans discovery séparée, sans migration avant inventaire | Non commencé |
| 3 — Submissions pagination/filters | Après validation du Lot 1 | Non commencé |
| 4 — Email observability/retry | Nécessite idempotence, historique et réconciliation | Non commencé |

### Hors périmètre et non exécuté

- Aucun appel aux services Render, Atlas, Sanity ou Vercel.
- Aucune lecture de données réelles clients ou de collections de production.
- Aucun test HTTP distant, aucun test mutatif, aucune création de contact/article.
- Aucun changement de code applicatif, schéma, index, donnée ou authentification.
- Aucun déploiement Preview/Production déclenché.
- Aucune PR fusionnée.

## 7. Conclusion de la discovery

Le premier correctif à implémenter est le endpoint de liste administrative du Journal, séparé du contrat public. Il s'agit d'un changement ciblé, testable avec mocks, qui corrige un défaut de gestion de contenu sans toucher à la base existante ni modifier l'authentification.

La pagination Submissions est un chantier distinct. La supervision email est encore un troisième chantier, car elle exige un modèle fiable des tentatives et une stratégie d'idempotence/réconciliation.

**Gate avant code :** confirmer la politique de création par défaut des articles (`draft` ou `published`). En l'absence de décision, conserver le défaut actuel pour ne pas introduire de changement produit implicite.
