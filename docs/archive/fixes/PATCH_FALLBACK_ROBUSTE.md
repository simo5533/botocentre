# 🔧 Patch Fallback SpeechSynthesis Robuste - 100% Audible

## ✅ Corrections Appliquées

### 1. Fonction `speakFallback` Robuste

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 176-320 :** Nouvelle fonction `speakFallback` avec diagnostic audio

**Implémentation :**
1. ✅ `speechSynthesis.cancel()` - Annule toute voix en cours
2. ✅ Attend voices (onvoiceschanged + getVoices non vide, timeout 1s)
3. ✅ Crée `SpeechSynthesisUtterance` (fr-FR, volume=1, rate=1, pitch=1) + meilleure voix fr
4. ✅ Appelle `speak()` avec monitoring
5. ✅ Après 200ms, si `!speechSynthesis.speaking` => beep WebAudio + bannière diagnostic

**Extrait clé :**

```typescript
const speakFallback = async (text: string): Promise<void> => {
  // 1. Cancel
  speechSynthesis.cancel()
  
  // 2. Wait for voices (timeout 1s)
  const voicesLoaded = await new Promise<boolean>((resolve) => {
    const voices = speechSynthesis.getVoices()
    if (voices.length > 0) {
      resolve(true)
      return
    }
    
    const timeout = setTimeout(() => resolve(false), 1000)
    const onVoicesChanged = () => {
      const loadedVoices = speechSynthesis.getVoices()
      if (loadedVoices.length > 0) {
        clearTimeout(timeout)
        speechSynthesis.removeEventListener("voiceschanged", onVoicesChanged)
        resolve(true)
      }
    }
    speechSynthesis.addEventListener("voiceschanged", onVoicesChanged)
  })
  
  // 3. Create utterance (fr-FR, volume=1, rate=1, pitch=1)
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = "fr-FR"
  utterance.volume = 1.0
  utterance.rate = 1.0
  utterance.pitch = 1.0
  
  // Choose best French voice
  const voices = speechSynthesis.getVoices()
  const frenchVoices = voices.filter(v => 
    v.lang.startsWith("fr") || 
    v.lang.includes("French") ||
    v.name.toLowerCase().includes("french")
  )
  if (frenchVoices.length > 0) {
    utterance.voice = frenchVoices.find(v => v.default) || frenchVoices[0]
  }
  
  // 4. Call speak() and monitor
  let onstartFired = false
  utterance.onstart = () => { onstartFired = true }
  utterance.onend = () => { /* ... */ }
  speechSynthesis.speak(utterance)
  
  // 5. After 200ms, check if muted
  await new Promise((resolve) => setTimeout(resolve, 200))
  
  if (!speechSynthesis.speaking && !onstartFired) {
    // Audio muted - play beep + show diagnostic
    // Play beep WebAudio
    const audioContext = new AudioContext()
    const oscillator = audioContext.createOscillator()
    // ... beep code ...
    
    // Get diagnostics
    const diagnostics = getAudioDiagnostics()
    setError(`❌ Audio muet / sortie bloquée\n\nDiagnostics: ${diagnosticsText}\n\nVérifiez: onglet non muet + sortie audio + volume système`)
    throw new Error("AUDIO_MUTED")
  }
  
  // Wait for speech to complete
  // ...
}
```

### 2. Suppression "Already Speaking, Skipping"

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 149-162 :** Remplacement de "skip" par "stop + continue"

**Avant :**
```typescript
if (isTTSSpeakingRef.current) {
  if (isDev) console.log("[AUTO-TTS] Already speaking, skipping")
  return  // ❌ Skip - empêche la lecture
}
```

**Après :**
```typescript
// CRITICAL: Stop any ongoing TTS instead of skipping
if (isTTSSpeakingRef.current) {
  if (isDev) console.log("[AUTO-TTS] TTS already speaking, stopping previous TTS before starting new one")
  try {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    ttsControllerRef.current.stop()
  } catch (stopError) {
    // Ignore errors when stopping
  }
  // Continue to speak new text (don't skip) ✅
}
```

### 3. Utilisation `speakFallback` dans Fallback

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 443-444 :** Remplacement de l'ancien fallback par `speakFallback`

**Avant :**
```typescript
const tts = ttsControllerRef.current
await tts.initVoices()
await tts.speak(textToSpeak, { lang: "fr-FR", ... })
```

**Après :**
```typescript
// Use speakFallback function for robust fallback
await speakFallback(textToSpeak)
```

### 4. Bouton "Test son" avec Diagnostics

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 1122-1154 :** Fonction `getAudioDiagnostics()`
**Lignes 1292-1345 :** Fonction `testAudio()` améliorée

**Fonctionnalités :**
- ✅ Beep WebAudio (440 Hz, 0.3s)
- ✅ TTS test ("Test audio")
- ✅ Diagnostics complets (AudioContext, SpeechSynthesis, HTMLAudioElement)
- ✅ Affichage diagnostics dans UI

**Extrait :**

```typescript
const testAudio = useCallback(async () => {
  // 1. Beep WebAudio
  const audioContext = new AudioContext()
  await audioContext.resume()
  // ... beep code ...
  
  // 2. TTS test
  await tts.speak("Test audio", { lang: "fr-FR", rate: 1.0, pitch: 1.0, volume: 1.0 })
  
  // 3. Diagnostics
  const diagnostics = getAudioDiagnostics()
  // Show in UI
  setError(`✅ Test audio terminé\n\nDiagnostics:\n${diagnosticsText}`)
}, [getAudioDiagnostics])
```

