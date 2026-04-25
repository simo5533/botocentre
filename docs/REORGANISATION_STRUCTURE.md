# 📁 Plan de Réorganisation - Structure Simplifiée

## 🎯 Objectif

Réorganiser le projet pour une structure **simple, claire et facile à expliquer** tout en respectant les contraintes de Next.js App Router.

---

## 📋 Structure Proposée

```
pfa-assistant-scolarite/
│
├── frontend/                      # 🎨 INTERFACE UTILISATEUR
│   ├── pages/                     # Pages Next.js (routes)
│   │   ├── dashboard/             # Dashboard étudiant
│   │   ├── login/                  # Authentification
│   │   ├── assistant/             # Assistant vocal
│   │   ├── admin/                 # Panneau admin
│   │   └── settings/              # Paramètres
│   │
│   ├── components/                # Composants React
│   │   ├── layout/                # Layout (Navbar, Sidebar)
│   │   ├── dashboard/             # Composants dashboard
│   │   ├── assistant/             # Composants assistant
│   │   ├── admin/                 # Composants admin
│   │   └── ui/                    # Composants UI réutilisables
│   │
│   ├── hooks/                     # Hooks React personnalisés
│   ├── context/                   # Context React (AuthContext)
│   ├── styles/                    # Styles CSS/Tailwind
│   └── assets/                    # Images, logos
│
├── backend/                       # 🔧 API & LOGIQUE MÉTIER
│   ├── api/                       # Routes API Next.js
│   │   ├── auth/                  # Authentification
│   │   ├── chat/                  # Chat assistant
│   │   ├── tts/                   # Text-to-Speech
│   │   ├── attestations/          # Gestion attestations
│   │   └── admin/                 # Routes admin
│   │
│   ├── services/                  # Services métier
│   │   ├── auth.service.ts        # Service authentification
│   │   ├── attestation.service.ts # Service attestations
│   │   └── chat.service.ts        # Service chat
│   │
│   ├── middlewares/               # Middlewares
│   │   ├── auth.middleware.ts     # Vérification auth
│   │   └── role.middleware.ts     # Vérification rôles
│   │
│   └── utils/                     # Utilitaires backend
│       ├── api-response.ts        # Format réponses API
│       ├── errors.ts              # Gestion erreurs
│       └── validations.ts         # Validation données
│
├── database/                      # 🗄️ BASE DE DONNÉES
│   ├── prisma/
│   │   ├── schema.prisma          # Modèles de données
│   │   ├── migrations/            # Migrations Prisma
│   │   └── seed.ts                # Données de test
│   │
│   └── db.ts                      # Connexion Prisma client
│
├── ai/                            # 🤖 ASSISTANT IA
│   ├── rag/                       # RAG (Retrieval-Augmented Generation)
│   │   ├── retrieval.ts          # Recherche de chunks
│   │   ├── chunks.ts             # Gestion des chunks
│   │   └── embeddings.ts         # Embeddings vectoriels
│   │
│   ├── prompts/                   # Templates de prompts
│   │   ├── system.prompt.ts      # Prompt système
│   │   └── assistant.prompt.ts   # Prompt assistant
│   │
│   ├── tools/                     # Outils IA (function calling)
│   │   └── ai-tools.ts           # Définition des outils
│   │
│   ├── voice/                     # Assistant vocal
│   │   ├── stt.ts                # Speech-to-Text
│   │   ├── tts.ts                # Text-to-Speech
│   │   └── state-machine.ts      # Machine à états
│   │
│   └── openai.ts                  # Client OpenAI
│
├── docs/                          # 📚 DOCUMENTATION
│   ├── uml/                       # Diagrammes UML
│   ├── reports/                   # Rapports d'analyse
│   ├── guides/                    # Guides utilisateur
│   └── archive/                   # Archives
│
├── tests/                         # 🧪 TESTS
│   ├── e2e/                       # Tests end-to-end
│   ├── integration/               # Tests d'intégration
│   └── unit/                      # Tests unitaires
│
├── scripts/                       # 🛠️ SCRIPTS
│   ├── create-admin.ts            # Créer un admin
│   └── db-seed.ts                 # Seed base de données
│
├── .env                           # Variables d'environnement
├── .env.example                   # Exemple .env
├── next.config.mjs               # Configuration Next.js
├── tsconfig.json                  # Configuration TypeScript
└── README.md                      # Documentation principale
```

---

## 🔄 Migration depuis la Structure Actuelle

### Mapping des Fichiers

