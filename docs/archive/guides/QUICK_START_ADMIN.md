# ⚡ Quick Start - Admin V2

## 🎯 En 3 Étapes

### 1️⃣ Activer Admin V2

Ajoutez dans `.env` :
```env
NEXT_PUBLIC_ADMIN_V2=true
```

### 2️⃣ Démarrer le Serveur

```bash
npm run dev
```

### 3️⃣ Se Connecter

1. Allez sur : `http://localhost:3000/admin/login`
2. Email : `scolarite@ecole.ma`
3. Mot de passe : `admin123`

## ✅ C'est Prêt !

Vous avez maintenant accès à :
- 📊 **Dashboard** : `/admin/dashboard`
- 👥 **Étudiants** : `/admin/students`
- 📄 **Attestations** : `/admin/attestations`

## 🎨 Fonctionnalités

- **Command Palette** : Appuyez sur `Ctrl+K` (ou `Cmd+K` sur Mac)
- **Sidebar** : Navigation rapide
- **Responsive** : Fonctionne sur mobile/tablette/desktop

## 🐛 Problème ?

Si Prisma generate échoue :
1. Arrêtez le serveur (Ctrl+C)
2. `npx prisma generate`
3. Redémarrez : `npm run dev`

## 📚 Documentation Complète

Voir `ADMIN_V2_COMPLETE.md` pour la documentation complète.

