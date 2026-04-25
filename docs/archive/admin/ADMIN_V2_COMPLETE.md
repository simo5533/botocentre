# 🎉 Admin V2 - Documentation Complète

## 📋 Vue d'ensemble

L'Admin V2 est une interface d'administration complète et moderne pour gérer le portail étudiant. Elle est construite avec Next.js 16, React 19, TypeScript, Prisma, et Tailwind CSS.

## 🚀 Quick Start

### 1. Prérequis

```bash
# Vérifier que Prisma est à jour
npx prisma generate

# Vérifier que la migration Admin est appliquée
npx prisma migrate status
```

### 2. Créer un compte admin

```bash
npm run admin:seed
```

Cela crée un admin avec :
- **Email**: `scolarite@ecole.ma`
- **Mot de passe**: `admin123` ⚠️ **Changez-le en production !**

### 3. Activer Admin V2

Ajoutez dans `.env` :

```env
NEXT_PUBLIC_ADMIN_V2=true
```

### 4. Accéder à l'interface

1. Allez sur `http://localhost:3000/admin/login`
2. Connectez-vous avec les identifiants ci-dessus
3. Vous serez redirigé vers `/admin/dashboard`

## 🏗️ Architecture

### Structure des fichiers

```
app/
├── (admin)/                    # Route group (feature flag)
│   └── admin/
│       ├── layout.tsx
│       └── page.tsx
├── admin/
│   ├── login/
│   │   └── page.tsx            # Page de connexion
│   └── dashboard/
│       └── page.tsx             # Dashboard principal
│
api/
└── admin/
    ├── auth/
    │   ├── login/route.ts       # POST - Connexion
    │   ├── me/route.ts          # GET - Profil
    │   └── logout/route.ts      # POST - Déconnexion
    ├── students/
    │   ├── route.ts             # GET, POST
    │   └── [id]/route.ts        # GET, PUT, DELETE
    ├── attestations/
    │   └── route.ts             # GET, PUT
    ├── messages/
    │   └── route.ts             # GET
    ├── kb/
    │   └── route.ts             # GET, POST
    └── stats/
        └── route.ts             # GET - Statistiques

components/
└── admin-v2/
    ├── AdminShell.tsx           # Layout principal
    └── KPICard.tsx              # Cards KPI

lib/
├── admin-auth.ts                # Utilitaires auth admin
└── featureFlags.ts              # Feature flags
```

## 🔐 Sécurité

### RBAC (Role-Based Access Control)

Toutes les routes `/api/admin/*` sont protégées par `requireAdmin()` qui :
1. Vérifie l'authentification (token JWT)
2. Vérifie que l'utilisateur est admin (`userType === 'admin'`)
3. Vérifie que le compte est actif (`isActive === true`)

### Middleware

Le `middleware.ts` protège automatiquement toutes les routes `/admin/*` (sauf `/admin/login`) :
- Redirection vers `/admin/login` si non authentifié
- Vérification du rôle admin

## 📡 API Routes

### Authentification

#### `POST /api/admin/auth/login`
Connexion admin.

**Body:**
```json
{
  "email": "scolarite@ecole.ma",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "admin": {
      "id": 1,
      "email": "scolarite@ecole.ma",
      "firstName": "Service",
      "lastName": "Scolarité",
      "role": "scolarite"
    }
  }
}
```

#### `GET /api/admin/auth/me`
Récupère le profil admin actuel.

#### `POST /api/admin/auth/logout`
Déconnexion.

### Étudiants

#### `GET /api/admin/students`
Liste des étudiants avec pagination et filtres.

**Query params:**
- `page` (default: 1)
- `limit` (default: 20)
- `search` - Recherche par email/nom
- `filiere` - Filtrer par filière
- `annee` - Filtrer par année

**Response:**
```json
{
  "success": true,
  "data": {
    "students": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

#### `POST /api/admin/students`
Créer un étudiant.

**Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "password123",
  "filiere": "Génie Logiciel",
  "annee": "3ème année"
}
```

#### `PUT /api/admin/students/[id]`
Modifier un étudiant.

#### `DELETE /api/admin/students/[id]`
Supprimer un étudiant.

### Attestations

#### `GET /api/admin/attestations`
Liste des attestations avec filtres.

**Query params:**
- `page`, `limit`
- `status` - EN_COURS, TERMINEE, ANNULEE
- `studentId` - Filtrer par étudiant
- `startDate`, `endDate` - Filtrer par date

**Response:**
```json
{
  "success": true,
  "data": {
    "attestations": [...],
    "pagination": {...},
    "stats": {
      "EN_COURS": 5,
      "TERMINEE": 120,
      "ANNULEE": 2
    }
  }
}
```

