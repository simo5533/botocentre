# 📝 Instructions pour configurer .env.local

## ✅ Fichier créé

Le fichier `.env.local` a été créé à la racine du projet avec le contenu suivant :

```env
# Configuration OpenAI pour TTS (Text-to-Speech)
# Obtenez votre clé sur https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-votre-cle-api-ici

# Database (déjà configuré par défaut)
DATABASE_URL=file:./dev.db
```

## 🔑 Étape suivante : Ajouter votre clé OpenAI

**IMPORTANT** : Remplacez `sk-votre-cle-api-ici` par votre vraie clé OpenAI.

### Comment obtenir votre clé :

1. Allez sur https://platform.openai.com/api-keys
2. Connectez-vous ou créez un compte
3. Cliquez sur **"Create new secret key"**
4. Copiez la clé (commence par `sk-`)
5. Ouvrez `.env.local` et remplacez `sk-votre-cle-api-ici` par votre clé

### Exemple :

```env
OPENAI_API_KEY=sk-proj-abc123def456ghi789jkl012mno345pqr678stu901vwx234yz
```

## 🚀 Redémarrer le serveur

Après avoir ajouté votre clé :

```bash
# Arrêter le serveur (Ctrl+C)
npm run dev
```

## ✅ Vérification

1. Ouvrez `/assistant` dans votre navigateur
2. **Si la clé est configurée** : Pas de banner jaune
3. **Si la clé manque ou est invalide** : Banner jaune avec instructions

## 📊 Logs serveur

**Si la clé est présente :**
```
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] TTS request { len: 117, voice: 'nova', speed: 1, keyPresent: true }
[TTS] TTS OK { bytes: 12345, keyPresent: true }
```

**Si la clé manque :**
```
[TTS] Checking OpenAI API key { keyPresent: false }
[TTS] OPENAI_API_KEY missing - cannot generate TTS
```

## 🔒 Sécurité

- `.env.local` est dans `.gitignore` (ne sera pas commité)
- Ne partagez jamais votre clé API
- Ne commitez jamais `.env.local`

