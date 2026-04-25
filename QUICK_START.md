# 🚀 Guide de Démarrage Rapide

## Installation

### Prérequis
- Node.js 18+ (recommandé: 20.x LTS)
- npm ou pnpm
- Git

### Étapes

1. **Cloner le projet** (si applicable)
```bash
git clone <repository-url>
cd student-portal-app
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configurer les variables d'environnement**
```bash
cp ENV_TEMPLATE.md .env.local
# Éditer .env.local avec vos valeurs
```

4. **Configurer la base de données**
```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

5. **Lancer le serveur de développement**
```bash
npm run dev
```

6. **Ouvrir dans le navigateur**
```
http://localhost:3000
```

---

## 🔐 Identifiants de test

### Administrateur
- **Email** : `admin@ecole.ma`
- **Password** : `admin123`

### Étudiant
- Utiliser les données du seed ou créer un compte via l'interface

---

## 📁 Structure du projet

```
student-portal-app/
├── app/              # Pages Next.js (Frontend)
├── components/       # Composants React (Frontend)
├── app/api/         # Routes API (Backend)
├── lib/             # Logique métier (Backend)
├── prisma/          # Base de données
└── public/          # Fichiers statiques
```

---

## 🛠️ Commandes utiles

```bash
# Développement
npm run dev          # Lancer le serveur
npm run build        # Build production
npm run start        # Lancer en production

# Base de données
npm run prisma:studio    # Interface graphique DB
npm run prisma:migrate   # Appliquer migrations
npm run prisma:seed      # Seed données

# Qualité
npm run lint         # Vérifier le code
npm run typecheck     # Vérifier TypeScript
npm run format        # Formater le code
```

---

## 🎯 Fonctionnalités principales

1. **Authentification** : `/login` et `/admin/login`
2. **Dashboard étudiant** : `/dashboard`
3. **Assistant vocal** : `/assistant`
4. **Panneau admin** : `/admin/dashboard`

---

## 📚 Documentation

- `README.md` - Documentation complète
- `ARCHITECTURE.md` - Architecture du projet
- `docs/PRESENTATION.md` - Guide de présentation
- `docs/PROJECT_REPORT.md` - Rapport complet

---

**Prêt à développer ! 🎉**