#### `PUT /api/admin/attestations?id=[id]`
Mettre à jour le statut d'une attestation.

**Body:**
```json
{
  "status": "TERMINEE",
  "downloadUrl": "https://..."
}
```

### Messages

#### `GET /api/admin/messages`
Liste des messages de chat.

**Query params:**
- `page`, `limit`
- `studentId` - Filtrer par étudiant
- `sender` - USER ou ASSISTANT
- `search` - Recherche dans le texte
- `startDate`, `endDate`

### Knowledge Base

#### `GET /api/admin/kb`
Liste des documents de la base de connaissances.

#### `POST /api/admin/kb`
Créer un document.

**Body:**
```json
{
  "title": "Comment demander une attestation",
  "content": "...",
  "category": "faq",
  "source": "https://..."
}
```

## 🎨 Composants UI

### AdminShell

Layout principal avec sidebar, topbar, et command palette.

**Props:**
```typescript
interface AdminShellProps {
  children: React.ReactNode
  admin?: {
    firstName: string
    lastName: string
    email: string
    role: string
  }
}
```

**Fonctionnalités:**
- Sidebar responsive (mobile: hamburger menu)
- Navigation avec indicateur actif
- Command Palette (Ctrl+K)
- Notifications badge
- Profile menu avec déconnexion

### KPICard

Card pour afficher des métriques.

**Props:**
```typescript
interface KPICardProps {
  title: string
  value: string | number
  change?: {
    value: number
    label: string
    trend: 'up' | 'down' | 'neutral'
  }
  icon: LucideIcon
  iconColor?: string
  description?: string
}
```

## 🎯 Feature Flag

L'Admin V2 est contrôlé par `NEXT_PUBLIC_ADMIN_V2` :

- `true` : Active Admin V2 (nouveau design)
- `false` ou non défini : Garde l'ancien admin

## 🐛 Troubleshooting

### Erreur: "Cannot read properties of undefined (reading 'findUnique')"

**Cause**: Prisma Client non régénéré.

**Solution:**
```bash
# Arrêter le serveur
# Puis:
npx prisma generate
npm run dev
```

### Erreur: "Modèle Admin non trouvé"

**Cause**: Migration non appliquée.

**Solution:**
```bash
npx prisma migrate dev
npx prisma generate
```

### AdminShell ne s'affiche pas

**Vérifier:**
1. `NEXT_PUBLIC_ADMIN_V2=true` dans `.env`
2. Redémarrer le serveur après modification de `.env`

### Command Palette ne s'ouvre pas

**Vérifier:**
- Le composant `CommandDialog` est importé
- Le raccourci Ctrl+K (ou Cmd+K sur Mac) fonctionne

## 📊 Statistiques

### Dashboard Stats

Le dashboard affiche :
- **Total étudiants** : Nombre d'étudiants inscrits
- **Total attestations** : Nombre total de demandes
- **En attente** : Attestations à traiter
- **Messages** : Nombre total de conversations

### API Stats

`GET /api/admin/stats` retourne :
```json
{
  "totalStudents": 150,
  "totalAttestations": 200,
  "pendingAttestations": 5,
  "completedAttestations": 120,
  "totalMessages": 500
}
```

## 🔄 Prochaines Étapes

### Phase 3 - Pages de Gestion (À venir)

1. **`/admin/students`**
   - Liste avec recherche/filtres
   - Formulaire création/édition
   - Actions bulk
   - Export CSV

2. **`/admin/attestations`**
   - Queue view (pending/processing/ready)
   - Actions rapides (approve/reject)
   - Timeline

3. **`/admin/messages`**
   - Liste conversations
   - Détails conversation
   - Recherche avancée

4. **`/admin/kb`**
   - CRUD FAQ entries
   - Catégories et tags
   - Preview/Edit

### Améliorations Futures

- [ ] Data tables avec TanStack Table
- [ ] Charts (Recharts) pour visualisations
- [ ] Queue widget pour attestations
- [ ] Activity feed
- [ ] Export PDF/Excel
- [ ] Audit log complet
- [ ] Notifications en temps réel

## 📝 Notes Importantes

- ⚠️ **Sécurité** : Changez le mot de passe par défaut en production
- 🔒 **RBAC** : Seuls les admins peuvent accéder
- 🚀 **Performance** : Pagination sur toutes les listes
- 🎨 **UI** : Design system cohérent avec le reste de l'app
- 🧪 **Tests** : À venir (Playwright)

## 🔗 Liens Utiles

- [Prisma Docs](https://www.prisma.io/docs)
- [Next.js Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [Framer Motion](https://www.framer.com/motion/)
- [Radix UI](https://www.radix-ui.com/)

