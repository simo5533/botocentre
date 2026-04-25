# 🎙️ Configuration TTS - Assistant Vocal

## Configuration en 3 étapes

### Étape 1 : Créer `.env.local`

À la racine du projet, créez un fichier `.env.local` :

```bash
# Windows PowerShell
New-Item -Path .env.local -ItemType File

# Linux/Mac
touch .env.local
```

### Étape 2 : Ajouter votre clé OpenAI

Ouvrez `.env.local` et ajoutez :

```env
OPENAI_API_KEY=sk-votre-cle-api-ici
```

**Comment obtenir votre clé :**
1. Allez sur https://platform.openai.com/api-keys
2. Connectez-vous ou créez un compte
3. Cliquez sur "Create new secret key"
4. Copiez la clé (commence par `sk-`)
5. Collez-la dans `.env.local`

### Étape 3 : Redémarrer le serveur

```bash
# Arrêter le serveur (Ctrl+C)
# Puis redémarrer
npm run dev
```

## ✅ Vérification

1. Ouvrez `/assistant` dans votre navigateur
2. **Si la clé est configurée** : Pas de banner jaune, voix OpenAI active
3. **Si la clé manque** : Banner jaune en haut avec instructions

## 🧪 Test rapide

1. Cliquez sur **"🔊 Test son"** → Vous devriez entendre un beep
2. Cliquez sur le **micro** → Dites "bonjour"
3. La réponse doit être **lue avec une voix humaine**

## 📊 Statuts audio

- **Audio: activé ✅ • TTS serveur ✅** = Tout fonctionne (voix OpenAI)
- **Audio: activé ✅ • Fallback navigateur ⚠️** = OpenAI non configuré (voix navigateur)
- **Audio: bloqué 🔒** = Problème de permissions → Cliquez sur "Activer l'audio"

## 🔧 Dépannage

### Banner "TTS indisponible: clé OpenAI manquante"
**Solution** : Vérifiez que `.env.local` contient `OPENAI_API_KEY=sk-...` et redémarrez le serveur

### Pas de son même avec "Test son"
**Solution** :
1. Vérifiez que l'onglet n'est pas muet (icône 🔊 dans l'onglet)
2. Vérifiez le volume système
3. Sélectionnez un périphérique de sortie audio
4. Cliquez sur "Activer l'audio" si le bouton apparaît

### Erreur "OPENAI_API_KEY missing"
**Solution** :
1. Vérifiez que le fichier s'appelle bien `.env.local` (pas `.env`)
2. Vérifiez qu'il est à la racine du projet (même niveau que `package.json`)
3. Redémarrez le serveur après modification

## 📝 Structure

```
student-portal-app/
├── .env.local          ← Créez ce fichier avec OPENAI_API_KEY
├── app/
│   └── api/
│       └── tts/
│           └── route.ts  ← Route TTS serveur (déjà configurée)
└── lib/
    └── openai.ts        ← Lit process.env.OPENAI_API_KEY
```

## 🔍 Logs serveur

**Si la clé est configurée :**
```
[TTS] TTS request len=117
[TTS] TTS OK bytes=12345
```

**Si la clé manque :**
```
[TTS] OPENAI_API_KEY missing - cannot generate TTS
```

## ⚠️ Notes importantes

- `.env.local` est dans `.gitignore` (ne sera pas commité)
- La clé OpenAI est **optionnelle** : le fallback SpeechSynthesis fonctionne sans
- Pour une **voix de meilleure qualité**, configurez OpenAI
- Le serveur lit `process.env.OPENAI_API_KEY` via `lib/env.ts` → `lib/openai.ts`

