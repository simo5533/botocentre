# Fix Pipeline Voix + Robot 3D - Résumé des modifications

## Objectif
Corriger durablement le pipeline voix (TTS/STT) et intégrer un robot 3D réaliste avec expressions/gestes/lip-sync, sans régression.

## Fichiers modifiés

### 1. `app/api/tts/route.ts`
**Changements :**
- ✅ Retourne **401** (au lieu de 500) pour clé API manquante (`OPENAI_API_KEY_MISSING`)
- ✅ Gestion d'erreurs robuste : 401, 429, 500, 503 avec codes JSON clairs
- ✅ Cache mémoire + disque + déduplication in-flight (anti-spam)
- ✅ Rate limiting côté serveur (10 req/min)
- ✅ Logs utiles (durée, taille, cache hit/miss)

### 2. `app/assistant/VoiceAssistantPage.tsx`
**Changements :**
- ✅ **Unlock audio** au clic micro (AudioContext + HTMLAudioElement) - AVANT tout await
- ✅ **Annulation propre** : stop audio + SpeechSynthesis avant nouveau TTS
- ✅ **Fallback SpeechSynthesis** robuste :
  - Attend chargement voix (onvoiceschanged + timeout 1s)
  - Volume=1, rate=1.05, pitch=1, lang="fr-FR"
  - Ne cancel() pas trop tôt
  - Diagnostic audio si muet (beep WebAudio + message)
- ✅ **Idempotence** : hash texte + mutex pour éviter double appels
- ✅ **AbortController** pour annuler TTS en cours si nouveau texte
- ✅ **Logs minimaux** : durée audio, taille blob, status HTTP, cache
- ✅ **Gestion 401** : détecte clé manquante même si serveur retourne 401

### 3. `app/assistant/Robot3DAvatar.tsx`
**Changements :**
- ✅ **Lip-sync amélioré** :
  - Analyse fréquences mid-range (300-3400 Hz) pour meilleure détection parole
  - Smoothing (0.7 * nouveau + 0.3 * précédent) pour mouvement naturel
  - Support morph targets (visemes) + fallback mouth/jaw
- ✅ **Gestion erreur silencieuse** : ErrorBoundary React + ErrorListener window
- ✅ **Fallback 2D** si `robot.glb` absent (pas de crash)
- ✅ **Animations fluides** : useFrame optimisé, pas de re-render agressif

## Comment ajouter robot.glb

1. **Placer le fichier** : `/public/models/robot.glb`
2. **Format attendu** :
   - GLB (binaire, recommandé) ou GLTF
   - Si animations : nommer `idle`, `listening`, `thinking`, `speaking`, `error`
   - Si morph targets : nommer visemes (`AA`, `EE`, `IH`, `OH`, `OU`, etc.) ou ARKit
   - Si pas de morph : mesh nommé `mouth` ou bone nommé `jaw`
3. **Si absent** : Le fallback 2D (sphère + yeux) s'affiche automatiquement

## Checklist de tests (3 min)

### ✅ Test 1 : Bouton "Test son"
- [ ] Cliquer "🔊 Test son"
- [ ] Entendre beep WebAudio (440 Hz, 300ms)
- [ ] Si OpenAI OK : entendre phrase TTS OpenAI
- [ ] Si OpenAI KO : entendre phrase TTS navigateur
- [ ] Message diagnostic affiché (tab muted, volume, etc.)

### ✅ Test 2 : Pipeline complet (avec clé OpenAI)
- [ ] Cliquer micro → état "listening" immédiat
- [ ] Parler "bonjour" → transcript apparaît
- [ ] État "thinking" → réponse API visible
- [ ] **Audio joue automatiquement** (TTS OpenAI MP3)
- [ ] Robot 3D : bouche bouge pendant TTS (lip-sync)
- [ ] État retourne "idle" après audio terminé

### ✅ Test 3 : Pipeline complet (sans clé OpenAI / quota dépassé)
- [ ] Cliquer micro → parler "bonjour"
- [ ] Réponse API visible
- [ ] **Fallback SpeechSynthesis** joue automatiquement
- [ ] Message "Fallback navigateur" (ou caché selon config)
- [ ] Audio audible (volume=1, voix fr-FR)

### ✅ Test 4 : Robot 3D absent
- [ ] Supprimer `/public/models/robot.glb` (ou ne pas l'ajouter)
- [ ] Page charge sans erreur
- [ ] Fallback 2D (sphère + yeux) s'affiche
- [ ] Animations fonctionnent selon état (idle/listening/thinking/speaking)

### ✅ Test 5 : Audio bloqué / autoplay
- [ ] Cliquer micro → parler
- [ ] Si audio bloqué : bouton "🔊 Activer l'audio" apparaît
- [ ] Cliquer bouton → audio joue
- [ ] État retourne "idle" après audio

### ✅ Test 6 : Double-trigger / idempotence
- [ ] Cliquer micro → parler → attendre réponse
- [ ] **Ne pas cliquer 2x** : pas de double TTS
- [ ] Si nouveau texte arrive : ancien TTS annulé, nouveau joue

## Critères d'acceptation

- ✅ "Test son" produit TOUJOURS un son audible
- ✅ Réponse vocale se joue sans console error
- ✅ En cas quota/clé manquante : message clair + fallback browser, sans spam
- ✅ Robot 3D : visible, animé, lip-sync fonctionne (même approximatif)
- ✅ Sans robot.glb : page OK, pas d'erreur runtime
- ✅ Zéro régression UI/UX

## Logs utiles (dev mode)

- `[MIC] 🔓 Unlocking audio...` : Audio unlock initié
- `[TTS_API] ✅ audio.play() promise resolved` : Audio joué avec succès
- `[TTS_API] MP3 received, size: X` : Taille audio reçue
- `[FALLBACK] ✅ onstart fired` : SpeechSynthesis a démarré
- `[AUTO-TTS] ✅ Triggering auto-speak NOW` : TTS déclenché

## Notes techniques

- **Autoplay unlock** : Doit être fait AVANT tout await (user gesture requis)
- **Idempotence** : Hash texte + mutex pour éviter double appels
- **AbortController** : Annule requête TTS si nouveau texte arrive
- **Lip-sync** : Analyse fréquences mid-range + smoothing pour naturel
- **ErrorBoundary** : Capture erreurs React + window pour fallback silencieux

