# ID9_AGENCY

# PLAN D’EXÉCUTION ET DE SUIVI DES AVANCEMENTS

**Projet :** Impact Digital 9 — Site web officiel  
**Version :** 1.0  
**Date de référence :** 15 décembre 2026  
**Statut :** Plan de travail — validation technique en cours  
**Responsable des décisions :** Fondateur / CEO  
**Dépôt GitHub :** `wenslyferdinand-Mudoo/ID9_Agency_website`  
**Backlog maître :** Issue GitHub #80  
**Site de production connu :** https://id9-agency-website.vercel.app

**Mission :** Concevoir un écosystème numérique premium qui aligne identité, performance et expansion.  
**Signature :** Be Impactful.  
**Tagline :** Let's build something undeniable.

---

# 1. OBJECTIF DU PLAN

Ce plan organise la stabilisation, la validation, l'amélioration et la mise en production du site ID9_AGENCY.

Il doit permettre de :
- Stabiliser les fondations techniques avant d'ajouter de nouvelles fonctionnalités.
- Vérifier les fonctionnalités existantes.
- Finaliser les développements déjà engagés.
- Corriger les défauts identifiés.
- Renforcer la sécurité et la fiabilité.
- Améliorer l'expérience utilisateur.
- Optimiser le SEO et les performances.
- Assurer la conformité et la mesure des conversions.
- Documenter chaque intervention et ses preuves.

**Règle fondamentale : aucune fonctionnalité ne sera déclarée terminée sans validation adaptée à son périmètre.**

# 2. SYSTÈME DE SUIVI

Chaque tâche doit recevoir l'un des statuts suivants :
- [ ] **À faire** — aucun travail confirmé.
- [~] **En cours** — travail commencé, non terminé.
- [x] **Développé** — implémentation décrite ou réalisée, validation encore nécessaire.
- [V] **Validé** — tests et critères d'acceptation satisfaits avec preuves.
- [B] **Bloqué** — dépendance, accès ou problème empêchant la progression.
- [N/A] **Non applicable** — tâche non pertinente pour le périmètre retenu.

Important : `[x] Développé` ne signifie pas `[V] Validé`.

Pour chaque tâche, consigner :
1. Identifiant de la tâche.
2. Date de début.
3. Date de fin.
4. Branche et commit SHA.
5. Pull Request associée.
6. Fichiers concernés.
7. Tests exécutés.
8. Résultats observés.
9. Risques ou limites.
10. Validation finale.

# 3. GOUVERNANCE ET PROTECTION DU PROJET

## 3.1 Règles obligatoires

- [V] Dépôt GitHub de référence identifié.
- [V] Backlog maître identifié : issue #80.
- [V] Séparation Production / Staging / Preview définie.
- [V] Interdiction des modifications non autorisées de `main` documentée.
- [V] Interdiction de fusionner une PR sans validation finale documentée.
- [V] Interdiction de déployer en Production sans autorisation explicite.
- [V] Interdiction des migrations et suppressions de données sans autorisation.
- [V] Protection des secrets et configurations sensibles exigée.
- [ ] Vérifier les règles de protection de branches actuellement actives.
- [ ] Vérifier les permissions GitHub, Vercel, Render, MongoDB Atlas et Sanity.
- [ ] Documenter les responsabilités et approbations nécessaires.

## 3.2 Procédure avant chaque session de travail

- [ ] Relire l'issue GitHub #80 et ses derniers commentaires.
- [ ] Identifier le SHA actuel de `main`.
- [ ] Recenser les branches actives.
- [ ] Recenser toutes les PR ouvertes.
- [ ] Vérifier leur statut Draft / Open / Ready for review.
- [ ] Vérifier les commits et les changements depuis la dernière session.
- [ ] Examiner les commentaires et conversations non résolues.
- [ ] Vérifier les GitHub Actions.
- [ ] Vérifier les déploiements Vercel Preview et Production.
- [ ] Vérifier le service Render staging.
- [ ] Vérifier l'état de MongoDB Atlas staging.
- [ ] Consigner les changements de statut dans l'issue #80.

