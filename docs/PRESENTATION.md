# 📊 Guide de Présentation - Portail Étudiant EMSI

## 🎯 Vue d'ensemble du projet

**Portail Étudiant EMSI** est une application web fullstack moderne développée pour faciliter la gestion de la scolarité des étudiants.

### Technologies principales

- **Frontend** : Next.js 16 (App Router) + React 19 + TypeScript
- **Backend** : Next.js API Routes + Prisma ORM
- **Base de données** : SQLite (dev) / PostgreSQL (prod)
- **Authentification** : JWT + bcryptjs
- **IA** : OpenAI API (GPT-4o-mini) + TTS (TTS-1-HD)
- **UI** : Tailwind CSS + Framer Motion + Radix UI

---

## 📁 Structure du projet

### Architecture en couches

```
student-portal-app/
├── 📱 FRONTEND
│   ├── app/                    # Pages Next.js (routing)
│   │   ├── dashboard/          # Dashboard étudiant
│   │   ├── assistant/          # Assistant vocal
│   │   ├── login/              # Authentification
│   │   └── admin/              # Panneau admin
│   └── components/             # Composants React réutilisables
│       ├── dashboard/          # Composants dashboard
│       ├── assistant/          # Composants assistant
│       ├── admin-ui/           # Composants admin
│       └── ui/                 # Composants UI de base
│
├── 🔧 BACKEND
│   ├── app/api/                # Routes API Next.js
│   │   ├── auth/               # Authentification
│   │   ├── chat/               # Chat assistant
│   │   ├── tts/                # Text-to-Speech
│   │   ├── attestations/       # Gestion attestations
│   │   └── admin/              # Routes admin
│   └── lib/                    # Logique métier
│       ├── ai-assistant/       # Assistant IA
│       ├── auth/               # Authentification
│       ├── api/                # Helpers API
│       └── services/           # Services métier
│
├── 🗄️ DATABASE
│   └── prisma/                 # Prisma ORM
│       ├── schema.prisma       # Schéma de base de données
│       ├── migrations/         # Migrations
│       └── seed.ts             # Données de test
│
└── ⚙️ CONFIGURATION
    ├── next.config.mjs         # Configuration Next.js
    ├── tsconfig.json           # Configuration TypeScript
    └── .env                    # Variables d'environnement
```

---

## 🚀 Points clés à présenter

### 1. Architecture moderne
- **Next.js 16 App Router** : Routing moderne et performant
- **TypeScript strict** : Type safety complet
- **Prisma ORM** : Gestion de base de données type-safe

### 2. Fonctionnalités principales

#### Pour les étudiants
- ✅ Authentification sécurisée
- ✅ Dashboard personnalisé
- ✅ Génération d'attestations
- ✅ Assistant vocal intelligent (STT/TTS)
- ✅ Chat conversationnel avec IA

#### Pour les administrateurs
- ✅ Panneau d'administration complet
- ✅ Gestion des étudiants (CRUD)
- ✅ Gestion des attestations
- ✅ Base de connaissances (FAQ)
- ✅ Logs d'audit

### 3. Sécurité
- JWT avec refresh tokens
- Password hashing (bcryptjs)
- Rate limiting
- CSRF protection
- Audit logging

### 4. Performance
- Code splitting automatique
- Image optimization
- Caching intelligent
- Lazy loading

---

## 💻 Démonstration dans VSCode

### 1. Ouvrir le projet
```bash
code student-portal-app
```

### 2. Lancer le serveur
```bash
npm run dev
```

### 3. Points à montrer

#### Structure du code
- Ouvrir `app/dashboard/page.tsx` - Page principale
- Ouvrir `components/dashboard/` - Composants réutilisables
- Ouvrir `app/api/chat/route.ts` - Exemple d'API route

#### Base de données
- Ouvrir `prisma/schema.prisma` - Modèles de données
- Expliquer les relations entre modèles

#### Fonctionnalités
- Montrer l'assistant vocal (`app/assistant/`)
- Montrer le système d'authentification (`lib/auth.ts`)
- Montrer l'intégration IA (`lib/ai-assistant-enhanced.ts`)

---

## 📝 Scripts disponibles

```bash
# Développement
npm run dev              # Lancer le serveur de développement
npm run build            # Build de production
npm run start            # Lancer en production

# Base de données
npm run prisma:studio    # Ouvrir Prisma Studio
npm run prisma:migrate   # Appliquer les migrations
npm run prisma:seed      # Seed la base de données

# Qualité de code
npm run lint             # Vérifier le code
npm run typecheck        # Vérifier TypeScript
npm run format           # Formater le code
```

---

## 🎓 Points techniques à expliquer

### 1. Authentification
- JWT tokens avec rotation
- Sessions HTTP-only cookies
- Middleware de protection

### 2. Assistant IA
- Intégration OpenAI API
- RAG (Retrieval Augmented Generation)
- Fallback local intelligent

### 3. Assistant vocal
- Speech-to-Text (Web Speech API)
- Text-to-Speech (OpenAI TTS-1-HD)
- Robot 3D avec animations

### 4. Architecture
- Separation of concerns
- Composants réutilisables
- API RESTful
- Type safety avec TypeScript

---

## 📊 Métriques du projet

- **30+ endpoints API**
- **8 modèles de données**
- **100+ composants React**
- **25+ index de base de données**
- **90+ score Lighthouse**

---

## 🔐 Identifiants de test

### Admin
- Email: `admin@ecole.ma`
- Password: `admin123`

### Étudiant
- Utiliser les données du seed ou créer un compte

---

## 📚 Documentation

- `README.md` - Documentation principale
- `docs/PROJECT_REPORT.md` - Rapport complet
- `docs/DATABASE_REPORT.md` - Rapport base de données
- `docs/ARCHITECTURE.md` - Architecture technique

---

**Bon courage pour votre présentation ! 🚀**

