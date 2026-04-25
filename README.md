# 🎓 Student Portal App

Application web pour la gestion des étudiants avec assistant IA vocal.

---

## 📁 Structure du Projet

```
student-portal-app/
│
├── 📱 frontend/          # Interface Utilisateur
│   ├── components/      # Composants React
│   ├── hooks/           # Hooks personnalisés
│   ├── context/        # Context React
│   └── styles/         # Styles CSS
│
├── ⚙️ backend/           # API & Services
│   ├── services/       # Services métier
│   ├── middlewares/    # Middlewares
│   └── utils/          # Utilitaires
│
├── 🗄️ database/          # Base de Données
│   ├── prisma/         # Prisma ORM
│   └── db.ts           # Connexion DB
│
├── 🤖 ai/                # Intelligence Artificielle
│   ├── rag/            # Recherche (RAG)
│   ├── voice/          # Assistant vocal
│   ├── assistant/      # Logique assistant
│   └── openai.ts       # Client OpenAI
│
├── ⚡ app/               # Routes Next.js
│   ├── api/            # API Routes
│   ├── dashboard/      # Page dashboard
│   ├── login/          # Page login
│   ├── assistant/      # Page assistant
│   └── admin/          # Page admin
│
└── 📚 docs/              # Documentation
```

---

## 🚀 Démarrage Rapide

### Installation

```bash
npm install
```

### Configuration

Copiez `.env.example` vers `.env` et configurez :

```env
DATABASE_URL="..."
OPENAI_API_KEY="..."
```

### Base de Données

```bash
npx prisma migrate dev
npx prisma generate
```

### Démarrage

```bash
npm run dev
```

---

## 📖 Documentation

- **Structure** : Voir `STRUCTURE_SIMPLE.md`
- **Migration** : Voir `docs/MIGRATION_IMPORTS.md`
- **Architecture** : Voir `docs/ARCHITECTURE.md`

---

## 🛠️ Technologies

- **Frontend** : Next.js 14, React, TypeScript, Tailwind CSS
- **Backend** : Next.js API Routes, Prisma
- **IA** : OpenAI GPT-4, RAG, TTS/STT
- **Base de Données** : SQLite/PostgreSQL

---

## 📝 Structure Simple

- **Frontend** → `frontend/` (UI, composants, hooks)
- **Backend** → `backend/` (services, utils, middlewares)
- **Database** → `database/` (Prisma, connexion DB)
- **AI** → `ai/` (RAG, voice, assistant)
- **Routes** → `app/` (Next.js routes)

---

**Structure simple, claire et organisée ! ✨**