Aucune intervention ne doit commencer sur la base d'un état historique non revalidé.

# 4. PHASE P0 — STABILISATION TECHNIQUE

**Objectif :** garantir que les fondations du site fonctionnent avant de poursuivre les améliorations.

## P0.1 — Stabilisation du frontend et de Vercel

- [ ] Identifier le dernier commit de `main`.
- [ ] Vérifier le statut du dernier déploiement Production.
- [ ] Examiner le dernier échec de build, s'il existe.
- [ ] Identifier la première erreur causale dans les logs.
- [ ] Distinguer les erreurs bloquantes des avertissements.
- [ ] Vérifier les dépendances et scripts de build.
- [ ] Vérifier les variables d'environnement nécessaires.
- [ ] Vérifier les chemins et configurations de déploiement.
- [ ] Vérifier le build sur la branche de correction.
- [ ] Déployer une Preview de validation.
- [ ] Vérifier que la Preview correspond au SHA attendu.
- [ ] Exécuter les tests de non-régression.
- [ ] Documenter les résultats.
- [ ] Obtenir l'autorisation avant toute intervention en Production.

**Critères de validation :**
- Build réussi.
- Aucun défaut bloquant connu.
- Preview associée au bon commit.
- Routes essentielles accessibles.
- Tests pertinents réussis.
- Aucun effet secondaire détecté.

## P0.2 — Fiabilisation de GitHub Actions

- [ ] Recenser les workflows existants.
- [ ] Identifier les tests réellement exécutés par chaque workflow.
- [ ] Identifier les tests ignorés ou conditionnels.
- [ ] Vérifier les dépendances des workflows.
- [ ] Vérifier les secrets nécessaires sans les exposer.
- [ ] Vérifier les permissions minimales des workflows.
- [ ] Vérifier les conditions de déclenchement.
- [ ] Vérifier les rapports de tests et de couverture disponibles.
- [ ] Vérifier les résultats sur le commit exact des PR.
- [ ] Vérifier que les tests essentiels sont bloquants lorsqu'ils doivent l'être.
- [ ] Documenter les tests nécessitant un environnement réseau externe.

**Critères de validation :**
- Résultats CI reproductibles.
- Aucun test essentiel artificiellement ignoré.
- Échecs clairement identifiables.
- Résultats associés au bon commit.

## P0.3 — Backend Render et FastAPI

- [ ] Vérifier l'existence du service `id9-backend-staging`.
- [ ] Vérifier sa branche de déploiement.
- [ ] Vérifier sa configuration de démarrage.
- [ ] Examiner les logs de démarrage.
- [ ] Vérifier les variables d'environnement sans exposer les secrets.
- [ ] Vérifier les dépendances Python.
- [ ] Vérifier le démarrage de FastAPI.
- [ ] Vérifier les endpoints de santé disponibles.
- [ ] Vérifier les réponses HTTP.
- [ ] Vérifier les erreurs de connexion aux services externes.
- [ ] Vérifier le comportement après redémarrage.
- [ ] Documenter les résultats.

**Critères de validation :**
- Application FastAPI démarrée.
- Service staging accessible.
- Endpoints attendus fonctionnels.
- Logs sans erreur bloquante non résolue.

## P0.4 — MongoDB Atlas

- [ ] Vérifier l'environnement Atlas utilisé pour le staging.
- [ ] Vérifier l'autorisation réseau.
- [ ] Vérifier l'authentification.
- [ ] Vérifier la configuration TLS.
- [ ] Vérifier la connexion depuis l'environnement autorisé.
- [ ] Vérifier l'isolation des données de test.
- [ ] Préparer les trois tests Atlas identifiés dans la PR #108.
- [ ] Exécuter le premier test depuis Windows PowerShell.
- [ ] Examiner son résultat avant de poursuivre.
- [ ] Exécuter le deuxième test.
- [ ] Examiner son résultat.
- [ ] Exécuter le troisième test.
- [ ] Examiner son résultat.
- [ ] Documenter les commandes et résultats exacts.
- [ ] Vérifier qu'aucune donnée de production n'a été modifiée.

