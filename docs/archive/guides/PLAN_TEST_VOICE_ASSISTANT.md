# 🎙️ Plan de Test - Assistant Vocal 100% Fonctionnel

## ✅ Corrections Appliquées

### 1. Serveur `/api/tts` - Logs Améliorés
- ✅ Log du payload de requête (textLength, voice, speed)
- ✅ Log du status HTTP (200, 500, etc.)
- ✅ Logs d'erreurs détaillées (error name, message, stack)
- ✅ Log du nombre de bytes du MP3 généré
- ✅ Vérification directe de `process.env.OPENAI_API_KEY`

### 2. Client - Suppression Fallback SpeechSynthesis
- ✅ Utilisation exclusive de `HTMLAudioElement` pour jouer le MP3
- ✅ Suppression du fallback SpeechSynthesis (plus de voix navigateur)
- ✅ Messages d'erreur UI clairs et explicites
- ✅ Gestion des erreurs d'autoplay avec bouton "Activer l'audio"

### 3. Messages d'Erreur UI
- ✅ "❌ TTS indisponible: clé OpenAI manquante" si clé absente
- ✅ "❌ Audio bloqué — cliquez sur 'Activer l'audio'" si autoplay bloqué
- ✅ "❌ Erreur TTS: [détails]" pour autres erreurs
- ✅ Aucun silence : toutes les erreurs sont affichées

## 🧪 Plan de Test

### Test 1 : Configuration Clé OpenAI Manquante

**Prérequis :**
- `.env.local` sans `OPENAI_API_KEY` ou avec clé invalide

**Étapes :**
1. Démarrer le serveur : `npm run dev`
2. Ouvrir `/assistant` dans le navigateur
3. Cliquer sur le micro
4. Dire "bonjour"

**Résultats attendus :**
- ✅ Banner jaune visible : "TTS indisponible: clé OpenAI manquante"
- ✅ Console serveur : `[TTS] Checking OpenAI API key { keyPresent: false }`
- ✅ Console serveur : `[TTS] OPENAI_API_KEY missing - cannot generate TTS`
- ✅ UI : Message d'erreur "❌ TTS indisponible: clé OpenAI manquante"
- ✅ Pas de voix (pas de fallback)

**Logs serveur attendus :**
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: false }
[TTS] OPENAI_API_KEY missing - cannot generate TTS { keyPresent: false, openaiClientExists: false, envKeyExists: false, status: 500, error: 'OPENAI_API_KEY_MISSING' }
```

### Test 2 : Configuration Clé OpenAI Valide

**Prérequis :**
- `.env.local` avec `OPENAI_API_KEY=sk-...` (clé valide)

**Étapes :**
1. Démarrer le serveur : `npm run dev`
2. Ouvrir `/assistant` dans le navigateur
3. Cliquer sur le micro
4. Dire "bonjour"

**Résultats attendus :**
- ✅ Pas de banner jaune
- ✅ Console serveur : `[TTS] Checking OpenAI API key { keyPresent: true }`
- ✅ Console serveur : `[TTS] Calling OpenAI Audio Speech API`
- ✅ Console serveur : `[TTS] TTS success { status: 200, bytes: [nombre], keyPresent: true }`
- ✅ Console navigateur : `[TTS_API] ✅ audio.play() event fired - audio is playing`
- ✅ Voix humaine audible (MP3 OpenAI)

**Logs serveur attendus :**
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] Calling OpenAI Audio Speech API { textLength: 7, voice: 'nova', speed: 1, keyPresent: true, model: 'tts-1' }
[TTS] TTS success { status: 200, bytes: 12345, keyPresent: true, contentType: 'audio/mpeg' }
```

**Logs navigateur attendus :**
```
[TTS_API] Requesting server TTS...
[TTS_API] MP3 received, size: 12345
[TTS_API] ✅ audio.play() event fired - audio is playing
[TTS_API] ✅ audio.play() promise resolved - playback started
[TTS_API] ✅ audio.ended() event fired - audio finished
[TTS_API] ✅ Audio playback completed successfully
```

### Test 3 : Autoplay Bloqué

**Prérequis :**
- Clé OpenAI valide
- Navigateur avec autoplay bloqué (ou onglet muet)

**Étapes :**
1. Ouvrir `/assistant` dans le navigateur
2. Muter l'onglet (icône 🔊 dans l'onglet)
3. Cliquer sur le micro
4. Dire "bonjour"

**Résultats attendus :**
- ✅ Console navigateur : `[TTS_API] ❌ audio.play() failed: { error: '...', blocked: true }`
- ✅ UI : Message d'erreur "❌ Audio bloqué — cliquez sur 'Activer l'audio'"
- ✅ Bouton "Activer l'audio" visible
- ✅ Cliquer sur "Activer l'audio" → débloque et rejoue

