# 🔧 Fix PowerShell - Erreur Execution Policy

## Problème

PowerShell bloque l'exécution de `npm` car la politique d'exécution est restrictive.

## Solutions (choisir une)

### Solution 1 : Utiliser CMD au lieu de PowerShell (RAPIDE)

1. Fermez le terminal PowerShell
2. Ouvrez **CMD** (Invite de commandes) :
   - Appuyez sur `Win + R`
   - Tapez `cmd` et appuyez sur Entrée
3. Naviguez vers le projet :
   ```cmd
   cd C:\Users\Basma\Desktop\student-portal-app
   ```
4. Exécutez :
   ```cmd
   npm run dev
   ```

### Solution 2 : Changer la politique PowerShell (RECOMMANDÉ)

**Option A : Pour la session actuelle uniquement**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
npm run dev
```

**Option B : Pour l'utilisateur actuel (permanent)**
```powershell
# Ouvrir PowerShell en tant qu'administrateur (clic droit → Exécuter en tant qu'administrateur)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Puis dans votre terminal normal :
```powershell
npm run dev
```

### Solution 3 : Utiliser npx directement

```powershell
npx next dev
```

## ✅ Vérification

Après avoir résolu le problème, vous devriez voir :
```
> my-v0-project@0.1.0 dev
> next dev

  ▲ Next.js 16.x.x
  - Local:        http://localhost:3000
  - Ready in Xs
```

## 📝 Note

La **Solution 1 (CMD)** est la plus rapide et ne nécessite pas de droits administrateur.