**Règle :** les tests Atlas nécessitant un réseau autorisé doivent être exécutés dans un environnement disposant de cet accès. Ne pas simuler leur réussite dans GitHub Actions.

**Critères de validation :**
- Trois tests exécutés et documentés.
- Connexion Atlas démontrée.
- Données de test isolées.
- Aucun accès non autorisé à la Production.

## P0.5 — Sécurité et authentification

- [ ] Examiner les mécanismes de connexion.
- [ ] Vérifier les routes publiques et privées.
- [ ] Vérifier les permissions côté backend.
- [ ] Vérifier les rôles administratifs.
- [ ] Tester les connexions et déconnexions.
- [ ] Tester l'expiration des sessions.
- [ ] Tester le renouvellement des tokens.
- [ ] Tester la révocation des tokens.
- [ ] Tester les risques de rejeu.
- [ ] Vérifier le stockage des identifiants et tokens.
- [ ] Auditer les secrets et variables d'environnement.
- [ ] Vérifier CORS.
- [ ] Vérifier les protections CSRF selon l'architecture.
- [ ] Vérifier les protections XSS.
- [ ] Vérifier les validations backend.
- [ ] Vérifier la limitation de débit.
- [ ] Vérifier les protections anti-abus.
- [ ] Vérifier les en-têtes de sécurité.
- [ ] Analyser les dépendances vulnérables.
- [ ] Réaliser une revue de sécurité indépendante.
- [ ] Documenter les risques résiduels.

**Critères de validation :**
- Aucun accès administratif non autorisé.
- Permissions contrôlées côté serveur.
- Sessions et tokens testés.
- Secrets protégés.
- Risques critiques corrigés ou explicitement bloqués.

# 5. PHASE P1 — FONCTIONNALITÉS ET EXPÉRIENCE UTILISATEUR

**Objectif :** confirmer que les parcours publics et administratifs fonctionnent correctement.

## P1.1 — Pages publiques

- [ ] Tester la page d'accueil.
- [ ] Tester la présentation de l'agence.
- [ ] Tester la page Services.
- [ ] Tester le Portfolio.
- [ ] Tester les détails des projets.
- [ ] Tester le Journal / Blog.
- [ ] Tester les détails des articles.
- [ ] Tester la page Contact.
- [ ] Tester les liens internes.
- [ ] Tester les liens externes.
- [ ] Tester les états de chargement.
- [ ] Tester les états vides.
- [ ] Tester les erreurs.
- [ ] Tester les pages inexistantes.
- [ ] Vérifier les réponses HTTP des routes.
- [ ] Vérifier les contenus en français et en anglais.

## P1.2 — Navigation et responsive design

- [ ] Tester la navigation desktop.
- [ ] Tester le menu mobile.
- [ ] Vérifier la fermeture et l'ouverture du menu.
- [ ] Vérifier le défilement et le verrouillage du scroll.
- [ ] Vérifier les zones de sécurité des appareils mobiles.
- [ ] Tester les largeurs 320, 360, 390, 430, 768 et 1024 px.
- [ ] Vérifier les débordements horizontaux.
- [ ] Vérifier les chevauchements.
- [ ] Vérifier les boutons et zones tactiles.
- [ ] Vérifier la navigation clavier.
- [ ] Vérifier les états de focus.
- [ ] Vérifier les modales.
- [ ] Vérifier le comportement avec `prefers-reduced-motion`.

## P1.3 — Accessibilité

- [ ] Vérifier les contrastes.
- [ ] Vérifier la hiérarchie des titres.
- [ ] Vérifier les textes alternatifs.
- [ ] Vérifier les formulaires et leurs labels.
- [ ] Vérifier les messages d'erreur accessibles.
- [ ] Vérifier les éléments interactifs au clavier.
- [ ] Vérifier les annonces dynamiques nécessaires.
- [ ] Vérifier le focus visible.
- [ ] Exécuter un audit automatisé.
- [ ] Effectuer une revue manuelle des parcours essentiels.

**Objectif qualité : WCAG 2.2 niveau AA**, sous réserve de validation manuelle et automatisée.

