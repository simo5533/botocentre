# ✅ Installation de Node.js - Étapes Suivantes

## 📦 Fichier Téléchargé : `node-v24.12.0-x64.msi`

Parfait ! Vous avez téléchargé la bonne version. Maintenant, suivez ces étapes :

## 🔧 Étape 1 : Installer Node.js

1. **Ouvrez le fichier téléchargé** : `node-v24.12.0-x64.msi`
   - Double-cliquez sur le fichier dans votre dossier de téléchargements

2. **Suivez l'Assistant d'Installation** :
   - Cliquez sur **"Suivant"** (Next) pour chaque étape
   - Acceptez les termes de la licence
   - **Dans l'écran "Custom Setup"** :
     - ✅ **Vérifiez que TOUTES les options sont installées** (état par défaut)
     - ✅ **Node.js runtime** (déjà sélectionné)
     - ✅ **npm package manager** (essentiel)
     - ✅ **Add to PATH** (TRÈS IMPORTANT - cliquez sur la flèche pour vérifier)
     - ✅ **corepack manager** (recommandé)
     - ✅ **Online documentation shortcuts** (optionnel mais recommandé)
   - Cliquez sur **"Next"** (Suivant)

3. **Finalisez l'installation**
   - Cliquez sur **"Install"** (Installer)
   - Attendez la fin de l'installation
   - Cliquez sur **"Finish"** (Terminer)

## 🔄 Étape 2 : Redémarrer VS Code (OBLIGATOIRE)

**CRITIQUE** : Vous DEVEZ redémarrer VS Code pour que Node.js soit reconnu dans le terminal.

1. **Fermez complètement VS Code**
   - Fermez TOUTES les fenêtres VS Code
   - Menu : `File` → `Exit` ou cliquez sur `X` pour chaque fenêtre
   
2. **Rouvrez VS Code**

3. **Ouvrez un nouveau terminal** : 
   - Menu : `Terminal` → `New Terminal`
   - Ou raccourci : `Ctrl+Shift+` `
   
   ⚠️ **N'utilisez PAS l'ancien terminal**, ouvrez-en un nouveau !

## ✅ Étape 3 : Vérifier l'Installation

Dans le nouveau terminal PowerShell, exécutez :

```powershell
node --version
npm --version
```

**Résultat attendu** :
- `v24.12.0` (ou similaire)
- `10.x.x` ou plus récent (pour npm)

Si ces commandes fonctionnent → ✅ Node.js est installé correctement !

## 🚀 Étape 4 : Installer les Dépendances du Projet

Une fois Node.js vérifié, exécutez ces commandes dans l'ordre :

```powershell
# 1. Naviguer vers le projet (si pas déjà dans le bon dossier)
cd D:\student-portal-app

# 2. Installer toutes les dépendances
npm install
```

**Durée** : 2-5 minutes (première installation)

## ⚙️ Étape 5 : Générer le Client Prisma

```powershell
npm run prisma:generate
```

## 🔄 Étape 6 : Redémarrer le Serveur TypeScript

Dans VS Code :
- Appuyez sur **`Ctrl+Shift+P`**
- Tapez : **"TypeScript: Restart TS Server"**
- Appuyez sur **Entrée**

## ✅ Étape 7 : Vérifier que Tout Fonctionne

```powershell
npm run typecheck
```

Si cette commande passe **sans erreurs** → ✅ **Tout est configuré correctement !**

## 🎯 Résumé des Commandes

Après avoir installé Node.js et redémarré VS Code :

```powershell
cd D:\student-portal-app
npm install
npm run prisma:generate
# Puis dans VS Code : Ctrl+Shift+P → "TypeScript: Restart TS Server"
npm run typecheck
```

## 🆘 Si les Commandes Ne Fonctionnent Pas

Si `node --version` ne fonctionne pas après avoir redémarré VS Code :

1. **Fermez complètement VS Code**
2. **Redémarrez votre ordinateur** (recommandé)
3. **Rouvrez VS Code**
4. **Réessayez** : `node --version`

---

**Prochaine étape : Installez le fichier MSI, puis redémarrez VS Code** ✅

