# 🧪 Guide de Test - Admin V2

## ✅ Prérequis Vérifiés

- ✅ Admin créé avec succès
  - Email: `scolarite@ecole.ma`
  - Mot de passe: `admin123`
  - ID: 1
  - Rôle: `scolarite`

## 🚀 Étapes de Test

### 1. Vérifier le Feature Flag

Ajoutez dans votre fichier `.env` (à la racine du projet) :

```env
NEXT_PUBLIC_ADMIN_V2=true
```

**Note**: Si le serveur tourne déjà, redémarrez-le après avoir ajouté cette ligne.

### 2. Démarrer le Serveur

```bash
npm run dev
```

Si le serveur tourne déjà, arrêtez-le (Ctrl+C) puis relancez-le pour prendre en compte le nouveau flag.

### 3. Accéder à l'Interface Admin

1. Ouvrez votre navigateur
2. Allez sur : `http://localhost:3000/admin/login`
3. Connectez-vous avec :
   - **Email**: `scolarite@ecole.ma`
   - **Mot de passe**: `admin123`

### 4. Tester les Pages

#### ✅ Dashboard (`/admin/dashboard`)
- [ ] Vérifier que la sidebar s'affiche (Admin V2 activé)
- [ ] Vérifier les KPI cards (Étudiants, Attestations, En attente, Messages)
- [ ] Vérifier les Quick Actions (cartes cliquables)
- [ ] Tester le Command Palette (Ctrl+K ou Cmd+K)
- [ ] Vérifier le menu de déconnexion

#### ✅ Gestion Étudiants (`/admin/students`)
- [ ] Vérifier l'affichage de la liste des étudiants
- [ ] Tester la recherche (par nom, email)
- [ ] Tester les filtres (filière, année)
- [ ] Créer un nouvel étudiant (bouton "Nouvel étudiant")
- [ ] Modifier un étudiant existant (icône crayon)
- [ ] Supprimer un étudiant (icône poubelle)
- [ ] Tester la pagination

#### ✅ Gestion Attestations (`/admin/attestations`)
- [ ] Vérifier les statistiques en haut (Total, En attente, Terminées, Annulées)
- [ ] Vérifier l'affichage de la queue
- [ ] Tester le filtre par statut
- [ ] Approuver une attestation en attente (bouton "Approuver")
- [ ] Rejeter une attestation (bouton "Rejeter")
- [ ] Télécharger une attestation terminée (si disponible)

### 5. Tester les Fonctionnalités Avancées

#### Command Palette (Ctrl+K)
- [ ] Ouvrir avec Ctrl+K (ou Cmd+K sur Mac)
- [ ] Rechercher "étudiants" → doit rediriger vers `/admin/students`
- [ ] Rechercher "attestations" → doit rediriger vers `/admin/attestations`
- [ ] Tester la déconnexion depuis le palette

#### Responsive Design
- [ ] Réduire la fenêtre → sidebar doit se cacher
- [ ] Cliquer sur le menu hamburger → sidebar doit s'ouvrir
- [ ] Vérifier que tout est lisible sur mobile

#### Navigation
- [ ] Cliquer sur les liens de la sidebar
- [ ] Vérifier que l'indicateur actif (point vert) suit la navigation
- [ ] Tester les breadcrumbs dans la topbar

## 🐛 Problèmes Courants

### Erreur: "Cannot read properties of undefined (reading 'findUnique')"

**Solution**: 
1. Arrêtez le serveur (Ctrl+C)
2. Exécutez: `npx prisma generate`
3. Redémarrez: `npm run dev`

### AdminShell ne s'affiche pas

**Vérifier**:
1. `NEXT_PUBLIC_ADMIN_V2=true` dans `.env`
2. Redémarrer le serveur après modification

### Erreur de connexion

**Vérifier**:
1. L'admin existe: `npm run admin:verify`
2. Le mot de passe est correct: `admin123`
3. Les cookies sont activés dans le navigateur

### Prisma generate échoue (EPERM)

**Cause**: Le serveur dev utilise le fichier Prisma.

**Solution**:
1. Arrêtez complètement le serveur
2. Attendez 2-3 secondes
3. Relancez `npx prisma generate`
4. Redémarrez le serveur

## ✅ Checklist Complète

### Phase 0 - Fix Crash
- [x] Prisma Client régénéré
- [x] Admin créé
- [x] Migration appliquée

### Phase 1 - API Routes
- [ ] Test `/api/admin/auth/login` (POST)
- [ ] Test `/api/admin/auth/me` (GET)
- [ ] Test `/api/admin/stats` (GET)
- [ ] Test `/api/admin/students` (GET, POST)
- [ ] Test `/api/admin/students/[id]` (PUT, DELETE)
- [ ] Test `/api/admin/attestations` (GET, PUT)
- [ ] Test `/api/admin/messages` (GET)
- [ ] Test `/api/admin/kb` (GET, POST)

### Phase 2 - UI
- [ ] AdminShell s'affiche correctement
- [ ] Sidebar fonctionne
- [ ] Topbar avec breadcrumbs
- [ ] Command Palette (Ctrl+K)
- [ ] KPI Cards avec données réelles
- [ ] Animations fluides

### Phase 3 - Pages
- [ ] Page Students complète
- [ ] Page Attestations complète
- [ ] CRUD fonctionnel
- [ ] Recherche et filtres
- [ ] Pagination

## 📊 Données de Test

Pour tester avec des données réelles, vous pouvez :

1. **Créer des étudiants** via `/admin/students` → "Nouvel étudiant"
2. **Créer des attestations** via le portail étudiant (si vous avez un compte étudiant)
3. **Envoyer des messages** via le chat assistant

## 🎯 Prochaines Étapes

Une fois les tests passés :
1. Créer les pages restantes (`/admin/messages`, `/admin/kb`)
2. Ajouter des data tables avancées (TanStack Table)
3. Ajouter des charts (Recharts)
4. Implémenter les tests Playwright

## 📝 Notes

- Le mot de passe par défaut `admin123` doit être changé en production
- Tous les endpoints sont protégés par RBAC
- Le middleware redirige automatiquement vers `/admin/login` si non authentifié