## P1.4 — Portfolio et Sanity CMS

- [ ] Vérifier le projet Sanity `mqrbsugj`.
- [ ] Vérifier le dataset `production`.
- [ ] Vérifier l'accès au Studio ID9_AGENCY.
- [ ] Vérifier le build du Studio.
- [ ] Vérifier les schémas disponibles.
- [ ] Vérifier `portfolioProject`.
- [ ] Vérifier les requêtes GROQ utilisées par le frontend.
- [ ] Vérifier la récupération des projets.
- [ ] Vérifier les catégories.
- [ ] Vérifier les filtres.
- [ ] Vérifier les images de couverture.
- [ ] Vérifier les galeries et vidéos.
- [ ] Vérifier les pages détaillées.
- [ ] Vérifier les textes alternatifs.
- [ ] Vérifier les projets sans image.
- [ ] Vérifier les états vides.
- [ ] Vérifier les contenus publiés et non publiés.
- [ ] Vérifier les droits d'utilisation des médias.
- [ ] Vérifier les informations des études de cas.

Aucune modification de document Sanity en Production sans autorisation explicite.

## P1.5 — Administration et CRM

- [ ] Vérifier l'accès au dashboard.
- [ ] Vérifier les protections des routes.
- [ ] Vérifier la navigation administrative.
- [ ] Vérifier les KPI.
- [ ] Vérifier les listes et filtres.
- [ ] Vérifier la pagination.
- [ ] Vérifier la gestion des clients.
- [ ] Vérifier les statuts du pipeline.
- [ ] Vérifier les articles et brouillons.
- [ ] Vérifier la publication explicite.
- [ ] Vérifier l'historique d'activité.
- [ ] Vérifier les journaux d'audit.
- [ ] Vérifier les erreurs de formulaire.
- [ ] Vérifier la gestion des sessions expirées.
- [ ] Tester les accès selon les rôles.
- [ ] Vérifier la cohérence entre les opérations et les logs.

**Critères de validation :**
- Aucune route privée accessible sans autorisation.
- Données cohérentes.
- Actions administratives fonctionnelles.
- Aucun défaut critique d'affichage ou de navigation.

# 6. PHASE P1 — SEO ET PERFORMANCE

## P1.6 — SEO technique

- [ ] Vérifier les titres uniques par page.
- [ ] Vérifier les meta descriptions.
- [ ] Vérifier les URL canoniques.
- [ ] Vérifier les balises H1/H2/H3.
- [ ] Vérifier Open Graph.
- [ ] Vérifier les cartes sociales.
- [ ] Vérifier les données structurées.
- [ ] Vérifier robots.txt.
- [ ] Vérifier sitemap.xml.
- [ ] Vérifier les règles noindex de l'administration.
- [ ] Vérifier les redirections.
- [ ] Vérifier les pages 404.
- [ ] Vérifier les liens internes.
- [ ] Vérifier l'indexabilité des pages publiques.
- [ ] Vérifier Google Search Console.
- [ ] Évaluer le SEO local et international.

## P1.7 — Performance

- [ ] Exécuter Lighthouse sur la production.
- [ ] Exécuter Lighthouse sur les pages principales.
- [ ] Mesurer les Core Web Vitals.
- [ ] Vérifier les images WebP/AVIF.
- [ ] Vérifier le chargement différé.
- [ ] Vérifier les images prioritaires.
- [ ] Vérifier les polices.
- [ ] Analyser le JavaScript.
- [ ] Vérifier le cache.
- [ ] Mesurer les temps de réponse API.
- [ ] Examiner les ressources bloquantes.
- [ ] Corriger les problèmes prioritaires.
- [ ] Réaliser une seconde mesure.
- [ ] Archiver les rapports.

**Cibles de qualité proposées :**
- Performance Lighthouse : ≥ 90.
- Accessibility : ≥ 95.
- Best Practices : ≥ 95.
- SEO : ≥ 95.
- LCP : ≤ 2,5 s.
- INP : ≤ 200 ms.
- CLS : ≤ 0,1.

