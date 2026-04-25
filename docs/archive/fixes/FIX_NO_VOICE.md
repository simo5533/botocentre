# 🔧 Fix "No Voice" - Diagnostic et Corrections

## ❌ Problème Identifié

1. **429 Too Many Requests** : Le `useEffect` qui vérifie la clé OpenAI fait trop de requêtes
2. **TTS ne se déclenche pas** : L'audio ne joue pas même avec fallback

## ✅ Corrections Appliquées

### 1. Fix 429 - checkOpenAIKey

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Lignes 93-130 :** Ajout de debounce et vérification unique

**Changements :**
- ✅ `hasCheckedKeyRef` pour éviter les requêtes multiples (React Strict Mode)
- ✅ Délai de 500ms avant la requête
- ✅ Gestion du 429 (ne pas considérer comme "key missing")

**Avant :**
```typescript
useEffect(() => {
  const checkOpenAIKey = async () => {
    const response = await fetch("/api/tts", { ... })
    // Fait une requête à chaque mount → 429
  }
  checkOpenAIKey()
}, [])
```

**Après :**
```typescript
const hasCheckedKeyRef = useRef(false)
useEffect(() => {
  if (hasCheckedKeyRef.current) {
    return // Ne vérifie qu'une seule fois
  }
  
  const checkOpenAIKey = async () => {
    await new Promise((resolve) => setTimeout(resolve, 500)) // Debounce
    // ... requête ...
  } finally {
    hasCheckedKeyRef.current = true
  }
  checkOpenAIKey()
}, [])
```

### 2. Amélioration Déclenchement TTS

**Fichier : `app/assistant/VoiceAssistantPage.tsx`**

**Ligne 165 :** Autoriser aussi l'état "speaking" pour retry

**Changement :**
- ✅ Permet retry du fallback si nécessaire
- ✅ Ne bloque plus si state est "speaking"

**Avant :**
```typescript
if (state !== "thinking") {
  return // ❌ Bloque si state est "speaking"
}
```

**Après :**
```typescript
if (state !== "thinking" && state !== "speaking") {
  return // ✅ Permet retry si state est "speaking"
}
```

## 🧪 Diagnostic "No Voice"

### Test 1 : Vérifier que TTS se déclenche

**Étapes :**
1. Ouvrir la console (F12)
2. Cliquer sur le micro
3. Dire "bonjour"
4. Vérifier les logs :

**Logs attendus :**
```
[MIC] Click detected!
[MIC] Setting state to 'listening'
[AUTO-TTS] ✅ Triggering auto-speak NOW
[TTS_API] Requesting server TTS...
```

**Si pas de logs "AUTO-TTS" :**
- ✅ Vérifier que `answerText` est défini
- ✅ Vérifier que `state` est "thinking"
- ✅ Vérifier console pour erreurs

### Test 2 : Vérifier Fallback 429

**Étapes :**
1. Forcer 429 (ou attendre que le quota soit dépassé)
2. Cliquer micro → dire "bonjour"

**Logs attendus :**
```
[TTS_API] ❌ Quota exceeded (429) - falling back to SpeechSynthesis IMMEDIATELY
[TTS_API] Server TTS failed - falling back to SpeechSynthesis: { isQuotaExceeded: true }
[FALLBACK] speechSynthesis.cancel() called
[FALLBACK] Voices loaded: true
[FALLBACK] ✅ onstart fired - speech started
[FALLBACK] ✅ SpeechSynthesis fallback completed successfully
```

**Si pas de voix :**
- ✅ Vérifier que l'onglet n'est pas muet
- ✅ Vérifier le volume système
- ✅ Cliquer sur "🔊 Test son" pour diagnostiquer

### Test 3 : Bouton "Test son"

**Étapes :**
1. Cliquer sur "🔊 Test son"

**Résultats attendus :**
- ✅ Beep WebAudio audible (440 Hz)
- ✅ TTS "Test audio" audible
- ✅ Diagnostics affichés dans UI

**Si pas de beep :**
- ✅ Onglet muet → cliquer sur l'icône 🔊 dans l'onglet
- ✅ Volume système à 0 → augmenter le volume
- ✅ Pas de périphérique de sortie → sélectionner un périphérique

## 🔍 Vérifications Manuelles

### 1. Console Navigateur (F12)

**Vérifier :**
- ✅ Pas d'erreurs 429 répétées
- ✅ Logs `[AUTO-TTS] ✅ Triggering auto-speak NOW`
- ✅ Logs `[FALLBACK] ✅ onstart fired`
- ✅ Pas d'erreurs JavaScript

### 2. Onglet Audio

**Vérifier :**
- ✅ L'onglet n'est pas muet (icône 🔊 dans l'onglet)
- ✅ Volume de l'onglet > 0

### 3. Système

**Vérifier :**
- ✅ Volume système > 0
- ✅ Périphérique de sortie audio sélectionné
- ✅ Pas de mode silencieux activé

## 🚀 Actions Immédiates

1. **Recharger la page** (F5) pour appliquer les corrections
2. **Cliquer sur "🔊 Test son"** pour vérifier l'audio
3. **Cliquer sur le micro** → dire "bonjour"
4. **Vérifier les logs** dans la console

## 📊 Logs de Diagnostic

**Si TTS ne se déclenche pas :**
```
[AUTO-TTS] No text to speak  // → answerText est vide
[AUTO-TTS] Already spoken this text  // → lastSpokenTextRef bloque
[AUTO-TTS] State is not 'thinking'  // → state n'est pas "thinking"
```

**Si Fallback ne fonctionne pas :**
```
[FALLBACK] ❌ Audio muet détecté: speechSynthesis.speaking=false, onstart never fired
[FALLBACK] Audio diagnostic: { audioContextState: 'suspended', ... }
```

## ✅ Checklist

- [x] Fix 429 - checkOpenAIKey avec debounce
- [x] Autoriser state "speaking" pour retry
- [x] Fallback SpeechSynthesis avec diagnostic
- [x] Bouton "Test son" avec diagnostics
- [ ] Vérifier que l'onglet n'est pas muet
- [ ] Vérifier le volume système
- [ ] Tester avec "Test son"
- [ ] Tester avec micro → "bonjour"

## 🔧 Si Toujours Pas de Voix

1. **Ouvrir la console** (F12)
2. **Copier tous les logs** de `[AUTO-TTS]`, `[TTS_API]`, `[FALLBACK]`
3. **Cliquer sur "🔊 Test son"** et copier les diagnostics
4. **Vérifier l'onglet** (icône 🔊) et le volume système

Les corrections sont appliquées. Rechargez la page et testez avec "Test son" puis le micro.

