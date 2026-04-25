# 🚀 Démarrage Rapide - Assistant Vocal

## ✅ Problème PowerShell résolu

La politique d'exécution PowerShell a été corrigée pour cette session.

## 📋 Checklist de configuration

### 1. ✅ Fichier `.env.local` créé
Le fichier existe à la racine avec :
```env
OPENAI_API_KEY=sk-votre-cle-api-ici
DATABASE_URL=file:./dev.db
```

### 2. ⚠️ Action requise : Ajouter votre clé OpenAI

**Ouvrez `.env.local` et remplacez `sk-votre-cle-api-ici` par votre vraie clé :**

1. Allez sur https://platform.openai.com/api-keys
2. Créez un compte ou connectez-vous
3. Cliquez sur "Create new secret key"
4. Copiez la clé (commence par `sk-`)
5. Collez-la dans `.env.local` :
   ```env
   OPENAI_API_KEY=sk-proj-votre-vraie-cle-ici
   ```

### 3. ✅ Serveur démarré

Le serveur Next.js devrait être en cours d'exécution.

## 🧪 Test immédiat

1. **Ouvrez votre navigateur** : http://localhost:3000/assistant

2. **Si la clé est configurée** :
   - ✅ Pas de banner jaune
   - ✅ Cliquez sur "🔊 Test son" → Beep audible
   - ✅ Cliquez sur le micro → Dites "bonjour"
   - ✅ Voix humaine audible

3. **Si la clé manque** :
   - ⚠️ Banner jaune visible : "TTS indisponible: clé OpenAI manquante"
   - ✅ Fallback SpeechSynthesis actif (qualité réduite)

## 📊 Vérification des logs

**Console serveur (terminal) :**

Avec clé valide :
```
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] TTS request { len: 117, voice: 'nova', speed: 1, keyPresent: true }
[TTS] TTS OK { bytes: 12345, keyPresent: true }
```

Sans clé :
```
[TTS] Checking OpenAI API key { keyPresent: false }
[TTS] OPENAI_API_KEY missing - cannot generate TTS
```

## 🔧 Si le serveur ne démarre pas

**Option 1 : Utiliser CMD au lieu de PowerShell**
```cmd
cd C:\Users\Basma\Desktop\student-portal-app
npm run dev
```

**Option 2 : Changer la politique PowerShell (permanent)**
```powershell
# Ouvrir PowerShell en tant qu'administrateur
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Option 3 : Utiliser npx directement**
```powershell
npx next dev
```

## ✅ Résultat attendu

Après configuration de la clé OpenAI :
- ✅ Serveur Next.js démarré sur http://localhost:3000
- ✅ Assistant vocal avec voix humaine (OpenAI TTS)
- ✅ Logs serveur montrent `keyPresent: true`
- ✅ Audio MP3 joué via `<audio>` élément

## 📝 Notes

- `.env.local` est dans `.gitignore` (sécurisé)
- Redémarrez le serveur après modification de `.env.local`
- La clé OpenAI est optionnelle (fallback disponible)