Ces valeurs sont des objectifs de contrôle, pas des résultats déjà obtenus.

# 7. PHASE P2 — ANALYTICS, CONFORMITÉ ET CROISSANCE

## P2.1 — Google Analytics 4 et consentement

- [ ] Vérifier l'implémentation décrite dans la PR #107.
- [ ] Vérifier l'identifiant GA4 configuré.
- [ ] Vérifier les restrictions par hostname.
- [ ] Vérifier l'exclusion des environnements non concernés.
- [ ] Tester l'acceptation du consentement.
- [ ] Tester le refus du consentement.
- [ ] Tester la persistance des préférences.
- [ ] Tester la modification des préférences.
- [ ] Vérifier les événements dans DebugView.
- [ ] Vérifier l'absence de doublons.
- [ ] Vérifier l'absence de données personnelles.
- [ ] Vérifier Enhanced Measurement.
- [ ] Vérifier l'exclusion de l'administration.
- [ ] Documenter les événements de conversion.

## P2.2 — Confidentialité et conformité

- [ ] Vérifier la politique de confidentialité.
- [ ] Vérifier la politique de cookies.
- [ ] Vérifier les informations de contact.
- [ ] Documenter les données collectées.
- [ ] Documenter les finalités de traitement.
- [ ] Documenter les durées de conservation.
- [ ] Vérifier les prestataires tiers.
- [ ] Vérifier les mécanismes de consentement.
- [ ] Vérifier les formulaires et leurs mentions.
- [ ] Faire valider les documents applicables.

## P2.3 — Conversion et acquisition

- [ ] Vérifier le CTA principal.
- [ ] Vérifier les CTA secondaires.
- [ ] Vérifier le formulaire de demande de projet.
- [ ] Vérifier les validations de formulaire.
- [ ] Vérifier les messages de confirmation.
- [ ] Vérifier la protection anti-spam.
- [ ] Vérifier le parcours WhatsApp.
- [ ] Vérifier les événements de conversion.
- [ ] Évaluer la prise de rendez-vous.
- [ ] Évaluer la qualification des prospects.
- [ ] Structurer les offres autour de la valeur client.
- [ ] Définir les indicateurs commerciaux.

# 8. PHASE P2 — CONTENU ET IDENTITÉ DE MARQUE

## P2.4 — Cohérence de marque

- [ ] Vérifier l'application de la palette historique : #FB8716, #6F1D9D, #48007D.
- [ ] Formaliser les couleurs principales et secondaires.
- [ ] Documenter les contrastes et états UI.
- [ ] Formaliser la typographie.
- [ ] Formaliser les espacements et grilles.
- [ ] Vérifier la cohérence des boutons.
- [ ] Vérifier les composants récurrents.
- [ ] Vérifier la cohérence des versions FR/EN.
- [ ] Vérifier la cohérence avec les supports commerciaux.
- [ ] Produire un guide d'identité numérique.

## P2.5 — Contenu éditorial et crédibilité

- [ ] Vérifier la présentation de l'agence.
- [ ] Vérifier la présentation des expertises.
- [ ] Évaluer la présentation du fondateur et de l'équipe.
- [ ] Documenter le processus de travail.
- [ ] Structurer les études de cas.
- [ ] Vérifier les autorisations de publication.
- [ ] Vérifier les témoignages.
- [ ] Vérifier les logos clients.
- [ ] Vérifier les résultats quantitatifs publiés.
- [ ] Évaluer la création d'une rubrique Insights.
- [ ] Définir un calendrier éditorial.

Aucun témoignage, logo, résultat ou chiffre ne doit être inventé.

# 9. PHASE P3 — EXTENSIONS ET ÉVOLUTIONS

Ces éléments ne doivent être engagés qu'après validation des fondations P0 et P1.

- [ ] Évaluer un centre de notifications.
- [ ] Évaluer une médiathèque.
- [ ] Évaluer des enrichissements du portfolio.
- [ ] Évaluer des outils de qualification commerciale.
- [ ] Évaluer des automatisations marketing.
- [ ] Évaluer les intégrations supplémentaires.
- [ ] Définir le coût de maintenance de chaque extension.
- [ ] Évaluer les risques de sécurité et de performance.
- [ ] Obtenir une validation avant développement.

