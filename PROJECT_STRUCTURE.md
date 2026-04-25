# 📁 Structure du Projet - Portail Étudiant EMSI

## Vue d'ensemble

Ce document décrit la structure complète du projet organisée de manière logique pour faciliter la compréhension et la maintenance.

---

## 🗂️ Structure principale

```
student-portal-app/
│
├── 📱 FRONTEND
│   ├── app/                          # Pages Next.js (App Router)
│   │   ├── dashboard/                # Dashboard étudiant
│   │   ├── assistant/                # Assistant vocal
│   │   ├── login/                    # Authentification étudiant
│   │   ├── admin/                    # Panneau administrateur
│   │   ├── settings/                 # Paramètres utilisateur
│   │   └── api/                      # Routes API (Backend)
│   │
│   └── components/                    # Composants React
│       ├── dashboard/                 # Composants dashboard
│       ├── assistant/                # Composants assistant
│       ├── assistant-voice/          # Composants assistant vocal
│       ├── chat-core/                # Composants chat
│       ├── chat-pro/                 # Chat professionnel
│       ├── admin-ui/                 # Composants admin
│       ├── dashboard-v2/             # Dashboard V2
│       ├── effects/                  # Effets visuels
│       └── ui/                       # Composants UI de base
│
├── 🔧 BACKEND
│   ├── app/api/                      # Routes API Next.js
│   │   ├── auth/                     # Authentification
│   │   ├── admin/                    # Routes admin
│   │   ├── chat/                     # Chat assistant
│   │   ├── tts/                      # Text-to-Speech
│   │   ├── attestations/              # Gestion attestations
│   │   └── health/                    # Health check
│   │
│   └── lib/                          # Logique métier
│       ├── ai-assistant-enhanced.ts   # Assistant IA
│       ├── ai-tools.ts               # Outils IA
│       ├── auth.ts                   # Authentification
│       ├── admin/                    # Utilitaires admin
│       ├── api/                      # Helpers API
│       ├── services/                 # Services métier
│       ├── voice/                    # Logique vocale
│       └── rag/                      # RAG (Retrieval)
│
├── 🗄️ DATABASE
│   └── prisma/                       # Prisma ORM
│       ├── schema.prisma             # Schéma de base de données
│       ├── migrations/               # Migrations
│       ├── seed.ts                   # Données de test
│       └── dev.db                    # Base SQLite (dev)
│
├── ⚙️ CONFIGURATION
│   ├── next.config.mjs               # Configuration Next.js
│   ├── tsconfig.json                 # Configuration TypeScript
│   ├── tailwind.config.js            # Configuration Tailwind
│   ├── .env.local                    # Variables d'environnement
│   └── .vscode/                      # Configuration VSCode
│
├── 📚 DOCUMENTATION
│   └── docs/                         # Documentation complète
│       ├── PRESENTATION.md           # Guide de présentation
│       ├── PROJECT_REPORT.md         # Rapport complet
│       ├── DATABASE_REPORT.md        # Rapport base de données
│       └── ARCHITECTURE.md          # Architecture technique
│
└── 🛠️ SCRIPTS
    └── scripts/                      # Scripts utilitaires
        ├── create-admin.ts           # Créer un admin
        ├── db-check.ts               # Vérifier la DB
        └── ...
```

---

## 📱 Frontend

### Pages (app/)
- **Dashboard** : Interface principale pour les étudiants
- **Assistant** : Assistant vocal avec robot 3D
- **Login** : Authentification étudiant
- **Admin** : Panneau d'administration complet

### Composants (components/)
Organisés par fonctionnalité pour faciliter la maintenance :
- `dashboard/` - Composants spécifiques au dashboard
- `assistant/` - Composants de l'assistant conversationnel
- `assistant-voice/` - Composants de l'assistant vocal
- `admin-ui/` - Composants pour l'interface admin
- `ui/` - Composants UI réutilisables (shadcn/ui)

---

## 🔧 Backend

### API Routes (app/api/)
Routes organisées par domaine :
- `auth/` - Authentification (login, logout, refresh)
- `admin/` - Routes administrateur
- `chat/` - Chat avec l'assistant IA
- `tts/` - Text-to-Speech
- `attestations/` - Gestion des attestations

### Services (lib/)
Logique métier organisée :
- `ai-assistant-enhanced.ts` - Assistant IA principal
- `auth.ts` - Gestion de l'authentification
- `api/` - Helpers pour les API
- `services/` - Services métier

---

## 🗄️ Base de données

### Prisma (prisma/)
- `schema.prisma` - Définition des modèles
- `migrations/` - Historique des migrations
- `seed.ts` - Données de test

### Modèles principaux
- `Student` - Étudiants
- `Admin` - Administrateurs
- `AttestationRequest` - Demandes d'attestations
- `ChatMessage` - Messages de conversation
- `KnowledgeDocument` - Base de connaissances

---

## 🎯 Principes d'organisation

1. **Séparation claire** : Frontend / Backend / Database
2. **Organisation par fonctionnalité** : Composants groupés par domaine
3. **Réutilisabilité** : Composants UI dans `components/ui/`
4. **Maintenabilité** : Code organisé et documenté

---

**Cette structure facilite la compréhension, la maintenance et l'évolution du projet.**

