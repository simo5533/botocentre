# 🔧 Guide de Dépannage - Développement

## Problèmes Courants et Solutions

---

## 1. Prisma generate EPERM (Windows) - FIX DÉFINITIF

### Symptôme

```
EPERM: operation not permitted, rename 
'...query_engine-windows.dll.node.tmp' -> '...query_engine-windows.dll.node'
```

### Cause Racine

1. **Fichier verrouillé**: Un processus Node.js/Next.js/Prisma garde le fichier `query_engine-windows.dll.node` verrouillé
2. **Windows Defender/Antivirus**: Peut bloquer la modification de DLL
3. **Cache Next.js**: Le cache `.next` peut maintenir des références aux fichiers Prisma

### Solution Automatique (Recommandée)

```bash
# Script qui détecte et résout automatiquement
npm run dev:clean    # Nettoie .next et artefacts Prisma
npm run prisma:regen # Régénère Prisma avec détection de processus
```

### Solution Manuelle Rapide (PowerShell)

```powershell
# 1. Arrêter tous les processus Node.js
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force

# 2. Arrêter les processus Prisma (si présents)
Get-Process "prisma*" -ErrorAction SilentlyContinue | Stop-Process -Force

# 3. Supprimer le cache Next.js
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue

# 4. Supprimer les artefacts Prisma
Remove-Item -Recurse -Force node_modules\.prisma -ErrorAction SilentlyContinue

# 5. Régénérer le client Prisma
npm run prisma:regen
```

### Configuration Windows-Friendly (Prévention)

Ajoutez dans votre `.env`:

```env
PRISMA_CLI_QUERY_ENGINE_TYPE=binary
PRISMA_CLIENT_ENGINE_TYPE=binary
```

Ces variables forcent Prisma à utiliser le moteur binaire, plus compatible avec Windows.

### Solution Alternative (si ça échoue encore)

#### Option A: Windows Defender / Antivirus

1. Ouvrez **Windows Defender** (ou votre antivirus)
2. Ajoutez le dossier du projet en **exclusion**
3. Ou désactivez temporairement la **protection en temps réel**
4. Relancez `npm run prisma:regen`

#### Option B: Exécuter en tant qu'Administrateur

1. Ouvrez PowerShell **en tant qu'Administrateur**
2. Naviguez vers le dossier du projet
3. Exécutez: `npm run dev:clean && npm run prisma:regen`

#### Option C: Nettoyage Complet (dernier recours, dev seulement)

```powershell
# ⚠️ ATTENTION: Supprime node_modules (nécessite npm install après)
npm run dev:clean
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue

# Réinstaller les dépendances
npm install

# Régénérer Prisma
npm run prisma:regen
```

### Prévention

- **Toujours arrêter le serveur Next.js** (`Ctrl+C`) avant de régénérer Prisma
- Utiliser `npm run prisma:regen` qui détecte automatiquement les processus bloquants
- Utiliser `npm run dev:clean` avant de régénérer si vous avez des problèmes
- Ajouter les variables Prisma dans `.env` (voir ci-dessus)

---

## 2. Admin Login: "Configuration admin invalide: modèle Prisma manquant"

### Symptôme

L'endpoint `/admin/login` retourne:
```json
{
  "success": false,
  "error": "Configuration admin invalide: modèle Prisma manquant..."
}
```

### Cause

Le client Prisma n'a pas été régénéré après l'ajout du modèle `Admin` dans le schéma, donc `prisma.admin` est `undefined`.

### Solution

1. **Vérifier que le modèle Admin existe dans `prisma/schema.prisma`**:
   ```prisma
   model Admin {
     id        Int      @id @default(autoincrement())
     firstName String
     lastName  String
     email     String   @unique
     password  String
     role      String   @default("admin")
     isActive  Boolean  @default(true)
     // ...
   }
   ```

2. **Régénérer le client Prisma** (voir section 1 pour résoudre EPERM):
   ```bash
   npx prisma generate
   ```

3. **Appliquer les migrations** (si nécessaire):
   ```bash
   npx prisma migrate dev
   ```

4. **Créer un admin de test**:
   ```bash
   npm run admin:seed
   ```

### Vérification

```bash
# Vérifier que prisma.admin existe
npm run admin:verify
```

---

## 3. Base de Données Non Synchronisée

### Symptôme

Erreurs Prisma indiquant que des tables/colonnes n'existent pas.

### Solution

```bash
# 1. Vérifier l'état des migrations
npx prisma migrate status

# 2. Appliquer les migrations manquantes
npx prisma migrate dev

# 3. Régénérer le client
npx prisma generate
```

---

## 4. Erreurs TypeScript dans les Tests

### Symptôme

Erreurs TypeScript dans `__tests__/**/*.test.ts` concernant JSX/TSX.

### Cause

Les fichiers de test utilisent JSX mais TypeScript ne les reconnaît pas correctement.

### Solution Temporaire

Les erreurs dans les tests n'empêchent pas l'exécution. Pour les corriger:

1. Vérifier que `tsconfig.test.json` étend bien `tsconfig.json`
2. S'assurer que `jsx: "react-jsx"` est configuré
3. Les tests fonctionnent avec Jest même si TypeScript affiche des erreurs

---

## 5. Variables d'Environnement Manquantes

### Symptôme

Erreurs au démarrage concernant des variables d'environnement.

### Solution

1. Copier `.env.example` vers `.env` (si disponible)
2. Vérifier les variables requises dans `lib/env.ts`
3. Ajouter les variables manquantes dans `.env`

Variables typiques:
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="votre-secret-jwt-min-32-caracteres"
NODE_ENV="development"
OPENAI_API_KEY="sk-..." # Optionnel
```

---

## Commandes Utiles

```bash
# Prisma - Régénération et Maintenance
npm run prisma:regen      # Régénérer Prisma (avec détection de processus)
npm run prisma:generate   # Générer Prisma (direct)
npm run prisma:clean      # Nettoyer artefacts Prisma
npm run prisma:migrate    # Appliquer migrations
npm run prisma:studio     # Ouvrir Prisma Studio

# Nettoyage
npm run dev:clean         # Nettoyer .next et artefacts Prisma (résout EPERM)

# Admin
npm run admin:seed        # Créer un admin de test
npm run admin:verify      # Vérifier que prisma.admin existe
npm run admin:test-login  # Tester l'endpoint de connexion admin

# Base de données
npm run db:check          # Vérifier la base de données
```

---

## Support

Si le problème persiste après avoir suivi ces étapes:

1. Vérifier les logs dans la console
2. Vérifier que toutes les dépendances sont installées (`npm install`)
3. Vérifier la version de Node.js (`node --version` - doit être >= 18)
4. Consulter la documentation Prisma: https://www.prisma.io/docs
