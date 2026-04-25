# ✅ Options à Cocher lors de l'Installation de Node.js

## 📋 Options à Installer (Recommandé pour la Production)

Dans l'écran "Custom Setup", vérifiez que ces options sont **cochées/installées** :

### ✅ Options Essentielles (DOIVENT être installées)

1. **✅ Node.js runtime** 
   - Déjà sélectionné (en bleu)
   - **IMPORTANT** : Ne pas décocher

2. **✅ npm package manager**
   - **CRITIQUE** : Doit être installé
   - C'est le gestionnaire de paquets utilisé par votre projet
   - Status : "Will be installed on local hard drive"

3. **✅ Add to PATH**
   - **TRÈS IMPORTANT** : Doit être activé
   - Permet d'utiliser `node` et `npm` dans le terminal
   - Cliquez sur la flèche pour vérifier qu'il est coché
   - Status : "Will be installed on local hard drive" ou similaire

### ✅ Options Recommandées (Mais pas critiques)

4. **✅ corepack manager**
   - Utile pour la gestion des paquets
   - Recommandé mais pas obligatoire

5. **✅ Online documentation shortcuts**
   - Utile pour la documentation
   - Optionnel mais recommandé

## 🎯 Configuration Recommandée

**Toutes les options doivent être installées** (état par défaut est généralement correct).

### Comment Vérifier

1. **Regardez chaque ligne** dans la liste de gauche
2. **Cliquez sur la flèche** à côté de chaque option
3. **Vérifiez que c'est sur** : "Will be installed on local hard drive"
4. **Si une option n'est pas installée** : Cliquez sur l'icône et sélectionnez "Will be installed on local hard drive"

### ⚠️ Points Critiques

- **"Add to PATH"** : Si cette option n'est pas activée, `node` et `npm` ne fonctionneront pas dans le terminal
- **"npm package manager"** : Si cette option n'est pas installée, vous ne pourrez pas installer les dépendances

## ✅ Action : Cliquez sur "Next"

Une fois que vous avez vérifié que toutes les options sont installées :
- Cliquez sur **"Next"** (Suivant)
- Puis **"Install"** (Installer)

## 🔍 Vérification Après Installation

Après l'installation, redémarrez VS Code et vérifiez :

```powershell
node --version    # Devrait afficher v24.12.0
npm --version     # Devrait afficher une version (ex: 10.x.x)
```

Si ces commandes fonctionnent → ✅ Installation réussie !

---

**En résumé : Cochez toutes les options (l'état par défaut est généralement correct, vérifiez juste "Add to PATH")** ✅