# 10. SUIVI DES PULL REQUESTS

Les développements suivants ont été décrits dans les PR et ont fait l'objet de checklists de progression. Leur présence en production n'est pas confirmée par ce document.

## PR #108 — MongoDB et diagnostics Atlas

- [x] Développement de diagnostic décrit.
- [x] Adaptations Motor/PyMongo décrites.
- [x] Diagnostics DNS/TCP/TLS non bloquants décrits.
- [ ] Vérifier le diff et le commit exact.
- [ ] Exécuter les trois tests Atlas.
- [ ] Vérifier l'isolation des données de test.
- [ ] Vérifier que les tests Atlas restent requis et bloquants selon le périmètre.
- [ ] Vérifier CI.
- [ ] Vérifier Preview.
- [ ] Revue indépendante.

## PR #107 — Google Analytics et consentement

- [x] Module GA4 décrit.
- [x] Restrictions par hostname décrites.
- [x] Préférences FR/EN décrites.
- [x] Exclusion de certains environnements décrite.
- [x] Événements minimisés sans PII décrits.
- [ ] Vérifier CI.
- [ ] Vérifier Preview.
- [ ] Tester acceptation et refus.
- [ ] Tester la persistance.
- [ ] Vérifier DebugView.
- [ ] Vérifier l'absence de doublons et de données personnelles.
- [ ] Revue indépendante.

## PR #106 — Dates et authentification

- [x] Normalisation UTC des dates décrite.
- [x] Deux tests unitaires ciblés décrits.
- [ ] Vérifier le diff et le SHA.
- [ ] Exécuter les tests backend.
- [ ] Tester rotation et révocation des tokens.
- [ ] Tester le rejeu.
- [ ] QA authentification staging.
- [ ] Vérifier Preview.
- [ ] Revue de sécurité.

## PR #100 — Gestion des sessions

- [x] Protection contre les réponses de session obsolètes décrite.
- [x] Validation des réponses login décrite.
- [x] Tests de régression décrits.
- [ ] Vérifier CI.
- [ ] Vérifier Preview.
- [ ] Tester les réponses tardives de `/auth/me`.
- [ ] Tester les erreurs réseau, 401, 403, 429 et 5xx.
- [ ] Vérifier la navigation administrative.
- [ ] Revue indépendante.

## PR #99 — Dashboard et CRM

- [x] Dashboard décrit.
- [x] Six KPI décrits.
- [x] États de chargement, erreur, retry et refresh décrits.
- [x] Pipeline, recherche et filtres décrits.
- [x] Journal d'audit minimisé décrit.
- [ ] Tests HTTP backend.
- [ ] Tests d'autorisation.
- [ ] Tests pagination et filtres.
- [ ] Tests de confidentialité.
- [ ] Vérifier les risques de cohérence entre mutations et audit.
- [ ] Vérifier Preview.
- [ ] QA responsive authentifiée.
- [ ] Revue indépendante.

## PR #98 — Articles et brouillons

- [x] Gestion des articles et brouillons décrite.
- [x] Publication explicite décrite.
- [x] Restriction publique aux articles publiés décrite.
- [ ] Tests backend et frontend.
- [ ] Vérifier le build.
- [ ] Vérifier Preview.
- [ ] Tester brouillon/publication.
- [ ] Vérifier les permissions.
- [ ] Revue indépendante.

## PR #96 — Interface d'administration

- [x] Shell responsive décrit.
- [x] Navigation décrite.
- [x] KPI, cartes et modales décrits.
- [x] Contrats automatisés décrits.
- [ ] Vérifier les workflows.
- [ ] Vérifier le build.
- [ ] Vérifier Preview.
- [ ] QA aux largeurs 320, 360, 390, 430, 768 et 1024 px.
- [ ] Tester clavier, focus et modales.
- [ ] Revue indépendante.

## PR #87 — Portfolio et images

