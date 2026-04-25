# 🔧 Admin Panel Setup & Fix Guide

## ✅ Phase 0 - Fix du Crash Admin Login

### 🔍 Root Cause

Le crash `"Cannot read properties of undefined (reading 'findUnique')"` était causé par:

1. **Prisma Client non régénéré** : Après l'ajout du modèle `Admin` dans le schema, le client Prisma n'avait pas été régénéré, donc `prisma.admin` était `undefined`.
2. **Export dupliqué dans `lib/db.ts`** : Il y avait deux exports de `prisma`, ce qui pouvait causer des problèmes.

### 🛠️ Fixes Appliqués

1. **Correction de `lib/db.ts`** :
   - Suppression de l'export dupliqué
   - Export unique et propre du singleton Prisma

2. **Amélioration de la gestion d'erreurs** :
   - Ajout de try-catch dans `app/api/admin/auth/login/route.ts`
   - Messages d'erreur propres (sans ANSI codes)
   - Validation du modèle Admin avant utilisation

3. **Middleware de protection** :
   - Création de `middleware.ts` pour protéger les routes `/admin/*`
   - Redirection automatique vers `/admin/login` si non authentifié

### 📋 Commandes pour Corriger

```bash
# 1. Arrêter le serveur de développement (Ctrl+C)

# 2. Régénérer Prisma Client
npx prisma generate

# 3. Vérifier que le modèle Admin existe
npm run admin:verify

# 4. Créer un compte admin
npm run admin:seed

# 5. Redémarrer le serveur
npm run dev
```

## 🚀 Activation Admin V2

### Feature Flag

L'Admin V2 est contrôlé par le feature flag `NEXT_PUBLIC_ADMIN_V2`.

**Pour activer Admin V2 :**

Ajoutez dans votre `.env` :
```env
NEXT_PUBLIC_ADMIN_V2=true
```

**Pour désactiver (garder l'ancien admin) :**
```env
NEXT_PUBLIC_ADMIN_V2=false
# ou simplement ne pas définir la variable
```

## 📦 Structure Admin V2

```
app/
├── (admin)/                    # Route group pour admin
│   └── admin/
│       ├── layout.tsx          # Layout avec feature flag
│       └── page.tsx            # Redirect vers dashboard
├── admin/
│   ├── login/
│   │   └── page.tsx            # Page de connexion
│   └── dashboard/
│       └── page.tsx            # Dashboard principal
│
api/
└── admin/
    ├── auth/
    │   ├── login/route.ts       # POST - Connexion admin
    │   ├── me/route.ts          # GET - Profil admin
    │   └── logout/route.ts     # POST - Déconnexion
    └── stats/route.ts           # GET - Statistiques

lib/
├── admin-auth.ts               # Utilitaires auth admin
└── featureFlags.ts             # Feature flags (incl. isAdminV2Enabled)

components/
└── admin-v2/                   # Composants admin v2 (à venir)
```

## 🔐 Création du Compte Admin

### Méthode 1 : Script automatique

```bash
npm run admin:seed
```

Cela crée un admin avec :
- **Email** : `scolarite@ecole.ma`
- **Mot de passe** : `admin123` ⚠️ **Changez-le en production !**
- **Rôle** : `scolarite`

### Méthode 2 : Variables d'environnement

Créez un fichier `.env.local` :

```env
ADMIN_EMAIL=scolarite@ecole.ma
ADMIN_PASSWORD=votre_mot_de_passe_securise
```

Puis modifiez `scripts/seed-admin.ts` pour utiliser ces variables.

## ✅ Vérification

### 1. Vérifier Prisma Admin Model

```bash
npm run admin:verify
```

Vous devriez voir :
```
✅ Modèle Admin trouvé! Nombre d'admins: 1
📋 Admins existants:
  - scolarite@ecole.ma (scolarite) - Actif
```

### 2. Tester la Connexion

1. Allez sur `http://localhost:3000/admin/login`
2. Connectez-vous avec :
   - Email : `scolarite@ecole.ma`
   - Mot de passe : `admin123`
3. Vous devriez être redirigé vers `/admin/dashboard`

## 🎯 Roadmap Admin V2

### ✅ Phase 0 - Fix Crash (COMPLÉTÉ)
- [x] Correction Prisma Client
- [x] Gestion d'erreurs améliorée
- [x] Middleware de protection

### 🔄 Phase 1 - Foundation (EN COURS)
- [x] Architecture avec feature flag
- [x] RBAC middleware
- [ ] API routes complètes
- [ ] Composants de base

### 📋 Phase 2 - Luxury UI (À VENIR)
- [ ] Admin Shell (sidebar, topbar, command palette)
- [ ] Dashboard avec KPI cards
- [ ] Data tables (TanStack Table)
- [ ] Charts et visualisations

### 🛠️ Phase 3 - Features (À VENIR)
- [ ] Gestion étudiants (CRUD)
- [ ] Workflow attestations
- [ ] Gestion chat/messages
- [ ] Knowledge Base (FAQ)
- [ ] Settings

### 🧪 Phase 4 - Quality (À VENIR)
- [ ] Tests Playwright
- [ ] Performance optimization
- [ ] Documentation complète

## 🐛 Troubleshooting

### Erreur : "Cannot read properties of undefined (reading 'findUnique')"

**Solution :**
1. Arrêtez le serveur
2. `npx prisma generate`
3. Redémarrez le serveur

### Erreur : "Modèle Admin non trouvé"

**Solution :**
1. Vérifiez que la migration a été appliquée : `npx prisma migrate status`
2. Si nécessaire : `npx prisma migrate dev`
3. Régénérez : `npx prisma generate`

### Erreur : "Token invalide" après connexion

**Solution :**
1. Vérifiez que `JWT_SECRET` est défini dans `.env`
2. Vérifiez que les cookies sont bien définis (HTTP-only, secure en production)
3. Vérifiez le middleware dans `middleware.ts`

## 📝 Notes Importantes

- ⚠️ **Sécurité** : Changez le mot de passe par défaut en production
- 🔒 **RBAC** : Seuls les admins avec `role: 'admin'` ou `role: 'scolarite'` peuvent accéder
- 🚀 **Performance** : Le middleware vérifie l'auth à chaque requête `/admin/*`
- 🎨 **UI** : Admin V2 utilise le même design system que le reste de l'app (Tailwind + Radix)

## 🔗 Liens Utiles

- [Prisma Docs](https://www.prisma.io/docs)
- [Next.js Middleware](https://nextjs.org/docs/app/building-your-application/routing/middleware)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)

