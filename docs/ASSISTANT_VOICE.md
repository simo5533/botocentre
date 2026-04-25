# Assistant Vocal - Documentation

## Vue d'ensemble

L'assistant vocal est une expérience minimaliste full-screen qui permet une conversation vocale complète avec l'IA. L'utilisateur parle, l'assistant écoute, réfléchit et répond par la voix.

## Fonctionnalités

### États de l'assistant

- **idle** : En attente, prêt à écouter
- **listening** : Écoute active, transcription en temps réel
- **transcribing** : Traitement de la transcription
- **thinking** : L'assistant réfléchit à la réponse
- **speaking** : L'assistant parle (TTS)
- **error** : Erreur (affichée 3 secondes puis retour à idle)
- **offline** : Pas de connexion internet

### Interactions

1. **Click-to-talk** :
   - Clic sur le micro → démarre l'écoute
   - Clic à nouveau → arrête et envoie pour traitement
   - Pendant la lecture vocale → clic arrête immédiatement

2. **Raccourcis clavier** :
   - ESC : arrête l'écoute ou la lecture vocale (à implémenter si nécessaire)

3. **Timeout** :
   - Si aucune parole détectée pendant 30 secondes → retour à idle avec message

## Permissions Microphone

### Chrome

1. Cliquer sur l'icône de cadenas dans la barre d'adresse
2. Sélectionner "Autoriser" pour le microphone
3. Recharger la page

### Autres navigateurs

- Ouvrir les paramètres du navigateur
- Rechercher "Permissions" ou "Microphone"
- Autoriser l'accès pour ce site
- Recharger la page

## Navigateurs supportés

### STT (Speech-to-Text)
- ✅ Chrome/Edge (Web Speech API)
- ✅ Safari (webkitSpeechRecognition)
- ❌ Firefox (non supporté nativement)

### TTS (Text-to-Speech)
- ✅ Tous les navigateurs modernes (Web Speech API)

## Architecture

### Composants

- `VoiceAssistantPage.tsx` : Page principale, orchestre la logique
- `RobotOrb.tsx` : Orb animé qui réagit aux états
- `MicButton.tsx` : Bouton microphone avec états visuels
- `MicPermissionModal.tsx` : Modal pour résoudre les problèmes de permissions

### Utilitaires

- `lib/voice/stateMachine.ts` : Machine à états pour gérer les transitions
- `lib/voice/stt.ts` : Contrôleur STT avec Web Speech API
- `lib/voice/tts.ts` : Contrôleur TTS avec sélection de voix

### Styles

- `styles/assistant-voice.css` : Thème isolé pour l'assistant vocal

## Tests manuels

### Checklist de test

1. **Permissions microphone** :
   - [ ] Refuser la permission → modal s'affiche
   - [ ] Suivre les étapes du modal → permission accordée
   - [ ] Recharger → assistant fonctionne

2. **Boucle conversationnelle** :
   - [ ] Cliquer sur micro → état "listening" + orb change
   - [ ] Parler → transcription apparaît en temps réel
   - [ ] Cliquer à nouveau → arrêt + traitement
   - [ ] Assistant répond → TTS se déclenche automatiquement
   - [ ] Retour à idle après la réponse

3. **Interruptions** :
   - [ ] Pendant la lecture → clic arrête immédiatement
   - [ ] Retour à idle après interruption

4. **Gestion d'erreurs** :
   - [ ] Pas de connexion → état "offline"
   - [ ] Erreur API → message d'erreur affiché
   - [ ] Timeout silence → retour à idle

5. **Animations** :
   - [ ] Orb réagit correctement à chaque état
   - [ ] Bouton micro change de couleur selon l'état
   - [ ] Transitions fluides

## Dépannage

### Le microphone ne fonctionne pas

1. Vérifier les permissions dans le navigateur
2. Vérifier qu'un microphone est connecté
3. Vérifier que le navigateur supporte Web Speech API (Chrome recommandé)
4. Vérifier la console pour les erreurs

### L'assistant ne répond pas