### Test 4 : Erreur OpenAI API

**Prérequis :**
- Clé OpenAI invalide ou expirée

**Étapes :**
1. Modifier `.env.local` avec une clé invalide : `OPENAI_API_KEY=sk-invalid`
2. Redémarrer le serveur
3. Ouvrir `/assistant`
4. Cliquer sur le micro
5. Dire "bonjour"

**Résultats attendus :**
- ✅ Console serveur : `[TTS] OpenAI TTS API error { status: 500, error: '...', message: '...' }`
- ✅ UI : Message d'erreur "❌ Erreur TTS: [détails de l'erreur]"
- ✅ Pas de voix

## 📊 Checklist de Validation

### Serveur
- [ ] Logs montrent le payload de requête
- [ ] Logs montrent `keyPresent: true/false`
- [ ] Logs montrent le status HTTP (200 ou 500)
- [ ] Logs montrent le nombre de bytes du MP3
- [ ] Erreurs détaillées avec nom, message, stack

### Client
- [ ] Pas de fallback SpeechSynthesis
- [ ] Utilisation exclusive de `HTMLAudioElement`
- [ ] Messages d'erreur UI clairs et visibles
- [ ] Bouton "Activer l'audio" fonctionne si bloqué
- [ ] Logs navigateur montrent chaque étape (request, MP3 received, play, ended)

### UX
- [ ] Robot + micro visibles
- [ ] États visuels clairs (idle, listening, thinking, speaking)
- [ ] Messages d'erreur explicites (pas de silence)
- [ ] Pas de features supplémentaires (UX minimale)

## 🔍 Vérification des Logs

### Console Serveur (Terminal)

**Succès :**
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] Calling OpenAI Audio Speech API { textLength: 7, voice: 'nova', speed: 1, keyPresent: true, model: 'tts-1' }
[TTS] TTS success { status: 200, bytes: 12345, keyPresent: true, contentType: 'audio/mpeg' }
```

**Erreur Clé Manquante :**
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: false }
[TTS] OPENAI_API_KEY missing - cannot generate TTS { keyPresent: false, openaiClientExists: false, envKeyExists: false, status: 500, error: 'OPENAI_API_KEY_MISSING' }
```

**Erreur API OpenAI :**
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] Calling OpenAI Audio Speech API { textLength: 7, voice: 'nova', speed: 1, keyPresent: true, model: 'tts-1' }
[TTS] OpenAI TTS API error { status: 500, error: 'APIError', message: 'Invalid API key', details: { stack: '...', cause: undefined } }
```

### Console Navigateur (F12)

**Succès :**
```
[TTS_API] Requesting server TTS...
[TTS_API] MP3 received, size: 12345
[TTS_API] ✅ audio.play() event fired - audio is playing
[TTS_API] ✅ audio.play() promise resolved - playback started
[TTS_API] ✅ audio.ended() event fired - audio finished
[TTS_API] ✅ Audio playback completed successfully
```

**Erreur :**
```
[TTS_API] Requesting server TTS...
[TTS_API] ❌ Server TTS failed - NO FALLBACK: { error: 'OPENAI_API_KEY_MISSING', isKeyMissing: true, isPlayBlocked: false }
[AUTO-TTS] ❌ TTS Error: { errorName: 'Error', errorMessage: 'OPENAI_API_KEY_MISSING', isBlocked: false, isKeyMissing: true }
```

## ✅ Critères de Succès

1. **STT → Réponse → TTS audible** : Le flux complet fonctionne
2. **Logs précis** : Tous les logs sont visibles et détaillés
3. **Erreurs UI claires** : Aucun silence, toutes les erreurs sont affichées
4. **UX minimale** : Robot + micro uniquement, pas de features supplémentaires
5. **Pas de fallback** : Si TTS échoue, erreur claire (pas de SpeechSynthesis)

## 🚀 Démarrage Rapide

1. **Configurer `.env.local`** :
   ```env
   OPENAI_API_KEY=sk-votre-cle-api-ici
   ```

2. **Démarrer le serveur** :
   ```bash
   npm run dev
   ```

3. **Tester** :
   - Ouvrir http://localhost:3000/assistant
   - Cliquer sur le micro
   - Dire "bonjour"
   - Vérifier les logs serveur et navigateur
   - Vérifier que la voix est audible

## 📝 Notes

- Le fallback SpeechSynthesis a été **complètement supprimé**
- Si TTS échoue, l'utilisateur voit une erreur claire
- Tous les logs sont détaillés pour faciliter le débogage
- L'UX reste minimale : robot + micro uniquement

