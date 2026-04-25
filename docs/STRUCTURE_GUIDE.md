# 📖 Guide de Structure du Projet

Guide complet pour comprendre et naviguer dans la structure du projet **Assistant Scolarité**.

## 🎯 Principes d'organisation

### 1. Organisation par Feature
Les composants sont organisés par **feature** (dashboard, chat, assistant, admin) plutôt que par type (components, pages, utils).

### 2. Exports centralisés
Chaque dossier de feature contient un `index.ts` qui exporte tous les composants, facilitant les imports :
```typescript
// ✅ Bon - Import depuis index
import { HeroCard, StatsRow } from "@/components/dashboard"

// ❌ Éviter - Import direct
import { HeroCard } from "@/components/dashboard/hero-card"
```

### 3. Nommage cohérent
- **Composants** : PascalCase (`HeroCard.tsx`)
- **Fichiers utilitaires** : camelCase (`text-utils.ts`)
- **Dossiers** : kebab-case (`chat-core/`)

## 📂 Structure détaillée

### `/components` - Composants React

```
components/
├── index.ts                 # Export centralisé de tous les composants
├── ui/                      # Composants UI de base (shadcn/ui)
├── dashboard/               # Composants dashboard
│   ├── index.ts            # Exports centralisés
│   ├── hero-card.tsx
│   ├── stats-row.tsx
│   └── ...
├── chat-core/              # Composants chat principaux
│   ├── index.ts
│   ├── ChatAssistant.tsx
│   └── ChatMessageItem.tsx
├── assistant/              # Assistant conversationnel avancé
│   ├── index.ts
│   ├── chat/
│   └── layout/
├── assistant-voice/        # Assistant vocal
├── chat-pro/               # Chat professionnel
├── admin-ui/               # Composants admin
├── dashboard-v2/           # Dashboard V2
├── effects/                # Effets visuels
├── ErrorBoundary.tsx       # Gestion des erreurs
├── ProtectedRoute.tsx      # Route protégée
├── navbar.tsx              # Navigation
└── sidebar.tsx             # Barre latérale
```

### `/lib` - Utilitaires et logique métier

```
lib/
├── admin/                  # Utilitaires admin
├── api/                    # Helpers API
├── voice/                  # Logique assistant vocal
│   ├── tts.ts             # Text-to-Speech
│   ├── stt.ts             # Speech-to-Text
│   └── text-utils.ts      # Utilitaires texte pour TTS
├── rag/                    # RAG (Retrieval Augmented Generation)
├── errors/                 # Gestion des erreurs
│   ├── index.ts           # Exports centralisés
│   └── api-error.ts      # Système d'erreurs API
├── db.ts                  # Instance Prisma
├── env.ts                 # Validation des variables d'environnement
├── types.ts               # Types TypeScript
└── utils.ts               # Utilitaires généraux
```

**Note importante** : 
- `lib/text-utils.ts` → Utilitaires pour le chat (normalisation, matching)
- `lib/voice/text-utils.ts` → Utilitaires pour TTS (nettoyage, extraction)

### `/app` - Next.js App Router

```
app/
├── api/                    # API Routes
│   ├── auth/              # Authentification
│   ├── admin/             # Routes admin
│   ├── chat/              # Chat assistant
│   ├── tts/               # Text-to-Speech
│   └── attestations/      # Attestations
├── admin/                 # Pages admin
├── assistant/             # Assistant vocal
├── dashboard/             # Dashboard étudiant
├── login/                 # Connexion étudiant
└── page.tsx               # Page racine
```

## 🔄 Workflow de développement

### Ajouter un nouveau composant

1. **Identifier la feature** : Dans quel dossier placer le composant ?
   - Dashboard → `components/dashboard/`
   - Chat → `components/chat-core/` ou `components/assistant/`
   - Admin → `components/admin-ui/`

2. **Créer le composant** : `MyComponent.tsx`

3. **Ajouter à l'index** : Exporter dans `index.ts` du dossier
   ```typescript
   export { MyComponent } from "./MyComponent"
   ```

4. **Importer** : Utiliser l'import centralisé
   ```typescript
   import { MyComponent } from "@/components/dashboard"
   ```

### Ajouter une nouvelle route API

1. **Créer le fichier** : `app/api/my-feature/route.ts`

2. **Utiliser les helpers** : 
   ```typescript
   import { errorResponse, successResponse } from "@/lib/api-response"
   import { rateLimit } from "@/lib/rate-limit-unified"
   ```

3. **Gérer les erreurs** :
   ```typescript
   import { ValidationError, NotFoundError } from "@/lib/errors"
   ```

## 📝 Conventions importantes

### ✅ À faire

- Utiliser les exports centralisés (`index.ts`)
- Organiser par feature, pas par type
- Nommer les composants en PascalCase
- Documenter les composants complexes
- Utiliser TypeScript strict

### ❌ À éviter

- Imports directs vers des fichiers individuels (sauf nécessité)
- Créer des dossiers vides
- Dupliquer des composants
- Mélanger les responsabilités dans un composant
- Ignorer les erreurs TypeScript

## 🔍 Trouver un composant

### Par feature
- **Dashboard** → `components/dashboard/`
- **Chat** → `components/chat-core/` ou `components/assistant/`
- **Admin** → `components/admin-ui/`
- **UI de base** → `components/ui/`

### Par nom
Utiliser la recherche de votre IDE :
- `Ctrl+P` (VS Code) → Tapez le nom du composant
- Les `index.ts` facilitent l'autocomplétion

## 🧹 Maintenance

### Nettoyer les fichiers obsolètes

1. Vérifier les imports : `grep -r "MyComponent" .`
2. Si non utilisé → Supprimer
3. Mettre à jour les `index.ts` si nécessaire

### Réorganiser

Si un composant change de feature :
1. Déplacer le fichier
2. Mettre à jour les imports
3. Mettre à jour les `index.ts`

## 📚 Ressources

- [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) - Structure complète
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Architecture détaillée
- [README.md](../README.md) - Documentation principale

---

**Dernière mise à jour** : Après réorganisation complète du projet