1. Vérifier la connexion internet
2. Vérifier que l'API `/api/chat` fonctionne
3. Vérifier la console pour les erreurs réseau

### La voix TTS ne fonctionne pas

1. Vérifier que le navigateur supporte `speechSynthesis`
2. Vérifier qu'une voix française est disponible
3. Vérifier la console pour les erreurs

## Qualité TTS

### Sélection de voix

L'assistant sélectionne automatiquement la meilleure voix française disponible en utilisant des heuristiques :

1. **Priorité aux voix naturelles** : Google, Microsoft, Natural, Neural, Premium, Enhanced
2. **Langue préférée** : fr-FR puis fr
3. **Évite les voix robotiques** : eSpeak, robot, compact
4. **Préfère les voix locales** : généralement de meilleure qualité

### Chunking intelligent

Le texte est divisé en phrases pour éviter les coupures :
- Découpage par ponctuation (., !, ?, ;)
- Pauses naturelles entre les chunks (80ms)
- Longueur maximale par chunk : 200 caractères

### Nettoyage du texte

Le texte est nettoyé avant la synthèse :
- Suppression du markdown (code, bold, links)
- Suppression des phrases répétées (problème courant avec le streaming)
- Normalisation des espaces

### Gestion des erreurs

- **"interrupted" / "canceled"** : Ne sont PAS des erreurs - gestion silencieuse
- **Erreurs réelles** : audio-busy, synthesis-failed, etc. - log warning, pas d'erreur UI
- **Fallback** : Si TTS échoue, le texte reste visible

## Tests

### Tests unitaires

```bash
npm test lib/voice/__tests__/tts.test.ts
npm test lib/voice/__tests__/stt.test.ts
```

Tests couvrent :
- `sanitizeForTTS()` : nettoyage markdown, répétitions
- `chunkTextForTTS()` : découpage par phrases
- `listenOnce()` : détection de silence, timeout, gestion d'erreurs

### Checklist manuelle

1. **Flux conversationnel complet** :
   - [ ] Cliquer sur micro → état "listening" + orb change
   - [ ] Parler 2-3 secondes → arrêter de parler → dans ~1.2s auto-stop et transcription
   - [ ] Requête API visible dans l'onglet Network
   - [ ] Assistant répond et TTS parle
   - [ ] Retour à idle après la réponse

2. **Détection de silence** :
   - [ ] Parler puis se taire → arrêt automatique après ~1.2s
   - [ ] Transcription finale correcte

3. **Arrêt manuel** :
   - [ ] Cliquer sur micro pendant l'écoute → arrêt immédiat
   - [ ] Transcription de ce qui a été dit avant l'arrêt

4. **Pas de blocage** :
   - [ ] Ne reste jamais bloqué en "listening"
   - [ ] Timeout max 12s si silence non détecté
   - [ ] Toujours un retour à idle ou error

5. **Gestion des erreurs** :
   - [ ] Si rien entendu → "Je n'ai rien entendu" + retour idle
   - [ ] Si API échoue → message d'erreur + retour idle
   - [ ] Si TTS échoue → texte visible, pas de crash

6. **Voix naturelle** :
   - [ ] L'assistant parle avec une voix française naturelle
   - [ ] Pas de voix robotique

7. **Pas d'erreurs d'interruption** :
   - [ ] Cliquer sur micro pendant la lecture → arrêt silencieux
   - [ ] Pas de message "Lecture interrompue" dans la console
   - [ ] Pas d'erreur UI

8. **Debug (dev)** :
   - [ ] Info debug visible en bas à droite (dev uniquement)
   - [ ] Affiche : state, transcript length, last error, last API status

## Améliorations futures

- [ ] Support Firefox avec MediaRecorder + backend STT
- [ ] Contrôle de vitesse TTS (UI cachée)
- [ ] Historique des conversations (optionnel)
- [ ] Support multi-langues
- [ ] Amélioration des animations de l'orb
- [ ] Waveform audio en temps réel pendant l'écoute

