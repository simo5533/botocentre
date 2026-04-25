# 🎨 Structure Visuelle - Simple & Organisée

## 📊 Vue d'Ensemble

```
student-portal-app/
│
├── 📱 frontend/          ← Interface Utilisateur
│   ├── components/      ← Composants React
│   ├── hooks/          ← Hooks personnalisés
│   ├── context/        ← Context React
│   └── styles/         ← Styles CSS
│
├── ⚙️ backend/           ← API & Services
│   ├── services/       ← Services métier
│   ├── middlewares/    ← Middlewares
│   └── utils/         ← Utilitaires
│
├── 🗄️ database/          ← Base de Données
│   ├── prisma/        ← Prisma ORM
│   └── db.ts          ← Connexion DB
│
├── 🤖 ai/                ← Intelligence Artificielle
│   ├── rag/           ← Recherche (RAG)
│   ├── voice/         ← Assistant vocal
│   ├── assistant/     ← Logique assistant
│   └── openai.ts      ← Client OpenAI
│
└── ⚡ app/               ← Routes Next.js
    ├── api/           ← API Routes
    ├── dashboard/     ← Page dashboard
    ├── login/         ← Page login
    ├── assistant/     ← Page assistant
    └── admin/         ← Page admin
```

---

## 🗺️ Carte de Navigation

### Où trouver quoi ?

| **Ce que vous cherchez** | **Où le trouver**                    |
| ------------------------ | ------------------------------------ |
| Composants UI            | `frontend/components/`               |
| Hooks React              | `frontend/hooks/`                    |
| Context                  | `frontend/context/`                  |
| Styles                   | `frontend/styles/`                   |
| Services backend         | `backend/services/`                  |
| Utilitaires              | `backend/utils/`                     |
| Prisma                   | `database/prisma/`                   |
| Connexion DB             | `database/db.ts`                     |
| RAG                      | `ai/rag/`                            |
| Voice                    | `ai/voice/`                          |
| Assistant                | `ai/assistant/`                      |
| OpenAI                   | `ai/openai.ts`                       |
| Routes API               | `app/api/`                           |
| Pages                    | `app/dashboard/`, `app/login/`, etc. |

---

## 📝 Règles Simples

1. **UI** → `frontend/`
2. **Logique** → `backend/`
3. **DB** → `database/`
4. **IA** → `ai/`
5. **Routes** → `app/`

---

## ✅ Structure Finale

- ✅ **5 dossiers principaux** clairement définis
- ✅ **Organisation par fonctionnalité** (pas par type de fichier)
- ✅ **Facile à naviguer** et comprendre
- ✅ **Scalable** pour grandir avec le projet

---

**Structure simple, claire et organisée ! ✨**
