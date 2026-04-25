# 🔧 Node.js Non Détecté - Solution

## ⚠️ Problème

Node.js est installé mais n'est pas détecté dans le terminal VS Code.

## ✅ Solutions (Essayez dans cet ordre)

### Solution 1 : Redémarrer VS Code (RECOMMANDÉ)

1. **Fermez complètement VS Code** (toutes les fenêtres)
2. **Rouvrez VS Code**
3. **Ouvrez un nouveau terminal** : 
   - Menu : `Terminal` → `New Terminal`
   - Ou : `Ctrl+Shift+` `
4. **Testez** :
   ```powershell
   node --version
   npm --version
   ```

### Solution 2 : Redémarrer le Terminal

Si Solution 1 ne fonctionne pas :

1. **Fermez le terminal actuel** (cliquez sur la poubelle)
2. **Ouvrez un nouveau terminal** dans VS Code
3. **Testez** :
   ```powershell
   node --version
   npm --version
   ```

### Solution 3 : Redémarrer l'Ordinateur (Si les solutions précédentes échouent)

Parfois Windows nécessite un redémarrage complet pour mettre à jour le PATH :

1. **Redémarrez votre ordinateur**
2. **Rouvrez VS Code**
3. **Ouvrez un nouveau terminal**
4. **Testez** :
   ```powershell
   node --version
   npm --version
   ```

### Solution 4 : Vérifier l'Installation de Node.js

Si aucune solution ne fonctionne, vérifiez que Node.js est bien installé :

1. Ouvrez **Command Prompt** (pas PowerShell dans VS Code)
2. Exécutez :
   ```cmd
   node --version
   npm --version
   ```

Si ça fonctionne dans Command Prompt mais pas dans VS Code → Redémarrez VS Code complètement (Solution 1).

## ✅ Une Fois que Node.js est Détecté

Dès que `node --version` fonctionne, exécutez ces commandes :

```powershell
cd D:\student-portal-app
npm install
npm run prisma:generate
```

Puis dans VS Code : `Ctrl+Shift+P` → "TypeScript: Restart TS Server"

## 🔍 Vérification du PATH

Pour vérifier manuellement si Node.js est dans le PATH :

```powershell
$env:PATH -split ';' | Select-String -Pattern 'node'
```

Si vous voyez des chemins contenant "node" → Node.js est dans le PATH, redémarrez juste VS Code.

---

**Prochaine étape : Fermez complètement VS Code, puis rouvrez-le et ouvrez un nouveau terminal** ✅

