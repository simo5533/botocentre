# Premium AI Assistant - Documentation

**Version:** 1.0  
**Date:** Décembre 2024

---

## 🎯 Vue d'ensemble

L'Assistant IA Premium est une expérience complète d'assistant conversationnel avec support vocal, streaming de réponses, et interface premium avec glassmorphism.

---

## 🚀 Accès

L'assistant est accessible via la route dédiée :

```
/assistant
```

Ou via le composant intégré dans le dashboard.

---

## ✨ Fonctionnalités

### 1. Chat Textuel

- **Interface conversationnelle** avec bulles de messages animées
- **Streaming simulé** : Les réponses apparaissent progressivement pour une meilleure UX
- **Historique** : Les messages sont sauvegardés automatiquement
- **Actions par message** : Copier, régénérer

### 2. Assistant Vocal

- **Push-to-talk** : Bouton pour activer l'écoute vocale
- **Speech-to-Text (STT)** : Utilise l'API Web Speech Recognition
- **Text-to-Speech (TTS)** : Lecture automatique des réponses (optionnel)
- **Transcription en temps réel** : Affichage de la transcription pendant l'écoute
- **Orb animé** : Indicateur visuel des états (idle, listening, thinking, speaking, error, offline)

### 3. États de l'Orb

- **idle** : État par défaut, respiration douce
- **listening** : Pulsation rapide, anneaux concentriques, waveform
- **thinking** : Rotation lente, particules orbitales
- **speaking** : Pulsation synchronisée avec la voix
- **error** : Pulsation rouge
- **offline** : Gris, statique

### 4. Interface Premium

- **Glassmorphism** : Effets de verre avec blur et transparence
- **Animations fluides** : Framer Motion pour les transitions
- **Responsive** : Mobile-first, tablet, desktop
- **Accessibilité** : Support clavier, ARIA labels, reduced motion

### 5. Gestion Hors Ligne

- **Détection automatique** : Badge de statut en ligne/hors ligne
- **Désactivation gracieuse** : Les fonctionnalités nécessitant Internet sont désactivées
- **Messages d'erreur clairs** : Feedback utilisateur approprié

---

## 🏗️ Architecture

### Composants

```
components/assistant/
├── PremiumAssistant.tsx    # Composant principal
├── VoiceOrb.tsx            # Orb animé pour la voix
├── ChatBubble.tsx          # Bulle de message
├── GlassCard.tsx           # Carte avec glassmorphism
├── Surface.tsx             # Surface de base
└── index.ts                # Exports
```

### Route

```
app/assistant/
└── page.tsx                # Page de l'assistant
```

### API

L'assistant utilise l'endpoint existant :

```
POST /api/chat
Body: { question: string }
Response: { success: true, data: { answer: string } }
```

---

## 🎨 Design System

### Tokens Utilisés

- **Couleurs** : Palette Emerald (emerald-400 à emerald-700)
- **Surfaces** : Glassmorphism avec `backdrop-filter: blur()`
- **Ombres** : Glows emerald pour l'orb
- **Animations** : Durées 150ms-800ms, easing spring

Voir `docs/DESIGN_SYSTEM.md` pour plus de détails.

---

## 🎤 Configuration Vocale

### Speech Recognition (STT)

- **API** : Web Speech Recognition API
- **Langue** : Français (fr-FR)
- **Support navigateur** : Chrome, Edge, Safari (webkit)
- **Permissions** : Microphone requis

### Speech Synthesis (TTS)

- **API** : Web Speech Synthesis API
- **Voix** : Sélection automatique de la meilleure voix française
- **Paramètres** : Langue fr-FR, pitch/rate par défaut

---

## ⌨️ Raccourcis Clavier

- **Enter** : Envoyer le message
- **Shift + Enter** : Nouvelle ligne
- **Ctrl/Cmd + Enter** : Envoyer (alternative)

---

## 🔧 Configuration

### Variables d'Environnement

Aucune variable supplémentaire requise. L'assistant utilise :
- L'API `/api/chat` existante
- Les utilitaires vocaux du navigateur
- L'authentification via `AuthContext`

### Feature Flags

Aucun flag nécessaire. L'assistant est toujours disponible.

---

## 🧪 Tests

### Tests Manuels Recommandés

1. **Chat textuel** :
   - Envoyer un message
   - Vérifier le streaming
   - Tester la copie de message

2. **Voice** :
   - Cliquer sur "Parler"
   - Parler dans le microphone
   - Vérifier la transcription
   - Vérifier l'envoi automatique

3. **TTS** :
   - Activer "Auto-speak"
   - Envoyer un message
   - Vérifier la lecture vocale

4. **Hors ligne** :
   - Désactiver le réseau
   - Vérifier le badge "Hors ligne"
   - Vérifier la désactivation des fonctionnalités

---

## 🐛 Dépannage

### Microphone non détecté

1. Vérifier les permissions du navigateur
2. Vérifier que le microphone n'est pas utilisé par une autre application
3. Tester dans Chrome/Edge (meilleur support)

### Reconnaissance vocale ne fonctionne pas

1. Vérifier `isSpeechRecognitionSupported()`
2. Vérifier la connexion Internet (STT nécessite Internet)
3. Vérifier la langue (fr-FR)

### TTS ne fonctionne pas

1. Vérifier `isSpeechSynthesisSupported()`
2. Vérifier qu'une voix française est disponible
3. Tester avec `getBestFrenchVoice()`

---

## 📈 Performance

### Optimisations

- **Lazy loading** : Composants chargés à la demande
- **Memoization** : `memo()` pour VoiceOrb et ChatBubble
- **Streaming simulé** : Pas de vrai streaming serveur (à implémenter si besoin)
- **Debouncing** : Pas nécessaire pour l'instant

### Métriques Cibles

- **Time to Interactive** : < 2s
- **First Contentful Paint** : < 1s
- **Lighthouse Score** : > 90

---

## 🚧 Améliorations Futures

### Court Terme

1. **Streaming réel** : Implémenter Server-Sent Events (SSE) pour le streaming
2. **Tool Calling UI** : Afficher les outils utilisés par l'assistant
3. **Citations** : Afficher les sources RAG si disponibles

### Moyen Terme

1. **Historique de conversation** : Charger l'historique au démarrage
2. **Suggestions contextuelles** : Suggestions basées sur la conversation
3. **Multi-modalité** : Support des images/documents

### Long Terme

1. **RAG intégré** : Recherche dans la base de connaissances
2. **Personnalisation** : Modes de personnalité (formel/amical/concise)
3. **Analytics** : Mesure de latence, durée STT/TTS

---

## 📚 Références

- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [Framer Motion](https://www.framer.com/motion/)
- [Design System](./DESIGN_SYSTEM.md)

---

## 👥 Support

Pour toute question ou problème, consulter :
- La documentation du design system
- Les logs du navigateur (F12)
- Les logs serveur pour les erreurs API

