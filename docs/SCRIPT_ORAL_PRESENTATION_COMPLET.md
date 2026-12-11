# Script oral complet — Présentation BoToSchool (PFE)

Document regroupant **tout ce qu’il faut dire** slide par slide pour la soutenance.  
Durée indicative par bloc : **1 min 30 à 2 min** (version courte : **45 s**).

**Conseil :** lisez chaque section à voix haute 2–3 fois. Regardez la slide pendant que vous parlez.

---

## Table des matières

1. [Pipeline emploi du temps — Diagramme de séquence](#1-pipeline-emploi-du-temps--diagramme-de-séquence)
2. [Stack technique](#2-stack-technique)
3. [Assistant IA conversationnel (RAG)](#3-assistant-ia-conversationnel-rag)
4. [Sécurité applicative](#4-sécurité-applicative)
5. [Perspectives d’évolution](#5-perspectives-dévolution)
6. [Annexe — Démo Agent IA (admin)](#6-annexe--démo-agent-ia-admin)
7. [Annexe — Pitch global (30 s)](#7-annexe--pitch-global-30-s)

---

## 1. Pipeline emploi du temps — Diagramme de séquence

**Section :** 03 Analyse et conception  
**Titre slide :** Diagramme de séquence — Pipeline de l’emploi du temps

### Introduction

> Cette slide présente le **pipeline technique** de création d’un créneau dans l’emploi du temps BoToSchool.  
> L’objectif est de montrer comment l’administration peut ajouter un cours **sans conflit de salle ni de chevauchement horaire**, grâce à une validation **côté serveur** avant l’enregistrement en base.

### Script détaillé (suivre le diagramme)

**Étape 1 — Administrateur → Constructeur EDT**  
> Tout commence côté **administrateur** : depuis le **constructeur d’emploi du temps**, il saisit un créneau avec le **jour**, l’**heure**, la **matière** et la **salle**.

**Étape 2 — Constructeur → API**  
> Avant d’enregistrer, l’interface appelle l’API **`GET /schedule/conflicts`**.  
> On ne sauvegarde pas directement : on **vérifie d’abord** s’il y a un problème.

**Étape 3 — API → Base de données (Prisma)**  
> L’API interroge la base via **Prisma** pour récupérer les **créneaux déjà existants** sur le même créneau horaire.

**Étape 4 — Retour conflits**  
> Prisma renvoie les **salles en conflit**, c’est-à-dire celles déjà occupées sur un **chevauchement horaire**.  
> Règle métier : **une salle ne peut pas accueillir deux cours en même temps**.

**Étape 5 — Alerte ou validation**  
> Si un conflit est détecté, l’interface affiche une **alerte** et bloque la création.  
> Sinon, le créneau est **validé** et l’admin peut confirmer.

**Étape 6 — Enregistrement**  
> Une fois validé, l’interface envoie **`POST /schedule`** avec le créneau confirmé.  
> L’API persiste l’entité **`ClassScheduleSlot`** en base via Prisma.

### Conclusion slide

> En résumé, le pipeline EDT suit : **saisie → détection de conflits → validation → persistance**.  
> Cela garantit la **cohérence** des emplois du temps et limite les erreurs humaines.

### Version courte (45 s)

> L’admin crée un créneau dans le constructeur EDT.  
> L’app appelle **`/schedule/conflicts`** pour détecter les chevauchements de salles.  
> S’il y a conflit → alerte ; sinon → **`POST /schedule`** et création du **`ClassScheduleSlot`**.  
> Flux **fiable, validé serveur**, avant toute sauvegarde.

### Questions jury

| Question | Réponse |
|----------|---------|
| Pourquoi GET avant POST ? | Séparer **consultation** et **écriture** ; l’admin voit les conflits sans polluer la base. |
| Et la génération auto par l’Agent IA ? | Autre flux : génération EDT complet par prompt, mêmes contraintes métier, liens grille + PDF. |

---

## 2. Stack technique

**Section :** 04 Réalisation  
**Titre slide :** Stack technique

### Introduction

> Cette slide présente la **stack technique** retenue pour BoToSchool : technologies **modernes, fiables**, adaptées à une application full-stack de gestion scolaire, avec une base solide pour l’**intelligence artificielle**.

### Script par carte

**Next.js — Framework full-stack React**  
> **Next.js** regroupe **frontend React** et **backend** (routes API, Server Components) dans un **seul projet TypeScript**.  
> Simplifie le déploiement, améliore les performances et la maintenance.

**TypeScript — Typage statique strict**  
> Application entière en **TypeScript strict** : moins d’erreurs à l’exécution, échanges client/serveur sécurisés, code **maintenable** sur un projet de cette envergure.

**Prisma ORM — Modélisation et accès aux données**  
> **Prisma** centralise le **schéma** (élèves, classes, EDT, paiements…), génère des requêtes typées, accélère le développement.

**PostgreSQL — Base relationnelle**  
> Données dans **PostgreSQL** : relations élèves/classes/professeurs/notes/créneaux, **intégrité** et requêtes complexes fiables.

**Docker — Conteneurisation**  
> **Docker** pour **PostgreSQL en local** et environnement **reproductible** pour toute l’équipe.

**OpenAI API — gpt-4o-mini & text-embedding-3-small**  
> **gpt-4o-mini** pour le raisonnement et les réponses ; **text-embedding-3-small** pour la **recherche sémantique (RAG)**.  
> Bon rapport **qualité / coût / latence**.

### Conclusion slide

> Stack **cohérente** : Next.js + TypeScript (app), Prisma + PostgreSQL (données), Docker (env), OpenAI (IA).  
> Chaque brique : **performance, fiabilité, maintenabilité, innovation**.

### Version courte (45 s)

> BoToSchool : **Next.js + TypeScript**, **Prisma + PostgreSQL**, **Docker**, **OpenAI** (gpt-4o-mini + embeddings).

### Questions jury

| Question | Réponse |
|----------|---------|
| Pourquoi Next.js et pas un backend séparé ? | Moins de complexité, déploiement unifié (ex. Vercel), idéal pour un portail scolaire. |
| Pourquoi PostgreSQL ? | Données fortement **relationnelles** ; intégrité entre entités liées. |
| L’agent sans OpenAI ? | Oui : **mode mots-clés** + actions admin sans LLM ; OpenAI pour cas complexes et RAG. |

---

## 3. Assistant IA conversationnel (RAG)

**Section :** 04 Réalisation  
**Titre slide :** Assistant IA conversationnel (RAG)

### Introduction

> L’**assistant IA** repose sur **RAG** (*Retrieval-Augmented Generation*).  
> Il s’appuie sur la **documentation réelle du portail** (notes, absences, attestations…) pour des réponses **fiables**, pas inventées.

### Interface (partie gauche)

> Interface **Assistant Scolarité** : questions en langage naturel (*« Comment télécharger mon attestation ? »*, *« Où voir mes notes ? »*).  
> Exemples proposés, **saisie vocale** possible. Objectif : portail **accessible** aux non-techniciens.

### Blocs techniques (partie droite)

**text-embedding-3-small (1536 dimensions)**  
> Vectorisation de la question ; recherche de passages **sémantiquement proches** dans la doc.

**Top-5, score ≥ 0,5 — cosinus + mots-clés**  
> **5 meilleurs fragments**, score hybride (similarité cosinus + mots-clés).  
> Précision sans envoyer tout le corpus au modèle.

**gpt-4o-mini (température 0,3)**  
> Génération **factuelle** à partir des fragments ; température basse = moins d’hallucinations.

**Mode de repli local**  
> Réponses **sans clé API** : règles locales, **mots-clés métier** (admin : impayés, EDT, etc.).  
> Assistant **utilisable en production**, pas seulement en démo.

### Conclusion slide

> Pipeline : **question → embedding → Top-5 → gpt-4o-mini → réponse**.  
> Moins d’hallucinations, **fallback local**, assistant **pédagogique et opérationnel**.

### Version courte (45 s)

> **RAG** : embeddings Top-5 (≥ 0,5), puis **gpt-4o-mini** ; si OpenAI indisponible → **mode local**.

### Questions jury

| Question | Réponse |
|----------|---------|
| RAG vs ChatGPT classique ? | Réponses basées sur **nos documents**, pas la mémoire générale du modèle. |
| Pourquoi Top-5 ? | Compromis **contexte / coût / latence**. |
| Sécurité des données ? | Extraits doc + question au modèle ; données sensibles via **API authentifiées**. |

---

## 4. Sécurité applicative

**Section :** 04 Réalisation  
**Titre slide :** Sécurité applicative

### Introduction

> BoToSchool manipule des **données sensibles** (identités, notes, paiements, absences).  
> **Cinq mécanismes** : authentification, requêtes, données, autorisations, traçabilité.

### Script par carte

**Authentification JWT**  
> **Jeton signé** après connexion, **durée limitée**. Requêtes API protégées sans jeton = **refus**. Session **contrôlée et expirable**.

**Protection CSRF**  
> **Jeton CSRF** sur POST/PUT/DELETE : l’action vient de **notre interface**, pas d’un site malveillant.

**Chiffrement des données**  
> **Mots de passe hashés** (jamais en clair), **HTTPS**, bonnes pratiques en base.

**Contrôle d’accès par rôle**  
> Rôles : **admin, professeur, élève, parent**. Accès **côté serveur** : un élève ne voit pas les impayés des autres, etc.

**Journalisation d’audit**  
> Trace des **actions sensibles** : connexions, accès, modifications. **Traçabilité** et conformité.

### Conclusion slide

> Sécurité **en profondeur** : JWT, CSRF, chiffrement, RBAC, audit.  
> **Confidentialité, intégrité, responsabilité** dans un portail scolaire.

### Version courte (45 s)

> **JWT**, **CSRF**, **chiffrement** mots de passe, **RBAC**, **journal d’audit** — multi-couche côté serveur.

### Questions jury

| Question | Réponse |
|----------|---------|
| JWT vs sessions classiques ? | Stateless, scalable, validation simple sur chaque route API Next.js. |
| RBAC et Agent IA ? | Chaque outil vérifie **rôle + permissions** ; suppressions avec **confirmation**. |
| Que logue-t-on ? | Connexions, accès sensibles, actions admin — **sans** mots de passe ni secrets. |

---

## 5. Perspectives d’évolution

**Section :** 06 Conclusion  
**Titre slide :** Perspectives d’évolution

### Introduction

> BoToSchool est **fonctionnel et déployable** ; voici **quatre axes** pour la suite : qualité, intégration, performance, accessibilité.

### Script par carte

**Élargir la couverture de tests**  
> Étendre tests unitaires et E2E à **tous les portails** (admin, prof, élève, parent) pour limiter les régressions.

**Intégration MASSAR réelle**  
> Valider la **synchronisation** avec le système national marocain en conditions réelles (élèves, notes, identifiants).  
> Enjeu **stratégique** pour adoption en établissement.

**Tests de performance**  
> Campagne **charge + latence** (rentrée, bulletins…). Optimiser routes critiques : EDT, PDF, agent IA.

**Application mobile**  
> Portails **parent et chauffeur** : notifications, absences, transport, paiements. Complément au web responsive.

### Conclusion de soutenance

> BoToSchool couvre la gestion scolaire avec **assistant IA**, **architecture moderne**, **sécurité renforcée**.  
> Perspectives : **tests, MASSAR, performance, mobile** — projet **évolutif**, prêt au-delà du prototype académique.  
> **Je vous remercie. Questions ?**

### Version courte (45 s)

> Priorités : tests sur tous portails, **MASSAR réel**, perf, **mobile** parent/chauffeur.

### Question « Quelle priorité ? »

> Immédiat : **MASSAR + tests** (mise en production crédible). Puis **performance**, puis **mobile**.

---

## 6. Annexe — Démo Agent IA (admin)

**Accès :** `/admin/agent` — compte démo `admin@ecole.ma` / `admin123`

### Scénario 1 — Générer un emploi du temps

**Prompt :**
```
génère emploi du temps #25 2ème année collège
```

**Ce qu’il faut dire pendant la démo :**
> L’admin formule une demande en langage naturel. L’agent résout la classe, génère l’EDT automatiquement, et renvoie deux actions : **voir la grille** et **télécharger le PDF** — sans quitter la page grâce au téléchargement authentifié.

**Résultat attendu :**
- Lien : `/admin/classes?classId=25` (grille des créneaux)
- Lien : `/api/admin/classes/25/schedule/export-pdf` (PDF)

### Scénario 2 — Liens PDF toutes classes

**Prompt :**
```
donne emploi temps des classes de 2ème année collège
```

### Scénario 3 — Multilingue

**Prompt :**
```
download schedule for 2ème année collège
```

### Scénario 4 — Stats / impayés

```
impayés
stats
liste élèves
```

### Phrase si « Mode hors modèle local »

> C’est normal : le **mode mots-clés** fonctionne **sans Ollama/OpenAI** pour les actions métier courantes — preuve de robustesse en production.

---

## 7. Annexe — Pitch global (30 s)

> **BoToSchool** est un **portail ERP scolaire intelligent** pour **administration**, **professeurs**, **parents** et **élèves**.  
> Il centralise classes, emploi du temps, absences, notes, bulletins, attestations, et un **assistant IA** (chat + voix).  
> Stack : **Next.js**, **TypeScript**, **Prisma**, **PostgreSQL**, déployé sur **Vercel**.

---

## Fiche timing (présentation ~15–20 min)

| Slide | Sujet | Durée |
|-------|--------|-------|
| — | Introduction / contexte | 2 min |
| 15 | Pipeline EDT (séquence) | 1 min 30 |
| — | Stack technique | 1 min 30 |
| — | Assistant RAG | 2 min |
| — | Sécurité | 1 min 30 |
| — | Démo live (option) | 3–5 min |
| 28 | Perspectives | 1 min 30 |
| — | Questions jury | 10–15 min |

---

## Documents complémentaires

- `docs/GUIDE_SOUTENANCE.md` — pitch, acteurs, démo détaillée
- `docs/MAITRISE_SOUTENANCE_7_POINTS.md` — points clés jury
- `docs/SCRIPT_VOIX_OFF_DEMO_BOTOSCHOOL.md` — voix off enregistrement vidéo (si présent)

---

*BoToSchool — Projet de Fin d’Études — Script oral consolidé.*
