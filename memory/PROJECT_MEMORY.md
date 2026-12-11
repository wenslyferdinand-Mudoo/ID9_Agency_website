# ID9_AGENCY — mémoire centrale du projet

Dernière consolidation : 11 décembre 2026  
Dépôt : wenslyferdinand-Mudoo/ID9_Agency_website  
Statut : première consolidation structurée ; certains états d'infrastructure et de qualité restent à revalider en direct.

## 1. Identité et stratégie

- Nom officiel : Impact Digital 9. Identité projet : ID9_AGENCY.
- Fondation : 1er mai 2018. Fondateur / PDG : Wensly Ferdinand. Base : Port-au-Prince, Haïti.
- Signature : Be Impactful. Tagline publique : Let's build something undeniable.
- Mission : Concevoir des écosystèmes numériques premium qui alignent identité, performance et expansion.
- Vision : Un environnement digital où chaque marque sérieuse possède une présence claire, cohérente et incontestable.
- Valeurs : Clarté structurelle, Exécution rapide, Intégrité produit, Vision long terme.
- Positionnement : agence créative et digitale premium associant stratégie, branding, design, communication marketing, photographie et production digitale. Ne pas réduire l'agence à un simple prestataire graphique.
- Direction visuelle : premium, contemporaine, structurée, éditoriale, hiérarchie typographique forte. Références d'exigence McKinsey, Vercel et Stripe, sans copier leur identité.
- Palette historique : orange #FB8716, violet #6F1D9D, violet profond #48007D. Les ratios, contrastes et états UI restent à formaliser.
- Ne jamais inventer clients, témoignages, chiffres, résultats ou autorisations de publication. Marquer les pistes créatives non approuvées comme propositions.

## 2. Expertises

Stratégie de marque et branding ; identité visuelle et design graphique ; web design et développement web ; photographie professionnelle ; motion design ; marketing et communication ; production digitale ; e-commerce ; management artistique.

Offres commerciales, packages, prix, segments prioritaires et processus de vente à formaliser.

## 3. Présence et coordonnées connues

- Site de référence : https://id9-agency-website.vercel.app
- Projet Vercel : id9-agency-website.
- Email communiqué : Contact.id9agency@gmail.com.
- WhatsApp communiqué : +509 31 63 4848.
- TikTok communiqué : ID9_AGENCY.
- id9agency.com : achat/activation non confirmé ; ne pas le présenter comme domaine actif sans vérification.

## 4. GitHub — photographie du 11 décembre 2026

- Dépôt : https://github.com/wenslyferdinand-Mudoo/ID9_Agency_website
- Visibilité observée : public. Branche par défaut : main.
- HEAD main observé : 5dc4099ebb35e0db266edec9c454c62c867f0b8e.
- Branche créée pour cette proposition : docs/id9-project-memory-system-2026-12-11.
- Issue maîtresse : #80 — https://github.com/wenslyferdinand-Mudoo/ID9_Agency_website/issues/80
- Le dépôt contenait déjà memory/PRD.md, plusieurs documents docs/ et des audits/plans.
- L'API indiquait 15 issues ouvertes au moment de la lecture.

### PR ouvertes observées

| PR | Sujet | État observé | Branche source | Base |
|---|---|---|---|---|
| #109 | Mise à jour actions/setup-node 7.2.0 | ouverte | dependabot/github_actions/actions/setup-node-7.2.0 | main |
| #108 | Drivers MongoDB et diagnostic TLS Atlas en CI | Draft | fix/p0-03-atlas-ci-tls-2026-12-04 | main |
| #107 | Analytics GA4 avec contrôle de confidentialité | ouverte | feat/ga4-analytics-integration | main |
| #106 | Normalisation UTC refresh token en staging | ouverte | fix/staging-refresh-token-utc-normalization-2026-12-02-staging | security/backend-hardening-staging |
| #100 | Course conditionnelle bootstrap session admin | Draft | fix/admin-auth-bootstrap-race-2026-11-28 | main |
| #99 | Dashboard admin, CRM, clients et journal d'activité | Draft | feat/admin-dashboard-reliability-2026-11-28 | main |
| #98 | Brouillons Journal et publication explicite | Draft | feat/admin-journal-draft-workflow-2026-11-28 | main |
| #96 | Ajustements responsive des viewports admin | Draft | fix/admin-viewport-matrix-2026-11-28 | main |
| #87 | Optimisation images portfolio et priorité de chargement | ouverte | perf/portfolio-cover-delivery-a11y | main |
| #86 | Menu mobile et viewport dynamique | ouverte | fix/mobile-menu-viewport-layout | main |
| #77 | Texte alternatif images portfolio | Draft | feat/portfolio-image-alt-text-2026-11-22 | main |
| #53 | Audit expert et remédiations UX/SEO | Draft | audit/site-expert-remediation-2026-11-20 | main |
| #4 | Quality gates et roadmap | ouverte | chore/id9-quality-gates-roadmap | main |

Ces statuts sont un instantané daté. Ils doivent être relus avant chaque décision. « Ouverte » ne signifie ni CI verte, ni mergeable, ni validée fonctionnellement.

### Issue #80 — programme directeur
Le corps actuel de #80 ordonne les travaux : P0 baseline/build/CI, Vercel, staging/Atlas et sécurité ; P1 fonctionnalités/UX, SEO et performance ; P2 conversion, analytics, conformité, design et contenu ; puis release avec tests et approbation explicite.

