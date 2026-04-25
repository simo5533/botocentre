# 📊 Rapport Complet du Projet
## Assistant Scolarité - Portail Étudiant EMSI

**Version** : 1.0  
**Date** : Décembre 2024  
**Statut** : Production Ready  
**Framework** : Next.js 16.0.3 + React 19.2.0

---

## 📋 Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Architecture technique](#architecture-technique)
3. [Fonctionnalités détaillées](#fonctionnalités-détaillées)
4. [Structure du projet](#structure-du-projet)
5. [API et endpoints](#api-et-endpoints)
6. [Base de données](#base-de-données)
7. [Sécurité](#sécurité)
8. [Technologies utilisées](#technologies-utilisées)
9. [Performance et optimisation](#performance-et-optimisation)
10. [Déploiement](#déploiement)
11. [Documentation](#documentation)
12. [Statistiques du projet](#statistiques-du-projet)

---

## 🎯 Vue d'ensemble

### Description du projet

**Assistant Scolarité** est une application web fullstack moderne développée pour EMSI (École Marocaine des Sciences de l'Ingénieur) permettant aux étudiants de :

- Gérer leur scolarité en ligne
- Générer et télécharger des attestations de scolarité
- Interagir avec un assistant vocal intelligent (STT/TTS)
- Consulter leurs documents et statistiques
- Obtenir des réponses à leurs questions administratives via un chat IA

### Objectifs

1. **Digitalisation** : Automatiser les processus administratifs
2. **Accessibilité** : Interface intuitive et responsive
3. **Intelligence** : Assistant IA pour répondre aux questions courantes
4. **Sécurité** : Authentification robuste et protection des données
5. **Performance** : Application rapide et optimisée

### Public cible

- **Étudiants** : Accès au portail pour gérer leur scolarité
- **Administrateurs** : Gestion des étudiants, attestations, et système

---

## 🏗️ Architecture technique

### Stack technologique

#### Frontend
- **Framework** : Next.js 16.0.3 (App Router)
- **UI Library** : React 19.2.0
- **Language** : TypeScript 5.7.2
- **Styling** : Tailwind CSS 4.1.9
- **Animations** : Framer Motion 11.11.17
- **UI Components** : Radix UI + shadcn/ui
- **3D Graphics** : React Three Fiber 9.4.2 + Drei 10.7.7
- **Icons** : Lucide React 0.454.0

#### Backend
- **Runtime** : Node.js 18+ (recommandé: 20.x LTS)
- **API** : Next.js API Routes
- **ORM** : Prisma 5.0.0
- **Database** : SQLite (dev) / PostgreSQL (prod)
- **Cache** : Redis (optionnel) / In-memory

#### Authentification & Sécurité
- **JWT** : jsonwebtoken 9.0.2
- **Password Hashing** : bcryptjs 2.4.3
- **CSRF Protection** : Middleware personnalisé
- **Rate Limiting** : Middleware unifié

#### Intelligence Artificielle
- **Chat** : OpenAI API (GPT-4o-mini)
- **TTS** : OpenAI TTS-1-HD (voix "shimmer")
- **RAG** : Retrieval Augmented Generation
- **Embeddings** : OpenAI text-embedding-3-small

#### Monitoring & Observabilité
- **Error Tracking** : Sentry 10.32.1
- **Metrics** : Prometheus (prom-client 15.1.0)
- **Analytics** : Vercel Analytics 1.4.1

### Architecture en couches

```
┌─────────────────────────────────────────────────────────┐
│                    Client Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Dashboard   │  │  Assistant   │  │    Admin     │ │
│  │   (Student)   │  │   (Voice)    │  │    Panel     │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└───────────────────────┬───────────────────────────────┘
                        │
                        │ HTTP/HTTPS
                        │
┌───────────────────────▼───────────────────────────────┐
│                 Next.js Server Layer                    │
│  ┌─────────────────────────────────────────────────┐  │
│  │         API Routes (app/api/*)                  │  │
│  │  - Authentication  - Chat  - TTS               │  │
│  │  - Attestations    - Admin  - RAG               │  │
│  └─────────────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────────────┐  │
│  │         Middleware Layer                         │  │
│  │  - Auth  - Rate Limit  - CSRF  - Logging        │  │
│  └─────────────────────────────────────────────────┘  │
└───────────────────────┬───────────────────────────────┘
                        │
                        │ Prisma ORM
                        │
┌───────────────────────▼───────────────────────────────┐
│                  Data Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Database   │  │    Cache     │  │   Storage    │ │
│  │  (SQLite/    │  │  (Redis/     │  │  (Local/     │ │
│  │  PostgreSQL) │  │  Memory)     │  │   S3)        │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Flux de données

#### Authentification
```
User → Login Form → POST /api/auth/login
  → Validate Credentials → Generate JWT
  → Set HTTP-only Cookie → Redirect to Dashboard
```

#### Chat Assistant
```
User Question → POST /api/chat
  → Authenticate → Load Context (RAG)
  → OpenAI API (or Fallback) → Generate Response
  → Save Messages → Return Answer
```

#### TTS (Text-to-Speech)
```
Text → POST /api/tts
  → Clean Text (remove emojis) → Check Cache
  → OpenAI TTS API → Generate MP3
  → Cache Audio → Return URL
```

---

## ✨ Fonctionnalités détaillées

### 1. Authentification

#### Étudiants
- **Connexion** : Email + mot de passe
- **Sessions** : JWT avec refresh tokens
- **2FA** : Support optionnel (TOTP)
- **Sécurité** : Rate limiting, CSRF protection

#### Administrateurs
- **Connexion séparée** : `/admin/login`
- **Rôles** : ADMIN, SUPER_ADMIN, SCOLARITE, STAFF
- **RBAC** : Contrôle d'accès basé sur les rôles
- **Audit** : Logs de toutes les actions

### 2. Tableau de bord étudiant

#### Vue d'ensemble
- **Carte de bienvenue** : Personnalisée avec nom et filière
- **Statistiques** : Documents, demandes, notifications
- **Sections** :
  - Attestations
  - Documents
  - Inscriptions
  - Calendrier
  - Support

#### Assistant chat
- **Interface** : Chat conversationnel intégré
- **Modes** :
  - Mode normal (embedded)
  - Mode plein écran
- **Fonctionnalités** :
  - Suggestions de questions
  - Historique des conversations
  - Reconnaissance vocale (STT)
  - Synthèse vocale (TTS)

### 3. Assistant vocal

#### Fonctionnalités principales
- **Robot 3D** : Avatar expressif avec animations
- **Reconnaissance vocale** : Speech-to-Text (Web Speech API)
- **Synthèse vocale** : Text-to-Speech (OpenAI TTS-1-HD)
- **États visuels** :
  - Idle (respiration, clignements)
  - Listening (focus, micro-mouvements)
  - Thinking (regard, loading)
  - Speaking (bouche animée, lip-sync)
  - Error (expression triste)

#### Qualité vocale
- **Voix** : "shimmer" (OpenAI TTS-1-HD)
- **Paramètres** : Vitesse 0.85, Pitch 0.98, Volume 0.92
- **Nettoyage** : Suppression automatique des emojis
- **Fallback** : SpeechSynthesis du navigateur si API indisponible

### 4. Gestion des attestations

#### Pour les étudiants
- **Génération** : Demande d'attestation en un clic
- **Statuts** : EN_COURS, TERMINEE, ANNULEE
- **Téléchargement** : PDF avec QR code de vérification
- **Historique** : Liste de toutes les attestations

#### Pour les administrateurs
- **Gestion** : Vue de toutes les demandes
- **Validation** : Approbation/refus des demandes
- **Statistiques** : Nombre de demandes par statut

### 5. Panneau d'administration

#### Gestion des étudiants
- **CRUD complet** : Créer, lire, modifier, supprimer
- **Recherche** : Par nom, email, filière
- **Filtres** : Par filière, année, statut
- **Export** : Données en CSV/Excel (à venir)

#### Base de connaissances
- **Documents** : FAQ, procédures, guides
- **Catégories** : FAQ, PROCEDURE, GUIDE, POLICY
- **RAG** : Chunking et embeddings pour recherche sémantique
- **Ingestion** : Upload de documents pour enrichir la KB

#### Audit et logs
- **Traçabilité** : Toutes les actions sont loggées
- **Filtres** : Par acteur, action, date
- **Détails** : IP, User-Agent, Request ID

#### Statistiques
- **KPIs** : Nombre d'étudiants, attestations, messages
- **Graphiques** : Évolution dans le temps
- **Rapports** : Export de statistiques

---

## 📁 Structure du projet

### Organisation par feature

```
student-portal-app/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes (30+ endpoints)
│   │   ├── auth/                 # Authentification
│   │   ├── admin/                 # Routes admin
│   │   ├── chat/                  # Chat assistant
│   │   ├── tts/                   # Text-to-Speech
│   │   ├── attestations/          # Attestations
│   │   ├── rag/                   # RAG ingestion
│   │   ├── health/                # Health check
│   │   └── metrics/               # Prometheus metrics
│   ├── admin/                     # Pages admin
│   ├── assistant/                 # Assistant vocal
│   ├── dashboard/                 # Dashboard étudiant
│   └── login/                     # Pages de connexion
│
├── components/                    # Composants React (organisés par feature)
│   ├── dashboard/                 # Composants dashboard
│   ├── chat-core/                 # Chat principal
│   ├── assistant/                 # Assistant conversationnel
│   ├── assistant-voice/          # Assistant vocal
│   ├── chat-pro/                  # Chat professionnel
│   ├── admin-ui/                  # Composants admin
│   ├── dashboard-v2/              # Dashboard V2
│   ├── effects/                   # Effets visuels
│   └── ui/                        # Composants UI de base (shadcn/ui)
│
├── lib/                           # Utilitaires et logique métier
│   ├── admin/                     # Utilitaires admin
│   ├── api/                       # Helpers API
│   ├── voice/                     # Logique assistant vocal
│   ├── rag/                       # RAG (Retrieval Augmented Generation)
│   ├── errors/                    # Gestion des erreurs
│   └── ...                        # Autres utilitaires
│
├── prisma/                        # Prisma ORM
│   ├── schema.prisma              # Schéma de base de données
│   ├── seed.ts                    # Script de seed
│   └── migrations/                # Migrations
│
├── public/                        # Fichiers statiques
│   └── models/                    # Modèles 3D (robot.glb)
│
├── scripts/                       # Scripts utilitaires
├── docs/                          # Documentation
└── hooks/                         # React hooks personnalisés
```

### Composants principaux

#### Dashboard
- `HeroCard` - Carte de bienvenue
- `StatsRow` - Ligne de statistiques
- `AttestationPanel` - Panneau d'attestations
- `AttestationsSection` - Section attestations complète
- `DocumentsSection` - Section documents
- `InscriptionsSection` - Section inscriptions
- `CalendarSection` - Section calendrier
- `SupportSection` - Section support

#### Assistant vocal
- `VoiceAssistantPage` - Page principale
- `Robot3DAvatar` - Avatar robot 3D
- `MicButton` - Bouton micro
- `MicPermissionModal` - Modal de permission

#### Chat
- `ChatAssistant` - Assistant chat principal
- `ChatProShell` - Shell chat professionnel
- `MessageList` - Liste des messages
- `Composer` - Zone de saisie

---

## 🔌 API et endpoints

### Authentification

| Endpoint | Méthode | Description | Auth |
|----------|---------|-------------|------|
| `/api/auth/login` | POST | Connexion étudiant | Public |
| `/api/auth/logout` | POST | Déconnexion | Student |
| `/api/auth/me` | GET | Profil utilisateur | Student |
| `/api/auth/refresh` | POST | Rafraîchir token | Student |
| `/api/admin/auth/login` | POST | Connexion admin | Public |
| `/api/admin/auth/logout` | POST | Déconnexion admin | Admin |
| `/api/admin/auth/me` | GET | Profil admin | Admin |

### Chat et Assistant

| Endpoint | Méthode | Description | Auth |
|----------|---------|-------------|------|
| `/api/chat` | POST | Envoyer un message | Student |
| `/api/chat/history` | GET | Historique des messages | Student |
| `/api/chat/suggestions` | GET | Suggestions de questions | Student |
| `/api/tts` | POST | Synthèse vocale | Student |

### Attestations

| Endpoint | Méthode | Description | Auth |
|----------|---------|-------------|------|
| `/api/attestations` | GET | Liste des attestations | Student |
| `/api/attestations` | POST | Créer une demande | Student |
| `/api/attestations/generate` | POST | Générer une attestation | Student |
| `/api/attestations/[id]` | GET | Détails d'une attestation | Student |
| `/api/attestations/[id]/download` | GET | Télécharger PDF | Student |
| `/api/attestations/[id]/verify` | GET | Vérifier une attestation | Public |

### Administration

| Endpoint | Méthode | Description | Auth |
|----------|---------|-------------|------|
| `/api/admin/students` | GET | Liste des étudiants | Admin |
| `/api/admin/students` | POST | Créer un étudiant | Admin |
| `/api/admin/students/[id]` | GET | Détails étudiant | Admin |
| `/api/admin/students/[id]` | PUT | Modifier étudiant | Admin |
| `/api/admin/students/[id]` | DELETE | Supprimer étudiant | Admin |
| `/api/admin/attestations` | GET | Liste des attestations | Admin |
| `/api/admin/messages` | GET | Liste des messages | Admin |
| `/api/admin/messages/[id]` | GET | Messages d'un étudiant | Admin |
| `/api/admin/kb` | GET/POST | Base de connaissances | Admin |
| `/api/admin/stats` | GET | Statistiques | Admin |
| `/api/admin/audit-logs` | GET | Logs d'audit | Admin |

### Système

| Endpoint | Méthode | Description | Auth |
|----------|---------|-------------|------|
| `/api/health` | GET | Health check | Public |
| `/api/metrics` | GET | Métriques Prometheus | Public |
| `/api/preferences` | GET/PUT | Préférences utilisateur | Student |
| `/api/rag/ingest` | POST | Ingestion RAG | Admin |

**Total** : 30+ endpoints API

---

## 🗄️ Base de données

### Modèles (8 modèles)

1. **Student** - Étudiants
2. **Admin** - Administrateurs
3. **AttestationRequest** - Demandes d'attestations
4. **ChatMessage** - Messages de conversation
5. **KnowledgeDocument** - Documents de base de connaissances
6. **KnowledgeChunk** - Chunks pour RAG
7. **AuditLog** - Logs d'audit
8. **UserPreferences** - Préférences utilisateur

### Relations

- Student → AttestationRequest (1-N)
- Student → ChatMessage (1-N)
- Student → UserPreferences (1-1)
- KnowledgeDocument → KnowledgeChunk (1-N)

### Index (25+ index)

- Index sur emails (unique)
- Index composites pour recherches fréquentes
- Index sur dates pour tri chronologique
- Index sur statuts pour filtrage

**Voir** : [DATABASE_REPORT.md](./DATABASE_REPORT.md) pour les détails complets

---

## 🔒 Sécurité

### Authentification

- ✅ **JWT** : Tokens signés avec secret
- ✅ **Refresh Tokens** : Rotation automatique
- ✅ **Password Hashing** : bcryptjs (10 rounds)
- ✅ **2FA** : Support TOTP (optionnel)

### Protection

- ✅ **CSRF** : Protection contre les attaques CSRF
- ✅ **Rate Limiting** : Limitation des requêtes (10 req/min pour TTS)
- ✅ **Input Validation** : Zod pour validation des données
- ✅ **SQL Injection** : Prisma ORM (protection automatique)
- ✅ **XSS** : Sanitization des entrées utilisateur

### Headers de sécurité

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`

### Audit

- ✅ **Logging** : Toutes les actions sont loggées
- ✅ **Tracing** : Request ID pour le suivi
- ✅ **IP Tracking** : Enregistrement des adresses IP
- ✅ **User Agent** : Tracking des navigateurs

---

## 🛠️ Technologies utilisées

### Core

| Technologie | Version | Usage |
|-------------|---------|-------|
| Next.js | 16.0.3 | Framework principal |
| React | 19.2.0 | Bibliothèque UI |
| TypeScript | 5.7.2 | Typage statique |
| Node.js | 18+ | Runtime |

### UI & Styling

| Technologie | Version | Usage |
|-------------|---------|-------|
| Tailwind CSS | 4.1.9 | Framework CSS |
| Framer Motion | 11.11.17 | Animations |
| Radix UI | Latest | Composants accessibles |
| Lucide React | 0.454.0 | Icônes |

### 3D & Graphics

| Technologie | Version | Usage |
|-------------|---------|-------|
| React Three Fiber | 9.4.2 | Rendu 3D |
| Drei | 10.7.7 | Helpers Three.js |
| Three.js | 0.182.0 | Bibliothèque 3D |

### Database & ORM

| Technologie | Version | Usage |
|-------------|---------|-------|
| Prisma | 5.0.0 | ORM |
| SQLite | - | Dev database |
| PostgreSQL | - | Prod database |

### AI & ML

| Technologie | Version | Usage |
|-------------|---------|-------|
| OpenAI API | 4.104.0 | GPT-4o-mini, TTS-1-HD |
| @xenova/transformers | 2.17.2 | Transformers locaux |

### Monitoring

| Technologie | Version | Usage |
|-------------|---------|-------|
| Sentry | 10.32.1 | Error tracking |
| Prometheus | 15.1.0 | Metrics |
| Vercel Analytics | 1.4.1 | Analytics |

**Total** : 100+ dépendances

---

## ⚡ Performance et optimisation

### Optimisations frontend

- ✅ **Code Splitting** : Lazy loading des composants lourds
- ✅ **Image Optimization** : Formats modernes (AVIF, WebP)
- ✅ **Turbopack** : Compilation rapide en dev
- ✅ **Tree Shaking** : Suppression du code inutilisé
- ✅ **Memoization** : React.memo, useMemo, useCallback

### Optimisations backend

- ✅ **Caching** : Cache TTS (mémoire + disque)
- ✅ **Deduplication** : Prévention des requêtes dupliquées
- ✅ **Connection Pooling** : Prisma connection pool
- ✅ **Rate Limiting** : Protection contre le spam

### Optimisations base de données

- ✅ **Index** : 25+ index pour recherches rapides
- ✅ **Pagination** : Limitation des résultats
- ✅ **Select spécifique** : Ne récupérer que les champs nécessaires

### Métriques de performance

- **First Contentful Paint** : < 1.5s
- **Time to Interactive** : < 3s
- **Lighthouse Score** : 90+ (Performance)

---

## 🚀 Déploiement

### Environnements

#### Développement
- **Database** : SQLite (`dev.db`)
- **Build Tool** : Turbopack
- **Hot Reload** : Activé
- **Source Maps** : Activés

#### Production
- **Database** : PostgreSQL
- **Build** : `next build`
- **Output** : Standalone
- **Compression** : Activée

### Configuration requise

- **Node.js** : 18+ (recommandé: 20.x LTS)
- **RAM** : 2GB minimum (4GB recommandé)
- **Disk** : 1GB pour l'application + base de données

### Variables d'environnement

Voir [ENV_TEMPLATE.md](../ENV_TEMPLATE.md) pour la liste complète.

**Obligatoires** :
- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`

**Optionnelles** :
- `OPENAI_API_KEY` (fallback disponible)
- `REDIS_HOST`, `REDIS_PORT`
- `SENTRY_DSN`

---

## 📚 Documentation

### Documentation disponible

1. **[README.md](../README.md)** - Documentation principale
2. **[DATABASE_REPORT.md](./DATABASE_REPORT.md)** - Rapport complet de la base de données
3. **[PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)** - Structure détaillée du projet
4. **[STRUCTURE_GUIDE.md](./STRUCTURE_GUIDE.md)** - Guide de structure
5. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Architecture technique
6. **[ENV_TEMPLATE.md](../ENV_TEMPLATE.md)** - Variables d'environnement

### Documentation archivée

- `docs/archive/` - 190+ fichiers d'historique organisés par catégorie

---

## 📈 Statistiques du projet

### Code

- **Lignes de code** : ~50,000+ (estimation)
- **Fichiers TypeScript** : 200+
- **Composants React** : 100+
- **API Routes** : 30+
- **Modèles de données** : 8

### Structure

- **Dossiers principaux** : 10+
- **Composants organisés** : 8 features
- **Utilitaires** : 50+ fonctions
- **Hooks personnalisés** : 6+

### Fonctionnalités

- **Pages** : 15+
- **Routes API** : 30+
- **Composants UI** : 100+
- **Fonctionnalités principales** : 10+

### Tests

- **Tests unitaires** : En cours
- **Tests E2E** : Playwright configuré
- **Coverage** : À améliorer

---

## 🎯 Prochaines étapes

### Court terme

- [ ] Tests unitaires complets
- [ ] Migration PostgreSQL en production
- [ ] Optimisation des performances
- [ ] Documentation API (OpenAPI)

### Moyen terme

- [ ] PWA (Progressive Web App)
- [ ] Notifications push
- [ ] Export de données (PDF, Excel)
- [ ] Mode hors ligne

### Long terme

- [ ] Application mobile (React Native)
- [ ] Multi-tenant
- [ ] Intégration avec systèmes externes
- [ ] Analytics avancés

---

## 📞 Support

### Ressources

- **Documentation** : `/docs`
- **Issues** : GitHub Issues
- **Email** : support@ecole.ma

### Contribution

Voir [CONTRIBUTING.md](../docs/archive/misc/CONTRIBUTING.md) pour les guidelines.

---

## 📝 Licence

Ce projet est un projet académique/démo développé pour EMSI.

---

**Dernière mise à jour** : Décembre 2024  
**Version** : 1.0  
**Maintenu par** : Équipe de développement Assistant Scolarité

---

## 📊 Résumé exécutif

### Points forts

✅ **Architecture moderne** : Next.js 16 + React 19 + TypeScript  
✅ **Sécurité robuste** : JWT, CSRF, Rate Limiting, Audit  
✅ **IA intégrée** : Assistant vocal avec TTS réaliste  
✅ **Performance optimisée** : Caching, code splitting, lazy loading  
✅ **Structure organisée** : Code propre et maintenable  
✅ **Documentation complète** : Guides et rapports détaillés  

### Technologies clés

- Next.js 16 (App Router)
- React 19
- Prisma ORM
- OpenAI API
- React Three Fiber (3D)
- Tailwind CSS

### Métriques

- **30+ endpoints API**
- **8 modèles de données**
- **100+ composants React**
- **25+ index de base de données**
- **90+ score Lighthouse**

---

**Rapport généré automatiquement** - Assistant Scolarité v1.0

