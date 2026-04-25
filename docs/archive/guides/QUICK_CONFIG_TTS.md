# ⚡ Configuration TTS - Guide Rapide

## 🎯 Objectif
Configurer l'assistant vocal pour qu'il parle avec une voix humaine douce.

## ✅ Ce qui est déjà configuré

- ✅ Route `/api/tts` avec runtime Node.js
- ✅ Détection automatique de la clé manquante
- ✅ Fallback SpeechSynthesis si OpenAI non configuré
- ✅ Bouton "Test son 🔊" pour vérifier l'audio
- ✅ Banner UI si clé manquante

## 📝 Ce qu'il faut faire (2 minutes)

### 1. Créer `.env.local`

À la racine du projet (même niveau que `package.json`), créez `.env.local` :

**Windows PowerShell :**
```powershell
New-Item -Path .env.local -ItemType File
```

**Linux/Mac :**
```bash
touch .env.local
```

### 2. Ajouter la clé OpenAI

Ouvrez `.env.local` et ajoutez :

```env
OPENAI_API_KEY=sk-votre-cle-api-ici
```

**Où obtenir la clé :**
- https://platform.openai.com/api-keys
- Créez un compte → "Create new secret key"
- Copiez la clé (commence par `sk-`)

### 3. Redémarrer le serveur

```bash
# Arrêter (Ctrl+C) puis
npm run dev
```

## 🧪 Test immédiat

1. Ouvrez `/assistant`
2. Cliquez sur **"🔊 Test son"** → Beep audible ✅
3. Cliquez sur le **micro** → Dites "bonjour"
4. Vérifiez : Voix humaine audible ✅

## 🔍 Vérification

**Console serveur :**
- ✅ `[TTS] TTS request len=...` puis `[TTS] TTS OK bytes=...`
- ❌ `[TTS] OPENAI_API_KEY missing` → Clé manquante

**UI :**
- ✅ Pas de banner jaune = Clé configurée
- ❌ Banner jaune = Clé manquante → Suivez les instructions

## 📁 Fichiers créés/modifiés

- ✅ `app/api/tts/route.ts` - Route TTS serveur
- ✅ `app/assistant/VoiceAssistantPage.tsx` - UI avec détection clé
- ✅ `.env.local` - **À créer** avec votre clé

## ⚠️ Important

- `.env.local` est dans `.gitignore` (sécurisé)
- Le serveur lit `process.env.OPENAI_API_KEY` via `lib/env.ts`
- Si la clé manque, le fallback SpeechSynthesis fonctionne (qualité réduite)

