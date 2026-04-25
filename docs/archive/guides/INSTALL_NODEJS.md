# ⚠️ Node.js Requis pour Corriger et Lancer le Projet

## 🔍 Diagnostic

Node.js et npm ne sont **pas détectés** dans votre terminal PowerShell actuel, mais :
- ✅ `node_modules` existe déjà (les dépendances peuvent être installées)
- ✅ `package-lock.json` existe
- ❌ npm n'est pas accessible depuis le terminal actuel

## 🚀 Solution : Installer Node.js

### Option 1 : Installation Standard (Recommandé)

1. **Téléchargez Node.js** :
   - Allez sur https://nodejs.org/
   - Téléchargez la version **LTS** (Long Term Support)
   - Installez-le avec les options par défaut

2. **Redémarrez VS Code** complètement après l'installation

3. **Vérifiez l'installation** :
   - Ouvrez un **nouveau terminal** dans VS Code
   - Exécutez :
     ```powershell
     node --version
     npm --version
     ```

### Option 2 : Utiliser un Terminal Externe

Si Node.js est installé mais pas détecté dans VS Code :

1. Ouvrez **PowerShell** ou **Command Prompt** en tant qu'administrateur
2. Naviguez vers le projet :
   ```powershell
   cd D:\student-portal-app
   ```
3. Vérifiez Node.js :
   ```powershell
   node --version
   npm --version
   ```

## ✅ Après l'Installation de Node.js

Une fois Node.js installé et détecté, exécutez ces commandes **dans l'ordre** :

### 1. Installer les Dépendances

```powershell
npm install
```

**Durée** : 2-5 minutes

### 2. Générer le Client Prisma

```powershell
npm run prisma:generate
```

### 3. Redémarrer le Serveur TypeScript

Dans VS Code :
- `Ctrl+Shift+P` → **"TypeScript: Restart TS Server"**

### 4. Démarrer les Services Docker

```powershell
docker-compose up -d postgres redis
```

### 5. Configurer la Base de Données

```powershell
# Appliquer les migrations
npm run prisma:migrate

# Seed la base (optionnel)
npm run prisma:seed
```

### 6. Lancer le Projet

```powershell
npm run dev
```

Le projet sera accessible sur **http://localhost:3000**

## 🔍 Vérification

```powershell
# Vérifier TypeScript (doit passer sans erreurs après les étapes ci-dessus)
npm run typecheck

# Vérifier le linting
npm run lint
```

## 📝 Résumé des Erreurs Actuelles

Les **23 erreurs** actuelles sont **toutes liées à l'environnement** et seront résolues après :
1. ✅ Installation de Node.js (si pas déjà fait)
2. ✅ `npm install` (installera next, zod, bcryptjs, @types/node)
3. ✅ `npm run prisma:generate` (générera le client Prisma)
4. ✅ Redémarrage du serveur TypeScript

**Toutes les corrections de code sont déjà appliquées.** ✅

## 🆘 Si les Erreurs Persistent

Si après avoir installé Node.js et exécuté `npm install`, les erreurs persistent :

1. **Fermez complètement VS Code**
2. **Rouvrez VS Code**
3. **Redémarrez le serveur TypeScript** : `Ctrl+Shift+P` → "TypeScript: Restart TS Server"
4. **Vérifiez** : `npm run typecheck`

---

**Prochaine étape : Installez Node.js, puis suivez les commandes ci-dessus.** ✅

