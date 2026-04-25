# Instructions de Configuration Complète

## ⚠️ IMPORTANT : Étapes Obligatoires

Après avoir cloné le projet ou modifié le schéma Prisma, vous **DEVEZ** exécuter ces commandes dans l'ordre :

### 1. Installer les dépendances

```bash
npm install
```

### 2. Générer le Client Prisma

**CRITIQUE** : Cette étape est **OBLIGATOIRE** après chaque modification de `prisma/schema.prisma`.

```bash
npm run prisma:generate
```

**Pourquoi** : Le client Prisma est généré à partir du schéma. Si vous modifiez le schéma sans régénérer le client, TypeScript ne reconnaîtra pas les nouveaux modèles/champs.

### 3. Appliquer les Migrations

```bash
npm run prisma:migrate
```

### 4. Redémarrer le Serveur TypeScript

Dans VS Code :
- Appuyez sur `Ctrl+Shift+P` (ou `Cmd+Shift+P` sur Mac)
- Tapez "TypeScript: Restart TS Server"
- Appuyez sur Entrée

**Pourquoi** : Le serveur TypeScript cache les types. Après avoir généré le client Prisma, vous devez redémarrer pour qu'il reconnaisse les nouveaux types.

## Extensions VS Code Requises

Installez ces extensions pour un développement optimal :

### Obligatoires

1. **Prisma** (`Prisma.prisma`)
   - Identifiant : `Prisma.prisma`
   - Fonction : Support syntax highlighting et IntelliSense pour Prisma

2. **TypeScript and JavaScript Language Features** (incluse avec VS Code)
   - Fonction : Support TypeScript complet

### Recommandées

3. **ESLint** (`dbaeumer.vscode-eslint`)
   - Identifiant : `dbaeumer.vscode-eslint`
   - Fonction : Linting automatique

4. **Prettier** (`esbenp.prettier-vscode`)
   - Identifiant : `esbenp.prettier-vscode`
   - Fonction : Formatage automatique

5. **Error Lens** (`usernamehw.errorlens`)
   - Identifiant : `usernamehw.errorlens`
   - Fonction : Affichage des erreurs inline

## Installation des Extensions

### Méthode 1 : Via VS Code

1. Ouvrez VS Code
2. Appuyez sur `Ctrl+Shift+X` (ou `Cmd+Shift+X` sur Mac)
3. Recherchez le nom de l'extension
4. Cliquez sur "Install"

### Méthode 2 : Via la Ligne de Commande

```bash
code --install-extension Prisma.prisma
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension usernamehw.errorlens
```

## Vérification de l'Installation

### Vérifier les Extensions

Dans VS Code :
1. `Ctrl+Shift+X` pour ouvrir les extensions
2. Vérifiez que toutes les extensions sont installées et activées

### Vérifier le Client Prisma

```bash
# Vérifier que Prisma est installé
npm list @prisma/client

# Générer le client si nécessaire
npm run prisma:generate

# Vérifier que les modèles sont disponibles
npm run db:check
```

### Vérifier TypeScript

```bash
# Vérifier que TypeScript peut résoudre tous les types
npm run typecheck
```

## Résolution des Problèmes Courants

### Problème : "Cannot find module 'next/server'"

**Causes possibles** :
1. `node_modules` n'est pas installé
2. Le serveur TypeScript n'a pas été redémarré
3. Cache corrompu

**Solutions** :
```bash
# 1. Réinstaller les dépendances
rm -rf node_modules package-lock.json
npm install

# 2. Redémarrer le serveur TypeScript dans VS Code
# Ctrl+Shift+P → "TypeScript: Restart TS Server"
```

### Problème : "Property 'auditLog' does not exist on type 'PrismaClient'"

**Cause** : Le client Prisma n'a pas été régénéré après l'ajout du modèle `AuditLog`.

**Solution** :
```bash
# 1. Générer le client Prisma
npm run prisma:generate

# 2. Redémarrer le serveur TypeScript
# Ctrl+Shift+P → "TypeScript: Restart TS Server"
```

### Problème : "Cannot find name 'process'"

**Cause** : TypeScript ne trouve pas les types Node.js.

**Solution** :
1. Vérifiez que `@types/node` est installé :
   ```bash
   npm list @types/node
   ```

2. Si absent, installez-le :
   ```bash
   npm install --save-dev @types/node
   ```

3. Vérifiez que `tsconfig.json` contient :
   ```json
   {
     "compilerOptions": {
       "types": ["node"],
       ...
     }
   }
   ```

4. Redémarrez le serveur TypeScript

### Problème : Erreurs TypeScript persistantes après corrections

**Solutions** :
1. **Redémarrer le serveur TypeScript** (souvent suffisant)
   - `Ctrl+Shift+P` → "TypeScript: Restart TS Server"

2. **Nettoyer et reconstruire** :
   ```bash
   # Supprimer les caches
   rm -rf .next node_modules/.cache
   
   # Réinstaller
   npm install
   
   # Régénérer Prisma
   npm run prisma:generate
   
   # Redémarrer VS Code
   ```

3. **Vérifier tsconfig.json** :
   - Assurez-vous que `"types": ["node"]` est présent
   - Vérifiez que `"include"` contient les bons chemins

## Checklist de Configuration

Avant de commencer à développer, vérifiez :

- [ ] Node.js >= 18.0.0 installé
- [ ] `npm install` exécuté avec succès
- [ ] `npm run prisma:generate` exécuté avec succès
- [ ] `npm run prisma:migrate` exécuté avec succès
- [ ] Docker Compose démarré (`docker-compose up -d`)
- [ ] `.env` configuré avec les bonnes variables
- [ ] Extensions VS Code installées
- [ ] Serveur TypeScript redémarré
- [ ] `npm run typecheck` passe sans erreurs
- [ ] `npm run lint` passe sans erreurs

## Commandes Rapides

```bash
# Installation complète (première fois)
npm install && npm run prisma:generate && npm run prisma:migrate

# Après modification de schema.prisma
npm run prisma:generate
# Puis redémarrer le serveur TypeScript dans VS Code

# Vérification complète
npm run typecheck && npm run lint && npm test

# Démarrage en développement
docker-compose up -d
npm run dev
```

## Support

Si vous rencontrez des problèmes :
1. Consultez `docs/INSTALLATION.md` pour plus de détails
2. Vérifiez les logs : `docker-compose logs -f`
3. Consultez la documentation Prisma : https://www.prisma.io/docs

