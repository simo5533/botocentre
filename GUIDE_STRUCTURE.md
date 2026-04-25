# 📖 Guide de la Structure - Simple & Visuel

## 🎯 Structure en 5 Dossiers

```
student-portal-app/
│
├── 📱 frontend/     → Interface Utilisateur (UI)
├── ⚙️ backend/      → API & Services
├── 🗄️ database/     → Base de Données
├── 🤖 ai/           → Intelligence Artificielle
└── ⚡ app/           → Routes Next.js
```

---

## 📱 Frontend - Interface Utilisateur

**Où trouver :**

- Composants React → `frontend/components/`
- Hooks personnalisés → `frontend/hooks/`
- Context React → `frontend/context/`
- Styles CSS → `frontend/styles/`

**Exemple :**

```typescript
import { Button } from '@/frontend/components/ui/button'
import { useStudent } from '@/frontend/hooks/useStudent'
```

---

## ⚙️ Backend - API & Services

**Où trouver :**

- Services métier → `backend/services/`
- Middlewares → `backend/middlewares/`
- Utilitaires → `backend/utils/`

**Exemple :**

```typescript
import { errorResponse } from '@/backend/utils/api-response'
import { validateInput } from '@/backend/utils/validations'
```

---

## 🗄️ Database - Base de Données

**Où trouver :**

- Prisma ORM → `database/prisma/`
- Connexion DB → `database/db.ts`

**Exemple :**

```typescript
import { prisma } from '@/database/db'
```

---

## 🤖 AI - Intelligence Artificielle

**Où trouver :**

- RAG (Recherche) → `ai/rag/`
- Voice (Vocal) → `ai/voice/`
- Assistant → `ai/assistant/`
- OpenAI → `ai/openai.ts`

**Exemple :**

```typescript
import { retrieveChunks } from '@/ai/rag/retrieval'
import { listenOnce } from '@/ai/voice/stt'
import { openai } from '@/ai/openai'
```

---

## ⚡ App - Routes Next.js

**Où trouver :**

- Routes API → `app/api/`
- Pages → `app/dashboard/`, `app/login/`, etc.

**Note :** Ce dossier doit rester à la racine pour Next.js.

---

## 🎨 Règles Simples

1. **UI** → `frontend/`
2. **Logique** → `backend/`
3. **DB** → `database/`
4. **IA** → `ai/`
5. **Routes** → `app/`

---

**C'est tout ! Structure simple et claire. ✨**
