# 🎯 Guide VSCode - Portail Étudiant EMSI

## 🚀 Démarrage rapide dans VSCode

### 1. Ouvrir le projet
```bash
code student-portal-app
```
ou
- Fichier → Ouvrir le dossier → Sélectionner `student-portal-app`

### 2. Installer les extensions recommandées
VSCode vous proposera automatiquement d'installer les extensions recommandées :
- ESLint
- Prettier
- Tailwind CSS IntelliSense
- Prisma
- TypeScript

### 3. Configurer l'environnement
1. Créer un fichier `.env.local` à la racine
2. Copier les variables depuis `ENV_TEMPLATE.md`
3. Remplir les valeurs nécessaires

### 4. Installer les dépendances
```bash
npm install
```

### 5. Configurer la base de données
```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

### 6. Lancer le serveur
- **Méthode 1** : Terminal intégré
  ```bash
  npm run dev
  ```
- **Méthode 2** : Tâche VSCode
  - `Ctrl+Shift+P` → "Tasks: Run Task" → "Dev Server"

### 7. Ouvrir dans le navigateur
```
http://localhost:3000
```

---

## 🛠️ Fonctionnalités VSCode

### Debugging
- **F5** : Démarrer le débogage
- Configurations disponibles dans `.vscode/launch.json`

### Tâches
- **Ctrl+Shift+P** → "Tasks: Run Task"
- Tâches disponibles :
  - Dev Server
  - Build
  - Type Check
  - Lint
  - Prisma Studio

### Formatage automatique
- Formatage automatique à la sauvegarde
- Prettier configuré
- ESLint auto-fix activé

---

## 📁 Navigation dans le projet

### Structure recommandée dans l'explorateur
```
📁 app/              → Pages et routes
📁 components/       → Composants React
📁 lib/              → Logique métier
📁 prisma/           → Base de données
📁 public/           → Fichiers statiques
```

### Recherche rapide
- **Ctrl+P** : Rechercher un fichier
- **Ctrl+Shift+F** : Rechercher dans les fichiers
- **Ctrl+T** : Rechercher un symbole

---

## 🎨 Personnalisation

### Thème recommandé
- Dark+ (par défaut)
- Material Theme
- One Dark Pro

### Extensions utiles
- GitLens
- Error Lens
- Auto Rename Tag
- Bracket Pair Colorizer

---

## 🔍 Conseils de développement

### 1. Utiliser le terminal intégré
- Terminal → Nouveau terminal (`Ctrl+``)
- Plusieurs terminaux possibles

### 2. Utiliser les snippets
- TypeScript/React snippets inclus
- Personnalisables dans `.vscode/`

### 3. Utiliser IntelliSense
- Autocomplétion automatique
- Documentation hover
- Go to definition (`F12`)

---

## 📚 Documentation

- `README.md` - Documentation principale
- `QUICK_START.md` - Guide de démarrage rapide
- `ARCHITECTURE.md` - Architecture du projet
- `PROJECT_STRUCTURE.md` - Structure détaillée
- `docs/PRESENTATION.md` - Guide de présentation

---

**Bon développement ! 🚀**

