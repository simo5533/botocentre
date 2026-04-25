# 📦 Commandes d'Installation

## ⚠️ IMPORTANT : npm doit être installé

Si npm n'est pas reconnu, installez Node.js depuis https://nodejs.org/

## 🚀 Installation Complète

### Option 1 : Script Automatique (Recommandé)

```bash
npm run setup
```

Ce script fait automatiquement :
- ✅ Installation des dépendances
- ✅ Installation de @types/node
- ✅ Génération du client Prisma
- ✅ Vérification de tsconfig.json

### Option 2 : Commandes Manuelles

```bash
# 1. Installer les dépendances
npm install

# 2. Générer le client Prisma
npm run prisma:generate

# 3. Dans VS Code : Redémarrer le serveur TypeScript
# Ctrl+Shift+P → "TypeScript: Restart TS Server"
```

## ✅ Après l'Installation

### Démarrer les Services

```bash
# Démarrer PostgreSQL et Redis
docker-compose up -d postgres redis

# Appliquer les migrations
npm run prisma:migrate

# Seed la base de données (optionnel)
npm run prisma:seed
```

### Lancer le Projet

```bash
npm run dev
```

## 🔍 Vérification

```bash
# Vérifier TypeScript
npm run typecheck

# Vérifier le linting
npm run lint

# Vérifier la base de données
npm run db:check
```

## 📝 Note

Si npm n'est pas trouvé, vous devez :
1. Installer Node.js depuis https://nodejs.org/
2. Redémarrer votre terminal/VS Code
3. Relancer les commandes ci-dessus

---

**Toutes les corrections de code sont terminées. Suivez les étapes ci-dessus pour finaliser l'installation.** ✅

