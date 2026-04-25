# 🏗️ Architecture du Projet - Portail Étudiant EMSI

## Vue d'ensemble

Ce document décrit l'architecture du projet de manière claire et structurée pour faciliter la compréhension et la présentation.

---

## 📐 Architecture en couches

### 1. Frontend (Interface Utilisateur)

**Localisation** : `app/` et `components/`

#### Pages (app/)
- `app/dashboard/` - Tableau de bord étudiant
- `app/assistant/` - Assistant vocal
- `app/login/` - Authentification
- `app/admin/` - Panneau d'administration

#### Composants (components/)
- `components/dashboard/` - Composants spécifiques au dashboard
- `components/assistant/` - Composants de l'assistant
- `components/admin-ui/` - Composants pour l'admin
- `components/ui/` - Composants UI réutilisables (shadcn/ui)

**Technologies** : React 19, Next.js 16, TypeScript, Tailwind CSS

---

### 2. Backend (Logique métier)

**Localisation** : `app/api/` et `lib/`

#### API Routes (app/api/)
- `app/api/auth/` - Authentification (login, logout, me, refresh)
- `app/api/chat/` - Chat avec l'assistant IA
- `app/api/tts/` - Text-to-Speech
- `app/api/attestations/` - Gestion des attestations
- `app/api/admin/` - Routes administrateur

#### Services (lib/)
- `lib/ai-assistant-enhanced.ts` - Logique de l'assistant IA
- `lib/auth.ts` - Gestion de l'authentification
- `lib/api/` - Helpers pour les API
- `lib/services/` - Services métier

**Technologies** : Next.js API Routes, TypeScript, Prisma ORM

---

### 3. Base de données

**Localisation** : `prisma/`

#### Fichiers principaux
- `prisma/schema.prisma` - Schéma de base de données
- `prisma/migrations/` - Historique des migrations
- `prisma/seed.ts` - Données de test

#### Modèles principaux
- `Student` - Étudiants
- `Admin` - Administrateurs
- `AttestationRequest` - Demandes d'attestations
- `ChatMessage` - Messages de conversation
- `KnowledgeDocument` - Base de connaissances

**Technologies** : Prisma ORM, SQLite (dev) / PostgreSQL (prod)

---

### 4. Configuration

**Localisation** : Racine du projet

#### Fichiers de configuration
- `next.config.mjs` - Configuration Next.js
- `tsconfig.json` - Configuration TypeScript
- `tailwind.config.js` - Configuration Tailwind CSS
- `.env` - Variables d'environnement

---

## 🔄 Flux de données

### Authentification
```
User → Login Form → POST /api/auth/login
  → Validate Credentials → Generate JWT
  → Set HTTP-only Cookie → Redirect to Dashboard
```

### Chat Assistant
```
User Question → POST /api/chat
  → Authenticate → Load Context (RAG)
  → OpenAI API → Generate Response
  → Save Messages → Return Answer
```

### TTS (Text-to-Speech)
```
Text → POST /api/tts
  → Clean Text → Check Cache
  → OpenAI TTS API → Generate MP3
  → Cache Audio → Return URL
```

---

## 🔐 Sécurité

### Authentification
- JWT tokens avec rotation
- HTTP-only cookies
- Refresh tokens

### Protection
- CSRF protection
- Rate limiting
- Input validation (Zod)
- SQL injection protection (Prisma ORM)

---

## 📊 Performance

### Optimisations frontend
- Code splitting automatique
- Image optimization
- Lazy loading
- Memoization

### Optimisations backend
- Caching (TTS, API responses)
- Connection pooling (Prisma)
- Pagination

---

## 🧪 Tests

### Structure
- `__tests__/e2e/` - Tests end-to-end
- `__tests__/integration/` - Tests d'intégration
- `__tests__/lib/` - Tests unitaires

**Technologies** : Jest, Playwright

---

## 📦 Déploiement

### Environnements
- **Development** : SQLite, Turbopack
- **Production** : PostgreSQL, Optimized build

### Configuration
- Variables d'environnement via `.env`
- Docker support (`Dockerfile`, `docker-compose.yml`)

---

## 🔧 Outils de développement

### VSCode
- Configuration dans `.vscode/`
- Extensions recommandées
- Debugging configuré

### Scripts npm
- `npm run dev` - Développement
- `npm run build` - Build production
- `npm run prisma:studio` - Interface DB

---

**Cette architecture garantit une séparation claire des responsabilités et facilite la maintenance et l'évolution du projet.**

