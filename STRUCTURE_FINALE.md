# 📁 Structure Finale - Simple & Organisée

## 🎯 Structure Simplifiée

```
pfa-assistant-scolarite/
│
├── frontend/          # 🎨 INTERFACE UTILISATEUR
│   ├── components/    # Composants React
│   ├── hooks/         # Hooks personnalisés
│   ├── context/       # Context React
│   └── styles/        # Styles CSS
│
├── backend/           # 🔧 API & LOGIQUE MÉTIER
│   ├── services/      # Services métier
│   ├── middlewares/   # Middlewares
│   └── utils/         # Utilitaires backend
│
├── database/          # 🗄️ BASE DE DONNÉES
│   ├── prisma/        # Prisma ORM
│   └── db.ts          # Connexion DB
│
├── ai/                # 🤖 ASSISTANT IA
│   ├── rag/           # RAG (Recherche)
│   ├── voice/         # Assistant vocal
│   ├── assistant/     # Logique assistant
│   └── openai.ts      # Client OpenAI
│
├── app/               # ⚡ Next.js Routes (OBLIGATOIRE)
│   ├── api/           # Routes API
│   ├── dashboard/     # Page dashboard
│   ├── login/         # Page login
│   ├── assistant/     # Page assistant
│   └── admin/         # Page admin
│
└── docs/              # 📚 DOCUMENTATION
```

---

## 📂 Détails par Dossier

### 🎨 `frontend/` - Interface Utilisateur

**Contenu:**

- `components/` - Tous les composants React
- `hooks/` - Hooks personnalisés (useStudent, useChatHistory, etc.)
- `context/` - Context React (AuthContext)
- `styles/` - Styles CSS/Tailwind

**Exemples d'imports:**

```typescript
import { useStudent } from '@/frontend/hooks/useStudent'
import { AuthContext } from '@/frontend/context/AuthContext'
import { Button } from '@/frontend/components/ui/button'
```

---

### 🔧 `backend/` - API & Logique Métier

**Contenu:**

- `services/` - Services métier (à créer)
- `middlewares/` - Middlewares (à créer)
- `utils/` - Utilitaires (api-response, errors, validations, etc.)

**Exemples d'imports:**

```typescript
import { errorResponse } from '@/backend/utils/api-response'
import { validateInput } from '@/backend/utils/validations'
```

---

### 🗄️ `database/` - Base de Données

**Contenu:**

- `prisma/` - Prisma ORM (schema, migrations, seed)
- `db.ts` - Connexion Prisma client

**Exemples d'imports:**

```typescript
import { prisma } from '@/database/db'
```

---

### 🤖 `ai/` - Assistant IA

**Contenu:**

- `rag/` - RAG (retrieval, chunks, embeddings)
- `voice/` - Assistant vocal (stt, tts, state-machine)
- `assistant/` - Logique assistant (ai-assistant, ai-tools)
- `openai.ts` - Client OpenAI

**Exemples d'imports:**

```typescript
import { retrieveChunks } from '@/ai/rag/retrieval'
import { listenOnce } from '@/ai/voice/stt'
import { openai } from '@/ai/openai'
```

---

### ⚡ `app/` - Routes Next.js

**Contenu:**

- `api/` - Routes API (auth, chat, tts, etc.)
- `dashboard/` - Page dashboard
- `login/` - Page login
- `assistant/` - Page assistant
- `admin/` - Page admin

**Note:** Ce dossier doit rester à la racine pour Next.js App Router.

---

## 🔗 Imports avec Alias TypeScript

Les alias sont configurés dans `tsconfig.json`:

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

1. **Simple** : Structure claire et facile à comprendre
2. **Organisé** : Code groupé par fonctionnalité
3. **Lisible** : On sait où chercher chaque chose
4. **Maintenable** : Facile de modifier et d'ajouter
5. **Scalable** : Structure qui grandit bien

---

## 📝 Convention de Nommage

- **Composants** : `PascalCase.tsx` (ex: `Button.tsx`)
- **Hooks** : `useCamelCase.ts` (ex: `useStudent.ts`)
- **Services** : `name.service.ts` (ex: `auth.service.ts`)
- **Utils** : `kebab-case.ts` (ex: `api-response.ts`)

---

**Structure simple, claire et organisée ! ✨**