| **Actuel**             | **Nouveau**                 |
| ---------------------- | --------------------------- |
| `app/dashboard/`       | `frontend/pages/dashboard/` |
| `app/login/`           | `frontend/pages/login/`     |
| `app/assistant/`       | `frontend/pages/assistant/` |
| `app/admin/`           | `frontend/pages/admin/`     |
| `components/`          | `frontend/components/`      |
| `hooks/`               | `frontend/hooks/`           |
| `context/`             | `frontend/context/`         |
| `styles/`              | `frontend/styles/`          |
| `app/api/`             | `backend/api/`              |
| `lib/` (services)      | `backend/services/`         |
| `lib/` (utils)         | `backend/utils/`            |
| `lib/rag/`             | `ai/rag/`                   |
| `lib/voice/`           | `ai/voice/`                 |
| `lib/openai.ts`        | `ai/openai.ts`              |
| `lib/ai-assistant*.ts` | `ai/assistant/`             |
| `prisma/`              | `database/prisma/`          |
| `lib/db.ts`            | `database/db.ts`            |
| `__tests__/`           | `tests/`                    |

---

## ⚠️ Contraintes Next.js

**IMPORTANT:** Next.js App Router nécessite que les routes API soient dans `app/api/` et les pages dans `app/`.

### Solution: Structure Hybride

Pour respecter Next.js tout en gardant une structure claire, nous utiliserons:

1. **Symlinks** ou **aliases TypeScript** pour organiser le code
2. **Réorganisation partielle** : garder `app/` pour Next.js, mais organiser le reste
3. **Documentation claire** expliquant où se trouve chaque chose

### Structure Hybride Recommandée

```
pfa-assistant-scolarite/
│
├── app/                           # ⚡ Next.js App Router (OBLIGATOIRE)
│   ├── api/                       # Routes API (backend/api/)
│   ├── dashboard/                 # Pages (frontend/pages/dashboard/)
│   ├── login/                      # Pages (frontend/pages/login/)
│   ├── assistant/                  # Pages (frontend/pages/assistant/)
│   └── admin/                      # Pages (frontend/pages/admin/)
│
├── frontend/                      # 🎨 CODE FRONTEND
│   ├── components/                # Composants React
│   ├── hooks/                     # Hooks personnalisés
│   ├── context/                   # Context React
│   └── styles/                    # Styles CSS
│
├── backend/                       # 🔧 CODE BACKEND
│   ├── services/                  # Services métier
│   ├── middlewares/               # Middlewares
│   └── utils/                     # Utilitaires
│
├── database/                      # 🗄️ BASE DE DONNÉES
│   └── prisma/                    # Prisma ORM
│
├── ai/                            # 🤖 ASSISTANT IA
│   ├── rag/                       # RAG
│   ├── voice/                     # Assistant vocal
│   └── prompts/                   # Templates prompts
│
└── docs/                          # 📚 DOCUMENTATION
```

---

## 📝 Plan d'Action

### Phase 1: Création des Dossiers

1. ✅ Créer `frontend/components/`, `frontend/hooks/`, etc.
2. ✅ Créer `backend/services/`, `backend/middlewares/`, etc.
3. ✅ Créer `ai/rag/`, `ai/voice/`, etc.
4. ✅ Créer `database/` et déplacer `prisma/`

### Phase 2: Déplacement des Fichiers

1. Déplacer les composants vers `frontend/components/`
2. Déplacer les services vers `backend/services/`
3. Déplacer la logique IA vers `ai/`
4. Déplacer Prisma vers `database/prisma/`

### Phase 3: Mise à Jour des Imports

1. Mettre à jour tous les imports TypeScript
2. Mettre à jour les alias dans `tsconfig.json`
3. Tester que tout fonctionne

### Phase 4: Documentation

1. Mettre à jour `README.md`
2. Créer `STRUCTURE.md` avec la nouvelle structure
3. Documenter les conventions de nommage

---

## ✅ Avantages de cette Structure

1. **Clarté** : Chaque dossier a un rôle clair
2. **Simplicité** : Facile à expliquer à un nouveau développeur
3. **Organisation** : Code groupé par fonctionnalité
4. **Maintenabilité** : Facile de trouver où modifier quelque chose
5. **Scalabilité** : Facile d'ajouter de nouvelles fonctionnalités

---

## 🚀 Prochaines Étapes

1. Valider cette structure
2. Créer les dossiers
3. Déplacer les fichiers progressivement
4. Mettre à jour les imports
5. Tester que tout fonctionne

---

**Cette structure respecte Next.js tout en étant simple et organisée !**
