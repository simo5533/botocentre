# 🔧 Patch TTS Robuste - Assistant Vocal 100% Fiable

## ✅ Corrections Appliquées

### 1. Serveur `/api/tts` - Gestion 429/Quota + Timeout

**Fichier : `app/api/tts/route.ts`**

**Changements :**
- ✅ Détection spécifique du 429 "quota exceeded" d'OpenAI
- ✅ Timeout de 20 secondes avec AbortController
- ✅ Logs détaillés pour diagnostic (status, error, message)
- ✅ Retourne code d'erreur spécifique `TTS_QUOTA_EXCEEDED` pour 429

**Extraits clés (lignes 96-173) :**

```typescript
// Call OpenAI TTS API with timeout
try {
  // Create AbortController for timeout (20 seconds)
  const abortController = new AbortController()
  const timeoutId = setTimeout(() => {
    abortController.abort()
  }, 20000) // 20 seconds timeout

  try {
    const response = await openai.audio.speech.create({...})
    // ... success handling
  } catch (timeoutError) {
    clearTimeout(timeoutId)
    if (abortController.signal.aborted) {
      logger.error("[TTS] OpenAI TTS API timeout", {
        status: 504,
        error: "TIMEOUT",
        message: "TTS request timeout after 20 seconds",
      })
      return errorResponse("Timeout lors de la génération audio (20s)", 504, "TTS_TIMEOUT")
    }
    throw timeoutError
  }
} catch (openaiError: any) {
  // Check for quota/rate limit errors (429)
  const isQuotaExceeded = errorMessage.includes("quota") || 
                          errorMessage.includes("rate limit") ||
                          errorMessage.includes("429") ||
                          (openaiError?.status === 429) ||
                          (openaiError?.response?.status === 429)
  
  if (isQuotaExceeded || isInsufficientQuota) {
    logger.error("[TTS] OpenAI quota exceeded", {
      status: 429,
      error: "QUOTA_EXCEEDED",
      message: errorMessage,
    })
    return errorResponse("Quota TTS dépassé", 429, "TTS_QUOTA_EXCEEDED")
  }
  // ... other error handling
}
```

### 2. Client - Fallback SpeechSynthesis Robuste

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Changements :**
- ✅ Détection du 429/quota et bascule automatique sur SpeechSynthesis
- ✅ Bannière UI claire : "⚠️ Quota TTS dépassé — utilisation de la voix navigateur (qualité réduite)"
- ✅ Stop/cancel avant de parler (prévention "Already speaking")
- ✅ Fallback pour tous les cas d'erreur récupérables (429, 500, timeout, autoplay bloqué)

**Extraits clés (lignes 197-200, 221-250, 415-480) :**

```typescript
// CRITICAL: Stop any ongoing TTS before starting new one (prevent "Already speaking")
try {
  if (audioRef.current && !audioRef.current.paused) {
    audioRef.current.pause()
    audioRef.current.currentTime = 0
  }
  ttsControllerRef.current.stop() // Stop SpeechSynthesis if any
} catch (stopError) {
  // Ignore errors when stopping
}

// Handle 429/quota
if (response.status === 429) {
  if (isDev) {
    console.warn("[TTS_API] Quota exceeded (429) - falling back to SpeechSynthesis")
  }
  throw new Error("TTS_QUOTA_EXCEEDED")
}

// Fallback to SpeechSynthesis
catch (apiError) {
  const isQuotaExceeded = errorMessage.includes("TTS_QUOTA_EXCEEDED") || errorMessage.includes("429")
  
  // Set fallback banner message
  if (isQuotaExceeded) {
    setError("⚠️ Quota TTS dépassé — utilisation de la voix navigateur (qualité réduite)")
  } else if (isKeyMissing) {
    setError("⚠️ TTS serveur indisponible — utilisation de la voix navigateur (qualité réduite)")
  } else {
    setError("⚠️ TTS serveur indisponible — utilisation de la voix navigateur (qualité réduite)")
  }

  // Fallback to SpeechSynthesis
  setDebugInfo((prev) => ({ ...prev, ttsMode: "fallback" }))
  
  const tts = ttsControllerRef.current
  await tts.initVoices()
  
  await tts.speak(textToSpeak, {
    lang: "fr-FR",
    rate: 0.95,
    pitch: 1.0,
    volume: 1.0,
  })
}
```

### 3. Audio Unlock au Clic Micro

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 666-709 :** Audio unlock déjà implémenté et fonctionnel
- ✅ `unlockAudio()` appelé au clic micro (fire-and-forget)
- ✅ AudioContext + HTMLAudioElement débloqués
- ✅ Silent buffer joué pour débloquer autoplay

### 4. Garantie "Pas de Already Speaking"

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 197-200 :** Stop/cancel avant de parler
```typescript
// CRITICAL: Stop any ongoing TTS before starting new one
try {
  if (audioRef.current && !audioRef.current.paused) {
    audioRef.current.pause()
    audioRef.current.currentTime = 0
  }
  ttsControllerRef.current.stop() // Stop SpeechSynthesis if any
} catch (stopError) {
  // Ignore errors when stopping
}
```

## 📊 Logs Serveur Attendus

### Succès
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] Calling OpenAI Audio Speech API { textLength: 7, voice: 'nova', speed: 1, keyPresent: true, model: 'tts-1' }
[TTS] TTS success { status: 200, bytes: 12345, keyPresent: true, contentType: 'audio/mpeg' }
```

### Erreur 429 (Quota)
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] Calling OpenAI Audio Speech API { textLength: 7, voice: 'nova', speed: 1, keyPresent: true, model: 'tts-1' }
[TTS] OpenAI quota exceeded { status: 429, error: 'QUOTA_EXCEEDED', message: '...' }
```

