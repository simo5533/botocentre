# 🎙️ Configuration Assistant Vocal - Guide Complet

## ✅ État actuel

Tout le code est **déjà configuré** et fonctionnel. Il ne manque que la clé OpenAI.

## 📋 Checklist de configuration

### 1. Créer le fichier `.env.local`

**Windows PowerShell :**
```powershell
cd "C:\Users\Basma\Desktop\student-portal-app"
New-Item -Path .env.local -ItemType File
```

**Ou manuellement :**
- Créez un nouveau fichier nommé `.env.local` à la racine du projet
- Même niveau que `package.json`

### 2. Ajouter la clé OpenAI

Ouvrez `.env.local` et ajoutez :

```env
OPENAI_API_KEY=sk-votre-cle-api-ici
```

**Comment obtenir votre clé :**
1. Allez sur https://platform.openai.com/api-keys
2. Connectez-vous ou créez un compte
3. Cliquez sur "Create new secret key"
4. Copiez la clé (commence par `sk-`)
5. Collez-la dans `.env.local` après `OPENAI_API_KEY=`

### 3. Redémarrer le serveur

```bash
# Arrêter le serveur (Ctrl+C dans le terminal)
# Puis redémarrer
npm run dev
```

## 🧪 Test de configuration

### Test 1 : Vérifier la détection de la clé

1. Ouvrez `/assistant` dans votre navigateur
2. **Si la clé est configurée** : Pas de banner jaune
3. **Si la clé manque** : Banner jaune en haut avec instructions

### Test 2 : Test audio

1. Cliquez sur **"🔊 Test son"**
2. Vous devriez entendre un beep (440 Hz, 0.3 secondes)
3. Si pas de son : Vérifiez l'onglet (non muet) et le volume système

### Test 3 : Test complet

1. Cliquez sur le **micro**
2. Dites "bonjour"
3. La réponse doit être **lue avec une voix humaine**
4. Statut attendu : "Audio: en cours 🔊 • TTS serveur ✅"

## 🔍 Vérification des logs

### Console serveur (terminal)

**Si la clé est configurée :**
```
[openai] OpenAI client initialized successfully
[TTS] TTS request len=117
[TTS] TTS OK bytes=12345
```

**Si la clé manque :**
```
[openai] OPENAI_API_KEY is not set. Chat API will use fallback answers.
[TTS] OPENAI_API_KEY missing - cannot generate TTS
```

### Console navigateur (F12)

**Si tout fonctionne :**
```
[MIC] 🔓 Unlocking audio...
[MIC] ✅ Audio unlocked
[TTS_API] Requesting server TTS...
[TTS_API] ✅ audio.play() promise resolved
[TTS_API] ✅ audio.play() event fired - audio is playing
```

## 📁 Fichiers de configuration

### Fichiers créés/modifiés

1. **`app/api/tts/route.ts`** ✅
   - Runtime Node.js configuré
   - Lit `process.env.OPENAI_API_KEY` via `lib/openai.ts`
   - Retourne MP3 (audio/mpeg) avec status 200
   - Logs : `"TTS request len=..."` et `"TTS OK bytes=..."`

2. **`app/assistant/VoiceAssistantPage.tsx`** ✅
   - Détection automatique de la clé manquante
   - Banner UI si clé manquante
   - Bouton "Test son 🔊"
   - Fallback SpeechSynthesis si serveur TTS échoue

3. **`lib/openai.ts`** ✅
   - Lit `env.OPENAI_API_KEY` (qui lit `process.env.OPENAI_API_KEY`)
   - Client OpenAI initialisé si clé présente

4. **`lib/env.ts`** ✅
   - Valide `process.env.OPENAI_API_KEY`
   - Optionnel (fallback disponible)

### Fichier à créer

- **`.env.local`** ❌ **À créer**
  - Contenu : `OPENAI_API_KEY=sk-votre-cle-api-ici`
  - Emplacement : Racine du projet (même niveau que `package.json`)

## 🔧 Dépannage

### Problème : Banner "TTS indisponible: clé OpenAI manquante"

**Solution :**
1. Vérifiez que `.env.local` existe à la racine
2. Vérifiez qu'il contient `OPENAI_API_KEY=sk-...`
3. Redémarrez le serveur (`npm run dev`)

### Problème : Pas de son même avec "Test son"

**Solution :**
1. Vérifiez que l'onglet n'est pas muet (icône 🔊 dans l'onglet)
2. Vérifiez le volume système
3. Sélectionnez un périphérique de sortie audio
4. Cliquez sur "Activer l'audio" si le bouton apparaît

### Problème : Erreur "OPENAI_API_KEY missing"

**Solution :**
1. Vérifiez que le fichier s'appelle bien `.env.local` (pas `.env`)
2. Vérifiez qu'il est à la racine (même niveau que `package.json`)
3. Vérifiez qu'il n'y a pas d'espaces : `OPENAI_API_KEY=sk-...` (pas `OPENAI_API_KEY = sk-...`)
4. Redémarrez le serveur après modification

## 📊 Flux de configuration

```
1. Créer .env.local
   ↓
2. Ajouter OPENAI_API_KEY=sk-...
   ↓
3. Redémarrer serveur (npm run dev)
   ↓
4. Serveur lit process.env.OPENAI_API_KEY
   ↓
5. lib/env.ts valide la clé
   ↓
6. lib/openai.ts initialise le client
   ↓
7. /api/tts peut générer du MP3
   ↓
8. UI détecte la clé (pas de banner)
   ↓
9. Assistant vocal utilise TTS serveur ✅
```

## ✅ Résultat attendu

Après configuration :
- ✅ Pas de banner jaune
- ✅ "Test son 🔊" joue un beep
- ✅ Assistant vocal parle avec voix OpenAI (douce, humaine)
- ✅ Statut : "Audio: activé ✅ • TTS serveur ✅"

Sans configuration :
- ⚠️ Banner jaune avec instructions
- ✅ "Test son 🔊" fonctionne quand même
- ✅ Assistant vocal utilise fallback SpeechSynthesis (qualité réduite)
- ⚠️ Statut : "Audio: activé ✅ • Fallback navigateur ⚠️"

## 🎯 Prochaines étapes

1. **Créer `.env.local`** avec votre clé OpenAI
2. **Redémarrer le serveur**
3. **Tester** avec "Test son 🔊" puis le micro
4. **Vérifier** les logs serveur et console navigateur

Tout est prêt ! Il ne manque que la clé OpenAI dans `.env.local`.

