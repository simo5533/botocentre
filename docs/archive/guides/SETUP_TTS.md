# Configuration TTS (Text-to-Speech) - Assistant Vocal

## Configuration rapide (30 secondes)

### 1. Créer le fichier `.env.local`

À la racine du projet, créez un fichier `.env.local` :

```bash
# Windows (PowerShell)
New-Item -Path .env.local -ItemType File

# Linux/Mac
touch .env.local
```

### 2. Ajouter votre clé OpenAI

Ouvrez `.env.local` et ajoutez :

```env
OPENAI_API_KEY=sk-votre-cle-api-ici
```

**Où obtenir votre clé :**
1. Allez sur https://platform.openai.com/api-keys
2. Connectez-vous ou créez un compte
3. Cliquez sur "Create new secret key"
4. Copiez la clé (commence par `sk-`)
5. Collez-la dans `.env.local`

### 3. Redémarrer le serveur

```bash
# Arrêter le serveur (Ctrl+C)
# Puis redémarrer
npm run dev
```

### 4. Vérifier la configuration

1. Ouvrez `/assistant` dans votre navigateur
2. Si la clé est configurée : pas de banner jaune
3. Si la clé manque : banner jaune avec instructions

## Test de l'assistant vocal

1. **Test audio** : Cliquez sur "🔊 Test son" → vous devriez entendre un beep
2. **Test complet** :
   - Cliquez sur le micro
   - Dites "bonjour"
   - La réponse doit être lue avec une voix humaine

## Statuts audio

- **Audio: activé ✅ • TTS serveur ✅** = Tout fonctionne (voix OpenAI)
- **Audio: activé ✅ • Fallback navigateur ⚠️** = OpenAI non configuré (voix navigateur)
- **Audio: bloqué 🔒** = Problème de permissions → cliquez sur "Activer l'audio"

## Dépannage

### Problème : Banner "TTS indisponible"
**Solution** : Vérifiez que `.env.local` contient `OPENAI_API_KEY=sk-...` et redémarrez le serveur

### Problème : Pas de son même avec "Test son"
**Solution** :
1. Vérifiez que l'onglet n'est pas muet (icône 🔊 dans l'onglet)
2. Vérifiez le volume système
3. Sélectionnez un périphérique de sortie audio
4. Cliquez sur "Activer l'audio" si le bouton apparaît

### Problème : Erreur "OPENAI_API_KEY missing"
**Solution** :
1. Vérifiez que le fichier s'appelle bien `.env.local` (pas `.env`)
2. Vérifiez qu'il est à la racine du projet
3. Redémarrez le serveur après modification

## Structure des fichiers

```
student-portal-app/
├── .env.local          ← Créez ce fichier
├── .env.local.example  ← Exemple (ne pas modifier)
└── app/
    └── api/
        └── tts/
            └── route.ts  ← Route TTS serveur
```

## Logs serveur

Si la clé est configurée, vous verrez :
```
[TTS] TTS request len=117
[TTS] TTS OK bytes=12345
```

Si la clé manque :
```
[TTS] OPENAI_API_KEY missing - cannot generate TTS
```

## Notes importantes

- `.env.local` est dans `.gitignore` (ne sera pas commité)
- La clé OpenAI est optionnelle : le fallback SpeechSynthesis fonctionne sans
- Pour une voix de meilleure qualité, configurez OpenAI