### Timeout
```
[TTS] Request received { payload: { textLength: 7, voice: 'nova', speed: 1 } }
[TTS] Checking OpenAI API key { keyPresent: true }
[TTS] Calling OpenAI Audio Speech API { textLength: 7, voice: 'nova', speed: 1, keyPresent: true, model: 'tts-1' }
[TTS] OpenAI TTS API timeout { status: 504, error: 'TIMEOUT', message: 'TTS request timeout after 20 seconds' }
```

## 📊 Logs Navigateur Attendus

### Succès (Server TTS)
```
[TTS_API] Requesting server TTS...
[TTS_API] MP3 received, size: 12345
[TTS_API] ✅ audio.play() event fired - audio is playing
[TTS_API] ✅ Audio playback completed successfully
```

### Fallback (429/Quota)
```
[TTS_API] Requesting server TTS...
[TTS_API] Server TTS failed { status: 429, statusText: 'Too Many Requests', error: 'Quota TTS dépassé', code: 'TTS_QUOTA_EXCEEDED' }
[TTS_API] Server TTS failed - falling back to SpeechSynthesis: { error: 'TTS_QUOTA_EXCEEDED', isQuotaExceeded: true }
[AUTO-TTS] Voices loaded for fallback
[AUTO-TTS] ✅ SpeechSynthesis fallback completed
```

## 🧪 Plan de Test

### Test 1 : Quota Exceeded (429)

**Scénario :** Simuler un 429 depuis OpenAI

**Étapes :**
1. Modifier temporairement le code pour forcer un 429 (ou utiliser une clé avec quota épuisé)
2. Cliquer sur le micro
3. Dire "bonjour"

**Résultats attendus :**
- ✅ Console serveur : `[TTS] OpenAI quota exceeded { status: 429, error: 'QUOTA_EXCEEDED' }`
- ✅ Console navigateur : `[TTS_API] Quota exceeded (429) - falling back to SpeechSynthesis`
- ✅ UI : Bannière "⚠️ Quota TTS dépassé — utilisation de la voix navigateur (qualité réduite)"
- ✅ Voix navigateur joue (SpeechSynthesis fr-FR)
- ✅ Pas de boucle infinie

### Test 2 : Timeout (20s)

**Scénario :** Simuler un timeout

**Étapes :**
1. Bloquer temporairement la réponse OpenAI (ou réseau lent)
2. Cliquer sur le micro
3. Dire "bonjour"

**Résultats attendus :**
- ✅ Console serveur : `[TTS] OpenAI TTS API timeout { status: 504, error: 'TIMEOUT' }`
- ✅ Console navigateur : Fallback SpeechSynthesis
- ✅ UI : Bannière "⚠️ TTS serveur indisponible — utilisation de la voix navigateur"
- ✅ Voix navigateur joue

### Test 3 : Stop/Cancel Avant Parler

**Scénario :** Parler pendant qu'une autre voix est en cours

**Étapes :**
1. Cliquer sur le micro → dire "bonjour" (voix en cours)
2. Immédiatement cliquer à nouveau → dire "au revoir"

**Résultats attendus :**
- ✅ Console : `[AUTO-TTS] Stopped any ongoing TTS before speaking`
- ✅ Première voix arrêtée
- ✅ Nouvelle voix démarre sans "Already speaking"
- ✅ Pas d'erreur

### Test 4 : Audio Unlock

**Scénario :** Vérifier que l'audio est débloqué au clic

**Étapes :**
1. Ouvrir `/assistant` (onglet muet)
2. Cliquer sur le micro
3. Vérifier les logs

**Résultats attendus :**
- ✅ Console : `[MIC] ✅ Audio unlock initiated (AudioContext + HTMLAudioElement)`
- ✅ Audio débloqué avant TTS
- ✅ Pas d'erreur `NotAllowedError`

## ✅ Checklist de Validation

- [x] Détection 429/quota avec logs précis
- [x] Timeout de 20s avec AbortController
- [x] Fallback SpeechSynthesis automatique pour 429/500/timeout
- [x] Bannière UI claire pour fallback
- [x] Stop/cancel avant de parler (prévention "Already speaking")
- [x] Audio unlock au clic micro
- [x] Pas de boucle infinie
- [x] Logs détaillés serveur + navigateur
- [x] Messages d'erreur utilisateur clairs

## 🚀 Démarrage

1. **Vérifier `.env.local`** :
   ```env
   OPENAI_API_KEY=sk-...
   ```

2. **Démarrer le serveur** :
   ```bash
   npm run dev
   ```

3. **Tester** :
   - Ouvrir http://localhost:3000/assistant
   - Cliquer sur le micro
   - Dire "bonjour"
   - Vérifier les logs et la voix

## 📝 Notes

- ✅ Le fallback SpeechSynthesis est **automatique** pour tous les cas d'erreur récupérables
- ✅ Le 429/quota **ne boucle pas** - bascule immédiatement sur fallback
- ✅ Stop/cancel **avant chaque speak** - pas de "Already speaking"
- ✅ Audio unlock **au clic micro** - pas d'erreur autoplay
- ✅ Timeout de **20 secondes** - pas de blocage infini
- ✅ Logs **détaillés** - diagnostic facile

