# 📁 Structure du Projet - Simple & Organisée

## 🎯 Vue d'ensemble

Structure simplifiée et facile à comprendre pour le projet **Assistant Scolarité**.

```
pfa-assistant-scolarite/
│
├── frontend/                      # 🎨 INTERFACE UTILISATEUR
│   ├── components/               # Composants React
│   ├── hooks/                    # Hooks personnalisés
│   ├── context/                  # Context React
│   └── styles/                  # Styles CSS/Tailwind
│
├── backend/                       # 🔧 API & LOGIQUE MÉTIER
│   ├── services/                 # Services métier
│   ├── middlewares/              # Middlewares
│   └── utils/                   # Utilitaires backend
│
├── database/                      # 🗄️ BASE DE DONNÉES
│   └── prisma/                   # Prisma ORM
│
├── ai/                            # 🤖 ASSISTANT IA
│   ├── rag/                      # RAG (Recherche)
│   ├── voice/                    # Assistant vocal
│   └── prompts/                  # Templates prompts
│
├── app/                           # ⚡ Next.js (Routes)
│   ├── api/                      # Routes API
│   ├── dashboard/                # Page dashboard
│   ├── login/                    # Page login
│   ├── assistant/               # Page assistant
│   └── admin/                    # Page admin
│
└── docs/                          # 📚 DOCUMENTATION
```

---

## 📂 Détails par Dossier

### 🎨 `frontend/` - Interface Utilisateur

**Rôle:** Tout ce qui concerne l'interface utilisateur (UI)

```
frontend/
├── components/          # Composants React réutilisables
│   ├── layout/        # Navbar, Sidebar, Layout
│   ├── dashboard/     # Composants dashboard
│   ├── assistant/     # Composants assistant
│   ├── admin/         # Composants admin
│   └── ui/            # Composants UI de base (shadcn/ui)
│
├── hooks/              # Hooks React personnalisés
│   ├── useStudent.ts
│   ├── useChatHistory.ts
│   └── useClickToTalk.ts
│
├── context/            # Context React
│   └── AuthContext.tsx
│
└── styles/             # Styles CSS
    └── assistant-voice.css
```

**Exemples:**

- `frontend/components/dashboard/StatsCard.tsx`
- `frontend/hooks/useStudent.ts`
- `frontend/context/AuthContext.tsx`

---

### 🔧 `backend/` - API & Logique Métier

**Rôle:** Logique métier et services backend

```
backend/
├── services/           # Services métier
│   ├── auth.service.ts
│   ├── attestation.service.ts
│   └── chat.service.ts
│
├── middlewares/        # Middlewares
│   ├── auth.middleware.ts
│   └── role.middleware.ts
│
└── utils/             # Utilitaires backend
    ├── api-response.ts
    ├── errors.ts
    └── validations.ts
```

**Exemples:**

- `backend/services/auth.service.ts` - Gestion authentification
- `backend/middlewares/auth.middleware.ts` - Vérification auth
- `backend/utils/api-response.ts` - Format réponses API

---

### 🗄️ `database/` - Base de Données

**Rôle:** Tout ce qui concerne la base de données

```
database/
├── prisma/
│   ├── schema.prisma      # Modèles de données
│   ├── migrations/        # Migrations Prisma
│   └── seed.ts            # Données de test
│
└── db.ts                  # Connexion Prisma client
```

**Exemples:**

- `database/prisma/schema.prisma` - Définition des modèles
- `database/db.ts` - Client Prisma

---

### 🤖 `ai/` - Assistant IA

**Rôle:** Tout ce qui concerne l'assistant IA

```
ai/
├── rag/                 # RAG (Recherche augmentée)
│   ├── retrieval.ts    # Recherche de chunks
│   ├── chunks.ts       # Gestion des chunks
│   └── embeddings.ts   # Embeddings vectoriels
│
├── voice/               # Assistant vocal
│   ├── stt.ts          # Speech-to-Text
│   ├── tts.ts          # Text-to-Speech
│   └── state-machine.ts # Machine à états
│
├── prompts/             # Templates prompts
│   ├── system.prompt.ts
│   └── assistant.prompt.ts
│
└── openai.ts            # Client OpenAI
```

**Exemples:**

- `ai/rag/retrieval.ts` - Recherche dans la base de connaissances
- `ai/voice/stt.ts` - Reconnaissance vocale
- `ai/openai.ts` - Client OpenAI

---

### ⚡ `app/` - Next.js Routes

**Rôle:** Routes Next.js (App Router) - **OBLIGATOIRE pour Next.js**

```
app/
├── api/                 # Routes API
│   ├── auth/           # /api/auth/*
│   ├── chat/           # /api/chat
│   ├── tts/            # /api/tts
│   └── attestations/   # /api/attestations/*
│
├── dashboard/           # Page /dashboard
├── login/               # Page /login
├── assistant/           # Page /assistant
└── admin/               # Page /admin
```

**Note:** Ce dossier doit rester à la racine pour Next.js.

---

### 📚 `docs/` - Documentation

**Rôle:** Documentation du projet

```
docs/
├── uml/                 # Diagrammes UML
├── reports/             # Rapports d'analyse
├── guides/              # Guides utilisateur
└── archive/             # Archives
```

---

## 🔗 Imports

Avec cette structure, les imports seront plus clairs:

```typescript
// Avant
import { useStudent } from '@/hooks/useStudent'
import { authService } from '@/lib/auth'
import { retrieveChunks } from '@/lib/rag/retrieval'

// Après (plus clair)
import { useStudent } from '@/frontend/hooks/useStudent'
import { authService } from '@/backend/services/auth.service'
import { retrieveChunks } from '@/ai/rag/retrieval'
```

---

## ✅ Avantages

1. **Simple à expliquer** : Chaque dossier a un rôle clair
2. **Facile à naviguer** : On sait où chercher chaque chose
3. **Organisé** : Code groupé par fonctionnalité
4. **Maintenable** : Facile de modifier et d'ajouter des fonctionnalités
5. **Scalable** : Structure qui grandit bien avec le projet

---

## 🚀 Comment Utiliser

1. **Frontend** → Tout ce qui est UI va dans `frontend/`
2. **Backend** → Toute la logique métier va dans `backend/`
3. **Database** → Tout ce qui est DB va dans `database/`
4. **AI** → Tout ce qui est IA va dans `ai/`
5. **Routes** → Les routes Next.js restent dans `app/`

---

**Cette structure est simple, claire et facile à expliquer ! 🎉**