L'issue #80 exige déjà une priorité active à la fois, des branches dédiées, des PR, des preuves CI/Preview, une journalisation par session et aucune mise en production sans approbation. La mémoire systématise ces exigences.

## 5. Architecture connue

- Frontend : React ; historique Create React App/CRACO et React Router. Versions à vérifier dans les manifests.
- Backend : FastAPI.
- Hébergement frontend : Vercel.
- Hébergement backend : Render ; staging historiquement identifié comme id9-backend-staging.onrender.com.
- Base : MongoDB Atlas.
- CMS : Sanity.
- Projet Sanity historique : mqrbsugj ; dataset : production.
- Studio dans studio/, titre précédemment communiqué « ID9_AGENCY Studio ».
- Schéma portfolio portfolioProject : titre/slug, client, catégorie, secteur, année, résumé, services, outils, couverture, galerie, vidéos, challenge, approche, stratégie, solution, résultats/KPI, témoignage et SEO.
- Catégories observées : branding, web, app, marketing, motion, photo.

Les responsabilités exactes de Sanity, FastAPI et MongoDB doivent être confirmées à partir du code et des flux réels. Aucune migration ou désactivation de source sans inventaire, sauvegarde vérifiée, plan de retour arrière et autorisation.

## 6. Environnements et sécurité

Toujours distinguer :
- Local : développement contrôlé.
- Preview : déploiement de prévisualisation lié à une branche/PR.
- Staging : services et données de test, notamment Render et Atlas.
- Production : site et services utilisés par visiteurs/clients.

Pour chaque preuve, enregistrer URL, branche, SHA, service et date. Un test staging ne valide pas la production.

Contrôles à maintenir : authentification/sessions/JWT/révocation/permissions admin ; provisionnement explicite ; validation des entrées et payloads ; CORS/CSRF/CSP/HSTS/headers ; rate limiting ; rôles MongoDB et accès Sanity ; dépendances et scans de secrets ; protection/noindex admin ; logs et monitoring sans secrets/PII excessive.

Ne jamais publier secrets, tokens, mots de passe ou valeurs d'environnement dans GitHub ou cette mémoire.

## 7. État technique et limites au 11 décembre 2026

### Confirmé par GitHub
- Dépôt public, branche par défaut main.
- HEAD main observé : 5dc4099ebb35e0db266edec9c454c62c867f0b8e.
- PR ouvertes relatives à Atlas/backend, GA4, auth admin, dashboard, Journal, responsive admin, images portfolio et navigation mobile.
- Issue #80 ouverte et mise à jour le 10 décembre 2026.
- Le dépôt possède déjà une mémoire/PRD, des audits et des plans.

### Non vérifié par cette consolidation
- Santé actuelle Vercel, Render et MongoDB Atlas.
- Succès build/CI sur le HEAD actuel de main.
- Fonctionnement réel frontend/admin en navigateur.
- Tests Atlas dans un environnement réseau autorisé.
- État Sanity Studio, CORS, requêtes GROQ et contenus publiés.
- QA responsive, accessibilité WCAG, Lighthouse/Core Web Vitals, SEO crawl et analytics.
- Déploiement de production correspondant au SHA actuel de main.

Ne pas convertir ces inconnues en affirmations positives ou négatives. Elles constituent le périmètre du prochain audit de baseline.

## 8. Priorités opérationnelles de référence

À confirmer avec l'état live avant d'agir :
1. Baseline : HEAD main, PR, workflows, checks, build et Preview.
2. Stabilisation CI/build et diagnostic des régressions.
3. Santé backend staging et Atlas ; séparer tests isolés CI et tests Atlas nécessitant réseau autorisé.
4. Authentification, sécurité backend et routes admin.
5. Parcours publics/admin, QA mobile/responsive/accessibilité.
6. Sanity Studio, flux GROQ, contenu portfolio/blog et source de vérité.
7. SEO technique et indexabilité.
8. Performance, observabilité, analytics et conformité.
9. Finition design/contenu et extensions après stabilisation.

La prochaine tâche doit être choisie après lecture de #80, des PR ouvertes et des checks réels.

## 9. Règles de collaboration

- Répondre principalement en français.
- Consulter cette mémoire et GitHub avant chaque reprise.
- Ne pas mélanger ID9_AGENCY avec Mudoo.
- Une priorité à la fois ; expliquer les commandes pas-à-pas si l'utilisateur travaille en local.
- Ne jamais prétendre avoir exécuté un test, ouvert un navigateur, vérifié un déploiement ou modifié un service sans preuve.
- Documenter points corrects, problèmes, éléments manquants, corrections et validations restantes.
- Après chaque intervention, mettre à jour memory/CHANGELOG.md et commenter l'issue/PR pertinente.
- Aucun merge, déploiement, suppression, migration ou changement sensible sans autorisation explicite.

## 10. Informations à compléter

Guide de marque complet ; packages/prix/segments/processus commercial ; portfolio validé et droits médias ; cartographie Sanity/FastAPI/MongoDB ; statut live Vercel/Render/Atlas/Sanity ; baseline build/CI/sécurité/E2E/responsive/SEO/Lighthouse/analytics ; politique confidentialité/cookies/consentement/rétention ; achat/DNS et bascule id9agency.com.