- [x] Image dérivée de 960 px pour les cartes décrite.
- [x] Image de 1 600 px pour les détails décrite.
- [x] Chargement différé décrit.
- [x] État vide accessible décrit.
- [x] Test unitaire décrit.
- [ ] Vérifier CI et build.
- [ ] Vérifier Preview.
- [ ] Tester images, filtres, détails et galerie.
- [ ] Vérifier l'absence de modifications non autorisées dans Sanity.
- [ ] Revue indépendante.

## PR #86 — Menu plein écran

- [x] Utilisation d'un portail décrite.
- [x] Gestion de la hauteur dynamique décrite.
- [x] Gestion du scroll décrite.
- [ ] Vérifier CI.
- [ ] Vérifier Preview.
- [ ] Tester Android Chrome et petits écrans.
- [ ] Tester les zones de sécurité.
- [ ] Tester le clavier et le focus.
- [ ] Tester les textes longs FR/EN.
- [ ] Revue indépendante.

## PR #77 — Textes alternatifs

- [x] Schéma éditorial alt décrit.
- [x] Normalisation `cover_image_alt` décrite.
- [x] Fallback sur le titre décrit.
- [x] Test unitaire décrit.
- [ ] Vérifier CI frontend.
- [ ] Vérifier le build Sanity Studio.
- [ ] Tester les contenus avec et sans alt.
- [ ] Vérifier Preview.
- [ ] Revue accessibilité/CMS.

## PR #53 — Gouvernance et périmètres

- [x] Frontières avec les PR portfolio, SEO et alt décrites.
- [ ] Examiner le diff.
- [ ] Vérifier les redondances.
- [ ] Vérifier les fichiers concernés.
- [ ] Vérifier CI et Preview si nécessaire.
- [ ] QA et revue indépendante.

## PR #4 — Documentation et médias

- [x] Documentation du flux média décrite.
- [x] Préservation du `.env.example` décrite.
- [x] Limites techniques documentées.
- [ ] Comparer le diff avec `main`.
- [ ] Examiner les anciens workflows.
- [ ] Vérifier les redondances.
- [ ] Vérifier les tests.
- [ ] Décider de conserver ou clôturer les travaux non redondants après preuve.

Les PR #78, #74, #73 et #69 étaient signalées comme fermées lors du dernier relevé. Leur fermeture ne constitue pas une validation de tous leurs objectifs.

# 11. CRITÈRES DE VALIDATION FINALE

Une fonctionnalité peut passer au statut VALIDÉ uniquement lorsque les critères applicables sont satisfaits :

- [ ] Code présent dans le commit attendu.
- [ ] Diff examiné.
- [ ] Build réussi.
- [ ] Tests pertinents réussis.
- [ ] CI réussie.
- [ ] Preview liée au SHA exact vérifiée.
- [ ] Fonctionnalité testée manuellement.
- [ ] Contrôles de sécurité réalisés si nécessaires.
- [ ] Non-régression vérifiée.
- [ ] Aucun problème bloquant connu.
- [ ] Preuves archivées.
- [ ] Documentation mise à jour.

## Définition de fin du programme

- [ ] Aucun P0 ouvert.
- [ ] Aucun P1 bloquant ouvert.
- [ ] Parcours critiques validés.
- [ ] Tests unitaires, intégration et E2E appropriés réussis.
- [ ] CI et déploiements vérifiés.
- [ ] Staging opérationnel.
- [ ] Sécurité contrôlée.
- [ ] Accessibilité contrôlée.
- [ ] SEO et performance mesurés.
- [ ] Analytics et conformité vérifiés.
- [ ] Plan de rollback disponible.
- [ ] Rapport final de release documenté.

Toute validation nécessitant un accès humain ou une autorisation non obtenue doit rester bloquée ou non vérifiée.

# 12. JOURNAL OBLIGATOIRE DES AVANCEMENTS

Une entrée doit être ajoutée après chaque unité de travail.

## Modèle d'entrée

