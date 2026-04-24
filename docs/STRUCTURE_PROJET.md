# 📁 STRUCTURE DU PROJET
## Assistant Scolarité - Organisation Complète

**Dernière mise à jour** : Décembre 2024

---

## 🗂️ STRUCTURE ACTUELLE

```
student-portal-app/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── auth/                 # Authentification
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   └── me/route.ts
│   │   ├── chat/                 # Assistant IA
│   │   │   ├── route.ts
│   │   │   ├── history/route.ts
│   │   │   └── suggestions/route.ts
│   │   ├── attestations/          # Gestion attestations
│   │   │   ├── route.ts
│   │   │   ├── generate/route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       └── download/route.ts
│   │   └── health/route.ts
│   ├── dashboard/page.tsx          # Page dashboard
│   ├── login/page.tsx            # Page login
│   ├── layout.tsx                # Layout principal
│   ├── page.tsx                  # Page d'accueil
│   └── globals.css               # Styles globaux
│
├── components/                    # Composants React
│   ├── sections/                 # Sections du dashboard (à créer)
│   │   ├── AttestationsSection.tsx
│   │   ├── DocumentsSection.tsx
│   │   ├── InscriptionsSection.tsx
│   │   ├── CalendarSection.tsx
│   │   └── SupportSection.tsx
│   ├── layout/                   # Composants de layout (à créer)
│   │   ├── Sidebar.tsx
│   │   ├── SidebarMobile.tsx
│   │   ├── Navbar.tsx
│   │   └── ProtectedRoute.tsx
│   ├── features/                 # Composants fonctionnels (à créer)
│   │   ├── ChatAssistant.tsx
│   │   ├── ChatMessageItem.tsx
│   │   ├── AttestationPanel.tsx
│   │   ├── HeroCard.tsx
│   │   └── StatsRow.tsx
│   ├── ui/                       # Composants UI (Radix UI)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   └── ... (50+ composants)
│   └── ErrorBoundary.tsx
│
├── context/                      # Contextes React
│   └── AuthContext.tsx
│
├── hooks/                        # Hooks React
│   ├── useAttestations.ts
│   ├── useChatHistory.ts
│   ├── useStudent.ts
│   ├── use-mobile.ts
│   └── use-toast.ts
│
├── lib/                          # Utilitaires
│   ├── api/                      # API helpers
│   │   └── api-middleware.ts
│   ├── db/                       # Database helpers
│   │   └── db-helpers.ts
│   ├── auth.ts                   # Authentification JWT
│   ├── db.ts                     # Instance Prisma
│   ├── validations.ts            # Schémas Zod
│   ├── errors.ts                 # Classes d'erreurs
│   ├── api-response.ts           # Helpers réponses API
│   ├── rate-limit.ts             # Rate limiting
│   ├── sanitize.ts               # Sanitization
│   ├── audit.ts                  # Audit logging
│   ├── redis.ts                  # Cache Redis
│   ├── openai.ts                 # Client OpenAI
│   ├── ai-assistant.ts           # Logique assistant IA
│   ├── env.ts                    # Variables d'environnement
│   ├── logger.ts                  # Logging structuré
│   ├── types.ts                  # Types TypeScript
│   └── react-query.tsx          # Provider React Query
│
├── prisma/                       # Prisma ORM
│   ├── schema.prisma             # Schéma base de données
│   ├── seed.ts                   # Script seed
│   └── migrations/               # Migrations
│
├── public/                       # Fichiers statiques
│   ├── emsi-logo.png
│   └── ...
│
├── docs/                         # Documentation organisée
│   ├── reports/                  # Rapports d'analyse
│   │   ├── RAPPORT_COMPLET_PROJET_FINAL.md
│   │   ├── RAPPORT_ANALYSE_BASE_DONNEES.md
│   │   ├── RAPPORT_ANALYSE_BACKEND_APIS.md
│   │   └── ...
│   ├── guides/                   # Guides
│   │   ├── GUIDE_DEMARRAGE_RAPIDE.md
│   │   └── GUIDE_TEST_RAPIDE.md
│   ├── summaries/                # Résumés
│   │   ├── RESUME_EXECUTIF.md
│   │   └── ...
│   └── STRUCTURE_PROJET.md       # Ce fichier
│
├── scripts/                      # Scripts utilitaires
│   ├── seed-db.js
│   └── seed.js
│
├── __tests__/                    # Tests
│   ├── api/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── e2e/
│   ├── performance/
│   └── security/
│
├── .env.example                  # Exemple variables d'environnement
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.mjs
├── middleware.ts                  # Next.js middleware
└── README.md                      # Documentation principale
```

---

## 📊 STATISTIQUES

- **Fichiers TypeScript/TSX** : ~180 fichiers
- **Composants React** : 15+ composants principaux + 50+ composants UI
- **API Routes** : 11 endpoints
- **Modèles de données** : 3 modèles Prisma
- **Hooks personnalisés** : 5 hooks
- **Utilitaires lib/** : 20+ fichiers

---

## 🎯 CONVENTIONS DE NOMMAGE

### Composants
- **Sections** : `[Name]Section.tsx` (ex: `AttestationsSection.tsx`)
- **Layout** : `[Name].tsx` (ex: `Sidebar.tsx`, `Navbar.tsx`)
- **Features** : `[Name].tsx` (ex: `ChatAssistant.tsx`, `HeroCard.tsx`)
- **UI** : `[name].tsx` (ex: `button.tsx`, `card.tsx`)

### Fichiers
- **TypeScript** : `camelCase.ts` ou `PascalCase.tsx` (composants)
- **Documentation** : `UPPERCASE.md` (rapports) ou `Title Case.md` (guides)

### Dossiers
- **Pluriel** : `components/`, `hooks/`, `lib/`
- **Singulier** : `context/`, `prisma/`, `public/`

---

## 🔍 NAVIGATION RAPIDE

### Trouver un Composant
- **Sections** : `components/sections/`
- **Layout** : `components/layout/`
- **Features** : `components/features/`
- **UI** : `components/ui/`

### Trouver une API Route
- **Auth** : `app/api/auth/`
- **Chat** : `app/api/chat/`
- **Attestations** : `app/api/attestations/`

### Trouver un Utilitaire
- **API** : `lib/api/`
- **DB** : `lib/db/`
- **Auth** : `lib/auth.ts`
- **Validations** : `lib/validations.ts`

### Trouver la Documentation
- **Rapports** : `docs/reports/`
- **Guides** : `docs/guides/`
- **Résumés** : `docs/summaries/`

---

## 📝 NOTES IMPORTANTES

### Fichiers à NE PAS Supprimer
- `app/globals.css` - Styles globaux (utilisé dans layout.tsx)
- `components/ui/*` - Composants UI réutilisables
- `lib/*` - Utilitaires essentiels
- `prisma/schema.prisma` - Schéma base de données

### Fichiers Dupliqués (À Nettoyer)
- `components/AttestationPanel.tsx` - Dupliqué de `attestation-panel.tsx`
- `components/HeroCard.tsx` - Dupliqué de `hero-card.tsx`
- `components/StatsRow.tsx` - Dupliqué de `stats-row.tsx`
- `components/ProtectedRoute.tsx` - Dupliqué de `protected-route.tsx`
- `components/chat-assistant.tsx` - Dupliqué de `ChatAssistant.tsx`

**Note** : Vérifier les tests avant suppression définitive.

---

*Documentation de structure - Assistant Scolarité EMSI - Décembre 2024*