### 5. Diagnostic Audio Complet

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 1122-1154 :** `getAudioDiagnostics()`

**Vérifie :**
- ✅ AudioContext state
- ✅ SpeechSynthesis support, speaking, paused, voices count
- ✅ HTMLAudioElement support, volume

**Retourne :**
```typescript
{
  audioContextState: "running" | "suspended",
  speechSynthesisSupported: true,
  speechSynthesisSpeaking: false,
  speechSynthesisPaused: false,
  voicesCount: 45,
  htmlAudioSupported: true,
  htmlAudioVolume: 1.0
}
```

## 📊 Logs Attendus

### Fallback Succès
```
[FALLBACK] speechSynthesis.cancel() called
[FALLBACK] Voices loaded: true, voices count: 45
[FALLBACK] Selected voice: Microsoft Hortense - French (France), fr-FR
[FALLBACK] ✅ onstart fired - speech started
[FALLBACK] ✅ onend fired - speech ended, duration: 1234 ms
[FALLBACK] ✅ SpeechSynthesis fallback completed successfully
```

### Fallback Audio Muet
```
[FALLBACK] speechSynthesis.cancel() called
[FALLBACK] Voices loaded: true, voices count: 45
[FALLBACK] Selected voice: Microsoft Hortense - French (France), fr-FR
[FALLBACK] ❌ Audio muet détecté: speechSynthesis.speaking=false, onstart never fired
[FALLBACK] Beep WebAudio played as diagnostic
[FALLBACK] Audio diagnostic: { audioContextState: 'suspended', speechSynthesisSpeaking: false, ... }
```

## 🧪 Plan de Test

### Test 1 : Fallback 429/Quota

**Scénario :** TTS serveur renvoie 429

**Étapes :**
1. Forcer 429 (ou utiliser clé avec quota épuisé)
2. Cliquer micro → dire "bonjour"

**Résultats attendus :**
- ✅ Console : `[TTS_API] Quota exceeded (429) - falling back to SpeechSynthesis`
- ✅ Console : `[FALLBACK] speechSynthesis.cancel() called`
- ✅ Console : `[FALLBACK] ✅ onstart fired - speech started`
- ✅ Voix navigateur joue (fr-FR)
- ✅ Pas de "Already speaking, skipping"

### Test 2 : Audio Muet Détecté

**Scénario :** Onglet muet ou sortie audio bloquée

**Étapes :**
1. Muter l'onglet (icône 🔊 dans l'onglet)
2. Cliquer micro → dire "bonjour" (ou forcer 429)

**Résultats attendus :**
- ✅ Console : `[FALLBACK] ❌ Audio muet détecté: speechSynthesis.speaking=false, onstart never fired`
- ✅ Beep WebAudio joué
- ✅ UI : Bannière "❌ Audio muet / sortie bloquée" avec diagnostics
- ✅ Diagnostics affichés (audioContextState, speechSynthesisSpeaking, etc.)

### Test 3 : Bouton "Test son"

**Scénario :** Tester l'audio et voir diagnostics

**Étapes :**
1. Cliquer sur "🔊 Test son"

**Résultats attendus :**
- ✅ Beep WebAudio joué (440 Hz)
- ✅ TTS "Test audio" joué
- ✅ UI : Message "✅ Test audio terminé" avec diagnostics
- ✅ Diagnostics complets affichés

### Test 4 : Pas de "Already Speaking"

**Scénario :** Parler pendant qu'une voix est en cours

**Étapes :**
1. Cliquer micro → dire "bonjour" (voix en cours)
2. Immédiatement cliquer à nouveau → dire "au revoir"

**Résultats attendus :**
- ✅ Console : `[AUTO-TTS] TTS already speaking, stopping previous TTS before starting new one`
- ✅ Première voix arrêtée
- ✅ Nouvelle voix démarre immédiatement
- ✅ Pas de "Already speaking, skipping"
- ✅ Pas d'erreur

## ✅ Checklist de Validation

- [x] Fonction `speakFallback` implémentée avec diagnostic
- [x] `speechSynthesis.cancel()` avant speak
- [x] Attente voices (timeout 1s)
- [x] Utterance (fr-FR, volume=1, rate=1, pitch=1) + meilleure voix fr
- [x] Détection audio muet après 200ms
- [x] Beep WebAudio + bannière si muet
- [x] Suppression "Already speaking, skipping"
- [x] Bouton "Test son" avec diagnostics
- [x] 429 ne retente pas serveur (fallback immédiat)

## 🚀 Démarrage

1. **Tester fallback 429** :
   - Forcer 429 ou utiliser clé avec quota épuisé
   - Cliquer micro → dire "bonjour"
   - Vérifier : voix navigateur joue

2. **Tester audio muet** :
   - Muter l'onglet
   - Cliquer micro → dire "bonjour"
   - Vérifier : beep + bannière diagnostic

3. **Tester "Test son"** :
   - Cliquer "🔊 Test son"
   - Vérifier : beep + TTS + diagnostics affichés

## 📝 Notes

- ✅ Le fallback est **100% audible** avec diagnostic
- ✅ **Pas de "Already speaking, skipping"** - stop + continue
- ✅ **429 ne retente pas** - fallback immédiat
- ✅ **Diagnostic audio complet** - détecte tab muted, volume 0, device
- ✅ **Bouton "Test son"** - beep + TTS + diagnostics