**Date :**  
**Phase :**  
**Identifiant de tâche :**  
**Objectif :**  
**Statut avant intervention :**  
**Statut après intervention :**  
**Branche :**  
**Commit SHA :**  
**Pull Request :**  
**Fichiers modifiés :**  
**Commandes exécutées :**  
**Tests exécutés :**  
**Résultats exacts :**  
**Preuves / liens :**  
**Risques et limites :**  
**Éléments non vérifiés :**  
**Prochaine tâche unique :**

## Historique initial consolidé

### Entrée 001 — Gouvernance et référentiel

**Date :** 15 décembre 2026  
**Statut :** [V] Documenté dans le dossier de référence et les échanges.

- [x] Dépôt GitHub identifié.
- [x] Site de référence identifié.
- [x] Architecture cible documentée.
- [x] Environnements définis.
- [x] Issue #80 identifiée comme backlog maître.
- [x] Règles de protection du projet documentées.

**Limite :** l'état opérationnel actuel des services et des règles GitHub doit être revalidé.

### Entrée 002 — Checklists des Pull Requests

**Date :** 9 décembre 2026, selon le commentaire de suivi antérieur.  
**Statut :** [V] Mise à jour documentaire confirmée dans l'historique de conversation.

- [x] Checklists ajoutées aux descriptions des PR #108, #107, #106, #100, #99, #98, #96, #87, #86, #77, #53 et #4.
- [x] Présence des sections de suivi vérifiée après modification.
- [x] Différenciation entre développement décrit et validation restante documentée.
- [x] Commentaire de suivi ajouté à l'issue #80.

**Limite :** cette intervention n'a pas modifié le code, les branches, les commits, les déploiements ou les données. Les tests n'ont pas été relancés par cette opération.

### Entrée 003 — Diagnostic initial du site public

**Date :** 15 décembre 2026  
**Statut :** [~] Diagnostic partiel.

- [x] URL de référence consultée.
- [x] Titre général observé.
- [x] Réponse HTML nécessitant JavaScript observée.
- [ ] Rendu complet de la page non vérifié.
- [ ] Interactions non vérifiées.
- [ ] Responsive non vérifié.
- [ ] SEO complet non vérifié.
- [ ] Performance non mesurée.

**Conclusion :** l'application est accessible, mais cette observation ne suffit pas à confirmer la qualité fonctionnelle du site.

### Entrée 004 — Préparation des tests Atlas

**Statut :** [~] Préparation documentée, exécution à confirmer.

- [x] Décision de ne pas forcer les tests Atlas dans GitHub Actions sans accès réseau autorisé.
- [x] Stratégie d'exécution locale sous Windows PowerShell documentée.
- [ ] Première commande exécutée et résultat consigné.
- [ ] Deuxième commande exécutée et résultat consigné.
- [ ] Troisième commande exécutée et résultat consigné.

**Prochaine tâche :** commencer le premier test Atlas, une commande à la fois, après vérification de l'environnement.

# 13. RÈGLES DE MISE À JOUR DU PLAN

Après chaque intervention :
1. Mettre à jour uniquement les cases correspondant aux travaux réellement effectués.
2. Ne jamais cocher une validation sans preuve.
3. Enregistrer le commit SHA et la PR concernés.
4. Consigner les tests exacts et leurs résultats.
5. Documenter les blocages.
6. Mettre à jour l'issue #80.
7. Définir une seule prochaine tâche prioritaire.
8. Conserver l'historique des décisions.

Ne pas effacer les anciennes entrées du journal : ajouter une nouvelle entrée afin de conserver la traçabilité.

# 14. PROCHAINE ACTION OPÉRATIONNELLE

**Priorité immédiate : P0 — Vérification et exécution des trois tests MongoDB Atlas en environnement autorisé.**

Ordre d'exécution :
1. Vérifier le contexte et les prérequis locaux.
2. Préparer la première commande PowerShell.
3. Exécuter cette commande.
4. Examiner le résultat réel.
5. Mettre à jour la checklist.
6. Passer à la commande suivante uniquement après validation.

Aucune modification de `main`, aucune fusion, aucun déploiement Production et aucune modification de données ne sont autorisés par ce plan.

---

**IMPACT DIGITAL 9**  
**Be Impactful.**  
Let's build something undeniable.
