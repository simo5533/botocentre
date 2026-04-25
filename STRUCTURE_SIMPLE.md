# 📁 Structure Simple & Organisée

## 🎯 Vue d'Ensemble

Structure ultra-simple et facile à comprendre :

```
student-portal-app/
│
├── 📱 frontend/          # Interface Utilisateur
│   ├── components/      # Composants React
│   ├── hooks/          # Hooks personnalisés
│   ├── context/        # Context React
│   └── styles/         # Styles CSS
│
├── ⚙️ backend/          # API & Services
│   ├── services/       # Services métier
│   ├── middlewares/     # Middlewares
│   └── utils/          # Utilitaires
│
├── 🗄️ database/         # Base de Données
│   ├── prisma/         # Prisma ORM
│   └── db.ts           # Connexion DB
│
├── 🤖 ai/               # Intelligence Artificielle
│   ├── rag/            # Recherche (RAG)
│   ├── voice/          # Assistant vocal
│   ├── assistant/      # Logique assistant
│   └── openai.ts        # Client OpenAI
│
├── ⚡ app/              # Routes Next.js
│   ├── api/            # API Routes
│   ├── dashboard/      # Page dashboard
│   ├── login/          # Page login
│   ├── assistant/     # Page assistant
│   └── admin/          # Page admin
│
└── 📚 docs/             # Documentation
```

---

## 📂 Détails par Dossier

### 📱 `frontend/` - Interface Utilisateur

**Rôle :** Tout ce qui est visible par l'utilisateur

```
frontend/
├── components/         # Composants React réutilisables
│   ├── ui/            # Composants UI de base
│   ├── dashboard/     # Composants dashboard
│   ├── assistant/     # Composants assistant
│   └── admin/         # Composants admin
│
├── hooks/              # Hooks React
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

**Exemples d'imports :**

```typescript
import { Button } from '@/frontend/components/ui/button'
import { useStudent } from '@/frontend/hooks/useStudent'
```

---

### ⚙️ `backend/` - API & Services

**Rôle :** Logique métier et services backend

```
backend/
├── services/          # Services métier
│   └── (à créer)
│
├── middlewares/       # Middlewares
│   └── (à créer)
│
└── utils/            # Utilitaires
    ├── api-response.ts
    ├── errors.ts
    ├── validations.ts
    └── sanitize.ts
```

**Exemples d'imports :**

```typescript
import { errorResponse } from '@/backend/utils/api-response'
import { validateInput } from '@/backend/utils/validations'
```

---

### 🗄️ `database/` - Base de Données

**Rôle :** Tout ce qui concerne la base de données

```
database/
├── prisma/
│   ├── schema.prisma   # Modèles de données
│   ├── migrations/     # Migrations
│   └── seed.ts         # Données de test
│
└── db.ts               # Connexion Prisma
```

**Exemples d'imports :**

```typescript
import { prisma } from '@/database/db'
```

---

### 🤖 `ai/` - Intelligence Artificielle

**Rôle :** Tout ce qui concerne l'IA

```
ai/
├── rag/               # Recherche augmentée
│   ├── retrieval.ts   # Recherche de chunks
│   ├── ingestion.ts   # Ingestion de documents
│   └── embeddings.ts  # Embeddings
│
├── voice/             # Assistant vocal
│   ├── stt.ts         # Speech-to-Text
│   ├── tts.ts         # Text-to-Speech
│   └── stateMachine.ts # Machine à états
│
├── assistant/         # Logique assistant
│   ├── ai-assistant-enhanced.ts
│   ├── ai-tools.ts
│   └── conversation-memory.ts
│
└── openai.ts          # Client OpenAI
```

**Exemples d'imports :**

```typescript
import { retrieveChunks } from '@/ai/rag/retrieval'
import { listenOnce } from '@/ai/voice/stt'
import { openai } from '@/ai/openai'
```

---

### ⚡ `app/` - Routes Next.js

**Rôle :** Routes et pages (obligatoire pour Next.js)

```
app/
├── api/               # Routes API
│   ├── auth/         # Authentification
│   ├── chat/         # Chat assistant
│   ├── tts/          # Text-to-Speech
│   └── attestations/ # Attestations
│
├── dashboard/        # Page dashboard
├── login/            # Page login
├── assistant/        # Page assistant
└── admin/            # Page admin
```

**Note :** Ce dossier doit rester à la racine pour Next.js App Router.

---

## 🎨 Règles de Nommage

### Fichiers

- **Composants** : `PascalCase.tsx` (ex: `Button.tsx`)
- **Hooks** : `useCamelCase.ts` (ex: `useStudent.ts`)
- **Services** : `name.service.ts` (ex: `auth.service.ts`)
- **Utils** : `kebab-case.ts` (ex: `api-response.ts`)

### Dossiers

- **Composants** : `kebab-case/` (ex: `assistant-voice/`)
- **Pages** : `kebab-case/` (ex: `dashboard/`)

---

## 🔗 Imports avec Alias

Les alias sont configurés dans `tsconfig.json` :

```json
{
  "paths": {
    "@/*": ["./*"],
    "@/frontend/*": ["./frontend/*"],
    "@/backend/*": ["./backend/*"],
    "@/database/*": ["./database/*"],
    "@/ai/*": ["./ai/*"]
  }
}
```

---

## ✅ Avantages

1. **Simple** : Structure claire et intuitive
2. **Organisé** : Code groupé par fonctionnalité
3. **Lisible** : On sait où chercher chaque chose
4. **Maintenable** : Facile de modifier et d'ajouter
5. **Scalable** : Structure qui grandit bien

---

## 📝 Convention

- **Frontend** → Tout ce qui est UI va dans `frontend/`
- **Backend** → Toute la logique métier va dans `backend/`
- **Database** → Tout ce qui est DB va dans `database/`
- **AI** → Tout ce qui est IA va dans `ai/`
- **Routes** → Les routes Next.js restent dans `app/`

---

**Structure simple, claire et organisée ! ✨**
